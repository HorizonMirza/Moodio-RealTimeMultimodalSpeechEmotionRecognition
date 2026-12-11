"""FastAPI + WebSocket server bridging the Moodio React UI and SERInferenceEngine."""

from __future__ import annotations

import asyncio
import json
import logging
from contextlib import asynccontextmanager
from typing import Any

import numpy as np
from fastapi import FastAPI, Header, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.config import BackendSettings
from backend.service import MoodioEngineService

logger = logging.getLogger("moodio.backend")
logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(name)s: %(message)s")

settings = BackendSettings()
engine_service = MoodioEngineService(settings=settings)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    status = engine_service.load()
    if status["model_loaded"]:
        logger.info(
            "SERInferenceEngine loaded (%s) on device=%s, labels=%s",
            status["checkpoint_path"],
            status["device"],
            status["labels"],
        )
    else:
        logger.warning("Server started without loaded checkpoint: %s", status["error"])
    yield


app = FastAPI(
    title="Moodio Real-Time Multimodal SER API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ReloadRequest(BaseModel):
    checkpoint_path: str | None = None


@app.get("/api/health")
async def get_health() -> dict[str, Any]:
    return engine_service.health()


@app.post("/api/reload")
async def reload_checkpoint(body: ReloadRequest | None = None) -> dict[str, Any]:
    override = body.checkpoint_path if body else None
    return await asyncio.to_thread(engine_service.load, override)


@app.post("/api/predict/pcm")
async def predict_pcm_http(
    request: Request,
    x_sample_rate: int = Header(default=16000),
    x_transcript: str | None = Header(default=None),
) -> dict[str, Any]:
    raw_bytes = await request.body()
    if not raw_bytes or len(raw_bytes) % 4 != 0:
        raise HTTPException(
            status_code=400,
            detail="Body must contain little-endian float32 PCM samples (byte length divisible by 4).",
        )

    waveform = np.frombuffer(raw_bytes, dtype="<f4").copy()
    result = await asyncio.to_thread(
        engine_service.predict_pcm,
        waveform,
        x_sample_rate,
        transcript=x_transcript,
    )
    if result.get("type") == "error":
        raise HTTPException(status_code=503, detail=result.get("message"))
    return result


@app.websocket("/ws/stream")
async def stream_audio_websocket(websocket: WebSocket) -> None:
    """
    Real-time PCM streaming endpoint supporting two detection modes:
    - "interval": Fixed sliding window (triggers every `sliding_window_sec` = 0.5s..4.0s)
    - "utterance": Voice Activity Detection / Auto-Pause (accumulates full speech until
      ~0.9s silence pause or max_duration_sec, then transcribes & predicts as 1 complete sentence)

    Protocol:
    - Client sends JSON control messages:
      {"type": "config", "detection_mode": "interval" | "utterance", "sliding_window_sec": 2.0, "sample_rate": 16000}
      {"type": "reset"}
    - Client sends binary frames:
      little-endian float32 mono PCM audio at `sample_rate` (default 16000 Hz)
    """
    await websocket.accept()
    await websocket.send_json({"type": "ready", **engine_service.health()})

    sample_rate = engine_service.sample_rate
    detection_mode = "interval"  # "interval" | "utterance"
    sliding_window_sec = 2.0
    max_model_sec = engine_service.max_duration_seconds

    # Interval mode state
    ring_buffer = np.zeros(0, dtype=np.float32)
    samples_since_infer = 0

    # Utterance (Auto-Pause / VAD) mode state
    utterance_buffer = np.zeros(0, dtype=np.float32)
    pre_roll_buffer = np.zeros(0, dtype=np.float32)
    is_speaking = False
    silence_samples = 0
    speech_rms_threshold = max(settings.silence_rms_threshold * 1.8, 0.011)
    pause_flush_sec = 0.9
    min_utterance_sec = 0.45
    pre_roll_sec = 0.25

    inference_busy = False
    disconnected = False
    last_transcript = ""

    async def safe_send_json(data: dict[str, Any]) -> None:
        if disconnected:
            return
        try:
            await websocket.send_json(data)
        except Exception:  # noqa: BLE001
            pass

    async def run_inference_task(audio_snapshot: np.ndarray, sr: int) -> None:
        nonlocal inference_busy, last_transcript
        try:
            result = await asyncio.to_thread(engine_service.predict_pcm, audio_snapshot, sr)
            if disconnected:
                return
            if result.get("type") == "prediction":
                text = str(result.get("transcript") or "").strip()
                if text:
                    last_transcript = text
                await safe_send_json(result)
            elif result.get("type") == "error":
                await safe_send_json(result)
        except Exception as exc:  # noqa: BLE001
            if disconnected:
                return
            err_msg = str(exc)
            if "empty transcript" in err_msg.lower():
                await safe_send_json({"type": "skipped", "reason": "empty_transcript"})
            else:
                logger.warning("WebSocket inference error: %s", err_msg)
                await safe_send_json({"type": "error", "message": err_msg})
        finally:
            inference_busy = False

    def reset_buffers() -> None:
        nonlocal ring_buffer, samples_since_infer, utterance_buffer, pre_roll_buffer, is_speaking, silence_samples, last_transcript
        ring_buffer = np.zeros(0, dtype=np.float32)
        samples_since_infer = 0
        utterance_buffer = np.zeros(0, dtype=np.float32)
        pre_roll_buffer = np.zeros(0, dtype=np.float32)
        is_speaking = False
        silence_samples = 0
        last_transcript = ""

    try:
        while True:
            message = await websocket.receive()

            if message.get("type") == "websocket.disconnect":
                break

            if "text" in message and message["text"]:
                try:
                    payload = json.loads(message["text"])
                except json.JSONDecodeError:
                    continue

                msg_type = payload.get("type")
                if msg_type == "config":
                    if "sliding_window_sec" in payload:
                        win = float(payload["sliding_window_sec"])
                        sliding_window_sec = max(0.5, min(win, 5.0))
                    if "detection_mode" in payload:
                        requested_mode = str(payload["detection_mode"]).strip().lower()
                        if requested_mode in {"interval", "utterance"} and requested_mode != detection_mode:
                            detection_mode = requested_mode
                            reset_buffers()
                    if "sample_rate" in payload:
                        sample_rate = int(payload["sample_rate"])
                elif msg_type == "reset":
                    reset_buffers()
                continue

            raw_bytes = message.get("bytes")
            if not raw_bytes or len(raw_bytes) < 4:
                continue

            usable_len = len(raw_bytes) - (len(raw_bytes) % 4)
            chunk = np.frombuffer(raw_bytes[:usable_len], dtype="<f4")
            if chunk.size == 0:
                continue

            if detection_mode == "utterance":
                # Voice Activity Detection (Auto-Pause per complete spoken sentence)
                chunk_rms = float(np.sqrt(np.mean(np.square(chunk))))
                max_pre_roll = int(pre_roll_sec * sample_rate)
                max_utterance_samples = int(max_model_sec * sample_rate)
                pause_samples_target = int(pause_flush_sec * sample_rate)
                min_utterance_samples = int(min_utterance_sec * sample_rate)

                if chunk_rms >= speech_rms_threshold:
                    if not is_speaking:
                        is_speaking = True
                        utterance_buffer = np.concatenate((pre_roll_buffer, chunk))
                    else:
                        utterance_buffer = np.concatenate((utterance_buffer, chunk))
                    silence_samples = 0
                else:
                    if is_speaking:
                        utterance_buffer = np.concatenate((utterance_buffer, chunk))
                        silence_samples += chunk.size
                    else:
                        pre_roll_buffer = np.concatenate((pre_roll_buffer, chunk))
                        if pre_roll_buffer.size > max_pre_roll:
                            pre_roll_buffer = pre_roll_buffer[-max_pre_roll:]

                should_flush = is_speaking and (
                    (silence_samples >= pause_samples_target and utterance_buffer.size >= min_utterance_samples)
                    or utterance_buffer.size >= max_utterance_samples
                )

                if should_flush:
                    snapshot = utterance_buffer[:max_utterance_samples].copy()
                    utterance_buffer = np.zeros(0, dtype=np.float32)
                    pre_roll_buffer = np.zeros(0, dtype=np.float32)
                    is_speaking = False
                    silence_samples = 0

                    if not engine_service.is_ready:
                        await safe_send_json(
                            {
                                "type": "error",
                                "message": engine_service.load_error or "Model checkpoint belum dimuat.",
                            }
                        )
                        continue

                    if not inference_busy:
                        inference_busy = True
                        asyncio.create_task(run_inference_task(snapshot, sample_rate))
            else:
                # Fixed Sliding-Window Interval Mode (0.5s / 1.0s / 2.0s / 3.0s / 4.0s)
                max_context_sec = min(max(settings.context_window_seconds, sliding_window_sec), max_model_sec)
                max_samples = int(max_context_sec * sample_rate)
                ring_buffer = np.concatenate((ring_buffer, chunk))
                if ring_buffer.size > max_samples:
                    ring_buffer = ring_buffer[-max_samples:]

                samples_since_infer += chunk.size
                hop_samples = int(sliding_window_sec * sample_rate)
                min_samples = int(settings.min_audio_seconds * sample_rate)

                if (
                    not inference_busy
                    and samples_since_infer >= hop_samples
                    and ring_buffer.size >= min_samples
                ):
                    samples_since_infer = 0
                    if not engine_service.is_ready:
                        await safe_send_json(
                            {
                                "type": "error",
                                "message": engine_service.load_error or "Model checkpoint belum dimuat.",
                            }
                        )
                        continue

                    inference_busy = True
                    snapshot = ring_buffer.copy()
                    asyncio.create_task(run_inference_task(snapshot, sample_rate))

    except WebSocketDisconnect:
        disconnected = True
        logger.info("WebSocket client disconnected cleanly.")
    except Exception as exc:  # noqa: BLE001
        disconnected = True
        logger.warning("WebSocket loop ended with error: %s", exc)
    finally:
        disconnected = True


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.server:app",
        host=settings.host,
        port=settings.port,
        reload=False,
    )

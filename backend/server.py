"""FastAPI + WebSocket server bridging the Moodio React UI and SERInferenceEngine."""

from __future__ import annotations

import asyncio
import json
import logging
from collections import deque
from contextlib import asynccontextmanager
from typing import Any

import numpy as np
from fastapi import FastAPI, Header, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.config import BackendSettings
from backend.service import MoodioEngineService
from backend.speech_frames import SpeechFrames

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

_cors_origins = [
    origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()
] or ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ReloadRequest(BaseModel):
    checkpoint_path: str | None = None


@app.get("/")
async def root_status() -> dict[str, Any]:
    return {"service": "Moodio Real-Time Multimodal SER API", **engine_service.health()}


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
    """Stream emotion and live transcriptions from voiced microphone frames."""
    await websocket.accept()
    await websocket.send_json({"type": "ready", **engine_service.health()})

    sample_rate = engine_service.sample_rate
    detection_mode = "interval"
    language = None
    sliding_window_sec = 2.0
    max_model_sec = engine_service.max_duration_seconds
    context_sec = min(max(settings.context_window_seconds, 5.0), max_model_sec)
    frame_sec = SpeechFrames.frame_seconds
    min_voice_frames = 9
    pause_frames = 35

    frames = SpeechFrames(sample_rate)
    recent = deque(maxlen=int(context_sec / frame_sec))
    pre_roll = deque(maxlen=12)
    sentence = []
    sentence_voice = 0
    trailing_silence = 0
    new_voice_frames = 0
    interval_frames = 0
    stream_revision = 0
    pending_sentences = deque(maxlen=4)
    pending_interval = None
    inference_task = None
    disconnected = False

    async def safe_send_json(data: dict[str, Any]) -> None:
        if disconnected:
            return
        try:
            await websocket.send_json(data)
        except (RuntimeError, WebSocketDisconnect):
            pass

    def start_prediction(audio, log_transcript):
        nonlocal inference_task
        inference_task = asyncio.create_task(
            run_prediction(audio, log_transcript, sample_rate, language, stream_revision)
        )

    async def run_prediction(audio, log_transcript, rate, asr_language, revision):
        nonlocal inference_task, pending_interval
        try:
            result = await asyncio.to_thread(
                engine_service.predict_pcm,
                audio,
                rate,
                transcription_language=asr_language,
                speech_verified=True,
            )
            if revision != stream_revision:
                return
            if result.get("type") == "prediction":
                result["log_transcript"] = log_transcript
                await safe_send_json(result)
            elif result.get("type") == "error":
                await safe_send_json(result)
        except Exception as exc:  # noqa: BLE001
            if not disconnected and revision == stream_revision:
                if "empty transcript" not in str(exc).lower():
                    logger.warning("WebSocket inference error: %s", exc)
                    await safe_send_json({"type": "error", "message": "Inference failed."})
        finally:
            inference_task = None
            if pending_sentences and not disconnected:
                start_prediction(pending_sentences.popleft(), True)
            elif pending_interval is not None and not disconnected:
                audio, should_log = pending_interval
                pending_interval = None
                start_prediction(audio, should_log)

    def reset_audio():
        nonlocal frames, sentence_voice, trailing_silence, new_voice_frames
        nonlocal interval_frames, stream_revision, pending_interval
        stream_revision += 1
        frames = SpeechFrames(sample_rate)
        recent.clear()
        pre_roll.clear()
        sentence.clear()
        pending_sentences.clear()
        pending_interval = None
        sentence_voice = trailing_silence = new_voice_frames = interval_frames = 0

    try:
        while True:
            message = await websocket.receive()
            if message.get("type") == "websocket.disconnect":
                break

            if message.get("text"):
                try:
                    payload = json.loads(message["text"])
                except json.JSONDecodeError:
                    continue
                if not isinstance(payload, dict):
                    continue
                if payload.get("type") == "config":
                    window = payload.get("sliding_window_sec")
                    if isinstance(window, (float, int)) and not isinstance(window, bool):
                        sliding_window_sec = max(0.5, min(float(window), 5.0))
                    mode = payload.get("detection_mode", detection_mode)
                    rate = payload.get("sample_rate", sample_rate)
                    asr_language = payload.get("language", language)
                    if (
                        mode in ("interval", "utterance")
                        and type(rate) is int
                        and 8000 <= rate <= 48000
                        and asr_language in (None, "en", "id")
                        and (mode, rate, asr_language) != (detection_mode, sample_rate, language)
                    ):
                        detection_mode, sample_rate, language = mode, rate, asr_language
                        reset_audio()
                elif payload.get("type") == "reset":
                    reset_audio()
                continue

            raw_bytes = message.get("bytes")
            if not raw_bytes or len(raw_bytes) < 4:
                continue
            packet = np.frombuffer(raw_bytes[: len(raw_bytes) // 4 * 4], dtype="<f4")
            if not np.isfinite(packet).all():
                continue
            for frame, voiced in frames.feed(packet):
                recent.append((frame, voiced))
                new_voice_frames += voiced
                interval_frames += 1

                if detection_mode == "utterance":
                    if voiced and not sentence:
                        sentence.extend(pre_roll)
                    if sentence or voiced:
                        sentence.append(frame)
                        sentence_voice += voiced
                        trailing_silence = 0 if voiced else trailing_silence + 1
                    else:
                        pre_roll.append(frame)

                    if trailing_silence >= pause_frames or len(sentence) >= int(max_model_sec / frame_sec):
                        pending_interval = None
                        if sentence_voice >= min_voice_frames:
                            # Retain a short tail for the final phoneme.
                            end = len(sentence) - max(0, trailing_silence - 10)
                            audio = np.concatenate(sentence[:end])
                            if inference_task is None:
                                start_prediction(audio, True)
                            else:
                                pending_sentences.append(audio)
                        sentence.clear()
                        pre_roll.clear()
                        sentence_voice = trailing_silence = new_voice_frames = 0

                due = interval_frames >= round(sliding_window_sec / frame_sec)
                if not due:
                    continue
                interval_frames = 0
                if new_voice_frames < min_voice_frames or (detection_mode == "utterance" and not voiced):
                    continue
                new_voice_frames = 0
                voiced_positions = [index for index, (_, active) in enumerate(recent) if active]
                if voiced_positions:
                    start = max(0, voiced_positions[0] - 12)
                    end = voiced_positions[-1] + 11
                    audio = np.concatenate([audio for audio, _ in list(recent)[start:end]])
                    should_log = detection_mode == "interval"
                    if inference_task is None:
                        start_prediction(audio, should_log)
                    else:
                        pending_interval = (audio, should_log)

    except WebSocketDisconnect:
        pass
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

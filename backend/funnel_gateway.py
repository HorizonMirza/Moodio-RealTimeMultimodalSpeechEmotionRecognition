"""Forward only Moodio health and live audio to the local inference server."""

import asyncio
import json
from time import monotonic
from urllib.error import HTTPError, URLError
from urllib.request import ProxyHandler, build_opener

from fastapi import FastAPI, Response, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from starlette.websockets import WebSocketDisconnect, WebSocketState
from websockets.asyncio.client import connect
from websockets.exceptions import WebSocketException

from backend.config import LOCAL_DASHBOARD_ORIGIN, PUBLIC_DASHBOARD_ORIGIN


LOCAL_STREAM = LOCAL_DASHBOARD_ORIGIN.replace("http://", "ws://", 1) + "/ws/stream"
SAMPLE_RATE = 16000
AUDIO_BURST = 256 * 1024
AUDIO_BYTES_PER_SECOND = 96 * 1024
STREAM_SLOTS = asyncio.Semaphore(2)
LOCAL_HTTP = build_opener(ProxyHandler({}))

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(CORSMiddleware, allow_origins=[PUBLIC_DASHBOARD_ORIGIN], allow_methods=["GET"])


@app.get("/api/health")
def health(response: Response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Moodio-Gateway"] = "1"
    try:
        with LOCAL_HTTP.open(f"{LOCAL_DASHBOARD_ORIGIN}/api/health", timeout=3) as upstream:
            return json.load(upstream)
    except (HTTPError, URLError, ValueError, TimeoutError):
        response.status_code = 503
        return {"status": "unavailable", "model_loaded": False}


def safe_config(text):
    if len(text) > 1024:
        raise ValueError("Control message too large")
    message = json.loads(text)
    if not isinstance(message, dict):
        raise ValueError("Control message must be an object")
    if message.get("type") == "reset":
        return '{"type":"reset"}'

    window = message.get("sliding_window_sec")
    mode = message.get("detection_mode")
    language = message.get("language")
    if (
        message.get("type") != "config"
        or mode not in ("interval", "utterance")
        or isinstance(window, bool)
        or not isinstance(window, (int, float))
        or not 0.5 <= window <= 4.0
        or message.get("sample_rate", SAMPLE_RATE) != SAMPLE_RATE
        or language not in (None, "en", "id")
    ):
        raise ValueError("Invalid stream configuration")
    return json.dumps({
        "type": "config",
        "sliding_window_sec": window,
        "detection_mode": mode,
        "sample_rate": SAMPLE_RATE,
        "language": language,
    })


async def send_audio(browser, model):
    credit = AUDIO_BURST
    previous = monotonic()
    while True:
        message = await asyncio.wait_for(browser.receive(), timeout=45)
        if message["type"] == "websocket.disconnect":
            return
        if message.get("bytes") is not None:
            audio = message["bytes"]
            now = monotonic()
            credit = min(AUDIO_BURST, credit + (now - previous) * AUDIO_BYTES_PER_SECOND)
            previous = now
            if len(audio) > credit or len(audio) % 4:
                raise ValueError("Invalid audio frame or rate")
            credit -= len(audio)
            await model.send(audio)
        elif message.get("text") is not None:
            await model.send(safe_config(message["text"]))


async def send_predictions(model, browser):
    async for text in model:
        result = json.loads(text)
        if result.get("type") == "error":
            result = {"type": "error", "message": "Moodio could not process this audio segment."}
        await browser.send_json(result)


@app.websocket("/ws/stream")
async def stream(browser: WebSocket):
    if browser.headers.get("origin") != PUBLIC_DASHBOARD_ORIGIN:
        await browser.close(code=1008)
        return
    if STREAM_SLOTS.locked():
        await browser.close(code=1013)
        return

    async with STREAM_SLOTS:
        close_code = 1000
        try:
            async with connect(
                LOCAL_STREAM, origin=LOCAL_DASHBOARD_ORIGIN, open_timeout=4, close_timeout=2
            ) as model:
                await browser.accept()
                tasks = {
                    asyncio.create_task(send_audio(browser, model)),
                    asyncio.create_task(send_predictions(model, browser)),
                }
                try:
                    completed, _ = await asyncio.wait(tasks, timeout=3600, return_when=asyncio.FIRST_COMPLETED)
                    for task in completed:
                        task.result()
                finally:
                    for task in tasks:
                        task.cancel()
                    await asyncio.gather(*tasks, return_exceptions=True)
        except WebSocketDisconnect:
            return
        except ValueError:
            close_code = 1008
        except (OSError, TimeoutError, WebSocketException):
            close_code = 1013
        finally:
            if browser.client_state != WebSocketState.DISCONNECTED:
                try:
                    await browser.close(code=close_code)
                except (OSError, RuntimeError, WebSocketDisconnect):
                    pass

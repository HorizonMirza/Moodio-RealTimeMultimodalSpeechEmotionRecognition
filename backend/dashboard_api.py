"""The local dashboard API, limited to health and live audio streaming."""

import json

from fastapi import FastAPI, Response, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from backend.config import LOCAL_DASHBOARD_ORIGIN
from backend.server import app as moodio_app
from backend.server import engine_service, stream_audio_websocket


PUBLIC_HEALTH_FIELDS = ("status", "model_loaded", "sample_rate", "labels")

app = FastAPI(
    lifespan=moodio_app.router.lifespan_context,
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[LOCAL_DASHBOARD_ORIGIN],
    allow_methods=["GET"],
)


@app.get("/api/health")
async def health(response: Response):
    status = engine_service.health()
    if not status["model_loaded"]:
        response.status_code = 503
    return {key: status.get(key) for key in PUBLIC_HEALTH_FIELDS}


@app.websocket("/ws/stream")
async def stream(websocket: WebSocket):
    if websocket.headers.get("origin") != LOCAL_DASHBOARD_ORIGIN:
        await websocket.close(code=1008)
        return

    async def send(message):
        if message["type"] == "websocket.send" and "text" in message:
            payload = json.loads(message["text"])
            if payload["type"] == "ready":
                public_status = {key: payload.get(key) for key in PUBLIC_HEALTH_FIELDS}
                message = {**message, "text": json.dumps({"type": "ready", **public_status})}
        await websocket.send(message)

    await stream_audio_websocket(WebSocket(websocket.scope, websocket.receive, send))

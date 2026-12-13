"""Load the inference model and warm it up before opening the API."""

from contextlib import asynccontextmanager
from pathlib import Path
import wave

import numpy as np

from backend.dashboard_api import app, engine_service


original_lifespan = app.router.lifespan_context


@asynccontextmanager
async def lifespan(application):
    async with original_lifespan(application):
        if not engine_service.is_ready:
            raise RuntimeError("Moodio inference model could not be loaded")
        with wave.open(str(Path(__file__).with_name("warmup.wav")), "rb") as sample:
            sample_rate = sample.getframerate()
            signal = np.frombuffer(sample.readframes(sample.getnframes()), dtype="<i2")
        waveform = signal.astype(np.float32) / 32768
        result = engine_service.predict_pcm(waveform, sample_rate=sample_rate)
        if result.get("type") != "prediction":
            raise RuntimeError("Moodio warmup did not produce a prediction")
        yield


app.router.lifespan_context = lifespan

# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Waveform loading and reproducible augmentation.
"""

from __future__ import annotations

import logging
import random

from dataclasses import dataclass
from typing import Any, Mapping

import numpy as np
import librosa
import pyroomacoustics as pra

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class PreparedAudio:
    waveform: np.ndarray
    valid_samples: int


def max_audio_length(config: Mapping[str, Any]) -> int:
    return int(config["target_sr"]) * int(config["max_duration_sec"])


def prepare_waveform(
    waveform: np.ndarray,
    sample_rate: int,
    config: Mapping[str, Any],
) -> PreparedAudio:
    """Resample, trim, truncate, and peak-normalise one mono waveform."""
    if int(sample_rate) <= 0:
        raise ValueError("sample_rate must be positive")

    audio = np.asarray(waveform)

    if audio.ndim != 1:
        raise ValueError("waveform must be a one-dimensional mono array")
    if audio.size == 0:
        raise ValueError("waveform is empty")
    if not np.issubdtype(audio.dtype, np.number):
        raise ValueError("waveform must contain numeric samples")

    if np.issubdtype(audio.dtype, np.integer):
        dtype_info = np.iinfo(audio.dtype)
        scale = float(max(abs(dtype_info.min), dtype_info.max))
        audio = audio.astype(np.float32) / scale
    else:
        audio = audio.astype(np.float32, copy=False)

    if not np.isfinite(audio).all():
        raise ValueError("waveform contains NaN or infinite samples")

    target_sr = int(config["target_sr"])

    if int(sample_rate) != target_sr:
        audio = librosa.resample(
            audio,
            orig_sr=int(sample_rate),
            target_sr=target_sr,
        )

    audio, _ = librosa.effects.trim(audio, top_db=20)
    audio = audio[: max_audio_length(config)]

    if audio.size == 0:
        raise ValueError("waveform contains no usable samples")

    maximum = float(np.max(np.abs(audio)))

    if maximum <= np.finfo(np.float32).eps:
        raise ValueError("waveform contains no audible signal")

    audio = audio / maximum

    return PreparedAudio(
        waveform=np.ascontiguousarray(audio, dtype=np.float32),
        valid_samples=int(audio.size),
    )


def load_and_prepare(file_path: str, config: Mapping[str, Any]) -> PreparedAudio:
    """
    Load, resample, trim, truncate, and peak-normalise one waveform.
    """
    waveform, sample_rate = librosa.load(file_path, sr=None, mono=True)

    try:
        return prepare_waveform(waveform, int(sample_rate), config)
    except ValueError as error:
        raise ValueError(f"Invalid audio file {file_path}: {error}") from error


def add_white_noise(
    waveform: np.ndarray,
    snr_db: float | None = None,
    *,
    rng: random.Random | None = None,
    np_rng: np.random.Generator | None = None,
) -> np.ndarray:
    rng = rng or random
    np_rng = np_rng or np.random.default_rng()

    if snr_db is None:
        snr_db = rng.uniform(15, 25)

    signal_power = np.mean(waveform**2) + 1e-9
    noise_power = signal_power / (10 ** (snr_db / 10))
    noise = np_rng.normal(0, np.sqrt(noise_power), len(waveform))

    return (waveform + noise).astype(np.float32)


def augment_pitch_and_time(
    waveform: np.ndarray,
    config: Mapping[str, Any],
    *,
    rng: random.Random | None = None,
) -> np.ndarray:
    """
    Apply time shift, pitch shift, and time stretch to a waveform.
    """
    rng = rng or random
    sample_rate = int(config["target_sr"])
    shift = int(sample_rate * rng.uniform(-0.2, 0.2))
    shift = max(-(len(waveform) - 1), min(len(waveform) - 1, shift))

    if shift > 0:
        waveform = np.pad(waveform, (shift, 0))[: len(waveform)]
    elif shift < 0:
        waveform = np.pad(waveform[-shift:], (0, -shift))

    steps = rng.uniform(-2, 2)
    rate = rng.uniform(0.85, 1.15)

    waveform = librosa.effects.pitch_shift(waveform, sr=sample_rate, n_steps=steps)
    stretched = librosa.effects.time_stretch(waveform, rate=rate)

    target_length = max_audio_length(config)
    stretched = stretched[:target_length]

    return stretched.astype(np.float32)


def apply_rir(
    waveform: np.ndarray,
    config: Mapping[str, Any],
    *,
    rng: random.Random | None = None,
) -> np.ndarray:
    """
    Apply a simulated room impulse response or raise a clear error.
    """
    rng = rng or random
    sample_rate = int(config["target_sr"])
    room_dimensions = [
        rng.uniform(3, 8),
        rng.uniform(3, 8),
        rng.uniform(2.5, 4),
    ]

    room = pra.ShoeBox(
        room_dimensions,
        fs=sample_rate,
        max_order=10,
        materials=pra.Material(0.35),
    )
    room.add_source([1.5, 1.5, 1.0], signal=waveform)

    microphone = np.array([[room_dimensions[0] / 2], [room_dimensions[1] / 2], [1.0]])
    room.add_microphone(microphone)
    room.simulate()

    output = room.mic_array.signals[0][: len(waveform)].astype(np.float32)
    maximum = np.max(np.abs(output))

    return output / maximum if maximum > 0 else waveform


def augment_audio(
    waveform: np.ndarray,
    config: Mapping[str, Any],
    *,
    seed: int,
) -> np.ndarray:
    """
    Apply one reproducibly sampled augmentation.
    """
    rng = random.Random(seed)
    np_rng = np.random.default_rng(seed)
    augmentation = rng.choice(("noise", "shift", "rir"))

    if augmentation == "noise":
        return add_white_noise(waveform, rng=rng, np_rng=np_rng)

    if augmentation == "shift":
        return augment_pitch_and_time(waveform, config, rng=rng)

    return apply_rir(waveform, config, rng=rng)

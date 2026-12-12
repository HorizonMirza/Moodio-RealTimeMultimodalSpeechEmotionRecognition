"""Configuration and checkpoint discovery for the Moodio real-time inference API."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent
CHECKPOINTS_DIR = BACKEND_DIR / "checkpoints"

LOOPBACK_HOST = "127.0.0.1"
LOCAL_DASHBOARD_PORT = int(os.getenv("MOODIO_LOCAL_PORT", "8765"))
LOCAL_DASHBOARD_ORIGIN = f"http://{LOOPBACK_HOST}:{LOCAL_DASHBOARD_PORT}"
PUBLIC_GATEWAY_PORT = int(os.getenv("MOODIO_GATEWAY_PORT", "18808"))
PUBLIC_DASHBOARD_ORIGIN = os.getenv(
    "MOODIO_PUBLIC_DASHBOARD_ORIGIN", "https://moodio-cs.vercel.app"
).rstrip("/")

DEFAULT_PRETRAINING_CKPT = (
    REPO_ROOT
    / ".output"
    / "multimodal_ser_v2"
    / "pretraining"
    / "pretraining_full_train_sessions_1-2-3-4_validation_session_5"
    / "training"
    / "best_multimodal_ser.pth"
)


def discover_checkpoint_path() -> Path | None:
    """Resolve the model checkpoint path in priority order."""
    env_path = os.getenv("MOODIO_CHECKPOINT_PATH", "").strip()
    if env_path:
        candidate = Path(env_path).expanduser().resolve()
        if candidate.is_file():
            return candidate
        return candidate

    preferred = CHECKPOINTS_DIR / "best_multimodal_ser.pth"
    if preferred.is_file():
        return preferred

    if CHECKPOINTS_DIR.is_dir():
        pth_files = sorted(CHECKPOINTS_DIR.glob("*.pth"))
        if pth_files:
            return pth_files[0]

    if DEFAULT_PRETRAINING_CKPT.is_file():
        return DEFAULT_PRETRAINING_CKPT

    return None


@dataclass(frozen=True)
class BackendSettings:
    host: str = os.getenv("MOODIO_HOST") or ("0.0.0.0" if os.getenv("PORT") else "127.0.0.1")
    port: int = int(os.getenv("MOODIO_PORT") or os.getenv("PORT") or "8008")
    cors_origins: str = os.getenv("MOODIO_CORS_ORIGINS", "*")
    device: str = os.getenv("MOODIO_DEVICE", "auto")
    feature_precision: str | None = os.getenv("MOODIO_FEATURE_PRECISION") or None
    whisper_precision: str | None = os.getenv("MOODIO_WHISPER_PRECISION") or None
    whisper_model: str = os.getenv("MOODIO_WHISPER_MODEL", "base.en")
    whisper_beam_size: int = int(os.getenv("MOODIO_WHISPER_BEAM_SIZE", "3"))
    silence_rms_threshold: float = float(os.getenv("MOODIO_SILENCE_RMS", "0.006"))
    min_audio_seconds: float = float(os.getenv("MOODIO_MIN_AUDIO_SEC", "0.5"))
    context_window_seconds: float = float(os.getenv("MOODIO_CONTEXT_SEC", "4.0"))

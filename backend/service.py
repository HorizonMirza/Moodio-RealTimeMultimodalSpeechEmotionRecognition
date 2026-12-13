"""Service wrapper around inference.engine.SERInferenceEngine for 4-class IEMOCAP UI output."""

from __future__ import annotations

import sys
import threading
from pathlib import Path
from typing import Any

import numpy as np

from backend.config import BackendSettings, REPO_ROOT, discover_checkpoint_path

# Ensure repository root is importable without modifying existing repo files
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))


UI_EMOTION_ORDER = ("Happy", "Sad", "Angry", "Neutral")

LABEL_TO_UI = {
    "happy": "Happy",
    "hap": "Happy",
    "excited": "Happy",
    "exc": "Happy",
    "sad": "Sad",
    "angry": "Angry",
    "ang": "Angry",
    "frustrated": "Angry",
    "neutral": "Neutral",
    "neu": "Neutral",
    "confused": "Neutral",
}


def normalize_probabilities_to_ui(raw_probs: dict[str, float]) -> tuple[str, float, dict[str, int]]:
    """Map checkpoint class probabilities into the 4 UI classes (Happy, Sad, Angry, Neutral)."""
    buckets: dict[str, float] = {label: 0.0 for label in UI_EMOTION_ORDER}
    for raw_label, prob in raw_probs.items():
        mapped = LABEL_TO_UI.get(str(raw_label).strip().lower(), "Neutral")
        buckets[mapped] += float(prob)

    total = sum(buckets.values())
    if total > 0:
        for key in buckets:
            buckets[key] /= total

    dominant_label = max(UI_EMOTION_ORDER, key=lambda k: buckets[k])
    dominant_conf = float(buckets[dominant_label])

    # Round to clean integer percentages summing to 100
    raw_pcts = {k: buckets[k] * 100.0 for k in UI_EMOTION_ORDER}
    int_pcts = {k: int(np.floor(raw_pcts[k])) for k in UI_EMOTION_ORDER}
    remainder = 100 - sum(int_pcts.values())
    if remainder > 0:
        order_by_frac = sorted(
            UI_EMOTION_ORDER,
            key=lambda k: raw_pcts[k] - int_pcts[k],
            reverse=True,
        )
        for key in order_by_frac[:remainder]:
            int_pcts[key] += 1

    return dominant_label, dominant_conf, int_pcts


class MoodioEngineService:
    """Thread-safe lifecycle manager for SERInferenceEngine."""

    def __init__(self, settings: BackendSettings | None = None) -> None:
        self.settings = settings or BackendSettings()
        self._lock = threading.RLock()
        self._engine: Any = None
        self.checkpoint_path: Path | None = None
        self.load_error: str | None = None

    def load(self, checkpoint_override: str | Path | None = None) -> dict[str, Any]:
        """Load or reload SERInferenceEngine from the discovered .pth checkpoint."""
        with self._lock:
            self._engine = None
            self.load_error = None
            candidate = (
                Path(checkpoint_override).expanduser().resolve()
                if checkpoint_override
                else discover_checkpoint_path()
            )
            self.checkpoint_path = candidate

            if candidate is None or not candidate.is_file():
                self.load_error = (
                    "Checkpoint .pth belum ditemukan. Letakkan file best_multimodal_ser.pth "
                    "di folder backend/checkpoints/ atau set MOODIO_CHECKPOINT_PATH."
                )
                return self.health()

            try:
                import torch
                from inference.engine import SERInferenceEngine
                import src.preprocessing.feature_extraction as fe_mod
                from transformers import Wav2Vec2FeatureExtractor

                use_cuda = torch.cuda.is_available() and self.settings.device != "cpu"
                resolved_feat_prec = (
                    self.settings.feature_precision
                    if self.settings.feature_precision is not None
                    else (None if use_cuda else "fp32")
                )
                resolved_whisper_prec = (
                    self.settings.whisper_precision
                    if self.settings.whisper_precision is not None
                    else (None if use_cuda else "fp32")
                )

                def _compat_extractor_factory(cfg: dict[str, Any]):
                    orig_from_pretrained = fe_mod.AutoFeatureExtractor.from_pretrained
                    effective_cfg = dict(cfg)
                    if self.settings.whisper_model:
                        effective_cfg["whisper_checkpoint"] = self.settings.whisper_model
                    if self.settings.whisper_beam_size > 0:
                        effective_cfg["whisper_beam_size"] = self.settings.whisper_beam_size
                    effective_cfg["whisper_filter_unreliable"] = True

                    def _safe_from_pretrained(pretrained_name, *args, **kwargs):
                        try:
                            return orig_from_pretrained(pretrained_name, *args, **kwargs)
                        except OSError:
                            if "wavlm" in str(pretrained_name).lower():
                                return Wav2Vec2FeatureExtractor(
                                    sampling_rate=int(effective_cfg.get("target_sr", 16000)),
                                    return_attention_mask=True,
                                    do_normalize=True,
                                )
                            raise

                    fe_mod.AutoFeatureExtractor.from_pretrained = _safe_from_pretrained
                    try:
                        return fe_mod.FrozenFeatureExtractors(effective_cfg)
                    finally:
                        fe_mod.AutoFeatureExtractor.from_pretrained = orig_from_pretrained

                self._engine = SERInferenceEngine(
                    candidate,
                    device=self.settings.device,
                    feature_precision=resolved_feat_prec,
                    whisper_precision=resolved_whisper_prec,
                    extractor_factory=_compat_extractor_factory,
                )
            except Exception as exc:  # noqa: BLE001
                self._engine = None
                self.load_error = f"Gagal memuat SERInferenceEngine: {exc}"

            return self.health()

    @property
    def is_ready(self) -> bool:
        return self._engine is not None

    @property
    def sample_rate(self) -> int:
        if self._engine is not None:
            return int(self._engine.sample_rate)
        return 16000

    @property
    def max_duration_seconds(self) -> float:
        if self._engine is not None:
            return float(self._engine.maximum_duration_seconds)
        return 6.0

    def health(self) -> dict[str, Any]:
        return {
            "status": "ready" if self.is_ready else "waiting_for_checkpoint",
            "model_loaded": self.is_ready,
            "checkpoint_path": str(self.checkpoint_path) if self.checkpoint_path else None,
            "device": str(self._engine.device) if self.is_ready else self.settings.device,
            "sample_rate": self.sample_rate,
            "max_duration_sec": self.max_duration_seconds,
            "whisper_model": self.settings.whisper_model,
            "whisper_beam_size": self.settings.whisper_beam_size,
            "labels": list(self._engine.labels.values()) if self.is_ready else list(UI_EMOTION_ORDER),
            "error": self.load_error,
        }

    def predict_pcm(
        self,
        waveform: np.ndarray,
        sample_rate: int = 16000,
        *,
        transcript: str | None = None,
        transcription_language: str | None = None,
        speech_verified: bool = False,
    ) -> dict[str, Any]:
        """Run utterance-level SER prediction on mono float32 PCM samples."""
        if not self.is_ready:
            return {
                "type": "error",
                "skipped": True,
                "reason": "model_not_loaded",
                "message": self.load_error or "Model checkpoint belum dimuat.",
            }

        audio = np.asarray(waveform, dtype=np.float32).reshape(-1)
        if audio.size == 0:
            return {"type": "skipped", "skipped": True, "reason": "empty_audio"}

        rms = float(np.sqrt(np.mean(np.square(audio))))
        if not speech_verified and rms < self.settings.silence_rms_threshold:
            return {"type": "skipped", "skipped": True, "reason": "silence", "rms": rms}

        with self._lock:
            prediction = self._engine.predict_waveform(
                audio,
                sample_rate=sample_rate,
                transcript=transcript,
                transcription_language=transcription_language,
            )

        dominant_label, dominant_conf, ui_probs = normalize_probabilities_to_ui(
            prediction.probabilities
        )

        return {
            "type": "prediction",
            "skipped": False,
            "label": dominant_label,
            "confidence": round(dominant_conf, 4),
            "probabilities": ui_probs,
            "raw_label": prediction.label,
            "transcript": prediction.transcript.strip(),
            "duration_seconds": round(float(prediction.duration_seconds), 3),
            "timings": prediction.timings.to_dict(),
            "gate_weights": prediction.gate_weights,
        }

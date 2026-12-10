"""Serializable prediction and timing results for emotion inference."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


@dataclass(frozen=True)
class InferenceTimings:
    """Wall-clock time spent in each inference stage, in seconds."""

    preprocessing: float
    transcription: float
    feature_extraction: float
    model: float
    total: float

    def to_dict(self) -> dict[str, float]:
        return asdict(self)


@dataclass(frozen=True)
class EmotionPrediction:
    """One utterance-level speech-emotion prediction."""

    label_id: int
    label: str
    confidence: float
    probabilities: dict[str, float]
    transcript: str
    duration_seconds: float
    timings: InferenceTimings
    gate_weights: dict[str, float]
    branch_probabilities: dict[str, dict[str, float]]

    def to_dict(self) -> dict[str, Any]:
        result = asdict(self)
        result["timings"] = self.timings.to_dict()
        return result

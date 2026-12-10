# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Resolve configured training and frozen-feature compute precisions.
"""

from __future__ import annotations

FEATURE_PRECISION_CHOICES = frozenset({"auto", "fp32", "fp16", "int8"})
WHISPER_PRECISION_CHOICES = frozenset({"auto", "fp32", "fp16"})
AMP_DTYPE_CHOICES = frozenset({"auto", "fp16", "bf16"})


def resolve_feature_precision(requested: str, device_type: str) -> str:
    """Resolve a user-facing feature precision for one runtime device."""
    precision = str(requested).lower()
    device = str(device_type).lower()

    if precision not in FEATURE_PRECISION_CHOICES:
        choices = ", ".join(sorted(FEATURE_PRECISION_CHOICES))
        raise ValueError(f"Unknown feature precision {requested!r}; expected {choices}")

    if device not in {"cpu", "cuda"}:
        raise ValueError(
            f"Feature extraction supports only CPU or CUDA, got {device!r}"
        )

    if precision == "auto":
        return "fp16" if device == "cuda" else "int8"

    if precision == "fp16" and device == "cpu":
        raise ValueError(
            "FP16 feature extraction is not supported on CPU; "
            "use 'auto', 'int8', or 'fp32'"
        )

    return precision


def resolve_whisper_precision(requested: str, device_type: str) -> str:
    """Resolve OpenAI Whisper's PyTorch floating-point precision."""
    precision = str(requested).lower()
    device = str(device_type).lower()

    if precision not in WHISPER_PRECISION_CHOICES:
        choices = ", ".join(sorted(WHISPER_PRECISION_CHOICES))
        raise ValueError(
            f"Unknown Whisper precision {requested!r}; expected {choices}"
        )
    if device not in {"cpu", "cuda"}:
        raise ValueError(f"Whisper supports only CPU or CUDA, got {device!r}")
    if precision == "auto":
        return "fp16" if device == "cuda" else "fp32"
    if precision == "fp16" and device == "cpu":
        raise ValueError("FP16 Whisper inference requires a CUDA device")

    return precision

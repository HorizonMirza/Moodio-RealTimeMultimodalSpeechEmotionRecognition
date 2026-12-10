# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Runtime, reproducibility, and filesystem utilities.
"""

from __future__ import annotations

import logging
import os
import random

from pathlib import Path
from typing import Any, MutableMapping

import numpy as np
import torch

log = logging.getLogger(__name__)


def get_amp_dtype(device, requested: str = "auto"):
    """
    Choose and validate the autocast dtype for training.
    """
    precision = str(requested).lower()

    if precision == "auto":
        return (
            torch.float16
            if device.type == "cuda" and not torch.cuda.is_bf16_supported()
            else torch.bfloat16
        )
    if precision == "fp16":
        if device.type != "cuda":
            raise ValueError("FP16 AMP training requires a CUDA device")
        return torch.float16
    if precision == "bf16":
        if device.type == "cuda" and not torch.cuda.is_bf16_supported():
            raise ValueError("BF16 AMP training is not supported by this CUDA device")
        return torch.bfloat16

    raise ValueError("amp_dtype must be 'auto', 'fp16', or 'bf16'")


def print_parameter_summary(model) -> None:
    """
    Print trainable and total parameter counts.
    """
    total = sum(parameter.numel() for parameter in model.parameters())
    trainable = sum(
        parameter.numel() for parameter in model.parameters() if parameter.requires_grad
    )
    percentage = 100.0 * trainable / total if total else 0.0
    print(
        f"Parameters: {trainable:,} trainable / {total:,} total "
        f"({percentage:.2f}% trainable)"
    )


def time_formatter(seconds: float) -> str:
    """
    Format elapsed seconds as hours:minutes:seconds.\
    """
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    remaining_seconds = seconds % 60
    return f"{hours}:{minutes:02d}:{remaining_seconds:04.1f}"


def configure_logging(level: str = "INFO") -> None:
    logging.basicConfig(
        level=getattr(logging, level.upper(), logging.INFO),
        format="%(asctime)s [%(levelname)s] %(message)s",
    )


def resolve_device(requested: str = "auto") -> str:
    if requested != "auto":
        return requested
    return "cuda" if torch.cuda.is_available() else "cpu"


def seed_everything(seed: int, *, deterministic: bool = True) -> None:
    """
    Seed all RNGs and optionally require deterministic Torch operations.
    """
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)

    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)

    if deterministic:
        torch.use_deterministic_algorithms(True)
        if hasattr(torch.backends, "cudnn"):
            torch.backends.cudnn.benchmark = False
            torch.backends.cudnn.deterministic = True


def prepare_runtime(config: MutableMapping[str, Any]) -> None:
    if config.get("deterministic", True):
        os.environ.setdefault("CUBLAS_WORKSPACE_CONFIG", ":4096:8")

    config["device"] = resolve_device(str(config.get("device", "auto")))

    Path(config["cache_dir"]).mkdir(parents=True, exist_ok=True)
    Path(config["output_dir"]).mkdir(parents=True, exist_ok=True)

    seed_everything(
        int(config["seed"]),
        deterministic=bool(config.get("deterministic", True)),
    )
    log.info("Using device: %s", config["device"])


def atomic_torch_save(payload: Any, destination: str | os.PathLike[str]) -> None:
    """
    Save via a sibling temporary file to avoid partial checkpoints.
    """
    destination_path = Path(destination)
    destination_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = destination_path.with_suffix(destination_path.suffix + ".tmp")
    torch.save(payload, temporary_path)
    temporary_path.replace(destination_path)

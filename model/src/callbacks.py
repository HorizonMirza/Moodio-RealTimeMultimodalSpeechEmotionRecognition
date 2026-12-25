# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Training checkpoint and early-stopping callbacks.
"""

from __future__ import annotations

import math
from pathlib import Path
from typing import Any, Literal, Mapping

from .utils import atomic_torch_save

MonitorMode = Literal["min", "max"]


def _validate_mode(mode: str) -> None:
    if mode not in {"min", "max"}:
        raise ValueError("mode must be 'min' or 'max'")


def is_improvement(
    value: float,
    best: float,
    mode: MonitorMode,
    epsilon: float,
) -> bool:
    """
    Return whether ``value`` improves on ``best`` by more than epsilon.
    """
    _validate_mode(mode)

    if epsilon < 0:
        raise ValueError("epsilon must be non-negative")
    if mode == "min":
        return (best - value) > epsilon

    return (value - best) > epsilon


class TrainCheckpoint:
    """
    Save a checkpoint whenever the monitored value improves.
    """

    def __init__(
        self,
        filepath: str | Path,
        mode: MonitorMode = "min",
        epsilon: float = 0.0,
    ) -> None:
        _validate_mode(mode)

        if epsilon < 0:
            raise ValueError("epsilon must be non-negative")

        self.filepath = Path(filepath)
        self.mode = mode
        self.epsilon = float(epsilon)
        self.reset()

    def reset(self) -> None:
        self.best_value = float("inf") if self.mode == "min" else -float("inf")

    def step(self, value: float, checkpoint_dict: Mapping[str, Any]) -> bool:
        """
        Save and return ``True`` when the monitored value improves.
        """
        value = float(value)

        if not is_improvement(value, self.best_value, self.mode, self.epsilon):
            return False

        self.best_value = value
        atomic_torch_save(dict(checkpoint_dict), self.filepath)
        return True


class EarlyStopping:
    """
    Stop after a monitored value fails to improve for ``patience`` epochs.
    """

    def __init__(
        self,
        patience: int,
        epsilon: float = 1e-4,
        mode: MonitorMode = "min",
    ) -> None:
        _validate_mode(mode)

        if patience <= 0:
            raise ValueError("patience must be positive")
        if epsilon < 0:
            raise ValueError("epsilon must be non-negative")

        self.patience = int(patience)
        self.epsilon = float(epsilon)
        self.mode = mode
        self.reset()

    def reset(self) -> None:
        self.best_value = float("inf") if self.mode == "min" else -float("inf")
        self.wait = 0

    def step(self, value: float) -> bool:
        value = float(value)

        if is_improvement(value, self.best_value, self.mode, self.epsilon):
            print(f"* metric improved from {self.best_value:.6f} to {value:.6f}")
            self.best_value = value
            self.wait = 0
            return False

        self.wait += 1
        print(
            f"metric did not improve from {self.best_value:.6f} "
            f"({self.wait}/{self.patience})"
        )

        if self.wait >= self.patience:
            print(
                "Early stopping: no improvement in the last " f"{self.patience} epochs"
            )
            return True

        return False


class TrainingCallback:
    """
    Coordinate optional checkpointing and early stopping.
    """

    def __init__(
        self,
        checkpoint: TrainCheckpoint | None = None,
        early_stop: EarlyStopping | None = None,
    ) -> None:
        self.checkpoint = checkpoint
        self.early_stop = early_stop
        self.stop_training = False

    def reset(self) -> None:
        self.stop_training = False
        if self.checkpoint is not None:
            self.checkpoint.reset()
        if self.early_stop is not None:
            self.early_stop.reset()

    def is_training_stopped(self) -> bool:
        return self.stop_training

    def step(
        self,
        monitor_value: float,
        model_dict: Mapping[str, Any] | None = None,
        metadata: Mapping[str, Any] | None = None,
        optimizer_dict: Mapping[str, Any] | None = None,
    ) -> bool:
        if self.stop_training:
            return True

        monitor_value = float(monitor_value)

        if not math.isfinite(monitor_value):
            raise ValueError(f"Monitored value must be finite, got {monitor_value}")

        if self.checkpoint is not None and model_dict is not None:
            checkpoint_dict = dict(metadata or {})
            checkpoint_dict["model"] = dict(model_dict)
            checkpoint_dict["monitor_value"] = monitor_value

            if optimizer_dict is not None:
                checkpoint_dict["optimizer"] = {
                    name: value.state_dict() if hasattr(value, "state_dict") else value
                    for name, value in optimizer_dict.items()
                }

            self.checkpoint.step(monitor_value, checkpoint_dict)

        if self.early_stop is not None:
            self.stop_training = self.early_stop.step(monitor_value)

        return self.stop_training

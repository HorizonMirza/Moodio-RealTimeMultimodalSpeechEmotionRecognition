# Copyright 2025-2026 Muhammad Nizwa. All rights reserved.

"""Trainer for the multimodal speech-emotion recognition model."""

from __future__ import annotations

import math
import pickle
import time

from pathlib import Path
from typing import Any, Mapping

import numpy as np
import torch

from torch import nn
from torch.amp import GradScaler, autocast
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR, LinearLR, SequentialLR
from torch.utils.data import Subset
from tqdm import tqdm

from src.callbacks import EarlyStopping, TrainCheckpoint, TrainingCallback
from src.metrics import compute_classification_metrics
from src.utils import get_amp_dtype, print_parameter_summary, time_formatter


def _config_value(config: Mapping[str, Any], key: str, legacy_key: str) -> Any:
    """
    Read the new trainer key while supporting the current phase-one config.
    """
    if key in config:
        return config[key]
    return config[legacy_key]


def _labels_from_dataset(dataset) -> list[int]:
    """
    Read labels from a dataset without loading feature arrays when possible.
    """
    if isinstance(dataset, Subset):
        base_labels = _labels_from_dataset(dataset.dataset)
        return [base_labels[int(index)] for index in dataset.indices]

    records = getattr(dataset, "data", None)

    if records is not None:
        return [int(record["label"]) for record in records]

    labels: list[int] = []

    for index in range(len(dataset)):
        label = dataset[index]["label"]
        labels.append(int(label.item()) if torch.is_tensor(label) else int(label))

    return labels


def compute_class_weights(
    train_loader,
    num_classes: int,
    device: torch.device,
) -> torch.Tensor:
    """
    Compute inverse-frequency cross-entropy weights from the training set.
    """
    labels = np.asarray(_labels_from_dataset(train_loader.dataset), dtype=np.int64)

    if labels.size == 0:
        raise ValueError("Cannot compute class weights from an empty dataset")

    if labels.min() < 0 or labels.max() >= num_classes:
        raise ValueError("Training labels fall outside the declared class range")

    counts = np.bincount(labels, minlength=num_classes)
    missing = np.flatnonzero(counts == 0)

    if len(missing):
        raise ValueError(f"Training data are missing classes: {missing.tolist()}")

    weights = labels.size / (num_classes * counts.astype(np.float64))

    return torch.tensor(weights, dtype=torch.float32, device=device)


class SERTrainer:
    """
    Train a multimodal SER model with optional validation and callbacks.
    """

    def __init__(
        self,
        model: nn.Module,
        model_name: str,
        train_loader,
        config: Mapping[str, Any],
        *,
        num_classes: int,
        val_loader=None,
        callbacks: TrainingCallback | None = None,
    ) -> None:
        if len(train_loader) == 0:
            raise ValueError("Training loader must not be empty")
        if val_loader is not None and len(val_loader) == 0:
            raise ValueError("Validation loader must not be empty")
        if num_classes <= 1:
            raise ValueError("num_classes must be greater than one")

        self.config = dict(config)
        self.model_name = str(model_name)
        self.num_classes = int(num_classes)
        self.train_loader = train_loader
        self.val_loader = val_loader
        self.device = torch.device(config["device"])
        self.model = model.to(self.device)

        self.epochs = int(_config_value(config, "epochs", "p1_epochs"))
        self.learning_rate = float(_config_value(config, "lr", "p1_lr"))
        self.weight_decay = float(
            _config_value(config, "weight_decay", "p1_weight_decay")
        )
        self.grad_clip = float(config.get("grad_clip", 1.0))

        if self.epochs <= 0:
            raise ValueError("epochs must be positive")
        if self.learning_rate <= 0:
            raise ValueError("lr must be positive")
        if self.grad_clip <= 0:
            raise ValueError("grad_clip must be positive")

        class_weights = None
        if bool(config.get("balance_classes", True)):
            class_weights = compute_class_weights(
                train_loader,
                self.num_classes,
                self.device,
            )
        self.criterion = nn.CrossEntropyLoss(weight=class_weights)

        trainable_parameters = [
            parameter
            for parameter in self.model.parameters()
            if parameter.requires_grad
        ]
        if not trainable_parameters:
            raise ValueError("No trainable parameters found for optimizer setup")

        self.optimizer = AdamW(
            trainable_parameters,
            lr=self.learning_rate,
            weight_decay=self.weight_decay,
        )
        self.scheduler = self._build_scheduler()

        self.use_amp = bool(config.get("use_amp", True))
        self.amp_dtype = get_amp_dtype(self.device)
        scaler_enabled = (
            self.use_amp
            and self.device.type == "cuda"
            and self.amp_dtype == torch.float16
        )
        self.scaler = GradScaler(self.device.type, enabled=scaler_enabled)

        self.monitor_metric = str(config.get("monitor_metric", "uar"))
        default_mode = "min" if self.monitor_metric == "loss" else "max"
        self.monitor_mode = str(config.get("monitor_mode", default_mode))

        if self.monitor_mode not in {"min", "max"}:
            raise ValueError("monitor_mode must be 'min' or 'max'")

        output_dir = Path(config["output_dir"]) / self.model_name / "training"
        output_dir.mkdir(parents=True, exist_ok=True)
        checkpoint_name = str(config.get("ckpt_basename", "best_ser"))
        checkpoint_format = str(config.get("ckpt_format", ".pth"))
        checkpoint_path = output_dir / f"{checkpoint_name}{checkpoint_format}"

        if callbacks is None:
            early_stopping = None

            if self.val_loader is not None:
                patience = int(
                    config.get(
                        "early_stopping_patience",
                        config.get("p1_patience", 10),
                    )
                )
                early_stopping = EarlyStopping(
                    patience=patience,
                    epsilon=float(config.get("early_stopping_epsilon", 1e-4)),
                    mode=self.monitor_mode,
                )

            callbacks = TrainingCallback(
                checkpoint=TrainCheckpoint(
                    filepath=checkpoint_path,
                    mode=self.monitor_mode,
                    epsilon=float(config.get("checkpoint_epsilon", 0.0)),
                ),
                early_stop=early_stopping,
            )

        self.callbacks = callbacks
        self.checkpoint_path = checkpoint_path
        self.history_path = output_dir / f"{self.model_name}_history.pkl"
        self.history: list[dict[str, Any]] = []

    def _build_scheduler(self):
        warmup_epochs = min(
            int(self.config.get("lr_warmup_epochs", 0)),
            max(self.epochs - 1, 0),
        )
        minimum_lr = self.learning_rate * float(self.config.get("min_lr_ratio", 1e-2))

        if warmup_epochs <= 0:
            return CosineAnnealingLR(
                self.optimizer,
                T_max=max(self.epochs, 1),
                eta_min=minimum_lr,
            )

        warmup = LinearLR(
            self.optimizer,
            start_factor=1.0 / warmup_epochs,
            end_factor=1.0,
            total_iters=warmup_epochs,
        )
        cosine = CosineAnnealingLR(
            self.optimizer,
            T_max=max(self.epochs - warmup_epochs, 1),
            eta_min=minimum_lr,
        )
        return SequentialLR(
            self.optimizer,
            schedulers=[warmup, cosine],
            milestones=[warmup_epochs],
        )

    def _prepare_batch(self, batch: Mapping[str, Any]) -> dict[str, Any]:
        required = {
            "mel_spec",
            "mfcc_seq",
            "wavlm",
            "bert",
            "stat",
            "mel_mask",
            "mfcc_mask",
            "wavlm_mask",
            "bert_mask",
            "label",
        }
        missing = required.difference(batch)

        if missing:
            raise KeyError(f"Training batch is missing fields: {sorted(missing)}")

        return {
            name: (
                value.to(self.device, non_blocking=True)
                if torch.is_tensor(value)
                else value
            )
            for name, value in batch.items()
        }

    def _forward(self, batch: Mapping[str, Any]) -> torch.Tensor:
        return self.model(
            batch["mel_spec"],
            batch["mfcc_seq"],
            batch["wavlm"],
            batch["bert"],
            batch["stat"],
            batch["mel_mask"],
            batch["mfcc_mask"],
            batch["wavlm_mask"],
            batch["bert_mask"],
        )

    def _run_epoch(
        self,
        loader,
        *,
        training: bool,
        description: str,
    ) -> dict[str, Any]:
        self.model.train(training)

        total_loss = 0.0
        total_samples = 0

        all_predictions: list[int] = []
        all_labels: list[int] = []

        progress = tqdm(loader, desc=description)

        gradient_context = torch.enable_grad() if training else torch.no_grad()

        with gradient_context:
            for raw_batch in progress:
                batch = self._prepare_batch(raw_batch)
                labels = batch["label"]

                if training:
                    self.optimizer.zero_grad(set_to_none=True)

                with autocast(
                    device_type=self.device.type,
                    dtype=self.amp_dtype,
                    enabled=self.use_amp,
                ):
                    logits = self._forward(batch)
                    loss = self.criterion(logits, labels)

                if not torch.isfinite(loss):
                    raise FloatingPointError(f"Non-finite loss detected: {loss.item()}")

                if training:
                    self.scaler.scale(loss).backward()
                    self.scaler.unscale_(self.optimizer)
                    nn.utils.clip_grad_norm_(self.model.parameters(), self.grad_clip)
                    self.scaler.step(self.optimizer)
                    self.scaler.update()

                batch_size = int(labels.shape[0])
                total_loss += float(loss.detach().item()) * batch_size
                total_samples += batch_size

                predictions = logits.detach().argmax(dim=1)

                all_predictions.extend(predictions.cpu().tolist())
                all_labels.extend(labels.detach().cpu().tolist())

                progress.set_postfix(loss=f"{loss.detach().item():.4f}")

        if total_samples == 0:
            raise ValueError("Cannot run an epoch with an empty loader")

        metrics = compute_classification_metrics(
            all_labels,
            all_predictions,
            range(self.num_classes),
        )
        return {"loss": total_loss / total_samples, **metrics}

    def _checkpoint_metadata(
        self,
        epoch: int,
        train_metrics: Mapping[str, Any],
        val_metrics: Mapping[str, Any] | None,
    ) -> dict[str, Any]:
        architecture = None
        if hasattr(self.model, "architecture_metadata"):
            architecture = self.model.architecture_metadata()

        return {
            "stage": "multimodal_ser_training",
            "model_name": self.model_name,
            "epoch": epoch,
            "num_classes": self.num_classes,
            "monitor_metric": self.monitor_metric,
            "monitor_mode": self.monitor_mode,
            "architecture": architecture,
            "train_metrics": dict(train_metrics),
            "val_metrics": dict(val_metrics) if val_metrics is not None else None,
            "config": dict(self.config),
        }

    def _save_history(self) -> None:
        temporary = self.history_path.with_suffix(self.history_path.suffix + ".tmp")

        with temporary.open("wb") as history_file:
            pickle.dump(self.history, history_file)

        temporary.replace(self.history_path)

    def train(self) -> list[dict[str, Any]]:
        print("Starting multimodal SER training...")
        print_parameter_summary(self.model)
        print()

        self.callbacks.reset()
        self.history = []
        start_time = time.time()

        for epoch in range(1, self.epochs + 1):
            epoch_start = time.time()

            train_metrics = self._run_epoch(
                self.train_loader,
                training=True,
                description=f"SER epoch {epoch}",
            )
            val_metrics = None
            if self.val_loader is not None:
                val_metrics = self._run_epoch(
                    self.val_loader,
                    training=False,
                    description="SER validation",
                )

            self.scheduler.step()

            monitored_metrics = val_metrics or train_metrics
            if self.monitor_metric not in monitored_metrics:
                raise KeyError(
                    f"Unknown monitor metric {self.monitor_metric!r}; "
                    f"available: {sorted(monitored_metrics)}"
                )

            monitor_value = float(monitored_metrics[self.monitor_metric])
            if not math.isfinite(monitor_value):
                raise FloatingPointError(
                    f"Non-finite {self.monitor_metric}: {monitor_value}"
                )

            epoch_record = {
                "epoch": epoch,
                "learning_rates": [
                    group["lr"] for group in self.optimizer.param_groups
                ],
                "train_metrics": train_metrics,
                "val_metrics": val_metrics,
            }
            self.history.append(epoch_record)

            elapsed = time_formatter(time.time() - epoch_start)
            message = (
                f"Epoch {epoch}/{self.epochs} - {elapsed} | "
                f"train_loss={train_metrics['loss']:.6f} | "
                f"train_UAR={train_metrics['uar']:.4f}"
            )

            if val_metrics is not None:
                message += (
                    f" | val_loss={val_metrics['loss']:.6f}"
                    f" | val_UAR={val_metrics['uar']:.4f}"
                )

            print(message)

            metadata = self._checkpoint_metadata(
                epoch,
                train_metrics,
                val_metrics,
            )

            should_stop = self.callbacks.step(
                monitor_value=monitor_value,
                model_dict=self.model.state_dict(),
                metadata=metadata,
                optimizer_dict={
                    "adamw": self.optimizer,
                    "scheduler": self.scheduler,
                    "grad_scaler": self.scaler,
                },
            )

            if should_stop:
                break

            print()

        self._save_history()
        elapsed = time_formatter(time.time() - start_time)

        print(f"Multimodal SER training complete in {elapsed}.")
        print(f"Best checkpoint: {self.checkpoint_path}")
        print(f"History saved to {self.history_path}")

        return self.history

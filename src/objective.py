# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Version-specific training objectives behind one trainer interface.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping

import torch

from torch import nn

from src.modules_v2 import MultimodalSERObjective


@dataclass
class ObjectiveOutput:
    loss: torch.Tensor
    logits: torch.Tensor
    components: dict[str, torch.Tensor]


class V1Objective(nn.Module):
    required_fields = {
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

    def __init__(self, class_weights: torch.Tensor | None) -> None:
        super().__init__()

        self.criterion = nn.CrossEntropyLoss(weight=class_weights)

    def forward(self, model: nn.Module, batch: Mapping[str, Any]) -> ObjectiveOutput:
        logits = model(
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
        loss = self.criterion(logits, batch["label"])

        return ObjectiveOutput(loss=loss, logits=logits, components={})


class V2Objective(nn.Module):
    required_fields = {
        "wavlm_hidden_states",
        "wavlm_mask",
        "bert_tokens",
        "bert_mask",
        "label",
    }

    def __init__(
        self,
        config: Mapping[str, Any],
        class_weights: torch.Tensor | None,
    ) -> None:
        super().__init__()

        self.loss_function = MultimodalSERObjective(
            label_smoothing=float(config["label_smoothing"]),
            contrastive_weight=float(config["contrastive_weight"]),
            auxiliary_weight=float(config["auxiliary_weight"]),
            fused_auxiliary_weight=float(config["fused_auxiliary_weight"]),
            contrastive_temperature=float(config["contrastive_temperature"]),
            class_weights=class_weights,
        )

    def forward(self, model: nn.Module, batch: Mapping[str, Any]) -> ObjectiveOutput:
        output = model(
            batch["wavlm_hidden_states"],
            batch["wavlm_mask"],
            batch["bert_tokens"],
            batch["bert_mask"],
        )
        losses = self.loss_function(output, batch["label"])
        components = {
            "classification": losses.classification,
            "supervised_contrastive": losses.supervised_contrastive,
            "audio_auxiliary": losses.audio_auxiliary,
            "text_auxiliary": losses.text_auxiliary,
            "fused_auxiliary": losses.fused_auxiliary,
        }

        return ObjectiveOutput(
            loss=losses.loss,
            logits=output.logits,
            components=components,
        )


def build_objective(
    config: Mapping[str, Any],
    class_weights: torch.Tensor | None,
) -> nn.Module:
    if config["model_version"] == "v1":
        return V1Objective(class_weights)

    if config["model_version"] == "v2":
        return V2Objective(config, class_weights)

    raise ValueError(f"Unknown model_version: {config['model_version']!r}")

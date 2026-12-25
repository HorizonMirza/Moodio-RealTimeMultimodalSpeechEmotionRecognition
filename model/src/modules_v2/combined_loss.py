# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Composite classification and representation objective for the v2 model.
"""

from __future__ import annotations

import torch

from torch import nn
from torch.nn import functional as F

from src.modules_v2.output_schema import SERLossOutput, SERModelOutput


class SupervisedContrastiveLoss(nn.Module):
    """
    Supervised contrastive loss for one embedding view per utterance.
    """

    def __init__(self, temperature: float = 0.07) -> None:
        super().__init__()

        if temperature <= 0:
            raise ValueError("temperature must be positive")

        self.temperature = float(temperature)

    def forward(
        self,
        embeddings: torch.Tensor,
        targets: torch.Tensor,
    ) -> torch.Tensor:
        if embeddings.ndim != 2:
            raise ValueError(
                "embeddings must have shape [batch, dim], "
                f"got {tuple(embeddings.shape)}"
            )
        if targets.ndim != 1 or targets.shape[0] != embeddings.shape[0]:
            raise ValueError("targets must have shape [batch]")

        batch_size = embeddings.shape[0]

        if batch_size < 2:
            return embeddings.sum() * 0.0

        normalized = F.normalize(embeddings.float(), dim=-1)
        similarity = torch.matmul(normalized, normalized.transpose(0, 1))
        similarity = similarity / self.temperature

        identity = torch.eye(batch_size, dtype=torch.bool, device=embeddings.device)
        comparison_mask = ~identity

        positive_mask = targets[:, None].eq(targets[None, :]) & comparison_mask
        positive_count = positive_mask.sum(dim=1)

        valid_anchors = positive_count > 0

        if not valid_anchors.any():
            return embeddings.sum() * 0.0

        denominator_logits = similarity.masked_fill(
            ~comparison_mask,
            torch.finfo(similarity.dtype).min,
        )

        log_probability = similarity - torch.logsumexp(
            denominator_logits,
            dim=1,
            keepdim=True,
        )

        positive_log_probability = torch.where(
            positive_mask,
            log_probability,
            torch.zeros_like(log_probability),
        ).sum(dim=1)

        mean_positive_log_probability = (
            positive_log_probability / positive_count.clamp_min(1)
        )

        return -mean_positive_log_probability[valid_anchors].mean().to(embeddings.dtype)


class MultimodalSERObjective(nn.Module):
    """
    Label-smoothed classification plus contrastive and branch supervision.

    The default objective is: L = CE(final) + 0.10 * SupCon(fused) +
    0.20 * (CE(audio) + CE(text)) + 0.05 * CE(fused).

    Auxiliary classification is computed only for modalities retained after
    modality dropout. The v2 training loader supplies class-balanced batches.
    """

    def __init__(
        self,
        *,
        label_smoothing: float = 0.1,
        contrastive_weight: float = 0.10,
        auxiliary_weight: float = 0.20,
        fused_auxiliary_weight: float = 0.05,
        contrastive_temperature: float = 0.07,
        class_weights: torch.Tensor | None = None,
    ) -> None:
        super().__init__()

        if not 0.0 <= label_smoothing < 1.0:
            raise ValueError("label_smoothing must be in [0, 1)")
        if (
            contrastive_weight < 0
            or auxiliary_weight < 0
            or fused_auxiliary_weight < 0
        ):
            raise ValueError("Loss weights cannot be negative")
        if class_weights is not None:
            if class_weights.ndim != 1:
                raise ValueError("class_weights must be one-dimensional")
            class_weights = class_weights.detach().clone().float()

        self.label_smoothing = float(label_smoothing)
        self.contrastive_weight = float(contrastive_weight)
        self.auxiliary_weight = float(auxiliary_weight)
        self.fused_auxiliary_weight = float(fused_auxiliary_weight)
        self.register_buffer("class_weights", class_weights)

        self.contrastive = SupervisedContrastiveLoss(
            temperature=contrastive_temperature
        )

    def _classification_loss(
        self,
        logits: torch.Tensor,
        targets: torch.Tensor,
        mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        if mask is not None:
            boolean_mask = mask.to(device=logits.device, dtype=torch.bool)

            if not boolean_mask.any():
                return logits.sum() * 0.0

            logits = logits[boolean_mask]
            targets = targets[boolean_mask]

        return F.cross_entropy(
            logits,
            targets,
            weight=self.class_weights,
            label_smoothing=self.label_smoothing,
        )

    def forward(
        self,
        output: SERModelOutput,
        targets: torch.Tensor,
    ) -> SERLossOutput:
        if targets.ndim != 1 or targets.shape[0] != output.logits.shape[0]:
            raise ValueError("targets must have shape [batch]")

        targets = targets.to(device=output.logits.device, dtype=torch.long)

        classification = self._classification_loss(output.logits, targets)
        supervised_contrastive = self.contrastive(
            output.fused_embedding,
            targets,
        )
        audio_auxiliary = self._classification_loss(
            output.audio_logits,
            targets,
            output.audio_present,
        )
        text_auxiliary = self._classification_loss(
            output.text_logits,
            targets,
            output.text_present,
        )
        fused_auxiliary = self._classification_loss(
            output.fused_logits,
            targets,
        )
        loss = (
            classification
            + self.contrastive_weight * supervised_contrastive
            + self.auxiliary_weight * (audio_auxiliary + text_auxiliary)
            + self.fused_auxiliary_weight * fused_auxiliary
        )

        return SERLossOutput(
            loss=loss,
            classification=classification,
            supervised_contrastive=supervised_contrastive,
            audio_auxiliary=audio_auxiliary,
            text_auxiliary=text_auxiliary,
            fused_auxiliary=fused_auxiliary,
        )

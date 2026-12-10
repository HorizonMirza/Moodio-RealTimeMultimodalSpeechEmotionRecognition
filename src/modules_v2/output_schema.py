# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Typed outputs returned by the v2 model and objective.
"""

from __future__ import annotations

from dataclasses import dataclass

import torch


@dataclass
class SERModelOutput:
    """
    All predictions and representations needed for training and inspection.
    """

    logits: torch.Tensor
    audio_logits: torch.Tensor
    text_logits: torch.Tensor
    fused_logits: torch.Tensor
    audio_embedding: torch.Tensor
    text_embedding: torch.Tensor
    fused_embedding: torch.Tensor
    gate_weights: torch.Tensor
    audio_present: torch.Tensor
    text_present: torch.Tensor
    wavlm_layer_weights: torch.Tensor
    acoustic_query_embeddings: torch.Tensor
    text_attention: torch.Tensor
    query_embeddings: torch.Tensor | None = None
    query_attention: torch.Tensor | None = None


@dataclass
class SERLossOutput:
    """
    Total objective and its independently auditable components.
    """

    loss: torch.Tensor
    classification: torch.Tensor
    supervised_contrastive: torch.Tensor
    audio_auxiliary: torch.Tensor
    text_auxiliary: torch.Tensor
    fused_auxiliary: torch.Tensor

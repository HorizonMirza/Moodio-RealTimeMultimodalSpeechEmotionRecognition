# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Multi-level WavLM acoustic encoder for the v2 SER architecture.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

import torch

from torch import nn

from src.modules_v2.common import (
    apply_sequence_mask,
    validate_sequence_and_mask,
)


@dataclass
class AcousticQueryPoolingOutput:
    """The acoustic query state and pooled utterance vector."""

    embedding: torch.Tensor
    query_embeddings: torch.Tensor


@dataclass
class AcousticEncoderOutput:
    """Intermediate and pooled representations from the acoustic branch."""

    sequence: torch.Tensor
    embedding: torch.Tensor
    layer_weights: torch.Tensor
    query_embeddings: torch.Tensor


class WavLMLayerMixer(nn.Module):
    """Learn a convex combination of cached WavLM hidden-state layers."""

    def __init__(self, num_layers: int = 4) -> None:
        super().__init__()

        if num_layers <= 0:
            raise ValueError("num_layers must be positive")

        self.num_layers = int(num_layers)
        self.layer_logits = nn.Parameter(torch.zeros(self.num_layers))

    def _stack_layers(
        self,
        hidden_states: torch.Tensor | Sequence[torch.Tensor],
    ) -> torch.Tensor:
        if isinstance(hidden_states, torch.Tensor):
            stacked = hidden_states
        else:
            layer_list = list(hidden_states)

            if not layer_list:
                raise ValueError("hidden_states cannot be empty")

            stacked = torch.stack(layer_list, dim=1)

        if stacked.ndim != 4:
            raise ValueError(
                "WavLM hidden states must have shape [batch, layers, time, dim], "
                f"got {tuple(stacked.shape)}"
            )

        if stacked.shape[1] != self.num_layers:
            raise ValueError(
                f"Expected {self.num_layers} WavLM layers, got {stacked.shape[1]}"
            )

        return stacked

    def forward(
        self,
        hidden_states: torch.Tensor | Sequence[torch.Tensor],
    ) -> tuple[torch.Tensor, torch.Tensor]:
        stacked = self._stack_layers(hidden_states)

        weights = torch.softmax(self.layer_logits, dim=0)
        mixed = torch.einsum("l,bltd->btd", weights, stacked)

        return mixed, weights


class AcousticQueryPooling(nn.Module):
    """Retrieve emotion-bearing WavLM evidence with learned query slots."""

    def __init__(
        self,
        embed_dim: int,
        num_heads: int = 4,
        ffn_expansion: int = 2,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()

        if num_heads <= 0 or embed_dim % num_heads != 0:
            raise ValueError("num_heads must be positive and divide embed_dim")
        if ffn_expansion <= 0:
            raise ValueError("ffn_expansion must be positive")

        self.query = nn.Parameter(torch.empty(1, 1, embed_dim))
        nn.init.trunc_normal_(self.query, std=0.02)

        self.cross_attention = nn.MultiheadAttention(
            embed_dim,
            num_heads,
            dropout=dropout,
            batch_first=True,
        )
        self.attention_dropout = nn.Dropout(dropout)
        self.attention_norm = nn.LayerNorm(embed_dim)

        hidden_dim = embed_dim * int(ffn_expansion)
        self.ffn = nn.Sequential(
            nn.Linear(embed_dim, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, embed_dim),
            nn.Dropout(dropout),
        )
        self.ffn_norm = nn.LayerNorm(embed_dim)
        self.output = nn.Sequential(
            nn.Linear(embed_dim, embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )

    def forward(
        self,
        sequence: torch.Tensor,
        mask: torch.Tensor,
    ) -> AcousticQueryPoolingOutput:
        query = self.query.expand(sequence.shape[0], -1, -1)

        # transformer like query attention
        update, _ = self.cross_attention(
            query=query,
            key=sequence,
            value=sequence,
            key_padding_mask=~mask,
            need_weights=False,
        )
        query = self.attention_norm(query + self.attention_dropout(update))
        query = self.ffn_norm(query + self.ffn(query))
        embedding = query[:, 0, :]

        return AcousticQueryPoolingOutput(
            embedding=self.output(embedding),
            query_embeddings=query,
        )


class MultiLevelAcousticEncoder(nn.Module):
    """Mix selected WavLM layers and retrieve evidence with acoustic queries."""

    def __init__(
        self,
        input_dim: int = 768,
        embed_dim: int = 128,
        num_wavlm_layers: int = 4,
        num_query_heads: int = 4,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()

        if input_dim <= 0 or embed_dim <= 0:
            raise ValueError("input_dim and embed_dim must be positive")

        self.layer_mixer = WavLMLayerMixer(num_layers=num_wavlm_layers)
        self.input_projection = nn.Sequential(
            nn.LayerNorm(input_dim),
            nn.Linear(input_dim, embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )
        self.pooling = AcousticQueryPooling(
            embed_dim=embed_dim,
            num_heads=num_query_heads,
            dropout=dropout,
        )

    def forward(
        self,
        hidden_states: torch.Tensor | Sequence[torch.Tensor],
        mask: torch.Tensor,
    ) -> AcousticEncoderOutput:
        mixed, layer_weights = self.layer_mixer(hidden_states)

        boolean_mask = validate_sequence_and_mask(mixed, mask, name="wavlm")
        sequence = apply_sequence_mask(self.input_projection(mixed), boolean_mask)

        pooled = self.pooling(sequence, boolean_mask)

        return AcousticEncoderOutput(
            sequence=sequence,
            embedding=pooled.embedding,
            layer_weights=layer_weights,
            query_embeddings=pooled.query_embeddings,
        )

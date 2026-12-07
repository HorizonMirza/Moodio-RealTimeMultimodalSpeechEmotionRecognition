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
    masked_softmax,
    validate_sequence_and_mask,
)


@dataclass
class AcousticEncoderOutput:
    """
    Intermediate and pooled representations produced by the acoustic branch.
    """

    sequence: torch.Tensor
    embedding: torch.Tensor
    layer_weights: torch.Tensor
    pooling_attention: torch.Tensor


class WavLMLayerMixer(nn.Module):
    """
    Learn a convex combination of cached WavLM hidden-state layers.
    """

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


class MultiScaleTemporalBlock(nn.Module):
    """
    Residual depthwise temporal convolutions at several receptive fields.
    """

    def __init__(
        self,
        embed_dim: int,
        kernel_sizes: Sequence[int] = (3, 7, 15),
        expansion_factor: int = 2,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()

        kernels = tuple(int(kernel) for kernel in kernel_sizes)

        if not kernels:
            raise ValueError("kernel_sizes cannot be empty")
        if any(kernel <= 0 or kernel % 2 == 0 for kernel in kernels):
            raise ValueError("kernel_sizes must contain positive odd integers")
        if expansion_factor <= 0:
            raise ValueError("expansion_factor must be positive")

        self.pre_norm = nn.LayerNorm(embed_dim)
        self.depthwise_branches = nn.ModuleList(
            [
                nn.Conv1d(
                    embed_dim,
                    embed_dim,
                    kernel_size=kernel,
                    padding=kernel // 2,
                    groups=embed_dim,
                    bias=False,
                )
                for kernel in kernels
            ]
        )
        self.branch_fusion = nn.Conv1d(
            embed_dim * len(kernels),
            embed_dim,
            kernel_size=1,
        )
        self.temporal_dropout = nn.Dropout(dropout)

        hidden_dim = embed_dim * int(expansion_factor)

        self.ffn_norm = nn.LayerNorm(embed_dim)
        self.ffn = nn.Sequential(
            nn.Linear(embed_dim, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, embed_dim),
            nn.Dropout(dropout),
        )

    def forward(self, sequence: torch.Tensor, mask: torch.Tensor) -> torch.Tensor:
        residual = sequence

        normalized = apply_sequence_mask(self.pre_norm(sequence), mask)
        channels_first = normalized.transpose(1, 2)

        branches = [branch(channels_first) for branch in self.depthwise_branches]
        temporal = self.branch_fusion(torch.cat(branches, dim=1)).transpose(1, 2)
        temporal = self.temporal_dropout(torch.nn.functional.gelu(temporal))

        sequence = apply_sequence_mask(
            residual + temporal,
            mask,
        )
        sequence = apply_sequence_mask(
            sequence + self.ffn(self.ffn_norm(sequence)),
            mask,
        )

        return sequence


class AttentiveStatisticsPooling(nn.Module):
    """
    Pool a sequence with learned weighted mean and standard deviation.
    """

    def __init__(
        self,
        embed_dim: int,
        attention_hidden_dim: int | None = None,
        dropout: float = 0.2,
        variance_epsilon: float = 1e-5,
    ) -> None:
        super().__init__()
        hidden_dim = int(attention_hidden_dim or embed_dim)

        if variance_epsilon <= 0:
            raise ValueError("variance_epsilon must be positive")

        self.variance_epsilon = float(variance_epsilon)
        self.attention = nn.Sequential(
            nn.Linear(embed_dim, hidden_dim),
            nn.Tanh(),
            nn.Linear(hidden_dim, 1),
        )
        self.projection = nn.Sequential(
            nn.LayerNorm(2 * embed_dim),
            nn.Linear(2 * embed_dim, embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )

    def forward(
        self,
        sequence: torch.Tensor,
        mask: torch.Tensor,
    ) -> tuple[torch.Tensor, torch.Tensor]:
        logits = self.attention(sequence).squeeze(-1)
        weights = masked_softmax(logits, mask, dim=1)

        mean = torch.sum(sequence * weights.unsqueeze(-1), dim=1)
        second_moment = torch.sum(sequence.square() * weights.unsqueeze(-1), dim=1)

        variance = (second_moment - mean.square()).clamp_min(self.variance_epsilon)
        standard_deviation = torch.sqrt(variance)

        embedding = self.projection(torch.cat((mean, standard_deviation), dim=-1))

        return embedding, weights


class MultiLevelAcousticEncoder(nn.Module):
    """
    Mix selected WavLM layers, model temporal cues, and pool an utterance.
    """

    def __init__(
        self,
        input_dim: int = 768,
        embed_dim: int = 128,
        num_wavlm_layers: int = 4,
        num_temporal_blocks: int = 2,
        kernel_sizes: Sequence[int] = (3, 7, 15),
        expansion_factor: int = 2,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()

        if input_dim <= 0 or embed_dim <= 0:
            raise ValueError("input_dim and embed_dim must be positive")
        if num_temporal_blocks <= 0:
            raise ValueError("num_temporal_blocks must be positive")

        self.layer_mixer = WavLMLayerMixer(num_layers=num_wavlm_layers)
        self.input_projection = nn.Sequential(
            nn.LayerNorm(input_dim),
            nn.Linear(input_dim, embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )
        self.temporal_blocks = nn.ModuleList(
            [
                MultiScaleTemporalBlock(
                    embed_dim=embed_dim,
                    kernel_sizes=kernel_sizes,
                    expansion_factor=expansion_factor,
                    dropout=dropout,
                )
                for _ in range(num_temporal_blocks)
            ]
        )
        self.pooling = AttentiveStatisticsPooling(
            embed_dim=embed_dim,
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

        for block in self.temporal_blocks:
            sequence = block(sequence, boolean_mask)

        embedding, pooling_attention = self.pooling(sequence, boolean_mask)

        return AcousticEncoderOutput(
            sequence=sequence,
            embedding=embedding,
            layer_weights=layer_weights,
            pooling_attention=pooling_attention,
        )

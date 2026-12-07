# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Token-level text encoder for frozen contextual DistilBERT features.
"""

from __future__ import annotations

from dataclasses import dataclass

import torch

from torch import nn

from src.modules_v2.common import (
    apply_sequence_mask,
    masked_softmax,
    validate_sequence_and_mask,
)


@dataclass
class TextEncoderOutput:
    """
    Projected text sequence and its learned utterance representation.
    """

    sequence: torch.Tensor
    embedding: torch.Tensor
    attention: torch.Tensor


class GatedTokenAttention(nn.Module):
    """
    Learn token importance with multiplicative tanh/sigmoid gating.
    """

    def __init__(self, embed_dim: int, hidden_dim: int | None = None) -> None:
        super().__init__()
        attention_dim = int(hidden_dim or embed_dim)

        self.content = nn.Linear(embed_dim, attention_dim)
        self.gate = nn.Linear(embed_dim, attention_dim)
        self.score = nn.Linear(attention_dim, 1, bias=False)

    def forward(
        self,
        sequence: torch.Tensor,
        mask: torch.Tensor,
    ) -> tuple[torch.Tensor, torch.Tensor]:
        gated = torch.tanh(self.content(sequence)) * torch.sigmoid(self.gate(sequence))
        logits = self.score(gated).squeeze(-1)

        weights = masked_softmax(logits, mask, dim=1)
        embedding = torch.sum(sequence * weights.unsqueeze(-1), dim=1)

        return embedding, weights


class TokenAttentiveTextEncoder(nn.Module):
    """
    Project all contextual tokens and pool them instead of using only CLS.
    """

    def __init__(
        self,
        input_dim: int = 768,
        embed_dim: int = 128,
        attention_hidden_dim: int | None = None,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()

        self.projection = nn.Sequential(
            nn.LayerNorm(input_dim),
            nn.Linear(input_dim, embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )
        self.pooling = GatedTokenAttention(
            embed_dim=embed_dim,
            hidden_dim=attention_hidden_dim,
        )
        self.output = nn.Sequential(
            nn.Linear(embed_dim, embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )

    def forward(
        self,
        token_embeddings: torch.Tensor,
        mask: torch.Tensor,
    ) -> TextEncoderOutput:
        boolean_mask = validate_sequence_and_mask(
            token_embeddings,
            mask,
            name="bert",
        )
        sequence = apply_sequence_mask(self.projection(token_embeddings), boolean_mask)

        embedding, attention = self.pooling(sequence, boolean_mask)
        embedding = self.output(embedding)

        return TextEncoderOutput(
            sequence=sequence,
            embedding=embedding,
            attention=attention,
        )

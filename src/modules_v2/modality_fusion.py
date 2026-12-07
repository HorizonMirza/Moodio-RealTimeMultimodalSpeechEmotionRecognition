# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Auditable audio-text fusion modules for the v2 SER model.
"""

from __future__ import annotations

from dataclasses import dataclass

import torch

from torch import nn

from src.modules_v2.common import masked_softmax


@dataclass
class FusionOutput:
    """
    Fixed-width fused embedding and optional learned-query states.
    """

    embedding: torch.Tensor
    query_embeddings: torch.Tensor | None = None
    query_attention: torch.Tensor | None = None


class InteractionFusion(nn.Module):
    """
    Fuse pooled modalities through values, agreement, and disagreement.
    """

    def __init__(self, embed_dim: int = 128, dropout: float = 0.2) -> None:
        super().__init__()

        self.fusion = nn.Sequential(
            nn.LayerNorm(4 * embed_dim),
            nn.Linear(4 * embed_dim, 2 * embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(2 * embed_dim, embed_dim),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )

    def forward(
        self,
        audio_embedding: torch.Tensor,
        text_embedding: torch.Tensor,
    ) -> FusionOutput:
        if audio_embedding.shape != text_embedding.shape:
            raise ValueError(
                "Audio and text embeddings must have identical shapes, got "
                f"{tuple(audio_embedding.shape)} and {tuple(text_embedding.shape)}"
            )

        interaction = torch.cat(
            (
                audio_embedding,
                text_embedding,
                audio_embedding * text_embedding,
                torch.abs(audio_embedding - text_embedding),
            ),
            dim=-1,
        )
        return FusionOutput(embedding=self.fusion(interaction))


class EmotionQueryFusion(nn.Module):
    """
    Use learned query slots to gather text-conditioned acoustic evidence.
    """

    def __init__(
        self,
        embed_dim: int = 128,
        num_queries: int = 8,
        num_heads: int = 4,
        ffn_expansion: int = 2,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()

        if num_queries <= 0:
            raise ValueError("num_queries must be positive")
        if embed_dim % num_heads != 0:
            raise ValueError("embed_dim must be divisible by num_heads")

        self.embed_dim = int(embed_dim)
        self.num_queries = int(num_queries)
        self.queries = nn.Parameter(torch.empty(1, self.num_queries, self.embed_dim))
        nn.init.trunc_normal_(self.queries, std=0.02)

        self.text_attention = nn.MultiheadAttention(
            embed_dim,
            num_heads,
            dropout=dropout,
            batch_first=True,
        )
        self.text_norm = nn.LayerNorm(embed_dim)
        self.audio_attention = nn.MultiheadAttention(
            embed_dim,
            num_heads,
            dropout=dropout,
            batch_first=True,
        )
        self.audio_norm = nn.LayerNorm(embed_dim)

        hidden_dim = embed_dim * int(ffn_expansion)

        self.ffn = nn.Sequential(
            nn.Linear(embed_dim, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, embed_dim),
            nn.Dropout(dropout),
        )
        self.ffn_norm = nn.LayerNorm(embed_dim)
        self.query_score = nn.Linear(embed_dim, 1)
        self.output = nn.Sequential(
            nn.Linear(embed_dim, embed_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.LayerNorm(embed_dim),
        )

    def forward(
        self,
        audio_sequence: torch.Tensor,
        audio_mask: torch.Tensor,
        text_sequence: torch.Tensor,
        text_mask: torch.Tensor,
        audio_present: torch.Tensor,
        text_present: torch.Tensor,
    ) -> FusionOutput:
        batch_size = audio_sequence.shape[0]
        queries = self.queries.expand(batch_size, -1, -1)

        text_update, _ = self.text_attention(
            query=queries,
            key=text_sequence,
            value=text_sequence,
            key_padding_mask=~text_mask,
            need_weights=False,
        )
        text_update = text_update * text_present[:, None, None].to(text_update.dtype)
        queries = self.text_norm(queries + text_update)

        audio_update, _ = self.audio_attention(
            query=queries,
            key=audio_sequence,
            value=audio_sequence,
            key_padding_mask=~audio_mask,
            need_weights=False,
        )
        audio_update = audio_update * audio_present[:, None, None].to(
            audio_update.dtype
        )
        queries = self.audio_norm(queries + audio_update)
        queries = self.ffn_norm(queries + self.ffn(queries))

        query_logits = self.query_score(queries).squeeze(-1)
        query_mask = torch.ones_like(query_logits, dtype=torch.bool)
        query_attention = masked_softmax(query_logits, query_mask, dim=1)
        embedding = torch.sum(queries * query_attention.unsqueeze(-1), dim=1)

        return FusionOutput(
            embedding=self.output(embedding),
            query_embeddings=queries,
            query_attention=query_attention,
        )


class ReliabilityGate(nn.Module):
    """
    Predict per-utterance weights for audio, text, and fused classifiers.
    """

    def __init__(
        self,
        embed_dim: int = 128,
        hidden_dim: int | None = None,
        dropout: float = 0.2,
    ) -> None:
        super().__init__()

        gate_hidden_dim = int(hidden_dim or embed_dim)
        self.network = nn.Sequential(
            nn.LayerNorm(3 * embed_dim + 2),
            nn.Linear(3 * embed_dim + 2, gate_hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(gate_hidden_dim, 3),
        )

    def forward(
        self,
        audio_embedding: torch.Tensor,
        text_embedding: torch.Tensor,
        fused_embedding: torch.Tensor,
        audio_present: torch.Tensor,
        text_present: torch.Tensor,
    ) -> torch.Tensor:
        presence = torch.stack((audio_present, text_present), dim=-1)
        features = torch.cat(
            (
                audio_embedding,
                text_embedding,
                fused_embedding,
                presence.to(audio_embedding.dtype),
            ),
            dim=-1,
        )

        logits = self.network(features)

        fused_present = audio_present | text_present
        branch_mask = torch.stack(
            (audio_present, text_present, fused_present),
            dim=-1,
        )

        return masked_softmax(logits, branch_mask, dim=-1)


class ModalityDropout(nn.Module):
    """
    Randomly hide complete modalities while ensuring one always remains.
    """

    def __init__(
        self,
        audio_probability: float = 0.0,
        text_probability: float = 0.0,
    ) -> None:
        super().__init__()

        for name, probability in (
            ("audio_probability", audio_probability),
            ("text_probability", text_probability),
        ):
            if not 0.0 <= probability < 1.0:
                raise ValueError(f"{name} must be in [0, 1)")

        self.audio_probability = float(audio_probability)
        self.text_probability = float(text_probability)

    def forward(
        self,
        audio_present: torch.Tensor,
        text_present: torch.Tensor,
    ) -> tuple[torch.Tensor, torch.Tensor]:
        if not self.training:
            return audio_present, text_present

        drop_audio = (
            torch.rand(audio_present.shape, device=audio_present.device)
            < self.audio_probability
        ) & audio_present
        drop_text = (
            torch.rand(text_present.shape, device=text_present.device)
            < self.text_probability
        ) & text_present

        effective_audio = audio_present & ~drop_audio
        effective_text = text_present & ~drop_text

        empty = ~effective_audio & ~effective_text

        if empty.any():
            keep_audio = (
                torch.rand(audio_present.shape, device=audio_present.device) < 0.5
            ) & audio_present

            effective_audio = effective_audio | (empty & keep_audio)
            effective_text = effective_text | (empty & ~keep_audio & text_present)

            still_empty = ~effective_audio & ~effective_text

            effective_audio = effective_audio | (still_empty & audio_present)
            effective_text = effective_text | (still_empty & text_present)

        return effective_audio, effective_text

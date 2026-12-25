# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Reliability-aware multimodal SER architecture, isolated from training code.
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import Literal

import torch

from torch import nn

from src.modules_v2.acoustic_encoder import MultiLevelAcousticEncoder
from src.modules_v2.modality_fusion import (
    EmotionQueryFusion,
    ConcatenationFusion,
    ModalityDropout,
    ReliabilityGate,
)
from src.modules_v2.output_schema import SERModelOutput
from src.modules_v2.text_encoder import GatedTextEncoder


class ClassifierHead(nn.Module):
    def __init__(self, embed_dim: int, num_classes: int, dropout: float) -> None:
        super().__init__()
        self.network = nn.Sequential(
            nn.LayerNorm(embed_dim),
            nn.Dropout(dropout),
            nn.Linear(embed_dim, num_classes),
        )

    def forward(self, embedding: torch.Tensor) -> torch.Tensor:
        return self.network(embedding)


class MultimodalSERModel(nn.Module):
    def __init__(
        self,
        num_classes: int,
        *,
        wavlm_dim: int = 768,
        bert_dim: int = 768,
        embed_dim: int = 128,
        num_wavlm_layers: int = 4,
        num_acoustic_query_heads: int = 4,
        fusion_mode: Literal["interaction", "query"] = "interaction",
        num_queries: int = 8,
        num_attention_heads: int = 4,
        dropout: float = 0.2,
        audio_modality_dropout: float = 0.0,
        text_modality_dropout: float = 0.0,
    ) -> None:
        super().__init__()

        if num_classes <= 1:
            raise ValueError("num_classes must be greater than one")

        self.num_classes = int(num_classes)
        self.embed_dim = int(embed_dim)

        self.acoustic_encoder = MultiLevelAcousticEncoder(
            input_dim=wavlm_dim,
            embed_dim=embed_dim,
            num_wavlm_layers=num_wavlm_layers,
            num_query_heads=num_acoustic_query_heads,
            dropout=dropout,
        )
        self.text_encoder = GatedTextEncoder(
            input_dim=bert_dim,
            embed_dim=embed_dim,
            dropout=dropout,
        )

        # TODO: audit this later
        self.fusion_mode = fusion_mode

        if fusion_mode not in {"interaction", "query"}:
            raise ValueError("fusion_mode must be 'interaction' or 'query'")

        if fusion_mode == "interaction":
            self.fusion = ConcatenationFusion(embed_dim=embed_dim, dropout=dropout)
        else:
            self.fusion = EmotionQueryFusion(
                embed_dim=embed_dim,
                num_queries=num_queries,
                num_heads=num_attention_heads,
                dropout=dropout,
            )

        self.modality_dropout = ModalityDropout(
            audio_probability=audio_modality_dropout,
            text_probability=text_modality_dropout,
        )
        self.reliability_gate = ReliabilityGate(
            embed_dim=embed_dim,
            dropout=dropout,
        )
        self.audio_classifier = ClassifierHead(embed_dim, num_classes, dropout)
        self.text_classifier = ClassifierHead(embed_dim, num_classes, dropout)
        self.fused_classifier = ClassifierHead(embed_dim, num_classes, dropout)

    @staticmethod
    def _presence_or_default(
        value: torch.Tensor | None,
        *,
        batch_size: int,
        device: torch.device,
        name: str,
    ) -> torch.Tensor:
        if value is None:
            return torch.ones(batch_size, dtype=torch.bool, device=device)
        if value.ndim != 1 or value.shape[0] != batch_size:
            raise ValueError(f"{name} must have shape [batch]")
        return value.to(device=device, dtype=torch.bool)

    @staticmethod
    def _zero_missing(
        embedding: torch.Tensor,
        present: torch.Tensor,
    ) -> torch.Tensor:
        return torch.where(
            present.unsqueeze(-1),
            embedding,
            torch.zeros_like(embedding),
        )

    def forward(
        self,
        wavlm_hidden_states: torch.Tensor | Sequence[torch.Tensor],
        wavlm_mask: torch.Tensor,
        bert_tokens: torch.Tensor,
        bert_mask: torch.Tensor,
        *,
        audio_present: torch.Tensor | None = None,
        text_present: torch.Tensor | None = None,
    ) -> SERModelOutput:
        acoustic = self.acoustic_encoder(wavlm_hidden_states, wavlm_mask)
        text = self.text_encoder(bert_tokens, bert_mask)
        batch_size = acoustic.embedding.shape[0]
        device = acoustic.embedding.device

        if text.embedding.shape[0] != batch_size:
            raise ValueError("Audio and text batch sizes must match")

        audio_present = self._presence_or_default(
            audio_present,
            batch_size=batch_size,
            device=device,
            name="audio_present",
        )
        text_present = self._presence_or_default(
            text_present,
            batch_size=batch_size,
            device=device,
            name="text_present",
        )

        if (~audio_present & ~text_present).any():
            raise ValueError("Every sample must contain at least one modality")

        audio_present, text_present = self.modality_dropout(
            audio_present,
            text_present,
        )
        audio_embedding = self._zero_missing(
            acoustic.embedding,
            audio_present,
        )
        text_embedding = self._zero_missing(
            text.embedding,
            text_present,
        )

        if self.fusion_mode == "interaction":
            fused = self.fusion(audio_embedding, text_embedding)
        else:
            fused = self.fusion(
                acoustic.sequence,
                wavlm_mask.to(device=device, dtype=torch.bool),
                text.sequence,
                bert_mask.to(device=device, dtype=torch.bool),
                audio_present,
                text_present,
            )

        audio_logits = self.audio_classifier(audio_embedding)
        text_logits = self.text_classifier(text_embedding)
        fused_logits = self.fused_classifier(fused.embedding)
        gate_weights = self.reliability_gate(
            audio_embedding,
            text_embedding,
            fused.embedding,
            audio_present,
            text_present,
        )

        branch_logits = torch.stack(
            (audio_logits, text_logits, fused_logits),
            dim=1,
        )
        logits = torch.sum(branch_logits * gate_weights.unsqueeze(-1), dim=1)

        return SERModelOutput(
            logits=logits,
            audio_logits=audio_logits,
            text_logits=text_logits,
            fused_logits=fused_logits,
            audio_embedding=audio_embedding,
            text_embedding=text_embedding,
            fused_embedding=fused.embedding,
            gate_weights=gate_weights,
            audio_present=audio_present,
            text_present=text_present,
            wavlm_layer_weights=acoustic.layer_weights,
            acoustic_query_embeddings=acoustic.query_embeddings,
            text_attention=text.attention,
            query_embeddings=fused.query_embeddings,
            query_attention=fused.query_attention,
        )

    def replace_classifiers(self, num_classes: int) -> None:
        """
        Replace all branch classifiers while preserving learned encoders/fusion.
        """
        if num_classes <= 1:
            raise ValueError("num_classes must be greater than one")

        device = next(self.parameters()).device
        dtype = next(self.parameters()).dtype

        dropout = float(self.audio_classifier.network[1].p)

        self.audio_classifier = ClassifierHead(
            self.embed_dim,
            num_classes,
            dropout,
        ).to(device=device, dtype=dtype)

        self.text_classifier = ClassifierHead(
            self.embed_dim,
            num_classes,
            dropout,
        ).to(device=device, dtype=dtype)

        self.fused_classifier = ClassifierHead(
            self.embed_dim,
            num_classes,
            dropout,
        ).to(device=device, dtype=dtype)

        self.num_classes = int(num_classes)

    def architecture_metadata(self) -> dict[str, object]:
        """
        Return stable architectural facts without depending on a config object.
        """
        return {
            "architecture": type(self).__name__,
            "num_classes": self.num_classes,
            "embed_dim": self.embed_dim,
            "fusion_mode": self.fusion_mode,
            "num_wavlm_layers": self.acoustic_encoder.layer_mixer.num_layers,
            "num_acoustic_query_heads": (
                self.acoustic_encoder.pooling.cross_attention.num_heads
            ),
            "audio_modality_dropout": (self.modality_dropout.audio_probability),
            "text_modality_dropout": self.modality_dropout.text_probability,
        }

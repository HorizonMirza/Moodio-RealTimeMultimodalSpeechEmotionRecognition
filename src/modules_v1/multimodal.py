# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Mask-aware multimodal SER architecture for the corrected baseline.
"""

from __future__ import annotations

from typing import Any, Mapping

import torch
from torch import nn

from src.modules_v1.co_attention import MultiLevelCoAttention
from src.modules_v1.mel_encoder import MelSpectrogramEncoder
from src.modules_v1.multiscale_cnn import MultiScaleCNN


def _masked_mean(sequence: torch.Tensor, mask: torch.Tensor) -> torch.Tensor:
    weights = mask.unsqueeze(-1).to(sequence.dtype)
    return (sequence * weights).sum(dim=1) / weights.sum(dim=1).clamp_min(1.0)


class MultimodalSERModel(nn.Module):
    def __init__(
        self,
        num_classes: int,
        config: Mapping[str, Any],
        stat_dim: int = 738,
        dropout: float = 0.2,
        modalities: Mapping[str, bool] | None = None,
        bert_branches: Mapping[str, bool] | None = None,
        text_branch_dropout: float | None = None,
    ) -> None:
        super().__init__()

        self.num_classes = int(num_classes)
        self.stat_dim = int(stat_dim)
        self.dropout = float(dropout)

        self.modalities = dict(modalities or config["model_modalities"])
        self.bert_branches = dict(bert_branches or config["bert_branches"])
        self.text_branch_dropout = float(
            config["text_branch_dropout"]
            if text_branch_dropout is None
            else text_branch_dropout
        )
        self.n_mels = int(config["n_mels"])
        self.wavlm_dim = int(config["wavlm_dim"])
        self.bert_dim = int(config["bert_dim"])
        self.mfcc_dim = 3 * int(config["n_mfcc"]) + 3
        branch_dimensions: list[int] = []

        # Joint learned and handcrafted acoustic sequence branch.
        if self.modalities["wavlm"] and self.modalities["mfcc"]:
            self.co_attention = MultiLevelCoAttention(
                wavlm_dim=self.wavlm_dim,
                mfcc_dim=self.mfcc_dim,
                num_heads=4,
                dropout=0.1,
            )
            branch_dimensions.append(256)
        # wavlm modalities only
        elif self.modalities["wavlm"]:
            self.wavlm_only = nn.Sequential(
                nn.Linear(self.wavlm_dim, 256),
                nn.GELU(),
                nn.LayerNorm(256),
            )
            branch_dimensions.append(256)
        # MFCC-centered acoustic sequence only.
        elif self.modalities["mfcc"]:
            self.mfcc_only = nn.Sequential(
                nn.LayerNorm(self.mfcc_dim),
                nn.Linear(self.mfcc_dim, 256),
                nn.GELU(),
                nn.LayerNorm(256),
            )
            branch_dimensions.append(256)

        # text (BERT) modalities
        if self.modalities["text"]:
            if sum(self.bert_branches.values()) != 1:
                raise ValueError(
                    "Exactly one BERT branch must be enabled: local_cnn or global_cls"
                )
            if self.bert_branches["local_cnn"]:
                self.bert_local_cnn = MultiScaleCNN(
                    input_dim=self.bert_dim,
                    num_filters=128,
                    kernel_sizes=[2, 3, 5],
                    dropout=self.text_branch_dropout,
                )
            if self.bert_branches["global_cls"]:
                self.bert_global_adapter = nn.Sequential(
                    nn.LayerNorm(self.bert_dim),
                    nn.Linear(self.bert_dim, 256),
                    nn.GELU(),
                    nn.LayerNorm(256),
                    nn.Dropout(self.text_branch_dropout),
                )
            branch_dimensions.append(256)

        # statistical modalities
        if self.modalities["stat"]:
            self.stat_proj = nn.Sequential(
                nn.LayerNorm(stat_dim),
                nn.Linear(stat_dim, 128),
                nn.GELU(),
                nn.Dropout(0.2),
            )
            branch_dimensions.append(128)

        # mel-spectogram modalities
        if self.modalities["mel"]:
            self.mel_encoder = MelSpectrogramEncoder(
                n_mels=self.n_mels,
                output_dim=128,
            )
            branch_dimensions.append(128)

        fusion_dim = sum(branch_dimensions)

        if fusion_dim == 0:
            raise ValueError("At least one modality branch must be enabled")

        self.fusion_dim = fusion_dim

        # final classifier head
        self.classifier = nn.Sequential(
            nn.LayerNorm(fusion_dim),
            nn.Linear(fusion_dim, 256),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(256, num_classes),
        )

    def architecture_metadata(self) -> dict[str, Any]:
        return {
            "architecture": type(self).__name__,
            "num_classes": self.num_classes,
            "stat_dim": self.stat_dim,
            "dropout": self.dropout,
            "modalities": self.modalities,
            "bert_branches": self.bert_branches,
            "text_branch_dropout": self.text_branch_dropout,
            "text_fusion": "exclusive_branch",
            "n_mels": self.n_mels,
            "wavlm_dim": self.wavlm_dim,
            "bert_dim": self.bert_dim,
            "mfcc_dim": self.mfcc_dim,
            "fusion_dim": self.fusion_dim,
        }

    def replace_output_layer(self, num_classes: int) -> None:
        """
        Preserve the transferable head and replace only its final layer.
        """
        previous = self.classifier[-1]

        if not isinstance(previous, nn.Linear):
            raise TypeError("Classifier output layer is not linear")

        replacement = nn.Linear(previous.in_features, num_classes).to(
            device=previous.weight.device, dtype=previous.weight.dtype
        )
        self.classifier[-1] = replacement
        self.num_classes = int(num_classes)

    def forward(
        self,
        mel_spec: torch.Tensor,
        mfcc_seq: torch.Tensor,
        wavlm: torch.Tensor,
        bert: torch.Tensor,
        stat: torch.Tensor,
        mel_mask: torch.Tensor,
        mfcc_mask: torch.Tensor,
        wavlm_mask: torch.Tensor,
        bert_mask: torch.Tensor,
    ) -> torch.Tensor:
        branches: list[torch.Tensor] = []

        if self.modalities["wavlm"] and self.modalities["mfcc"]:
            branches.append(
                self.co_attention(
                    wavlm,
                    mfcc_seq,
                    wavlm_mask=wavlm_mask,
                    mfcc_mask=mfcc_mask,
                )
            )
        elif self.modalities["wavlm"]:
            branches.append(self.wavlm_only(_masked_mean(wavlm, wavlm_mask)))
        elif self.modalities["mfcc"]:
            branches.append(self.mfcc_only(_masked_mean(mfcc_seq, mfcc_mask)))

        if self.modalities["text"]:
            if self.bert_branches["local_cnn"]:
                branches.append(self.bert_local_cnn(bert, bert_mask))
            else:
                branches.append(self.bert_global_adapter(bert[:, 0, :]))

        if self.modalities["stat"]:
            branches.append(self.stat_proj(stat))

        if self.modalities["mel"]:
            branches.append(self.mel_encoder(mel_spec, mel_mask))

        return self.classifier(torch.cat(branches, dim=-1))

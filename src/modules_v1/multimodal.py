# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Mask-aware multimodal SER architecture for the corrected baseline.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Mapping

import torch
from torch import nn

from config.config_utils import DEFAULT_PRETRAINING_CONFIG_PATH, load_config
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


def _demo_length_mask(
    lengths: torch.Tensor,
    maximum: int,
) -> torch.Tensor:
    return torch.arange(maximum).unsqueeze(0) < lengths.unsqueeze(1)


def _print_parameter_report(model: nn.Module) -> None:
    total = sum(parameter.numel() for parameter in model.parameters())
    trainable = sum(
        parameter.numel() for parameter in model.parameters() if parameter.requires_grad
    )
    print(f"Total parameters:     {total:,}")
    print(f"Trainable parameters: {trainable:,}")
    print("Parameters by component:")
    for name, module in model.named_children():
        count = sum(parameter.numel() for parameter in module.parameters())
        print(f"  {name:<24} {count:>12,}")


def _run_forward_demo() -> None:
    torch.manual_seed(42)
    config = load_config(
        DEFAULT_PRETRAINING_CONFIG_PATH,
        stage="pretraining",
    )
    batch_size = 2
    num_classes = len(config["iemocap_label_map"])
    stat_dim = (3 * int(config["n_mfcc"]) + 3) * 6
    mfcc_dim = 3 * int(config["n_mfcc"]) + 3

    model = MultimodalSERModel(
        num_classes=num_classes,
        config=config,
        stat_dim=stat_dim,
        dropout=float(config["dropout"]),
    ).eval()

    mel_frames = int(config["mel_frames"])
    mfcc_frames = int(config["mfcc_frames"])
    wavlm_frames = int(config["wavlm_frames"])
    bert_tokens = int(config["bert_seq_len"])

    mel_spec = torch.randn(
        batch_size,
        1,
        int(config["n_mels"]),
        mel_frames,
    )
    mfcc_seq = torch.randn(batch_size, mfcc_frames, mfcc_dim)
    wavlm = torch.randn(batch_size, wavlm_frames, int(config["wavlm_dim"]))
    bert = torch.randn(batch_size, bert_tokens, int(config["bert_dim"]))
    stat = torch.randn(batch_size, stat_dim)

    mel_mask = _demo_length_mask(
        torch.tensor([mel_frames - 64, mel_frames]), mel_frames
    )
    mfcc_mask = _demo_length_mask(
        torch.tensor([mfcc_frames - 64, mfcc_frames]), mfcc_frames
    )
    wavlm_mask = _demo_length_mask(
        torch.tensor([wavlm_frames - 32, wavlm_frames]), wavlm_frames
    )
    bert_mask = _demo_length_mask(
        torch.tensor([bert_tokens - 16, bert_tokens]), bert_tokens
    )

    print("Architecture:", model.architecture_metadata())
    _print_parameter_report(model)
    print("Input shapes:")
    print(f"  mel_spec: {tuple(mel_spec.shape)}")
    print(f"  mfcc_seq: {tuple(mfcc_seq.shape)}")
    print(f"  wavlm:    {tuple(wavlm.shape)}")
    print(f"  bert:     {tuple(bert.shape)}")
    print(f"  stat:     {tuple(stat.shape)}")

    with torch.no_grad():
        logits = model(
            mel_spec,
            mfcc_seq,
            wavlm,
            bert,
            stat,
            mel_mask,
            mfcc_mask,
            wavlm_mask,
            bert_mask,
        )

    expected_shape = (batch_size, num_classes)
    if tuple(logits.shape) != expected_shape:
        raise RuntimeError(
            f"Unexpected output shape {tuple(logits.shape)}; "
            f"expected {expected_shape}"
        )
    print(f"Output logits: {tuple(logits.shape)}")
    print("Forward pass: OK")


if __name__ == "__main__":
    _run_forward_demo()

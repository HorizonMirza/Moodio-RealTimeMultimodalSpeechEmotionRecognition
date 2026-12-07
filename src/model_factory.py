# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Build and adapt the configured SER model generation.
"""

from typing import Any, Mapping

from torch import nn

from src.modules_v1 import MultimodalSERModel as V1MultimodalSERModel
from src.modules_v2 import MultimodalSERModel as V2MultimodalSERModel

V1_TRANSFER_KEYS = (
    "model_version",
    "n_mfcc",
    "wavlm_dim",
    "bert_dim",
    "model_modalities",
    "bert_branches",
    "wavlm_checkpoint",
    "wavlm_revision",
    "bert_checkpoint",
    "bert_revision",
)

V2_TRANSFER_KEYS = (
    "model_version",
    "wavlm_dim",
    "bert_dim",
    "embed_dim",
    "wavlm_layer_indices",
    "num_temporal_blocks",
    "temporal_kernel_sizes",
    "fusion_mode",
    "num_queries",
    "num_attention_heads",
    "wavlm_checkpoint",
    "wavlm_revision",
    "bert_checkpoint",
    "bert_revision",
)


def build_model(config: Mapping[str, Any], *, num_classes: int) -> nn.Module:
    version = str(config["model_version"])

    if version == "v1":
        stat_dim = (3 * int(config["n_mfcc"]) + 3) * 6
        return V1MultimodalSERModel(
            num_classes=num_classes,
            config=config,
            stat_dim=stat_dim,
            dropout=float(config["dropout"]),
        )

    if version == "v2":
        return V2MultimodalSERModel(
            num_classes=num_classes,
            wavlm_dim=int(config["wavlm_dim"]),
            bert_dim=int(config["bert_dim"]),
            embed_dim=int(config["embed_dim"]),
            num_wavlm_layers=len(config["wavlm_layer_indices"]),
            num_temporal_blocks=int(config["num_temporal_blocks"]),
            temporal_kernel_sizes=tuple(config["temporal_kernel_sizes"]),
            fusion_mode=str(config["fusion_mode"]),
            num_queries=int(config["num_queries"]),
            num_attention_heads=int(config["num_attention_heads"]),
            dropout=float(config["dropout"]),
            audio_modality_dropout=float(config["audio_modality_dropout"]),
            text_modality_dropout=float(config["text_modality_dropout"]),
        )

    raise ValueError(f"Unknown model_version: {version!r}")


def replace_classifiers(
    model: nn.Module,
    config: Mapping[str, Any],
    num_classes: int,
) -> None:
    if config["model_version"] == "v1":
        model.replace_output_layer(num_classes)
    else:
        model.replace_classifiers(num_classes)


def transfer_keys(model_version: str) -> tuple[str, ...]:
    if model_version == "v1":
        return V1_TRANSFER_KEYS

    if model_version == "v2":
        return V2_TRANSFER_KEYS

    raise ValueError(f"Unknown model_version: {model_version!r}")

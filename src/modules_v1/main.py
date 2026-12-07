# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Minimal forward-pass smoke test for modules_v1.
"""

import torch

from config.config_utils import DEFAULT_V1_PRETRAINING_CONFIG_PATH, load_config
from src.modules_v1 import MultimodalSERModel


def show_shape(name: str, value: torch.Tensor) -> None:
    print(f"{name:<16} {tuple(value.shape)}")


def main() -> None:
    torch.manual_seed(42)
    config = load_config(DEFAULT_V1_PRETRAINING_CONFIG_PATH, stage="pretraining")

    batch_size = 2
    num_classes = len(config["iemocap_label_map"])
    mfcc_dim = 3 * int(config["n_mfcc"]) + 3
    stat_dim = mfcc_dim * 6
    mel_frames = int(config["mel_frames"])
    mfcc_frames = int(config["mfcc_frames"])
    wavlm_frames = int(config["wavlm_frames"])
    bert_tokens = int(config["bert_seq_len"])

    model = MultimodalSERModel(
        num_classes=num_classes,
        config=config,
        stat_dim=stat_dim,
        dropout=float(config["dropout"]),
    ).eval()

    inputs = {
        "mel_spec": torch.rand(batch_size, 1, int(config["n_mels"]), mel_frames),
        "mfcc_seq": torch.rand(batch_size, mfcc_frames, mfcc_dim),
        "wavlm": torch.rand(batch_size, wavlm_frames, int(config["wavlm_dim"])),
        "bert": torch.rand(batch_size, bert_tokens, int(config["bert_dim"])),
        "stat": torch.rand(batch_size, stat_dim),
        "mel_mask": torch.ones(batch_size, mel_frames, dtype=torch.bool),
        "mfcc_mask": torch.ones(batch_size, mfcc_frames, dtype=torch.bool),
        "wavlm_mask": torch.ones(batch_size, wavlm_frames, dtype=torch.bool),
        "bert_mask": torch.ones(batch_size, bert_tokens, dtype=torch.bool),
    }

    total_params = sum(parameter.numel() for parameter in model.parameters())
    trainable_params = sum(
        parameter.numel() for parameter in model.parameters()
        if parameter.requires_grad
    )
    print(f"PARAMETERS\n{trainable_params:,} trainable / {total_params:,} total\n")

    print("INPUTS")
    for name, value in inputs.items():
        show_shape(name, value)

    with torch.no_grad():
        logits = model(**inputs)

    print("\nOUTPUTS")
    show_shape("logits", logits)


if __name__ == "__main__":
    main()

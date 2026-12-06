# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
PyTorch dataset and loader for cached multimodal features.
"""

from __future__ import annotations

from typing import Any, Mapping

import torch

from torch.utils.data import DataLoader, Dataset


def _length_mask(length: int, maximum: int) -> torch.Tensor:
    return torch.arange(maximum, dtype=torch.long) < int(length)


class SERDataset(Dataset):
    def __init__(self, feature_list: list[dict[str, Any]]):
        self.data = feature_list

    def __len__(self) -> int:
        return len(self.data)

    def __getitem__(self, index: int) -> dict[str, torch.Tensor]:
        item = self.data[index]

        return {
            "mel_spec": torch.tensor(item["mel_db"], dtype=torch.float32).unsqueeze(0),
            "mel_mask": _length_mask(item["mel_length"], item["mel_db"].shape[1]),
            "mfcc_seq": torch.tensor(item["mfcc_seq"].T, dtype=torch.float32),
            "mfcc_mask": _length_mask(item["mfcc_length"], item["mfcc_seq"].shape[1]),
            "wavlm": torch.tensor(item["wavlm"], dtype=torch.float32),
            "wavlm_mask": _length_mask(item["wavlm_length"], item["wavlm"].shape[0]),
            "bert": torch.tensor(item["bert"], dtype=torch.float32),
            "bert_mask": torch.tensor(item["bert_attention_mask"], dtype=torch.bool),
            "stat": torch.tensor(item["stat"], dtype=torch.float32),
            "label": torch.tensor(item["label"], dtype=torch.long),
            "utterance_id": str(item["utterance_id"]),
            "variant": str(item.get("variant", "original")),
            "group_id": str(item.get("group_id", "")),
        }


def make_feature_loader(
    features: list[dict[str, Any]],
    batch_size: int,
    config: Mapping[str, Any],
    *,
    shuffle: bool = True,
) -> DataLoader:
    generator = torch.Generator()
    generator.manual_seed(int(config["seed"]))

    return DataLoader(
        SERDataset(features),
        batch_size=batch_size,
        shuffle=shuffle,
        num_workers=int(config["num_workers"]),
        pin_memory=bool(config["pin_memory"]),
        generator=generator,
    )

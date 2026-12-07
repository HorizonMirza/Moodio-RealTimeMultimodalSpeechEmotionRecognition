# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Datasets and loaders for the versioned cached-feature contracts.
"""

from __future__ import annotations

import math

from collections import defaultdict
from typing import Any, Iterator, Mapping

import torch

from torch.utils.data import DataLoader, Dataset, Sampler


def _length_mask(length: int, maximum: int) -> torch.Tensor:
    return torch.arange(maximum, dtype=torch.long) < int(length)


class V1SERDataset(Dataset):
    def __init__(self, feature_list: list[dict[str, Any]]):
        self.data = feature_list

    def __len__(self) -> int:
        return len(self.data)

    def __getitem__(self, index: int) -> dict[str, Any]:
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


class V2SERDataset(Dataset):
    def __init__(self, feature_list: list[dict[str, Any]]):
        self.data = feature_list

    def __len__(self) -> int:
        return len(self.data)

    def __getitem__(self, index: int) -> dict[str, Any]:
        item = self.data[index]
        hidden_states = item["wavlm_hidden_states"]
        return {
            "wavlm_hidden_states": torch.tensor(hidden_states, dtype=torch.float32),
            "wavlm_mask": _length_mask(item["wavlm_length"], hidden_states.shape[1]),
            "bert_tokens": torch.tensor(item["bert_tokens"], dtype=torch.float32),
            "bert_mask": torch.tensor(item["bert_attention_mask"], dtype=torch.bool),
            "label": torch.tensor(item["label"], dtype=torch.long),
            "utterance_id": str(item["utterance_id"]),
            "variant": str(item.get("variant", "original")),
            "group_id": str(item.get("group_id", "")),
        }


class ClassBalancedBatchSampler(Sampler[list[int]]):
    """
    Sample a fixed number of classes and examples from each class per batch.
    """

    def __init__(
        self,
        labels: list[int],
        *,
        classes_per_batch: int,
        samples_per_class: int,
        seed: int,
    ) -> None:
        grouped: dict[int, list[int]] = defaultdict(list)

        for index, label in enumerate(labels):
            grouped[int(label)].append(index)

        if classes_per_batch > len(grouped):
            raise ValueError(
                f"Balanced batches request {classes_per_batch} classes, "
                f"but the dataset contains {len(grouped)}"
            )

        self.groups = grouped
        self.classes = sorted(grouped)
        self.classes_per_batch = int(classes_per_batch)
        self.samples_per_class = int(samples_per_class)
        self.batch_size = self.classes_per_batch * self.samples_per_class
        self.num_batches = math.ceil(len(labels) / self.batch_size)
        self.seed = int(seed)
        self.epoch = 0

    def __len__(self) -> int:
        return self.num_batches

    def __iter__(self) -> Iterator[list[int]]:
        generator = torch.Generator().manual_seed(self.seed + self.epoch)
        self.epoch += 1

        for _ in range(self.num_batches):
            class_order = torch.randperm(len(self.classes), generator=generator)
            selected_classes = [
                self.classes[index]
                for index in class_order[: self.classes_per_batch].tolist()
            ]

            batch: list[int] = []

            for label in selected_classes:
                candidates = self.groups[label]

                if len(candidates) >= self.samples_per_class:
                    choices = torch.randperm(len(candidates), generator=generator)[
                        : self.samples_per_class
                    ]
                else:
                    choices = torch.randint(
                        len(candidates),
                        (self.samples_per_class,),
                        generator=generator,
                    )

                batch.extend(candidates[index] for index in choices.tolist())

            yield batch


def make_feature_loader(
    features: list[dict[str, Any]],
    batch_size: int,
    config: Mapping[str, Any],
    *,
    split_role: str,
    shuffle: bool = True,
) -> DataLoader:
    dataset = (
        V1SERDataset(features)
        if config["model_version"] == "v1"
        else V2SERDataset(features)
    )

    if config["model_version"] == "v2" and split_role == "train":
        sampler = ClassBalancedBatchSampler(
            [int(item["label"]) for item in features],
            classes_per_batch=int(config["classes_per_batch"]),
            samples_per_class=int(config["samples_per_class"]),
            seed=int(config["seed"]),
        )
        return DataLoader(
            dataset,
            batch_sampler=sampler,
            num_workers=int(config["num_workers"]),
            pin_memory=bool(config["pin_memory"]),
        )

    generator = torch.Generator().manual_seed(int(config["seed"]))

    return DataLoader(
        dataset,
        batch_size=batch_size,
        shuffle=shuffle,
        num_workers=int(config["num_workers"]),
        pin_memory=bool(config["pin_memory"]),
        generator=generator,
    )

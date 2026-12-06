# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Transparent multiclass metrics used for selection and reporting.
"""

from __future__ import annotations

from typing import Iterable

import numpy as np


def confusion_matrix(
    y_true: Iterable[int],
    y_pred: Iterable[int],
    labels: Iterable[int],
) -> np.ndarray:
    y_true = list(y_true)
    y_pred = list(y_pred)

    if len(y_true) != len(y_pred):
        raise ValueError("Labels and predictions must have equal length")

    label_list = list(labels)
    index = {label: position for position, label in enumerate(label_list)}
    matrix = np.zeros((len(label_list), len(label_list)), dtype=np.int64)

    for truth, prediction in zip(y_true, y_pred):
        if truth not in index or prediction not in index:
            raise ValueError("Prediction or label falls outside the declared label set")
        matrix[index[truth], index[prediction]] += 1

    return matrix


def compute_classification_metrics(
    y_true: Iterable[int],
    y_pred: Iterable[int],
    labels: Iterable[int],
) -> dict[str, object]:
    matrix = confusion_matrix(y_true, y_pred, labels)

    support = matrix.sum(axis=1)
    predicted = matrix.sum(axis=0)
    true_positive = np.diag(matrix).astype(np.float64)

    recall = np.divide(
        true_positive,
        support,
        out=np.zeros_like(true_positive),
        where=support != 0,
    )
    precision = np.divide(
        true_positive,
        predicted,
        out=np.zeros_like(true_positive),
        where=predicted != 0,
    )
    f1 = np.divide(
        2 * precision * recall,
        precision + recall,
        out=np.zeros_like(true_positive),
        where=(precision + recall) != 0,
    )

    total = int(matrix.sum())
    accuracy = float(true_positive.sum() / total) if total else 0.0
    weighted_f1 = float(np.average(f1, weights=support)) if total else 0.0

    return {
        "accuracy": accuracy,
        "uar": float(recall.mean()),
        "macro_f1": float(f1.mean()),
        "weighted_f1": weighted_f1,
        "per_class_precision": precision.tolist(),
        "per_class_recall": recall.tolist(),
        "per_class_f1": f1.tolist(),
        "support": support.tolist(),
        "confusion_matrix": matrix.tolist(),
    }


# def group_bootstrap_confidence_intervals(
#     y_true: list[int],
#     y_pred: list[int],
#     group_ids: list[str],
#     labels: Iterable[int],
#     *,
#     iterations: int = 10000,
#     seed: int = 42,
# ) -> dict[str, list[float]]:
#     """
#     Bootstrap independent groups rather than correlated rows.
#     """
#     if not (len(y_true) == len(y_pred) == len(group_ids)):
#         raise ValueError("Labels, predictions, and group IDs must have equal length")

#     unique_groups = sorted(set(group_ids))

#     if len(unique_groups) < 2:
#         raise ValueError("At least two independent groups are required for bootstrap")

#     indices_by_group = {
#         group: [index for index, value in enumerate(group_ids) if value == group]
#         for group in unique_groups
#     }
#     rng = np.random.default_rng(seed)
#     samples = {metric: [] for metric in ("uar", "macro_f1", "weighted_f1", "accuracy")}

#     for _ in range(iterations):
#         drawn_groups = rng.choice(unique_groups, size=len(unique_groups), replace=True)
#         indices = [index for group in drawn_groups for index in indices_by_group[group]]
#         metrics = compute_classification_metrics(
#             [y_true[index] for index in indices],
#             [y_pred[index] for index in indices],
#             labels,
#         )
#         for metric in samples:
#             samples[metric].append(float(metrics[metric]))

#     return {
#         metric: [
#             float(np.quantile(values, 0.025)),
#             float(np.quantile(values, 0.975)),
#         ]
#         for metric, values in samples.items()
#     }

# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Shared validation and masked tensor operations for the v2 model.
"""

from __future__ import annotations

import torch


def validate_sequence_and_mask(
    sequence: torch.Tensor,
    mask: torch.Tensor,
    *,
    name: str,
) -> torch.Tensor:
    """
    Validate a ``[batch, time, dim]`` sequence and return a Boolean mask.
    """
    if sequence.ndim != 3:
        raise ValueError(
            f"{name} must have shape [batch, time, dim], got {tuple(sequence.shape)}"
        )
    if mask.ndim != 2:
        raise ValueError(
            f"{name}_mask must have shape [batch, time], got {tuple(mask.shape)}"
        )
    if tuple(sequence.shape[:2]) != tuple(mask.shape):
        raise ValueError(
            f"{name} and {name}_mask disagree: "
            f"{tuple(sequence.shape[:2])} != {tuple(mask.shape)}"
        )

    boolean_mask = mask.to(device=sequence.device, dtype=torch.bool)
    empty_rows = ~boolean_mask.any(dim=1)

    if empty_rows.any():
        indices = empty_rows.nonzero(as_tuple=False).flatten().tolist()
        raise ValueError(f"{name}_mask has no valid positions for batch rows {indices}")

    return boolean_mask


def masked_softmax(
    logits: torch.Tensor,
    mask: torch.Tensor,
    *,
    dim: int,
) -> torch.Tensor:
    """
    Apply softmax while assigning exactly zero probability to masked items.
    """
    boolean_mask = mask.to(device=logits.device, dtype=torch.bool)
    masked_logits = logits.masked_fill(~boolean_mask, torch.finfo(logits.dtype).min)

    probabilities = torch.softmax(masked_logits, dim=dim)
    probabilities = probabilities.masked_fill(~boolean_mask, 0.0)

    denominator = probabilities.sum(dim=dim, keepdim=True).clamp_min(
        torch.finfo(probabilities.dtype).eps
    )

    return probabilities / denominator


def apply_sequence_mask(sequence: torch.Tensor, mask: torch.Tensor) -> torch.Tensor:
    """
    Zero padded sequence positions without changing valid values.
    """
    return sequence * mask.unsqueeze(-1).to(sequence.dtype)

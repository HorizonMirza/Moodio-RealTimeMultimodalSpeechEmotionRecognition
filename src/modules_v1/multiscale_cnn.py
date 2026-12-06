# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Multi-scale token CNN used by the lexical branch.
"""

from __future__ import annotations

import torch
from torch import nn


class MultiScaleCNN(nn.Module):
    def __init__(
        self,
        input_dim: int = 768,
        num_filters: int = 128,
        kernel_sizes: list[int] | None = None,
        dropout: float = 0.3,
    ) -> None:
        super().__init__()
        kernel_sizes = kernel_sizes or [2, 3, 5]

        self.convs = nn.ModuleList(
            [
                nn.Sequential(
                    nn.Conv1d(
                        input_dim,
                        num_filters,
                        kernel_size=kernel_size,
                        padding=kernel_size // 2,
                    ),
                    nn.GELU(),
                )
                for kernel_size in kernel_sizes
            ]
        )
        self.fusion = nn.Sequential(
            nn.Linear(num_filters * len(kernel_sizes), 256),
            nn.GELU(),
            nn.LayerNorm(256),
            nn.Dropout(dropout),
        )

    def forward(
        self,
        token_embeddings: torch.Tensor,
        attention_mask: torch.Tensor,
    ) -> torch.Tensor:
        tokens = token_embeddings.permute(0, 2, 1)
        tokens = tokens * attention_mask.unsqueeze(1).to(tokens.dtype)

        outputs = []

        for convolution in self.convs:
            convolved = convolution(tokens)
            output_mask = torch.nn.functional.interpolate(
                attention_mask.unsqueeze(1).float(),
                size=convolved.shape[-1],
                mode="nearest",
            ).bool()
            convolved = convolved.masked_fill(
                ~output_mask, torch.finfo(convolved.dtype).min
            )
            outputs.append(convolved.max(dim=-1).values)

        return self.fusion(torch.cat(outputs, dim=-1))

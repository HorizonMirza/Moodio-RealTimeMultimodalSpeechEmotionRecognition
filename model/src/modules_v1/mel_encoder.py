# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Mel-spectrogram encoder with learnable global aggregation.
"""

from __future__ import annotations

import torch
from torch import nn


class MelSpectrogramEncoder(nn.Module):
    def __init__(
        self,
        n_mels: int = 80,
        embed_dim: int = 128,
        output_dim: int = 128,
        num_heads: int = 4,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()

        self.convolution = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(32),
            nn.GELU(),
            nn.Conv2d(32, 64, kernel_size=3, stride=2, padding=1),
            nn.BatchNorm2d(64),
            nn.GELU(),
        )

        reduced_freq = (n_mels + 3) // 4

        self.spectral_proj = nn.Sequential(
            nn.Linear(64 * reduced_freq, embed_dim),
            nn.GELU(),
            nn.LayerNorm(embed_dim),
        )

        self.cls_token = nn.Parameter(torch.empty(1, 1, embed_dim))
        nn.init.trunc_normal_(self.cls_token, std=0.02)

        self.global_attn = nn.MultiheadAttention(
            embed_dim,
            num_heads,
            dropout=dropout,
            batch_first=True,
        )
        self.norm = nn.LayerNorm(embed_dim)

        self.projection = nn.Sequential(
            nn.Linear(embed_dim, output_dim),
            nn.GELU(),
            nn.LayerNorm(output_dim),
        )

    def forward(
        self,
        mel_spectrogram: torch.Tensor,
        frame_mask: torch.Tensor,
    ) -> torch.Tensor:
        frame_mask = frame_mask.bool()

        # Mel values are in dB, where zero is the maximum reference energy.
        # Fill padding with the per-item spectrogram floor instead of 0 dB.
        mel_floor = mel_spectrogram.amin(dim=(-2, -1), keepdim=True)
        mel_spectrogram = torch.where(
            frame_mask[:, None, None, :], mel_spectrogram, mel_floor
        )

        # [B, 1, F, T] -> [B, 64, F', T']
        features = self.convolution(mel_spectrogram)

        # [B, 64, F', T'] -> [B, T', 64 * F']
        features = features.permute(0, 3, 1, 2)
        features = features.flatten(start_dim=2)

        # [B, T', embed_dim]
        features = self.spectral_proj(features)

        # Match the exact temporal size produced by the two stride-2 convolutions.
        reduced_mask = torch.nn.functional.interpolate(
            frame_mask.unsqueeze(1).float(),
            size=features.shape[1],
            mode="nearest",
        ).squeeze(1).bool()

        batch_size = features.shape[0]

        # Learnable global query
        cls = self.cls_token.expand(batch_size, -1, -1)
        context = torch.cat((cls, features), dim=1)
        cls_mask = torch.ones(
            batch_size,
            1,
            dtype=torch.bool,
            device=features.device,
        )
        context_mask = torch.cat((cls_mask, reduced_mask), dim=1)

        global_repr, _ = self.global_attn(
            query=cls,
            key=context,
            value=context,
            key_padding_mask=~context_mask,
            need_weights=False,
        )
        global_repr = self.norm(cls + global_repr).squeeze(1)

        return self.projection(global_repr)

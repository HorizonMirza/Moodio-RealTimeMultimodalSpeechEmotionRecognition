# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Three-level attention between WavLM and MFCC-centered sequences.
"""

from __future__ import annotations

import torch
from torch import nn


class MultiLevelCoAttention(nn.Module):
    def __init__(
        self,
        embed_dim: int = 256,
        d_ff: int = 512,
        wavlm_dim: int = 768,
        mfcc_dim: int = 123,
        num_heads: int = 4,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()

        self.wavlm_proj = nn.Linear(wavlm_dim, embed_dim)

        self.mfcc_norm = nn.LayerNorm(mfcc_dim)
        self.mfcc_proj = nn.Linear(mfcc_dim, embed_dim)

        # WavLM queries attend to MFCC-centered acoustic context.
        self.wavlm_attends_mfcc = nn.MultiheadAttention(
            embed_dim, num_heads, dropout=dropout, batch_first=True
        )
        self.norm1 = nn.LayerNorm(embed_dim)

        # MFCC-centered acoustic queries attend to WavLM context.
        self.mfcc_attends_wavlm = nn.MultiheadAttention(
            embed_dim, num_heads, dropout=dropout, batch_first=True
        )
        self.norm2 = nn.LayerNorm(embed_dim)

        # global CLS representation
        self.cls_token = nn.Parameter(torch.empty(1, 1, embed_dim))
        nn.init.trunc_normal_(self.cls_token, std=0.02)

        # joint MHA
        self.joint_attn = nn.MultiheadAttention(
            embed_dim, num_heads, dropout=dropout, batch_first=True
        )
        self.norm3 = nn.LayerNorm(embed_dim)

        # feed-forward layer
        self.ffn = nn.Sequential(
            nn.Linear(embed_dim, d_ff),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(d_ff, embed_dim),
        )
        self.ffn_norm = nn.LayerNorm(embed_dim)

    def forward(
        self,
        wavlm_feats: torch.Tensor,
        mfcc_feats: torch.Tensor,
        wavlm_mask: torch.Tensor | None = None,
        mfcc_mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        x_wavlm = self.wavlm_proj(wavlm_feats)
        x_mfcc = self.mfcc_proj(self.mfcc_norm(mfcc_feats))

        # bi-directional cross attention
        wavlm_from_mfcc, _ = self.wavlm_attends_mfcc(
            query=x_wavlm,
            key=x_mfcc,
            value=x_mfcc,
            key_padding_mask=None if mfcc_mask is None else ~mfcc_mask,
            need_weights=False,
        )
        wavlm_from_mfcc = self.norm1(x_wavlm + wavlm_from_mfcc)

        mfcc_from_wavlm, _ = self.mfcc_attends_wavlm(
            query=x_mfcc,
            key=x_wavlm,
            value=x_wavlm,
            key_padding_mask=None if wavlm_mask is None else ~wavlm_mask,
            need_weights=False,
        )
        mfcc_from_wavlm = self.norm2(x_mfcc + mfcc_from_wavlm)

        # directional mask
        if wavlm_mask is None:
            wavlm_mask = torch.ones(
                x_wavlm.shape[:2],
                dtype=torch.bool,
                device=x_wavlm.device,
            )
        if mfcc_mask is None:
            mfcc_mask = torch.ones(
                x_mfcc.shape[:2],
                dtype=torch.bool,
                device=x_mfcc.device,
            )

        # joint input
        joint_mask = torch.cat((wavlm_mask, mfcc_mask), dim=1)
        joint_input = torch.cat((wavlm_from_mfcc, mfcc_from_wavlm), dim=1)

        # Include CLS in keys and values
        batch_size = x_wavlm.shape[0]
        cls = self.cls_token.expand(batch_size, -1, -1)
        context = torch.cat((cls, joint_input), dim=1)

        cls_mask = torch.ones(
            batch_size,
            1,
            dtype=torch.bool,
            device=joint_input.device,
        )
        context_mask = torch.cat((cls_mask, joint_mask), dim=1)

        global_repr, _ = self.joint_attn(
            query=cls,
            key=context,
            value=context,
            key_padding_mask=(None if context_mask is None else ~context_mask),
            need_weights=False,
        )
        global_repr = self.norm3(cls + global_repr).squeeze(1)
        output = self.ffn(global_repr)

        return self.ffn_norm(global_repr + output)

# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Self-contained v2 architecture and objective for multimodal SER.
"""

from src.modules_v2.acoustic_encoder import (
    AcousticEncoderOutput,
    AttentiveStatisticsPooling,
    MultiLevelAcousticEncoder,
    MultiScaleTemporalBlock,
    WavLMLayerMixer,
)
from src.modules_v2.modality_fusion import (
    EmotionQueryFusion,
    FusionOutput,
    InteractionFusion,
    ModalityDropout,
    ReliabilityGate,
)
from src.modules_v2.combined_loss import (
    MultimodalSERObjective,
    SupervisedContrastiveLoss,
)
from src.modules_v2.multimodal import ClassifierHead, ReliabilityAwareSERModel
from src.modules_v2.output_schema import SERLossOutput, SERModelOutput
from src.modules_v2.text_encoder import (
    GatedTokenAttention,
    TextEncoderOutput,
    TokenAttentiveTextEncoder,
)

__all__ = [
    "AcousticEncoderOutput",
    "AttentiveStatisticsPooling",
    "ClassifierHead",
    "EmotionQueryFusion",
    "FusionOutput",
    "GatedTokenAttention",
    "InteractionFusion",
    "ModalityDropout",
    "MultiLevelAcousticEncoder",
    "MultiScaleTemporalBlock",
    "MultimodalSERObjective",
    "ReliabilityAwareSERModel",
    "ReliabilityGate",
    "SERLossOutput",
    "SERModelOutput",
    "SupervisedContrastiveLoss",
    "TextEncoderOutput",
    "TokenAttentiveTextEncoder",
    "WavLMLayerMixer",
]

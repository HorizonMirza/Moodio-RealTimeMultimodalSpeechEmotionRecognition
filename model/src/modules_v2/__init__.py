# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Self-contained v2 architecture and objective for multimodal SER.
"""

from src.modules_v2.acoustic_encoder import (
    AcousticEncoderOutput,
    AcousticQueryPooling,
    AcousticQueryPoolingOutput,
    MultiLevelAcousticEncoder,
    WavLMLayerMixer,
)
from src.modules_v2.modality_fusion import (
    EmotionQueryFusion,
    FusionOutput,
    ConcatenationFusion,
    ModalityDropout,
    ReliabilityGate,
)
from src.modules_v2.combined_loss import (
    MultimodalSERObjective,
    SupervisedContrastiveLoss,
)
from src.modules_v2.multimodal import ClassifierHead, MultimodalSERModel
from src.modules_v2.output_schema import SERLossOutput, SERModelOutput
from src.modules_v2.text_encoder import (
    GatedToken,
    TextEncoderOutput,
    GatedTextEncoder,
)

__all__ = [
    "AcousticEncoderOutput",
    "AcousticQueryPooling",
    "AcousticQueryPoolingOutput",
    "ClassifierHead",
    "EmotionQueryFusion",
    "FusionOutput",
    "GatedToken",
    "ConcatenationFusion",
    "ModalityDropout",
    "MultiLevelAcousticEncoder",
    "MultimodalSERObjective",
    "MultimodalSERModel",
    "ReliabilityGate",
    "SERLossOutput",
    "SERModelOutput",
    "SupervisedContrastiveLoss",
    "TextEncoderOutput",
    "GatedTextEncoder",
    "WavLMLayerMixer",
]

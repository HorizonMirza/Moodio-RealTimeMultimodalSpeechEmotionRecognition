# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Public data, audio, feature-extraction, and dataset interfaces.
"""

from .audio_preprocess import (
    PreparedAudio,
    add_white_noise,
    apply_rir,
    augment_audio,
    augment_pitch_and_time,
    load_and_prepare,
    max_audio_length,
    prepare_waveform,
)
from .data_preparation import (
    build_callcenter_dataframe,
    build_iemocap_dataframe,
    find_iemocap_wav,
    get_callcenter_split,
    parse_iemocap_labels,
    parse_iemocap_transcripts,
)
from .feature_extraction import (
    FrozenFeatureExtractors,
    compute_stat_dim,
    compute_stat_functionals,
    extract_mfcc_features,
    extract_sample,
    pad_or_trim_2d,
)
from .feature_cache import build_feature_cache
from .ser_dataset import (
    ClassBalancedBatchSampler,
    V1SERDataset,
    V2SERDataset,
    make_feature_loader,
)

__all__ = [
    "PreparedAudio",
    "add_white_noise",
    "apply_rir",
    "augment_audio",
    "augment_pitch_and_time",
    "load_and_prepare",
    "max_audio_length",
    "prepare_waveform",
    "build_callcenter_dataframe",
    "build_iemocap_dataframe",
    "find_iemocap_wav",
    "get_callcenter_split",
    "parse_iemocap_labels",
    "parse_iemocap_transcripts",
    "FrozenFeatureExtractors",
    "compute_stat_dim",
    "compute_stat_functionals",
    "extract_mfcc_features",
    "extract_sample",
    "pad_or_trim_2d",
    "build_feature_cache",
    "V1SERDataset",
    "V2SERDataset",
    "ClassBalancedBatchSampler",
    "make_feature_loader",
]

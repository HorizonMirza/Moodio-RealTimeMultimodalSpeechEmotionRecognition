# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Configuration helpers for the speech-emotion research pipeline.
"""

from .config_utils import (
    DEFAULT_V1_FINETUNING_CONFIG_PATH,
    DEFAULT_V1_PRETRAINING_CONFIG_PATH,
    DEFAULT_V2_FINETUNING_CONFIG_PATH,
    DEFAULT_V2_PRETRAINING_CONFIG_PATH,
    PROJECT_ROOT,
    load_config,
    prepare_config,
    validate_config,
)

__all__ = [
    "DEFAULT_V1_FINETUNING_CONFIG_PATH",
    "DEFAULT_V1_PRETRAINING_CONFIG_PATH",
    "DEFAULT_V2_FINETUNING_CONFIG_PATH",
    "DEFAULT_V2_PRETRAINING_CONFIG_PATH",
    "PROJECT_ROOT",
    "load_config",
    "prepare_config",
    "validate_config",
]

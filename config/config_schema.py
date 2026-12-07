# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Dispatch configuration requirements by stage and model generation.
"""

from config.schema_common import COMMON_CONFIG_KEYS, STAGE_CONFIG_KEYS
from config.schema_v1 import V1_CONFIG_KEYS
from config.schema_v2 import V2_CONFIG_KEYS

MODEL_CONFIG_KEYS = {"v1": V1_CONFIG_KEYS, "v2": V2_CONFIG_KEYS}


def required_config_keys(model_version: str, stage: str) -> set[str]:
    if model_version not in MODEL_CONFIG_KEYS:
        raise ValueError(f"Unknown model_version: {model_version!r}")

    if stage not in STAGE_CONFIG_KEYS:
        raise ValueError(f"Unknown configuration stage: {stage!r}")

    return (
        COMMON_CONFIG_KEYS | STAGE_CONFIG_KEYS[stage] | MODEL_CONFIG_KEYS[model_version]
    )

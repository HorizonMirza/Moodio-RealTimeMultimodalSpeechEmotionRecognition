# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Load and normalize stage-specific training configurations.
"""

from __future__ import annotations

import copy
import json

from pathlib import Path
from typing import Any, Mapping

from config.config_schema import required_config_keys
from src.precision import (
    AMP_DTYPE_CHOICES,
    FEATURE_PRECISION_CHOICES,
    WHISPER_PRECISION_CHOICES,
)

PROJECT_ROOT = Path(__file__).resolve().parents[1]
CONFIG_DIR = Path(__file__).resolve().parent

DEFAULT_V1_PRETRAINING_CONFIG_PATH = CONFIG_DIR / "default_v1_pretraining.json"
DEFAULT_V1_FINETUNING_CONFIG_PATH = CONFIG_DIR / "default_v1_finetuning.json"
DEFAULT_V2_PRETRAINING_CONFIG_PATH = CONFIG_DIR / "default_v2_pretraining.json"
DEFAULT_V2_FINETUNING_CONFIG_PATH = CONFIG_DIR / "default_v2_finetuning.json"

PATH_KEYS = {
    "iemocap_root",
    "callcenter_root",
    "callcenter_csv",
    "pretraining_checkpoint",
    "output_dir",
    "cache_dir",
}


def _normalise_id_maps(config: dict[str, Any]) -> None:
    """
    JSON object keys are strings; the model API expects integer label IDs.
    """
    for key in ("iemocap_id2label", "callcenter_id2label"):
        if key in config:
            config[key] = {int(index): label for index, label in config[key].items()}


def _resolve_paths(config: dict[str, Any], project_root: Path) -> None:
    for key in PATH_KEYS.intersection(config):
        value = Path(config[key]).expanduser()
        if not value.is_absolute():
            value = project_root / value
        config[key] = str(value.resolve())


def _validate_label_map(
    config: Mapping[str, Any],
    label_map_key: str,
    id_map_key: str,
) -> None:
    label_ids = set(config[label_map_key].values())
    if label_ids != set(config[id_map_key]):
        raise ValueError(f"{label_map_key} and {id_map_key} disagree")


def validate_config(config: Mapping[str, Any], *, stage: str) -> None:
    """
    Check mandatory keys and label-map consistency only.
    """
    model_version = str(config.get("model_version", ""))
    missing = sorted(required_config_keys(model_version, stage).difference(config))

    if missing:
        raise ValueError(f"Missing configuration keys: {', '.join(missing)}")

    for key in ("wavlm_precision", "bert_precision"):
        value = str(config[key]).lower()
        if value not in FEATURE_PRECISION_CHOICES:
            choices = ", ".join(sorted(FEATURE_PRECISION_CHOICES))
            raise ValueError(f"{key} must be one of: {choices}")

    whisper_precision = str(config["whisper_precision"]).lower()
    if whisper_precision not in WHISPER_PRECISION_CHOICES:
        choices = ", ".join(sorted(WHISPER_PRECISION_CHOICES))
        raise ValueError(f"whisper_precision must be one of: {choices}")

    amp_dtype = str(config["amp_dtype"]).lower()
    if amp_dtype not in AMP_DTYPE_CHOICES:
        choices = ", ".join(sorted(AMP_DTYPE_CHOICES))
        raise ValueError(f"amp_dtype must be one of: {choices}")

    if model_version == "v1":
        if (
            config["model_modalities"]["text"]
            and sum(config["bert_branches"].values()) != 1
        ):
            raise ValueError("v1 text requires exactly one enabled BERT branch")
    else:
        num_heads = int(config["num_acoustic_query_heads"])
        embed_dim = int(config["embed_dim"])

        if num_heads <= 0 or embed_dim % num_heads != 0:
            raise ValueError(
                "num_acoustic_query_heads must be positive and divide embed_dim"
            )
        if int(config["classes_per_batch"]) * int(
            config["samples_per_class"]
        ) != int(config["batch_size"]):
            raise ValueError(
                "v2 batch_size must equal classes_per_batch * samples_per_class"
            )

    if stage == "pretraining":
        _validate_label_map(config, "iemocap_label_map", "iemocap_id2label")
    else:
        _validate_label_map(config, "callcenter_label_map", "callcenter_id2label")


def prepare_config(
    config: Mapping[str, Any],
    *,
    stage: str,
    project_root: str | Path = PROJECT_ROOT,
) -> dict[str, Any]:
    """
    Copy, check mandatory keys, normalize IDs, and resolve paths.
    """
    result = copy.deepcopy(dict(config))

    _normalise_id_maps(result)
    _resolve_paths(result, Path(project_root).resolve())
    validate_config(result, stage=stage)

    return result


def load_config(
    path: str | Path | None = None,
    *,
    stage: str = "pretraining",
    project_root: str | Path = PROJECT_ROOT,
) -> dict[str, Any]:
    """
    Load and prepare one stage JSON configuration.
    """
    if path is None:
        path = (
            DEFAULT_V1_PRETRAINING_CONFIG_PATH
            if stage == "pretraining"
            else DEFAULT_V1_FINETUNING_CONFIG_PATH
        )

    with Path(path).open("r", encoding="utf-8") as handle:
        config = json.load(handle)

    return prepare_config(config, stage=stage, project_root=project_root)

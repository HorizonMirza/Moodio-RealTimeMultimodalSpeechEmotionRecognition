# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Command-line parsing for staged speech-emotion training.
"""

from __future__ import annotations

import argparse
import json
from typing import Any, Sequence

from config.config_utils import (
    DEFAULT_V1_FINETUNING_CONFIG_PATH,
    DEFAULT_V1_PRETRAINING_CONFIG_PATH,
    load_config,
    prepare_config,
)

STAGE_CHOICES = {"all", "pretraining", "fine_tuning"}


def _parse_json_or_string(value: str) -> Any:
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return value


def _argument_type(default_value: Any):
    if isinstance(default_value, int) and not isinstance(default_value, bool):
        return int
    if isinstance(default_value, float):
        return float
    if isinstance(default_value, (dict, list)):
        return json.loads
    if default_value is None:
        return _parse_json_or_string
    return str


def _add_config_options(
    parser: argparse.ArgumentParser,
    config: dict[str, Any],
    prefix: str,
) -> None:
    for key, default_value in config.items():
        option = f"--{prefix}-" + key.replace("_", "-")
        destination = f"{prefix}__{key}"
        help_text = f"Override {prefix} {key} (default: {default_value!r})."

        if isinstance(default_value, bool):
            parser.add_argument(
                option,
                dest=destination,
                action=argparse.BooleanOptionalAction,
                default=argparse.SUPPRESS,
                help=help_text,
            )
        else:
            parser.add_argument(
                option,
                dest=destination,
                type=_argument_type(default_value),
                default=argparse.SUPPRESS,
                help=help_text,
            )


def build_parser(
    pretraining_config: dict[str, Any] | None = None,
    finetuning_config: dict[str, Any] | None = None,
) -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="multimodal speech-emotion model training script"
    )
    parser.add_argument(
        "--stage",
        choices=sorted(STAGE_CHOICES),
        default="all",
        help="Training stage to run.",
    )
    parser.add_argument(
        "--pretraining-config",
        default=str(DEFAULT_V1_PRETRAINING_CONFIG_PATH),
        help="IEMOCAP pretraining JSON configuration file.",
    )
    parser.add_argument(
        "--finetuning-config",
        default=str(DEFAULT_V1_FINETUNING_CONFIG_PATH),
        help="Call-center fine-tuning JSON configuration file.",
    )
    parser.add_argument(
        "--print-config",
        action="store_true",
        help="Print the merged configuration and exit.",
    )
    parser.add_argument(
        "--test",
        dest="test_mode",
        action="store_true",
        help="Use a minimal class-balanced sample for a pretraining test run.",
    )
    parser.add_argument("--log-level", default="INFO")

    if pretraining_config is not None:
        _add_config_options(parser, pretraining_config, "pretraining")

    if finetuning_config is not None:
        _add_config_options(parser, finetuning_config, "finetuning")

    return parser


def parse_config(argv: Sequence[str] | None = None) -> dict[str, Any] | None:
    """
    Load stage defaults and apply stage-prefixed CLI overrides.
    """
    config_parser = argparse.ArgumentParser(add_help=False)
    config_parser.add_argument("--stage", default="all")
    config_parser.add_argument(
        "--pretraining-config",
        default=str(DEFAULT_V1_PRETRAINING_CONFIG_PATH),
    )
    config_parser.add_argument(
        "--finetuning-config",
        default=str(DEFAULT_V1_FINETUNING_CONFIG_PATH),
    )
    known_args, _ = config_parser.parse_known_args(argv)

    pretraining_config = None
    finetuning_config = None

    if known_args.stage in {"all", "pretraining"}:
        pretraining_config = load_config(
            known_args.pretraining_config,
            stage="pretraining",
        )

    if known_args.stage in {"all", "fine_tuning"}:
        finetuning_config = load_config(
            known_args.finetuning_config,
            stage="finetuning",
        )

    parser = build_parser(pretraining_config, finetuning_config)
    args = vars(parser.parse_args(argv))

    print_config = args.pop("print_config")
    test_mode = args.pop("test_mode")
    log_level = args.pop("log_level")
    stage = args.pop("stage")

    args.pop("pretraining_config")
    args.pop("finetuning_config")

    if test_mode and stage != "pretraining":
        parser.error("--test currently requires --stage pretraining")

    for destination, value in args.items():
        prefix, key = destination.split("__", maxsplit=1)
        target_config = {
            "pretraining": pretraining_config,
            "finetuning": finetuning_config,
        }[prefix]
        target_config[key] = value

    if pretraining_config is not None:
        pretraining_config = prepare_config(
            pretraining_config,
            stage="pretraining",
        )

    if finetuning_config is not None:
        finetuning_config = prepare_config(
            finetuning_config,
            stage="finetuning",
        )

    configs = {
        "stage": stage,
        "test_mode": test_mode,
        "log_level": log_level,
        "pretraining": pretraining_config,
        "finetuning": finetuning_config,
    }

    if print_config:
        print(json.dumps(configs, indent=2))
        return None

    return configs

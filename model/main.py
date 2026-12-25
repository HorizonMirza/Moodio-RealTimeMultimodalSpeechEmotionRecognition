# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Command-line entry point for staged speech-emotion model training.
"""

from __future__ import annotations

import copy
import logging
from pathlib import Path
from typing import Any, Mapping, Sequence

import torch

from config.args_parser import parse_config
from src.model_factory import (
    build_model,
    replace_classifiers,
    transfer_keys,
)
from src.preprocessing import (
    FrozenFeatureExtractors,
    build_callcenter_dataframe,
    build_feature_cache,
    build_iemocap_dataframe,
    get_callcenter_split,
    make_feature_loader,
)
from src.trainer import SERTrainer
from src.utils import configure_logging, prepare_runtime

log = logging.getLogger(__name__)


def _validate_transfer_compatibility(
    pretraining_config: Mapping[str, Any],
    finetuning_config: Mapping[str, Any],
) -> None:
    pretraining_version = str(pretraining_config["model_version"])
    finetuning_version = str(finetuning_config["model_version"])

    if pretraining_version != finetuning_version:
        raise ValueError(
            "Pretraining and fine-tuning model_version must match: "
            f"{pretraining_version!r} != {finetuning_version!r}"
        )

    mismatches = [
        key
        for key in transfer_keys(pretraining_version)
        if key != "model_version"
        if pretraining_config.get(key) != finetuning_config.get(key)
    ]
    source_classes = len(pretraining_config["iemocap_id2label"])

    if source_classes != int(finetuning_config["source_num_classes"]):
        mismatches.append("source_num_classes")

    if mismatches:
        raise ValueError(
            "Pretraining and fine-tuning configs are transfer-incompatible: "
            + ", ".join(mismatches)
        )


def _prepare_runtime_config(
    config: Mapping[str, Any],
    *,
    stage: str,
) -> dict[str, Any]:
    runtime_config = copy.deepcopy(dict(config))
    experiment_name = str(runtime_config["experiment_name"])

    runtime_config["output_dir"] = str(
        Path(runtime_config["output_dir"]) / experiment_name / stage
    )
    runtime_config["cache_dir"] = str(
        Path(runtime_config["cache_dir"]) / experiment_name / stage
    )

    prepare_runtime(runtime_config)

    return runtime_config


def _build_loader(
    dataframe,
    *,
    cache_name: str,
    split_role: str,
    transcript_source: str,
    shuffle: bool,
    config: Mapping[str, Any],
    extractors: FrozenFeatureExtractors,
):
    features = build_feature_cache(
        dataframe,
        cache_name,
        config,
        extractors,
        split_role=split_role,
        transcript_source=transcript_source,
    )
    return make_feature_loader(
        features,
        int(config["batch_size"]),
        config,
        split_role=split_role,
        shuffle=shuffle,
    )


def _iemocap_session_roles(
    mode: str,
    session_order: Sequence[int],
) -> tuple[tuple[int, ...], int, int | None]:
    if mode not in {"benchmark", "full"}:
        raise ValueError(f"Unknown IEMOCAP pretraining mode: {mode!r}")

    if len(session_order) != 5 or set(session_order) != {1, 2, 3, 4, 5}:
        raise ValueError("IEMOCAP session order must contain sessions 1 through 5")

    if mode == "benchmark":
        return tuple(session_order[:3]), session_order[3], session_order[4]

    return tuple(session_order[:4]), session_order[4], None


def _split_iemocap_for_pretraining(
    dataframe,
    *,
    mode: str,
    session_order: Sequence[int],
):
    train_sessions, validation_session, test_session = _iemocap_session_roles(
        mode,
        session_order,
    )

    train = dataframe[dataframe["session"].isin(train_sessions)]
    validation = dataframe[dataframe["session"] == validation_session]
    test = (
        dataframe[dataframe["session"] == test_session]
        if test_session is not None
        else None
    )

    if train.empty or validation.empty or (test is not None and test.empty):
        raise ValueError(
            "IEMOCAP split produced an empty training, validation, or test set"
        )

    return (
        train.reset_index(drop=True),
        validation.reset_index(drop=True),
        test.reset_index(drop=True) if test is not None else None,
    )


def _minimal_class_sample(
    dataframe,
    *,
    class_ids: Sequence[int],
    seed: int,
    split_role: str,
):
    available = {int(label) for label in dataframe["label"].unique()}
    required = {int(label) for label in class_ids}
    missing = sorted(required.difference(available))

    if missing:
        raise ValueError(
            f"Cannot build minimal {split_role} sample; missing classes: {missing}"
        )

    selected_indices = [
        dataframe[dataframe["label"] == label]
        .sample(n=1, random_state=seed + label)
        .index[0]
        for label in sorted(required)
    ]
    return dataframe.loc[selected_indices].reset_index(drop=True)


def _run_pretraining(
    config: Mapping[str, Any],
    extractors: FrozenFeatureExtractors,
    *,
    test_mode: bool = False,
) -> Path:
    mode = str(config["mode"])
    session_order = tuple(int(session) for session in config["session_order"])
    train_sessions, validation_session, test_session = _iemocap_session_roles(
        mode,
        session_order,
    )
    dataframe = build_iemocap_dataframe(config)
    train_frame, validation_frame, _test_frame = _split_iemocap_for_pretraining(
        dataframe,
        mode=mode,
        session_order=session_order,
    )

    if test_mode:
        class_ids = tuple(int(label) for label in config["iemocap_id2label"])
        seed = int(config["seed"])
        train_frame = _minimal_class_sample(
            train_frame,
            class_ids=class_ids,
            seed=seed,
            split_role="training",
        )
        validation_frame = _minimal_class_sample(
            validation_frame,
            class_ids=class_ids,
            seed=seed,
            split_role="validation",
        )
        if _test_frame is not None:
            _test_frame = _minimal_class_sample(
                _test_frame,
                class_ids=class_ids,
                seed=seed,
                split_role="test",
            )

    train_session_tag = "-".join(str(session) for session in train_sessions)
    mode_tag = f"{mode}_test" if test_mode else mode
    run_name = (
        f"pretraining_{mode_tag}"
        f"_train_sessions_{train_session_tag}"
        f"_validation_session_{validation_session}"
    )
    if test_session is not None:
        run_name += f"_test_session_{test_session}"

    train_loader = _build_loader(
        train_frame,
        cache_name=f"{run_name}_train",
        split_role="train",
        transcript_source="provided",
        shuffle=True,
        config=config,
        extractors=extractors,
    )
    validation_loader = _build_loader(
        validation_frame,
        cache_name=f"{run_name}_validation",
        split_role="validation",
        transcript_source="provided",
        shuffle=False,
        config=config,
        extractors=extractors,
    )

    num_classes = len(config["iemocap_id2label"])
    model = build_model(config, num_classes=num_classes)

    trainer = SERTrainer(
        model,
        run_name,
        train_loader,
        config,
        num_classes=num_classes,
        val_loader=validation_loader,
    )
    trainer.train()

    return trainer.checkpoint_path


def _load_pretrained_model(
    checkpoint_path: str | Path,
    config: Mapping[str, Any],
):
    path = Path(checkpoint_path)

    if not path.is_file():
        raise FileNotFoundError(f"Pretraining checkpoint not found: {path}")

    checkpoint = torch.load(path, map_location="cpu", weights_only=False)
    state_dict = checkpoint.get("model", checkpoint)
    checkpoint_config = checkpoint.get("config")

    if isinstance(checkpoint_config, Mapping):
        _validate_transfer_compatibility(checkpoint_config, config)
        checkpoint_execution = checkpoint_config.get("feature_execution")
        runtime_execution = config.get("feature_execution")

        if (
            isinstance(checkpoint_execution, Mapping)
            and isinstance(runtime_execution, Mapping)
            and checkpoint_execution.get("resolved_precisions")
            != runtime_execution.get("resolved_precisions")
        ):
            log.warning(
                "Feature precision differs from the source checkpoint: %s -> %s",
                checkpoint_execution.get("resolved_precisions"),
                runtime_execution.get("resolved_precisions"),
            )

    model = build_model(
        config,
        num_classes=int(config["source_num_classes"]),
    )
    model.load_state_dict(state_dict, strict=True)
    replace_classifiers(model, config, len(config["callcenter_id2label"]))

    return model


def _run_fine_tuning(
    config: Mapping[str, Any],
    extractors: FrozenFeatureExtractors,
    checkpoint_path: str | Path,
) -> Path:
    dataframe = build_callcenter_dataframe(config)
    train_frame, validation_frame, _ = get_callcenter_split(dataframe, config)
    transcript_source = str(config["callcenter_transcript_source"])

    run_name = "fine_tuning"

    train_loader = _build_loader(
        train_frame,
        cache_name=f"{run_name}_train",
        split_role="train",
        transcript_source=transcript_source,
        shuffle=True,
        config=config,
        extractors=extractors,
    )
    validation_loader = _build_loader(
        validation_frame,
        cache_name=f"{run_name}_validation",
        split_role="validation",
        transcript_source=transcript_source,
        shuffle=False,
        config=config,
        extractors=extractors,
    )

    model = _load_pretrained_model(checkpoint_path, config)
    num_classes = len(config["callcenter_id2label"])

    trainer = SERTrainer(
        model,
        run_name,
        train_loader,
        config,
        num_classes=num_classes,
        val_loader=validation_loader,
    )
    trainer.train()

    return trainer.checkpoint_path


def main(argv: Sequence[str] | None = None) -> int:
    configs = parse_config(argv)

    if configs is None:
        return 0

    configure_logging(str(configs["log_level"]))
    checkpoint_path = None

    pretraining_config = configs["pretraining"]
    finetuning_config = configs["finetuning"]

    if pretraining_config is not None and finetuning_config is not None:
        _validate_transfer_compatibility(
            pretraining_config,
            finetuning_config,
        )

    if pretraining_config is not None:
        pretraining_config = _prepare_runtime_config(
            pretraining_config,
            stage="pretraining",
        )
        pretraining_extractors = FrozenFeatureExtractors(pretraining_config)
        pretraining_config["feature_execution"] = copy.deepcopy(
            pretraining_extractors.execution_metadata
        )
        checkpoint_path = _run_pretraining(
            pretraining_config,
            pretraining_extractors,
            test_mode=bool(configs["test_mode"]),
        )

    if finetuning_config is not None:
        finetuning_config = _prepare_runtime_config(
            finetuning_config,
            stage="fine_tuning",
        )

        if checkpoint_path is None:
            checkpoint_path = finetuning_config["pretraining_checkpoint"]

        finetuning_extractors = FrozenFeatureExtractors(finetuning_config)
        finetuning_config["feature_execution"] = copy.deepcopy(
            finetuning_extractors.execution_metadata
        )
        _run_fine_tuning(
            finetuning_config,
            finetuning_extractors,
            checkpoint_path,
        )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

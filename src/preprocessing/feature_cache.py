# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Fingerprint-guarded feature caching with reproducible augmentations.
"""

from __future__ import annotations

import hashlib
import json
import logging
import pickle

from pathlib import Path
from typing import Any, Mapping

from tqdm import tqdm

from .feature_extraction import FrozenFeatureExtractors, extract_sample

log = logging.getLogger(__name__)


def _json_digest(payload: Any) -> str:
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return hashlib.sha256(encoded).hexdigest()


def build_cache_manifest(
    dataframe,
    split_role: str,
    transcript_source: str,
    config: Mapping[str, Any],
    extractors: FrozenFeatureExtractors,
) -> dict[str, Any]:
    cache_version = int(config["cache_schema_version"])

    if cache_version <= 0:
        raise ValueError("cache_schema_version must be positive")

    source_digest = hashlib.sha256()
    source_count = 0

    for _, row in dataframe.iterrows():
        wav_path = Path(row["wav_path"])

        if not wav_path.is_file():
            raise FileNotFoundError(f"Audio file not found: {wav_path}")

        file_stat = wav_path.stat()
        source = {
            "utterance_id": str(row.get("utterance_id", "")),
            "wav_path": str(wav_path.resolve()),
            "wav_size": file_stat.st_size,
            "wav_mtime_ns": file_stat.st_mtime_ns,
            "transcript": str(row.get("transcript", "")),
            "label": int(row["label"]),
            "session": (
                int(row["session"])
                if "session" in row and row.get("session", None) is not None
                else None
            ),
            "group_id": str(row.get("group_id", row.get("speaker", ""))),
        }
        source_digest.update(
            json.dumps(source, sort_keys=True, separators=(",", ":")).encode()
        )
        source_digest.update(b"\n")
        source_count += 1

    shared_keys = (
        "target_sr",
        "max_duration_sec",
        "wavlm_frames",
        "bert_seq_len",
        "wavlm_dim",
        "bert_dim",
        "seed",
        "deterministic",
        "train_augmentations_per_sample",
        "wavlm_checkpoint",
        "wavlm_revision",
        "wavlm_precision",
        "bert_checkpoint",
        "bert_revision",
        "bert_precision",
        "whisper_checkpoint",
        "whisper_language",
        "whisper_beam_size",
        "whisper_precision",
    )

    if config["model_version"] == "v1":
        feature_config_keys = shared_keys + (
            "librosa_hop_length",
            "n_mfcc",
            "n_mels",
            "mel_frames",
            "mfcc_frames",
        )
    else:
        feature_config_keys = shared_keys + (
            "model_version",
            "wavlm_layer_indices",
        )

    feature_inputs = {
        "split_role": split_role,
        "transcript_source": transcript_source,
        "whisper_audio_input": (
            "prepared_waveform" if transcript_source == "whisper" else None
        ),
        "whisper_device": str(config.get("whisper_device", config["device"])),
        "feature_config": {key: config[key] for key in feature_config_keys},
        "resolved_model_revisions": extractors.resolved_revisions,
        "feature_execution": extractors.execution_metadata,
    }

    return {
        "cache_version": cache_version,
        "source_count": source_count,
        "source_fingerprint": source_digest.hexdigest(),
        "feature_fingerprint": _json_digest(feature_inputs),
    }


def _augmentation_seed(base_seed: int, utterance_id: str, index: int) -> int:
    value = f"{base_seed}:{utterance_id}:{index}".encode()
    return int(hashlib.sha256(value).hexdigest()[:8], 16)


def build_feature_cache(
    dataframe,
    cache_name: str,
    config: Mapping[str, Any],
    extractors: FrozenFeatureExtractors,
    *,
    split_role: str,
    transcript_source: str = "provided",
) -> list[dict[str, Any]]:
    """
    Load matching features or require manual deletion of a stale cache.
    """
    if split_role not in {"train", "validation", "test"}:
        raise ValueError("split_role must be train, validation, or test")

    if transcript_source not in {"provided", "whisper"}:
        raise ValueError("transcript_source must be provided or whisper")

    cache_root = Path(config["cache_dir"])

    if config["model_version"] == "v2":
        cache_root = cache_root / "v2"

    cache_dir = cache_root / cache_name
    cache_path = cache_dir / "features.pkl"
    manifest_path = cache_dir / "manifest.json"

    expected_manifest = build_cache_manifest(
        dataframe,
        split_role,
        transcript_source,
        config,
        extractors,
    )

    cache_exists = cache_path.exists()
    manifest_exists = manifest_path.exists()

    if cache_exists != manifest_exists:
        raise RuntimeError(
            f"Incomplete feature cache at {cache_dir}. Delete this directory "
            "and run again."
        )

    if cache_exists:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

        if manifest == expected_manifest:
            log.info("Loading validated cache: %s", cache_name)
            with cache_path.open("rb") as handle:
                return pickle.load(handle)

        changed = sorted(
            key
            for key in set(manifest) | set(expected_manifest)
            if manifest.get(key) != expected_manifest.get(key)
        )
        raise RuntimeError(
            f"Feature cache does not match current inputs ({', '.join(changed)}). "
            f"Delete {cache_dir} and run again."
        )

    records: list[dict[str, Any]] = []

    augmentation_count = (
        int(config["train_augmentations_per_sample"]) if split_role == "train" else 0
    )
    use_whisper = transcript_source == "whisper"

    for _, row in tqdm(dataframe.iterrows(), total=len(dataframe), desc=cache_name):
        utterance_id = str(row.get("utterance_id", row.get("file_name", "")))

        variants: list[tuple[str, int | None]] = [("original", None)]
        variants.extend(
            (
                f"augmentation_{index}",
                _augmentation_seed(int(config["seed"]), utterance_id, index),
            )
            for index in range(augmentation_count)
        )

        for variant_name, augmentation_seed in variants:
            try:
                features = extract_sample(
                    wav_path=row["wav_path"],
                    transcript=row.get("transcript", ""),
                    config=config,
                    extractors=extractors,
                    augmentation_seed=augmentation_seed,
                    use_whisper_for_transcript=use_whisper,
                )
                features.update(
                    {
                        "label": int(row["label"]),
                        "utterance_id": utterance_id,
                        "variant": variant_name,
                        "group_id": str(row.get("group_id", row.get("speaker", ""))),
                    }
                )
                records.append(features)
            except Exception as error:
                raise RuntimeError(
                    f"Feature extraction failed for {utterance_id} " f"({variant_name})"
                ) from error

    cache_dir.mkdir(parents=True, exist_ok=True)

    cache_tmp = cache_path.with_suffix(".pkl.tmp")
    with cache_tmp.open("wb") as handle:
        pickle.dump(records, handle)

    cache_tmp.replace(cache_path)

    manifest_tmp = manifest_path.with_suffix(".json.tmp")
    manifest_tmp.write_text(
        json.dumps(expected_manifest, indent=2),
        encoding="utf-8",
    )
    manifest_tmp.replace(manifest_path)

    return records

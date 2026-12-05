"""Content-validated feature caching with reproducible augmentation replicas."""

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


def sha256_file(path: str | Path, chunk_size: int = 1024 * 1024) -> str:
    digest = hashlib.sha256()
    with Path(path).open("rb") as handle:
        while chunk := handle.read(chunk_size):
            digest.update(chunk)
    return digest.hexdigest()


def _json_digest(payload: Any) -> str:
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    return hashlib.sha256(encoded).hexdigest()


def build_cache_identity(
    dataframe,
    cache_name: str,
    split_role: str,
    transcript_source: str,
    config: Mapping[str, Any],
    extractors: FrozenFeatureExtractors,
) -> dict[str, Any]:
    feature_pipeline_version = int(config["cache_schema_version"])
    if feature_pipeline_version <= 0:
        raise ValueError("cache_schema_version must be positive")

    source_records = []

    for _, row in dataframe.iterrows():
        wav_path = Path(row["wav_path"])

        if not wav_path.is_file():
            raise FileNotFoundError(f"Audio file not found: {wav_path}")

        source_records.append(
            {
                "utterance_id": str(row.get("utterance_id", "")),
                "wav_path": str(wav_path.resolve()),
                "wav_sha256": sha256_file(wav_path),
                "transcript": str(row.get("transcript", "")),
                "label": int(row["label"]),
                "session": (
                    int(row["session"])
                    if "session" in row and row.get("session", None) is not None
                    else None
                ),
                "group_id": (str(row.get("group_id", row.get("speaker", ""))) or None),
            }
        )

    feature_config_keys = (
        "target_sr",
        "max_duration_sec",
        "librosa_hop_length",
        "n_mfcc",
        "n_mels",
        "mel_frames",
        "mfcc_frames",
        "wavlm_frames",
        "bert_seq_len",
        "seed",
        "deterministic",
        "train_augmentations_per_sample",
        "wavlm_checkpoint",
        "wavlm_revision",
        "bert_checkpoint",
        "bert_revision",
        "whisper_checkpoint",
        "whisper_language",
        "whisper_beam_size",
    )

    identity = {
        # Bump cache_schema_version whenever preprocessing, augmentation, or
        # feature-extraction behavior changes in a cache-incompatible way.
        "feature_pipeline_version": feature_pipeline_version,
        "cache_name": cache_name,
        "split_role": split_role,
        "transcript_source": transcript_source,
        "feature_config": {key: config[key] for key in feature_config_keys},
        "resolved_model_revisions": extractors.resolved_revisions,
        "sources": source_records,
    }

    identity["fingerprint"] = _json_digest(identity)

    return identity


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
    Build or load a cache only when its complete identity matches.
    """
    if split_role not in {"train", "validation", "test"}:
        raise ValueError("split_role must be train, validation, or test")

    if transcript_source not in {"provided", "whisper"}:
        raise ValueError("transcript_source must be provided or whisper")

    cache_dir = Path(config["cache_dir"]) / cache_name
    cache_path = cache_dir / "features.pkl"
    manifest_path = cache_dir / "manifest.json"

    identity = build_cache_identity(
        dataframe,
        cache_name,
        split_role,
        transcript_source,
        config,
        extractors,
    )

    if cache_path.exists() and manifest_path.exists():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        cache_hash_matches = manifest.get("features_sha256") == sha256_file(cache_path)

        if (
            manifest.get("fingerprint") == identity["fingerprint"]
            and cache_hash_matches
        ):
            log.info("Loading validated cache: %s", cache_name)
            with cache_path.open("rb") as handle:
                return pickle.load(handle)

        log.info("Invalidating stale cache: %s", cache_name)

    records: list[dict[str, Any]] = []
    failures: list[dict[str, str]] = []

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
                failures.append(
                    {
                        "utterance_id": utterance_id,
                        "variant": variant_name,
                        "error_type": type(error).__name__,
                        "error": str(error),
                    }
                )

    allowed_failures = int(config["feature_failure_limit"])
    manifest = {
        **identity,
        "record_count": len(records),
        "failure_count": len(failures),
        "failures": failures,
    }

    cache_dir.mkdir(parents=True, exist_ok=True)

    if len(failures) > allowed_failures:
        manifest_tmp = manifest_path.with_suffix(".json.tmp")
        manifest_tmp.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        manifest_tmp.replace(manifest_path)
        raise RuntimeError(
            f"Feature extraction failed for {len(failures)} variants; "
            f"allowed limit is {allowed_failures}. See {manifest_path}."
        )

    cache_tmp = cache_path.with_suffix(".pkl.tmp")
    with cache_tmp.open("wb") as handle:
        pickle.dump(records, handle)

    cache_tmp.replace(cache_path)

    manifest["features_sha256"] = sha256_file(cache_path)
    manifest_tmp = manifest_path.with_suffix(".json.tmp")
    manifest_tmp.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    manifest_tmp.replace(manifest_path)

    return records

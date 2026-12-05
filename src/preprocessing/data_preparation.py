"""Dataset discovery, label parsing, and full-dataset assembly."""

from __future__ import annotations

import logging
import os
import re

from pathlib import Path
from typing import Any, Mapping

import pandas as pd

from sklearn.model_selection import GroupShuffleSplit

log = logging.getLogger(__name__)


def parse_iemocap_labels(
    session_path: str | os.PathLike[str],
    config: Mapping[str, Any],
) -> list[dict[str, Any]]:
    """
    Parse one session's IEMOCAP ``EmoEvaluation`` files.
    """
    emotion_dir = Path(session_path) / "dialog" / "EmoEvaluation"

    records: list[dict[str, Any]] = []

    for path in emotion_dir.iterdir():
        if path.suffix != ".txt":
            continue

        with path.open("r", encoding="utf-8") as handle:
            for line in handle:
                line = line.strip()
                parts = line.split("\t")

                if not line.startswith("["):
                    continue
                if len(parts) < 3:
                    continue

                utterance_id = parts[1].strip()
                emotion = parts[2].strip()

                if emotion not in config["iemocap_keep"]:
                    continue
                if emotion == "exc":
                    emotion = "hap"

                records.append(
                    {
                        "utterance_id": utterance_id,
                        "emotion": emotion,
                        "label": config["iemocap_label_map"][emotion],
                    }
                )

    return records


def parse_iemocap_transcripts(session_path: str | os.PathLike[str]) -> dict[str, str]:
    """
    Parse utterance transcripts for one IEMOCAP session.
    """
    transcript_dir = Path(session_path) / "dialog" / "transcriptions"

    transcripts: dict[str, str] = {}

    for path in transcript_dir.iterdir():
        if path.suffix != ".txt":
            continue

        with path.open("r", encoding="utf-8") as handle:
            for line in handle:
                match = re.match(r"(Ses\w+)\s+\[.*?\]:\s+(.*)", line.strip())
                if match:
                    transcripts[match.group(1)] = match.group(2)

    return transcripts


def find_iemocap_wav(
    session_path: str | os.PathLike[str],
    utterance_id: str,
) -> str | None:
    scene = "_".join(utterance_id.split("_")[:-1])
    path = Path(session_path) / "sentences" / "wav" / scene / f"{utterance_id}.wav"
    return str(path) if path.exists() else None


def build_iemocap_dataframe(config: Mapping[str, Any]):
    """
    Build one training dataframe containing all five IEMOCAP sessions.
    """
    root = Path(config["iemocap_root"])

    all_records: list[dict[str, Any]] = []

    for session_number in range(1, 6):
        session_path = root / f"Session{session_number}"

        if not session_path.is_dir():
            raise FileNotFoundError(
                "Full IEMOCAP training requires Session1 through Session5; "
                f"missing: {session_path}"
            )

        records = parse_iemocap_labels(session_path, config)
        transcripts = parse_iemocap_transcripts(session_path)

        for record in records:
            utterance_id = record["utterance_id"]
            wav_path = find_iemocap_wav(session_path, utterance_id)

            if wav_path is None:
                continue

            record["wav_path"] = wav_path
            record["transcript"] = transcripts.get(utterance_id, "")
            record["session"] = session_number
            record["speaker"] = utterance_id.split("_")[0]
            all_records.append(record)

    if not all_records:
        raise ValueError("No usable IEMOCAP utterances were found")

    dataframe = pd.DataFrame(all_records)
    expected_sessions = {1, 2, 3, 4, 5}
    loaded_sessions = set(dataframe["session"].unique())

    if loaded_sessions != expected_sessions:
        raise ValueError(
            "Full IEMOCAP training requires usable utterances from every session; "
            f"loaded sessions: {sorted(loaded_sessions)}"
        )

    expected_labels = set(config["iemocap_label_map"].values())
    loaded_labels = set(dataframe["label"].unique())

    if loaded_labels != expected_labels:
        raise ValueError(
            "The complete IEMOCAP dataframe does not contain every configured "
            f"class; loaded labels: {sorted(loaded_labels)}"
        )

    log.info("IEMOCAP total samples: %d", len(dataframe))

    if not dataframe.empty:
        log.info("\n%s", dataframe["emotion"].value_counts())

    return dataframe


def build_callcenter_dataframe(config: Mapping[str, Any]):
    """
    Load the enriched call-center CSV and resolve its audio paths.
    """
    csv_path = Path(config["callcenter_csv"])

    if not csv_path.exists():
        raise FileNotFoundError(f"Call center CSV not found: {csv_path}")

    dataframe = pd.read_csv(csv_path)
    dataframe.columns = dataframe.columns.str.strip()

    audio_dir = Path(config["callcenter_root"]) / "calls_audio"

    dataframe["wav_path"] = dataframe["id"].apply(
        lambda identifier: str(audio_dir / f"{identifier}.wav")
    )
    dataframe["emotion"] = dataframe["Sentiment"].str.strip().str.lower()
    known = set(config["callcenter_label_map"])
    dataframe = dataframe[dataframe["emotion"].isin(known)].copy()
    dataframe["label"] = dataframe["emotion"].map(config["callcenter_label_map"])
    dataframe["transcript"] = dataframe["Transcript"].fillna("").str.strip()
    group_column = str(config["callcenter_group_column"])

    if group_column not in dataframe.columns:
        raise ValueError(
            f"Call-center group column {group_column!r} is missing. "
            "A speaker/customer/call grouping column is required for valid evaluation."
        )

    dataframe["group_id"] = dataframe[group_column].astype(str)
    dataframe = dataframe.rename(columns={"id": "utterance_id"})
    dataframe = dataframe[
        [
            "utterance_id",
            "wav_path",
            "emotion",
            "label",
            "transcript",
            "Type",
            "group_id",
        ]
    ].reset_index(drop=True)

    log.info("Call center total samples: %d", len(dataframe))

    return dataframe


def get_callcenter_split(dataframe, config: Mapping[str, Any]):
    """
    Create class-covered, group-disjoint train/validation/test splits.
    """
    class_counts = dataframe["label"].value_counts()
    minimum = int(config["callcenter_min_samples_per_class"])

    if class_counts.min() < minimum:
        raise ValueError(
            "Call-center data are insufficient for the declared evaluation: "
            f"minimum class count is {class_counts.min()}, required is {minimum}. "
            "Treat this dataset as a pilot or collect more independent samples."
        )

    group_counts = dataframe.groupby("label")["group_id"].nunique()
    minimum_groups = int(config["callcenter_min_groups_per_class"])

    if group_counts.min() < minimum_groups:
        raise ValueError(
            "Call-center data are insufficiently independent: minimum unique "
            f"groups per class is {group_counts.min()}, required is {minimum_groups}."
        )

    expected_labels = set(config["callcenter_label_map"].values())

    def find_split(frame, test_size: float, seed: int):
        splitter = GroupShuffleSplit(
            n_splits=200, test_size=test_size, random_state=seed
        )

        for train_indices, hold_indices in splitter.split(
            frame, frame["label"], groups=frame["group_id"]
        ):
            left = frame.iloc[train_indices]
            right = frame.iloc[hold_indices]
            if (
                set(left["label"]) == expected_labels
                and set(right["label"]) == expected_labels
            ):
                return left, right

        raise ValueError(
            "Unable to create a group-disjoint split containing every class. "
            "Add data/groups or revise the preregistered protocol."
        )

    train_val_df, test_df = find_split(
        dataframe, float(config["callcenter_test_size"]), int(config["seed"])
    )
    relative_val_size = float(config["callcenter_val_size"]) / (
        1.0 - float(config["callcenter_test_size"])
    )
    train_df, val_df = find_split(
        train_val_df, relative_val_size, int(config["seed"]) + 1
    )
    group_sets = [set(part["group_id"]) for part in (train_df, val_df, test_df)]
    overlaps = (
        group_sets[0] & group_sets[1]
        or group_sets[0] & group_sets[2]
        or group_sets[1] & group_sets[2]
    )

    if overlaps:
        raise AssertionError("Call-center group leakage detected")

    log.info(
        "Call center group split -> Train:%d Val:%d Test:%d",
        len(train_df),
        len(val_df),
        len(test_df),
    )

    return tuple(part.reset_index(drop=True) for part in (train_df, val_df, test_df))

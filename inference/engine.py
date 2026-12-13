"""Checkpoint-backed, utterance-level speech-emotion inference."""

from __future__ import annotations

import copy
import threading
import time

from pathlib import Path
from typing import Any, Callable, Mapping

import numpy as np
import torch

from src.model_factory import build_model
from src.preprocessing.audio_preprocess import (
    PreparedAudio,
    load_and_prepare,
    prepare_waveform,
)
from src.preprocessing.feature_extraction import (
    FrozenFeatureExtractors,
    pad_or_trim_2d,
)
from src.utils import resolve_device

from inference.exceptions import (
    CheckpointError,
    FeatureExtractionError,
    InferenceEngineError,
    InputAudioError,
)
from inference.schemas import EmotionPrediction, InferenceTimings


ExtractorFactory = Callable[[Mapping[str, Any]], FrozenFeatureExtractors]
_BRANCH_NAMES = ("audio", "text", "fused")


def _normalise_label_map(value: Any, num_classes: int) -> dict[int, str] | None:
    if not isinstance(value, Mapping):
        return None

    try:
        labels = {int(index): str(label) for index, label in value.items()}
    except (TypeError, ValueError):
        return None

    if set(labels) != set(range(num_classes)):
        return None
    if len(set(labels.values())) != num_classes:
        return None

    return dict(sorted(labels.items()))


def _checkpoint_labels(config: Mapping[str, Any], num_classes: int) -> dict[int, str]:
    for key in ("callcenter_id2label", "iemocap_id2label"):
        labels = _normalise_label_map(config.get(key), num_classes)
        if labels is not None:
            return labels

    raise CheckpointError(
        "Checkpoint config has no label map matching its declared class count"
    )


class SERInferenceEngine:
    """
    Reuse one trained SER model and its frozen feature extractors.

    The engine accepts complete utterances. Streaming buffers, voice-activity
    detection, and endpointing belong in the later transport layer.
    """

    def __init__(
        self,
        checkpoint_path: str | Path,
        *,
        device: str = "auto",
        feature_precision: str | None = None,
        whisper_precision: str | None = None,
        extractor_factory: ExtractorFactory = FrozenFeatureExtractors,
    ) -> None:
        self.checkpoint_path = Path(checkpoint_path).expanduser().resolve()

        if not self.checkpoint_path.is_file():
            raise CheckpointError(f"Checkpoint not found: {self.checkpoint_path}")

        try:
            checkpoint = torch.load(
                self.checkpoint_path,
                map_location="cpu",
                weights_only=True,
            )
        except Exception as error:
            raise CheckpointError(
                f"Could not load checkpoint {self.checkpoint_path}: {error}"
            ) from error

        if not isinstance(checkpoint, Mapping):
            raise CheckpointError("Checkpoint must contain a mapping payload")

        checkpoint_config = checkpoint.get("config")
        state_dict = checkpoint.get("model")
        num_classes = checkpoint.get("num_classes")

        if not isinstance(checkpoint_config, Mapping):
            raise CheckpointError("Checkpoint is missing its training config")
        if not isinstance(state_dict, Mapping):
            raise CheckpointError("Checkpoint is missing its model state")

        try:
            self.num_classes = int(num_classes)
        except (TypeError, ValueError) as error:
            raise CheckpointError(
                "Checkpoint has no valid num_classes value"
            ) from error

        if self.num_classes <= 1:
            raise CheckpointError("Checkpoint num_classes must be greater than one")

        self.config = copy.deepcopy(dict(checkpoint_config))
        self.config["device"] = resolve_device(device)

        if feature_precision is not None:
            for key in ("wavlm_precision", "bert_precision"):
                self.config[key] = str(feature_precision).lower()
        if whisper_precision is not None:
            self.config["whisper_precision"] = str(whisper_precision).lower()

        model_version = str(self.config.get("model_version", ""))
        if model_version != "v2":
            raise CheckpointError(
                "SERInferenceEngine currently supports model_version='v2' only; "
                f"checkpoint contains {model_version!r}"
            )

        self.labels = _checkpoint_labels(self.config, self.num_classes)
        self.device = torch.device(self.config["device"])

        try:
            self.model = build_model(self.config, num_classes=self.num_classes)
            self.model.load_state_dict(state_dict, strict=True)
            self.model.to(self.device)
            self.model.eval()
        except Exception as error:
            raise CheckpointError(
                f"Checkpoint model is incompatible with its config: {error}"
            ) from error

        try:
            self.extractors = extractor_factory(self.config)
        except Exception as error:
            raise FeatureExtractionError(
                f"Could not initialize frozen feature extractors: {error}"
            ) from error

        self._prediction_lock = threading.RLock()

    @property
    def sample_rate(self) -> int:
        return int(self.config["target_sr"])

    @property
    def maximum_duration_seconds(self) -> float:
        return float(self.config["max_duration_sec"])

    def predict_file(
        self,
        audio_path: str | Path,
        *,
        transcript: str | None = None,
    ) -> EmotionPrediction:
        """Predict one complete utterance stored in an audio file."""
        total_started = time.perf_counter()
        path = Path(audio_path).expanduser().resolve()

        if not path.is_file():
            raise InputAudioError(f"Audio file not found: {path}")

        preprocessing_started = time.perf_counter()
        try:
            prepared = load_and_prepare(str(path), self.config)
        except Exception as error:
            raise InputAudioError(str(error)) from error
        preprocessing_seconds = time.perf_counter() - preprocessing_started

        return self._predict_prepared(
            prepared,
            transcript=transcript,
            preprocessing_seconds=preprocessing_seconds,
            total_started=total_started,
        )

    def predict_waveform(
        self,
        waveform: np.ndarray,
        sample_rate: int,
        *,
        transcript: str | None = None,
        transcription_language: str | None = None,
    ) -> EmotionPrediction:
        """Predict one complete mono utterance supplied as PCM samples."""
        total_started = time.perf_counter()
        preprocessing_started = time.perf_counter()

        try:
            prepared = prepare_waveform(waveform, sample_rate, self.config)
        except Exception as error:
            raise InputAudioError(str(error)) from error

        preprocessing_seconds = time.perf_counter() - preprocessing_started

        return self._predict_prepared(
            prepared,
            transcript=transcript,
            preprocessing_seconds=preprocessing_seconds,
            total_started=total_started,
            transcription_language=transcription_language,
        )

    def _predict_prepared(
        self,
        prepared: PreparedAudio,
        *,
        transcript: str | None,
        preprocessing_seconds: float,
        total_started: float,
        transcription_language: str | None = None,
    ) -> EmotionPrediction:
        if transcript is not None and not transcript.strip():
            raise InputAudioError("transcript must not be blank when supplied")

        with self._prediction_lock:
            transcription_seconds = 0.0

            if transcript is None:
                transcription_started = time.perf_counter()
                try:
                    if transcription_language is None:
                        transcript = self.extractors.transcribe(prepared.waveform)
                    else:
                        transcript = self.extractors.transcribe(
                            prepared.waveform, language=transcription_language
                        )
                except Exception as error:
                    raise FeatureExtractionError(
                        f"Whisper transcription failed: {error}"
                    ) from error
                transcription_seconds = time.perf_counter() - transcription_started

                if not transcript.strip():
                    raise FeatureExtractionError(
                        "Whisper returned an empty transcript for the utterance"
                    )

            feature_started = time.perf_counter()
            try:
                batch = self._extract_features(prepared.waveform, transcript)
            except Exception as error:
                if isinstance(error, InferenceEngineError):
                    raise
                raise FeatureExtractionError(
                    f"Feature extraction failed: {error}"
                ) from error
            feature_seconds = time.perf_counter() - feature_started

            model_started = time.perf_counter()
            try:
                with torch.inference_mode():
                    output = self.model(
                        batch["wavlm_hidden_states"],
                        batch["wavlm_mask"],
                        batch["bert_tokens"],
                        batch["bert_mask"],
                    )
            except Exception as error:
                raise InferenceEngineError(
                    f"SER model inference failed: {error}"
                ) from error
            model_seconds = time.perf_counter() - model_started

        probabilities = self._probability_map(output.logits)
        label_id = int(output.logits.detach().argmax(dim=-1).item())
        label = self.labels[label_id]
        branch_probabilities = {
            "audio": self._probability_map(output.audio_logits),
            "text": self._probability_map(output.text_logits),
            "fused": self._probability_map(output.fused_logits),
        }
        gate_values = output.gate_weights.detach().float().cpu().squeeze(0).tolist()

        if len(gate_values) != len(_BRANCH_NAMES):
            raise InferenceEngineError(
                "Model returned an unexpected number of reliability-gate weights"
            )

        timings = InferenceTimings(
            preprocessing=float(preprocessing_seconds),
            transcription=float(transcription_seconds),
            feature_extraction=float(feature_seconds),
            model=float(model_seconds),
            total=float(time.perf_counter() - total_started),
        )

        return EmotionPrediction(
            label_id=label_id,
            label=label,
            confidence=probabilities[label],
            probabilities=probabilities,
            transcript=transcript,
            duration_seconds=prepared.valid_samples / self.sample_rate,
            timings=timings,
            gate_weights={
                name: float(value)
                for name, value in zip(_BRANCH_NAMES, gate_values, strict=True)
            },
            branch_probabilities=branch_probabilities,
        )

    def _extract_features(
        self,
        waveform: np.ndarray,
        transcript: str,
    ) -> dict[str, torch.Tensor]:
        wavlm = np.asarray(self.extractors.wavlm_hidden_states(waveform))

        if wavlm.ndim != 3:
            raise FeatureExtractionError(
                "V2 WavLM features must have shape [layers, frames, dimension]"
            )

        expected_layers = len(self.config["wavlm_layer_indices"])
        if wavlm.shape[0] != expected_layers:
            raise FeatureExtractionError(
                f"Expected {expected_layers} WavLM layers, received {wavlm.shape[0]}"
            )

        wavlm_frames = int(self.config["wavlm_frames"])
        wavlm_length = min(int(wavlm.shape[1]), wavlm_frames)
        wavlm = pad_or_trim_2d(wavlm, wavlm_frames, axis=1).astype(
            np.float32,
            copy=False,
        )

        bert, bert_mask = self.extractors.bert_token_embeddings(transcript)
        bert = np.asarray(bert, dtype=np.float32)
        bert_mask = np.asarray(bert_mask, dtype=np.bool_)

        if bert.ndim != 2:
            raise FeatureExtractionError(
                "BERT features must have shape [tokens, dimension]"
            )
        if bert_mask.ndim != 1 or bert_mask.shape[0] != bert.shape[0]:
            raise FeatureExtractionError(
                "BERT attention mask does not match its tokens"
            )

        wavlm_tensor = torch.from_numpy(wavlm).unsqueeze(0).to(self.device)
        bert_tensor = torch.from_numpy(bert).unsqueeze(0).to(self.device)
        wavlm_mask = (
            torch.arange(wavlm_frames, device=self.device) < wavlm_length
        ).unsqueeze(0)
        bert_mask_tensor = torch.from_numpy(bert_mask).unsqueeze(0).to(self.device)

        return {
            "wavlm_hidden_states": wavlm_tensor,
            "wavlm_mask": wavlm_mask,
            "bert_tokens": bert_tensor,
            "bert_mask": bert_mask_tensor,
        }

    def _probability_map(self, logits: torch.Tensor) -> dict[str, float]:
        values = torch.softmax(logits.detach().float(), dim=-1).cpu().squeeze(0)

        if values.ndim != 1 or values.shape[0] != self.num_classes:
            raise InferenceEngineError(
                "Model logits do not match the checkpoint class count"
            )

        return {
            self.labels[index]: float(values[index].item())
            for index in range(self.num_classes)
        }

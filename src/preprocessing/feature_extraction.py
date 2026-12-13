# Copyright 2025-2026 Muhammad Nizwa, Nathan Valliant, Muhammad Mirza Wirya. All rights reserved.

"""
Frozen pretrained and MFCC-centered acoustic feature extraction.
"""

from __future__ import annotations

import logging

from importlib.metadata import PackageNotFoundError, version
from typing import Any, Mapping

import numpy as np
import librosa
import parselmouth
import torch

from scipy.stats import kurtosis, skew
from transformers import (
    AutoFeatureExtractor,
    BitsAndBytesConfig,
    DistilBertModel,
    DistilBertTokenizer,
    WavLMModel,
)

from src.precision import resolve_feature_precision, resolve_whisper_precision
from src.preprocessing.audio_preprocess import augment_audio, load_and_prepare

log = logging.getLogger(__name__)


def _package_version(distribution: str) -> str:
    try:
        return version(distribution)
    except PackageNotFoundError:
        return "not-installed"


def _transformer_load_kwargs(
    precision: str,
    device: torch.device,
) -> dict[str, Any]:
    non_quantized_dtype = torch.float16 if device.type == "cuda" else torch.float32

    if precision == "int8":
        return {
            "device_map": {"": str(device)},
            "quantization_config": BitsAndBytesConfig(load_in_8bit=True),
            "torch_dtype": non_quantized_dtype,
        }
    if precision == "fp16":
        return {"torch_dtype": torch.float16}

    return {"torch_dtype": torch.float32}


def _pad_or_trim_to_target_len(array: np.ndarray, target_len: int) -> np.ndarray:
    is_row = array.ndim == 2 and array.shape[0] == 1
    data = array.flatten()

    if len(data) < target_len:
        data = np.pad(data, (0, target_len - len(data)), constant_values=np.nan)
    else:
        data = data[:target_len]

    return data.reshape(1, -1) if is_row else data


def pad_or_trim_2d(
    array: np.ndarray,
    target_len: int,
    axis: int = 1,
    *,
    pad_value: float = 0.0,
) -> np.ndarray:
    current = array.shape[axis]

    if current < target_len:
        padding = [(0, 0)] * array.ndim
        padding[axis] = (0, target_len - current)
        return np.pad(array, padding, constant_values=pad_value)

    slices = [slice(None)] * array.ndim
    slices[axis] = slice(0, target_len)
    return array[tuple(slices)]


def extract_mfcc_features(
    waveform: np.ndarray, config: Mapping[str, Any]
) -> dict[str, np.ndarray]:
    sample_rate = int(config["target_sr"])
    hop_length = int(config["librosa_hop_length"])
    mfcc = librosa.feature.mfcc(
        y=waveform,
        sr=sample_rate,
        n_mfcc=config["n_mfcc"],
        hop_length=hop_length,
    )
    frame_count = mfcc.shape[1]

    delta = librosa.feature.delta(mfcc)
    delta2 = librosa.feature.delta(mfcc, order=2)

    mfcc_full = np.vstack((mfcc, delta, delta2))

    zcr = librosa.feature.zero_crossing_rate(waveform, hop_length=hop_length)
    rms = librosa.feature.rms(y=waveform, hop_length=hop_length)
    mel = librosa.feature.melspectrogram(
        y=waveform,
        sr=sample_rate,
        n_mels=config["n_mels"],
        hop_length=hop_length,
    )
    mel_db = librosa.power_to_db(mel, ref=np.max)

    sound = parselmouth.Sound(waveform, sampling_frequency=sample_rate)
    pitch = sound.to_pitch(time_step=hop_length / sample_rate)
    pitch_values = pitch.selected_array["frequency"].copy()
    pitch_values[pitch_values == 0] = np.nan

    zcr = _pad_or_trim_to_target_len(zcr, frame_count)
    rms = _pad_or_trim_to_target_len(rms, frame_count)
    pitch_values = _pad_or_trim_to_target_len(pitch_values, frame_count).reshape(1, -1)
    mfcc_sequence = np.vstack((mfcc_full, zcr, rms, pitch_values))

    # Co-attention cannot consume NaNs. Zero represents an unvoiced pitch frame;
    # the statistical functionals still receive the original NaN-aware tracks.
    mfcc_sequence = np.nan_to_num(
        mfcc_sequence,
        nan=0.0,
        posinf=0.0,
        neginf=0.0,
    )
    return {
        "mfcc_full": mfcc_full,
        "mfcc_seq": mfcc_sequence,
        "mel_db": mel_db,
        "zcr": zcr,
        "rms": rms,
        "pitch": pitch_values,
    }


def compute_stat_functionals(features: Mapping[str, np.ndarray]) -> np.ndarray:
    rows = np.vstack(
        (
            features["mfcc_full"],
            features["zcr"],
            features["rms"],
            features["pitch"],
        )
    )
    statistics: list[float] = []

    for row in rows:
        valid = row[~np.isnan(row)]

        if len(valid) == 0:
            valid = np.zeros(1)

        has_variance = len(valid) >= 2 and float(np.std(valid)) > 0.0
        skew_value = float(skew(valid)) if len(valid) >= 3 and has_variance else 0.0
        kurtosis_value = (
            float(kurtosis(valid)) if len(valid) >= 4 and has_variance else 0.0
        )
        statistics.extend(
            (
                float(np.mean(valid)),
                float(np.std(valid)),
                float(np.min(valid)),
                float(np.max(valid)),
                skew_value,
                kurtosis_value,
            )
        )

    return np.asarray(statistics, dtype=np.float32)


class FrozenFeatureExtractors:
    """
    Own the globally reused WavLM, DistilBERT, and Whisper models.
    """

    def __init__(self, config: Mapping[str, Any]):
        self.config = config
        self.device = torch.device(config["device"])
        device_type = self.device.type
        whisper_device_value = str(config.get("whisper_device", self.device))

        if whisper_device_value == "auto":
            whisper_device_value = str(self.device)

        self.whisper_device = torch.device(whisper_device_value)

        if self.whisper_device.type not in {"cpu", "cuda"}:
            raise ValueError(
                "whisper_device must resolve to a CPU or CUDA device, got "
                f"{self.whisper_device}"
            )

        requested_precisions = {
            "wavlm": str(config["wavlm_precision"]).lower(),
            "bert": str(config["bert_precision"]).lower(),
            "whisper": str(config["whisper_precision"]).lower(),
        }
        self.resolved_precisions = {
            "wavlm": resolve_feature_precision(
                requested_precisions["wavlm"], device_type
            ),
            "bert": resolve_feature_precision(
                requested_precisions["bert"], device_type
            ),
            "whisper": resolve_whisper_precision(
                requested_precisions["whisper"], self.whisper_device.type
            ),
        }

        log.info(
            "Resolved feature precision: WavLM=%s on %s, BERT=%s on %s, "
            "Whisper=%s on %s",
            self.resolved_precisions["wavlm"],
            self.device,
            self.resolved_precisions["bert"],
            self.device,
            self.resolved_precisions["whisper"],
            self.whisper_device,
        )

        wavlm_checkpoint = config["wavlm_checkpoint"]
        wavlm_revision = config["wavlm_revision"]

        log.info("Loading WavLM: %s@%s", wavlm_checkpoint, wavlm_revision)

        self.wavlm_processor = AutoFeatureExtractor.from_pretrained(
            wavlm_checkpoint,
            revision=wavlm_revision,
        )
        self.wavlm_model = WavLMModel.from_pretrained(
            wavlm_checkpoint,
            revision=wavlm_revision,
            **_transformer_load_kwargs(
                self.resolved_precisions["wavlm"],
                self.device,
            ),
        ).eval()

        if self.wavlm_model.config.model_type != "wavlm":
            raise TypeError("The configured acoustic checkpoint is not a WavLM model")

        actual_wavlm_dim = int(self.wavlm_model.config.hidden_size)
        configured_wavlm_dim = int(config["wavlm_dim"])
        if actual_wavlm_dim != configured_wavlm_dim:
            raise ValueError(
                "wavlm_dim does not match the checkpoint hidden size: "
                f"configured {configured_wavlm_dim}, checkpoint {actual_wavlm_dim}"
            )

        bert_checkpoint = config["bert_checkpoint"]
        bert_revision = config["bert_revision"]

        log.info("Loading DistilBERT: %s@%s", bert_checkpoint, bert_revision)

        self.bert_tokenizer = DistilBertTokenizer.from_pretrained(
            bert_checkpoint,
            revision=bert_revision,
        )
        self.bert_model = DistilBertModel.from_pretrained(
            bert_checkpoint,
            revision=bert_revision,
            **_transformer_load_kwargs(
                self.resolved_precisions["bert"],
                self.device,
            ),
        ).eval()

        actual_bert_dim = int(self.bert_model.config.dim)
        configured_bert_dim = int(config["bert_dim"])
        if actual_bert_dim != configured_bert_dim:
            raise ValueError(
                "bert_dim does not match the checkpoint hidden size: "
                f"configured {configured_bert_dim}, checkpoint {actual_bert_dim}"
            )

        if self.resolved_precisions["wavlm"] != "int8":
            self.wavlm_model.to(self.device)
        if self.resolved_precisions["bert"] != "int8":
            self.bert_model.to(self.device)

        for model in (self.wavlm_model, self.bert_model):
            for parameter in model.parameters():
                parameter.requires_grad_(False)

        self._whisper_model = None
        self._wavlm_input_dtype = (
            torch.float16
            if self.device.type == "cuda"
            and self.resolved_precisions["wavlm"] in {"fp16", "int8"}
            else torch.float32
        )

        uses_bitsandbytes = any(
            self.resolved_precisions[name] == "int8" for name in ("wavlm", "bert")
        )
        self.execution_metadata = {
            "device": str(self.device),
            "feature_devices": {
                "wavlm": str(self.device),
                "bert": str(self.device),
                "whisper": str(self.whisper_device),
            },
            "requested_precisions": requested_precisions,
            "resolved_precisions": dict(self.resolved_precisions),
            "backends": {
                "wavlm": (
                    "bitsandbytes"
                    if self.resolved_precisions["wavlm"] == "int8"
                    else "pytorch"
                ),
                "bert": (
                    "bitsandbytes"
                    if self.resolved_precisions["bert"] == "int8"
                    else "pytorch"
                ),
                "whisper": "pytorch",
            },
            "package_versions": {
                "torch": _package_version("torch"),
                "transformers": _package_version("transformers"),
                "bitsandbytes": (
                    _package_version("bitsandbytes") if uses_bitsandbytes else None
                ),
                "accelerate": (
                    _package_version("accelerate") if uses_bitsandbytes else None
                ),
                "openai-whisper": _package_version("openai-whisper"),
            },
        }

        self.resolved_revisions = {
            "wavlm": getattr(self.wavlm_model.config, "_commit_hash", None)
            or wavlm_revision,
            "bert": getattr(self.bert_model.config, "_commit_hash", None)
            or bert_revision,
            "whisper": (
                f"{config['whisper_checkpoint']}@"
                f"openai-whisper-{_package_version('openai-whisper')}"
            ),
        }

    def wavlm_hidden_states(self, waveform: np.ndarray) -> np.ndarray:
        inputs = self.wavlm_processor(
            waveform,
            sampling_rate=self.config["target_sr"],
            return_tensors="pt",
            padding=False,
        )
        # Every call contains one unpadded waveform, so all input positions are
        # valid. Dropping this redundant Boolean mask also avoids passing it
        # alongside WavLM's floating-point relative-position mask, a combination
        # deprecated by PyTorch's multi-head attention implementation.
        inputs.pop("attention_mask", None)
        inputs = {
            key: (
                value.to(self.device, dtype=self._wavlm_input_dtype)
                if value.is_floating_point()
                else value.to(self.device)
            )
            for key, value in inputs.items()
        }

        layer_indices = self.config.get("wavlm_layer_indices")

        with torch.no_grad():
            output = self.wavlm_model(
                **inputs,
                output_hidden_states=layer_indices is not None,
            )

        if layer_indices is None:
            return output.last_hidden_state.squeeze(0).cpu().numpy()

        hidden_states = output.hidden_states

        try:
            selected = [hidden_states[int(index)].squeeze(0) for index in layer_indices]
        except IndexError as error:
            raise ValueError(
                f"WavLM layer selection {layer_indices} exceeds checkpoint depth"
            ) from error

        return torch.stack(selected, dim=0).cpu().numpy()

    def bert_token_embeddings(self, text: str) -> tuple[np.ndarray, np.ndarray]:
        if not text or not text.strip():
            text = "[UNK]"

        inputs = self.bert_tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=self.config["bert_seq_len"],
            padding="max_length",
        )
        inputs = {key: value.to(self.device) for key, value in inputs.items()}

        with torch.no_grad():
            output = self.bert_model(**inputs)

        embeddings = output.last_hidden_state.squeeze(0).cpu().numpy()
        attention_mask = inputs["attention_mask"].squeeze(0).cpu().numpy()

        return embeddings, attention_mask

    def transcribe(self, audio: str | np.ndarray, *, language: str | None = None) -> str:
        if self._whisper_model is None:
            try:
                import whisper
            except ImportError as error:
                raise RuntimeError(
                    "Whisper transcription requires the openai-whisper package"
                ) from error

            checkpoint = self.config["whisper_checkpoint"]
            log.info(
                "Loading OpenAI Whisper (%s, %s on %s)...",
                checkpoint,
                self.resolved_precisions["whisper"],
                self.whisper_device,
            )
            self._whisper_model = whisper.load_model(
                checkpoint,
                device=str(self.whisper_device),
            ).eval()

        result = self._whisper_model.transcribe(
            audio,
            language=language or self.config["whisper_language"],
            temperature=0.0,
            beam_size=int(self.config["whisper_beam_size"]),
            condition_on_previous_text=False,
            fp16=self.resolved_precisions["whisper"] == "fp16",
        )

        if self.config.get("whisper_filter_unreliable"):
            return " ".join(
                segment["text"].strip()
                for segment in result["segments"]
                if segment["no_speech_prob"] <= 0.65
                and segment["avg_logprob"] >= -1.0
                and segment["compression_ratio"] <= 2.4
            ).strip()
        return str(result["text"]).strip()


def extract_sample(
    wav_path: str,
    transcript: str,
    config: Mapping[str, Any],
    extractors: FrozenFeatureExtractors,
    *,
    augmentation_seed: int | None = None,
    use_whisper_for_transcript: bool = False,
) -> dict[str, Any]:
    prepared = load_and_prepare(wav_path, config)
    waveform = prepared.waveform

    if augmentation_seed is not None:
        waveform = augment_audio(waveform, config, seed=augmentation_seed)

    wavlm = extractors.wavlm_hidden_states(waveform)

    if use_whisper_for_transcript or not transcript.strip():
        if use_whisper_for_transcript:
            # Keep ASR aligned with the exact resampled, trimmed, and
            # duration-capped waveform used by WavLM.
            transcript = extractors.transcribe(waveform)
        else:
            raise ValueError(f"Required transcript is missing for {wav_path}")

    bert, bert_attention_mask = extractors.bert_token_embeddings(transcript)

    if config["model_version"] == "v2":
        wavlm_length = min(wavlm.shape[1], int(config["wavlm_frames"]))
        wavlm = pad_or_trim_2d(wavlm, config["wavlm_frames"], axis=1)

        return {
            "wavlm_hidden_states": wavlm.astype(np.float32),
            "bert_tokens": bert.astype(np.float32),
            "transcript": transcript,
            "audio_num_samples": int(len(waveform)),
            "wavlm_length": wavlm_length,
            "bert_attention_mask": bert_attention_mask.astype(np.uint8),
        }

    mfcc = extract_mfcc_features(waveform, config)
    statistics = compute_stat_functionals(mfcc)

    mel_length = min(mfcc["mel_db"].shape[1], int(config["mel_frames"]))
    mfcc_length = min(mfcc["mfcc_seq"].shape[1], int(config["mfcc_frames"]))
    wavlm_length = min(wavlm.shape[0], int(config["wavlm_frames"]))

    mel_pad_value = float(np.nanmin(mfcc["mel_db"]))
    mel = pad_or_trim_2d(
        mfcc["mel_db"],
        config["mel_frames"],
        axis=1,
        pad_value=mel_pad_value,
    )

    mfcc_sequence = pad_or_trim_2d(mfcc["mfcc_seq"], config["mfcc_frames"], axis=1)
    wavlm = pad_or_trim_2d(wavlm.T, config["wavlm_frames"], axis=1).T

    statistics = np.nan_to_num(statistics, nan=0.0, posinf=0.0, neginf=0.0)

    return {
        "mel_db": mel.astype(np.float32),
        "mfcc_seq": mfcc_sequence.astype(np.float32),
        "wavlm": wavlm.astype(np.float32),
        "bert": bert.astype(np.float32),
        "stat": statistics,
        "transcript": transcript,
        "audio_num_samples": int(len(waveform)),
        "mel_length": mel_length,
        "mfcc_length": mfcc_length,
        "wavlm_length": wavlm_length,
        "bert_attention_mask": bert_attention_mask.astype(np.uint8),
    }


def compute_stat_dim(sample_features: list[dict[str, Any]]) -> int:
    if not sample_features:
        raise ValueError("Cannot infer stat_dim from an empty feature list")

    return int(sample_features[0]["stat"].shape[0])

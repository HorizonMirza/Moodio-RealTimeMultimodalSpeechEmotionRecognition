"""Stress-test the v2 inference engine with randomly generated audio."""

from __future__ import annotations

import argparse
import itertools
import math
import statistics
import time
import warnings
from pathlib import Path

import numpy as np


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Benchmark v2 SER inference with random or real audio chunks."
    )
    parser.add_argument("checkpoint", type=Path, help="Path to a v2 .pth checkpoint")
    parser.add_argument("--iterations", type=int, default=50)
    parser.add_argument("--warmup", type=int, default=5)
    parser.add_argument("--min-duration", type=float, default=3.0)
    parser.add_argument("--max-duration", type=float, default=6.0)
    parser.add_argument("--sample-rate", type=int, default=16_000)
    parser.add_argument("--device", default="auto", help="auto, cpu, cuda, or mps")
    parser.add_argument(
        "--audio-file",
        type=Path,
        help="Use sequential chunks from a real audio file instead of random noise.",
    )
    parser.add_argument(
        "--silence-threshold",
        type=float,
        default=0.005,
        help="Discard real-audio chunks with RMS below this value (default: 0.005).",
    )
    parser.add_argument(
        "--feature-precision",
        choices=("auto", "fp32", "fp16", "int8"),
        default=None,
        help="Feature-model precision. Defaults to fp32 on CPU.",
    )
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--with-whisper",
        action="store_true",
        help="Include Whisper transcription instead of using a dummy transcript.",
    )
    return parser


def percentile(values: list[float], percentile_value: float) -> float:
    return float(np.percentile(np.asarray(values), percentile_value))


def make_waveform(
    rng: np.random.Generator,
    sample_rate: int,
    minimum_duration: float,
    maximum_duration: float,
) -> np.ndarray:
    duration = rng.uniform(minimum_duration, maximum_duration)
    sample_count = round(duration * sample_rate)
    return rng.uniform(-0.1, 0.1, sample_count).astype(np.float32)


def load_audio_chunks(
    audio_path: Path,
    rng: np.random.Generator,
    sample_rate: int,
    minimum_duration: float,
    maximum_duration: float,
    silence_threshold: float,
) -> list[np.ndarray]:
    from scipy.io import wavfile
    from scipy.signal import resample_poly

    if not audio_path.is_file():
        raise ValueError(f"Audio file not found: {audio_path}")

    with warnings.catch_warnings():
        warnings.simplefilter("ignore", wavfile.WavFileWarning)
        original_sample_rate, waveform = wavfile.read(audio_path)
    if np.issubdtype(waveform.dtype, np.integer):
        limits = np.iinfo(waveform.dtype)
        if limits.min == 0:
            midpoint = float(limits.max + 1) / 2
            waveform = (waveform.astype(np.float32) - midpoint) / midpoint
        else:
            scale = float(max(abs(limits.min), limits.max))
            waveform = waveform.astype(np.float32) / scale
    else:
        waveform = waveform.astype(np.float32)

    if waveform.ndim == 2:
        waveform = waveform.mean(axis=1)
    if waveform.ndim != 1:
        raise ValueError(f"Unsupported WAV shape: {waveform.shape}")

    if original_sample_rate != sample_rate:
        divisor = math.gcd(original_sample_rate, sample_rate)
        waveform = resample_poly(
            waveform,
            sample_rate // divisor,
            original_sample_rate // divisor,
        ).astype(np.float32)
    chunks: list[np.ndarray] = []
    offset = 0
    minimum_samples = round(minimum_duration * sample_rate)

    while waveform.size - offset >= minimum_samples:
        duration = rng.uniform(minimum_duration, maximum_duration)
        chunk_samples = round(duration * sample_rate)
        chunk = waveform[offset : offset + chunk_samples]
        offset += chunk_samples

        rms = float(np.sqrt(np.mean(np.square(chunk, dtype=np.float64))))
        if rms >= silence_threshold:
            chunks.append(chunk)

    if not chunks:
        raise ValueError(
            "No usable speech chunks were found. Try lowering --silence-threshold."
        )
    return chunks


def validate_args(args: argparse.Namespace) -> None:
    if args.iterations < 1:
        raise ValueError("--iterations must be at least 1")
    if args.warmup < 0:
        raise ValueError("--warmup cannot be negative")
    if args.sample_rate < 1:
        raise ValueError("--sample-rate must be positive")
    if args.min_duration <= 0 or args.max_duration < args.min_duration:
        raise ValueError("duration range must satisfy 0 < min <= max")
    if args.silence_threshold < 0:
        raise ValueError("--silence-threshold cannot be negative")


def main() -> None:
    args = build_parser().parse_args()
    validate_args(args)

    # Import lazily so `python benchmark.py --help` stays fast.
    from inference import SERInferenceEngine

    rng = np.random.default_rng(args.seed)
    transcript = None if args.with_whisper else "The customer is calling for help."
    feature_precision = args.feature_precision
    if feature_precision is None and args.device.lower() == "cpu":
        # bitsandbytes INT8 is not reliable for WavLM on CPU.
        feature_precision = "fp32"

    print(f"Loading v2 checkpoint: {args.checkpoint}")
    initialization_started = time.perf_counter()
    engine = SERInferenceEngine(
        args.checkpoint,
        device=args.device,
        feature_precision=feature_precision,
    )
    initialization_seconds = time.perf_counter() - initialization_started

    if args.audio_file is None:
        def next_waveform() -> np.ndarray:
            return make_waveform(
                rng,
                args.sample_rate,
                args.min_duration,
                args.max_duration,
            )

        source_description = "random waveform"
    else:
        chunks = load_audio_chunks(
            args.audio_file,
            rng,
            args.sample_rate,
            args.min_duration,
            args.max_duration,
            args.silence_threshold,
        )
        chunk_iterator = itertools.cycle(chunks)

        def next_waveform() -> np.ndarray:
            return next(chunk_iterator)

        source_description = f"{args.audio_file} ({len(chunks)} usable chunks)"

    print(
        f"Device: {engine.device} | sample rate: {args.sample_rate} Hz | "
        f"duration: {args.min_duration:.1f}-{args.max_duration:.1f}s"
    )
    print(
        "Feature precision: "
        f"{engine.extractors.resolved_precisions['wavlm']} (WavLM), "
        f"{engine.extractors.resolved_precisions['bert']} (BERT)"
    )
    print(f"Audio source: {source_description}")
    print(
        f"Mode: {'SER + Whisper' if args.with_whisper else 'SER (dummy transcript)'} | "
        f"warmup: {args.warmup} | measured: {args.iterations}"
    )

    for _ in range(args.warmup):
        waveform = next_waveform()
        engine.predict_waveform(
            waveform,
            sample_rate=args.sample_rate,
            transcript=transcript,
        )

    latencies_ms: list[float] = []
    audio_seconds = 0.0
    stage_totals = {
        "preprocessing": 0.0,
        "transcription": 0.0,
        "feature_extraction": 0.0,
        "model": 0.0,
    }

    benchmark_started = time.perf_counter()
    for iteration in range(1, args.iterations + 1):
        waveform = next_waveform()
        prediction = engine.predict_waveform(
            waveform,
            sample_rate=args.sample_rate,
            transcript=transcript,
        )

        latencies_ms.append(prediction.timings.total * 1_000)
        audio_seconds += prediction.duration_seconds
        for stage in stage_totals:
            stage_totals[stage] += getattr(prediction.timings, stage)

        print(
            f"\rCompleted {iteration}/{args.iterations} | "
            f"last: {latencies_ms[-1]:.1f} ms",
            end="",
            flush=True,
        )

    wall_seconds = time.perf_counter() - benchmark_started
    print("\n")
    print("Results")
    print(f"  Engine initialization : {initialization_seconds:.3f} s")
    print(f"  Mean latency          : {statistics.fmean(latencies_ms):.2f} ms")
    print(f"  Median (p50)          : {percentile(latencies_ms, 50):.2f} ms")
    print(f"  p95 latency           : {percentile(latencies_ms, 95):.2f} ms")
    print(f"  p99 latency           : {percentile(latencies_ms, 99):.2f} ms")
    print(f"  Min / max             : {min(latencies_ms):.2f} / {max(latencies_ms):.2f} ms")
    print(f"  Throughput            : {args.iterations / wall_seconds:.2f} utterances/s")
    print(f"  Real-time factor      : {wall_seconds / audio_seconds:.3f}")
    print("  Mean stage latency:")
    for stage, total in stage_totals.items():
        print(f"    {stage:18}: {total / args.iterations * 1_000:.2f} ms")


if __name__ == "__main__":
    main()

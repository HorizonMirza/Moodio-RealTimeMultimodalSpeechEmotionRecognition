# Multimodal Speech-Emotion Recognition

Best model built for real

## Running local benchmark

```bash
python benchmark.py ".output/multimodal_ser_v2_plus/pretraining/pretraining_full_train_sessions_1-2-3-4_validation_session_5/training/best_multimodal_ser.pth" `
  --device cpu `
  --audio-file ".dataset/Customer_Call_Center/calls_audio/call_recording_20.wav" `
  --with-whisper `
  --warmup 2 `
  --iterations 10
```

## Raw benchmark result (CPU)

```bash
 Engine initialization : 4.546 s
  Mean latency          : 363.16 ms
  Median (p50)          : 366.44 ms
  p95 latency           : 397.04 ms
  p99 latency           : 403.31 ms
  Min / max             : 302.73 / 404.88 ms
  Throughput            : 2.75 utterances/s
  Real-time factor      : 0.071
  Mean stage latency:
    preprocessing     : 0.68 ms
    transcription     : 202.83 ms
    feature_extraction: 157.84 ms
    model             : 1.71 ms
```

## Raw benchmark result (GPU)

```bash
  Engine initialization : 4.884 s
  Mean latency          : 100.59 ms
  Median (p50)          : 102.18 ms
  p95 latency           : 116.95 ms
  p99 latency           : 118.25 ms
  Min / max             : 82.66 / 118.57 ms
  Throughput            : 9.93 utterances/s
  Real-time factor      : 0.020
  Mean stage latency:
    preprocessing     : 0.63 ms
    transcription     : 81.62 ms
    feature_extraction: 15.78 ms
    model             : 2.22 ms
```

## Commands

Inspect the CLI without loading models:

```bash
python main.py --help
```

Run full IEMOCAP pretraining for transfer: four training sessions and one
validation session, with no IEMOCAP test split:

```bash
python main.py --stage pretraining --pretraining-config config/default_v2_pretraining.json
```

Fine-tune on the call-center data, starting from the checkpoint tracked in this
repository. Omit the last option to use the output of the pretraining command:

```bash
python main.py --stage fine_tuning --finetuning-config config/default_v2_finetuning.json --finetuning-pretraining-checkpoint backend/checkpoints/best_multimodal_ser.pth
```

The architecture and encoder settings in the pretraining and fine-tuning configs
must match. Fine-tuning also requires at least 30 samples and 10 distinct
speakers per class.

Frozen feature precision is configured independently for each upstream model:

```json
"wavlm_precision": "auto",
"bert_precision": "auto",
"whisper_precision": "auto",
"amp_dtype": "fp16"
```

WavLM and BERT precision accept `auto`, `fp32`, `fp16`, or `int8`; `auto`
resolves to FP16 on CUDA and INT8 on CPU. They use native PyTorch for
floating-point execution and bitsandbytes for INT8. OpenAI Whisper accepts
`auto`, `fp32`, or `fp16`; `auto` resolves to FP16 on CUDA and FP32 on CPU.
Explicit FP16 execution is rejected on CPU. The resolved device, precision,
backend, and package versions are part of the feature-cache fingerprint and
checkpoint metadata.
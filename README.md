# Corrected Multimodal Speech-Emotion Baseline

This repository repairs the methodology and implementation in the archived
coursework notebook while preserving the original file as evidence. Active code
contains the corrected baseline, not compatibility paths for failed behavior.

- Original failures and remediation status: [`RESEARCH_FAILURE_AUDIT.md`](RESEARCH_FAILURE_AUDIT.md)
- Corrected experimental contract: [`VALID_BASELINE_PROTOCOL.md`](VALID_BASELINE_PROTOCOL.md)
- Notebook-to-code traceability: [`MIGRATION_MAP.md`](MIGRATION_MAP.md)
- Historical reference: [`.archive/old_research_ref.ipynb`](.archive/old_research_ref.ipynb)

This is still the old research idea made valid. It is not the later novel
research improvement.

## What is corrected

- Correct `WavLMModel` loading and resolved revision capture
- Real UAR (macro recall), separate macro F1, and fixed declared label sets
- Session-disjoint IEMOCAP validation and testing
- Three-seed, five-fold evaluation with uncertainty and saved predictions
- A real mask-aware mel branch
- MFCC, WavLM, BERT, and mel padding masks
- A 123-track temporal MFCC branch containing MFCC, delta, delta-delta,
  zero-crossing rate, RMS energy, and pitch
- Versioned, architecture-compatible checkpoints
- Fingerprint-guarded feature caches with explicit manual invalidation
- Original samples plus deterministic augmentation replicas for training only
- Matched call-center training/deployment transcript sources
- Group-safe call-center validity gates

## Layout

```text
Final_Project_Speech/
├── main.py
├── VALID_BASELINE_PROTOCOL.md
├── RESEARCH_FAILURE_AUDIT.md
├── MIGRATION_MAP.md
├── config/
│   ├── args_parser.py
│   ├── config_schema.py
│   ├── config_utils.py
│   ├── default_v1_pretraining.json
│   ├── default_v1_finetuning.json
│   ├── default_v2_pretraining.json
│   └── default_v2_finetuning.json
├── src/
│   ├── data.py
│   ├── preprocess.py
│   ├── features.py
│   ├── cache.py
│   ├── dataset.py
│   ├── metrics.py
│   ├── checkpoint.py
│   ├── trainer.py
│   ├── evaluation.py
│   ├── experiments.py
│   ├── inference.py
│   └── modules/
│       ├── co_attention.py
│       ├── mel_encoder.py
│       ├── multiscale_cnn.py
│       └── model.py
└── tests/
```

## Data requirements

```text
.dataset/
├── IEMOCAP/
│   ├── Session1/
│   └── ... Session5/
└── Customer Call Center Dataset + Analysis/
    ├── calls_audio/
    └── final_transcripts_enriched_v2.csv
```

The call-center CSV must include the configured independent grouping column
(`speaker_id` by default). The old 20-row data will intentionally fail the
minimum-data gate; this prevents invalid five-class results.

## Commands

Inspect the CLI without loading models:

```bash
python main.py --help
```

Run full IEMOCAP pretraining for transfer: four training sessions and one
validation session, with no IEMOCAP test split:

```bash
python main.py --stage pretraining \
  --pretraining-mode full \
  --pretraining-session-order '[1,2,3,4,5]' \
  --pretraining-seed 42
```

Run one speaker/session-disjoint benchmark fold with three training sessions,
one validation session, and one test session:

```bash
python main.py --stage pretraining \
  --pretraining-mode benchmark \
  --pretraining-session-order '[1,2,3,4,5]' \
  --pretraining-seed 42
```

Run a minimal pretraining pipeline test with one sample per configured emotion
class in each split. Only the sample counts and artifact names change; all
training configuration values remain unchanged:

```bash
python main.py --stage pretraining --test
```

Run call-center fine-tuning using the checkpoint configured in the selected
fine-tuning JSON:

```bash
python main.py --stage fine_tuning
```

Run both training stages in sequence. The pretraining checkpoint is passed
directly to fine-tuning:

```bash
python main.py --stage all \
  --pretraining-mode full \
  --pretraining-session-order '[1,2,3,4,5]' \
  --pretraining-seed 42 \
  --finetuning-seed 42
```

Use `--pretraining-config` or `--finetuning-config` to select another JSON
file. Every JSON field also has a stage-prefixed CLI override, such as
`--pretraining-epochs 20` or `--finetuning-lr 0.00001`. Results from a changed
protocol must use a distinct experiment identity. The JSON's `model_version`
selects the model, feature contract, objective, and training adapter.

Evaluation and result analysis are intentionally performed in Jupyter
notebooks, not by this training entry point.

The text modality has two independently configurable representations:

```json
"bert_branches": {
  "local_cnn": false,
  "global_cls": true
}
```

`local_cnn` detects local patterns across contextual token embeddings with the
multi-scale CNN. `global_cls` projects DistilBERT's contextual first token as a
global utterance representation. Exactly one branch must be enabled. Both
choices produce a 256-dimensional text representation, keeping the default
fusion width at 640 dimensions. Text-branch and classifier dropout both default
to 0.2.

The default acoustic configuration feeds the complete 123-track MFCC-centered
sequence into WavLM co-attention and disables the separate 738-dimensional
statistical-functionals branch. Set `model_modalities.stat` to `true` only for
the retrained statistical-branch comparison.

## Verification

Offline checks:

```bash
python -m unittest discover -s tests -v
python -m compileall -q config src main.py tests
python -m tabnanny config src tests main.py
```

The current local environment does not contain the heavy ML dependencies or
datasets, so numerical training has not been claimed. After selecting the final
CPU/CUDA platform, install the project, create a dependency lock, run the
PyTorch runtime tests, and only then execute the clean protocol.

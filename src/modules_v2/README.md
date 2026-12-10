# Modules v2

The neural modules remain independent of trainer and configuration code. The
repository selects them through `model_version: "v2"` in a stage config.

## Default architecture

`MultimodalSERModel` defaults to:

1. A learned convex mixture of four cached WavLM hidden layers.
2. A 768-to-128 acoustic projection.
3. Four learned acoustic queries that cross-attend to the projected WavLM
   sequence as keys and values.
4. Learned pooling across the four query states.
5. A 768-to-128 DistilBERT token projection and gated token pooling.
6. Compact interaction fusion over audio, text, elementwise agreement, and
   absolute disagreement.
7. Independent audio, text, and fused classifiers.
8. A per-sample reliability gate that combines the three logits.

`fusion_mode="query"` replaces interaction fusion with eight learned
text-then-audio query slots. This fusion choice is independent of the four
audio-only queries used by the acoustic encoder.

## Input contract

```python
wavlm_hidden_states: [batch, 4, audio_time, 768]
wavlm_mask:          [batch, audio_time]
bert_tokens:         [batch, text_time, 768]
bert_mask:           [batch, text_time]
```

The WavLM input may alternatively be a Python sequence containing four tensors
of shape `[batch, audio_time, 768]`. Masks use `True` for valid positions. Every
sample must contain at least one valid audio frame and text token.

The v2 feature profile caches the configured WavLM depths as
`[layers, time, 768]`; the default v2 configs select layers 3, 6, 9, and 12.

## Basic use

```python
from src.modules_v2 import MultimodalSERModel, MultimodalSERObjective

model = MultimodalSERModel(
    num_classes=4,
    fusion_mode="interaction",
)
objective = MultimodalSERObjective(
    label_smoothing=0.1,
    contrastive_weight=0.10,
    auxiliary_weight=0.20,
    fused_auxiliary_weight=0.05,
)

output = model(
    wavlm_hidden_states,
    wavlm_mask,
    bert_tokens,
    bert_mask,
)
losses = objective(output, targets)
losses.loss.backward()
```

`SERModelOutput` exposes final and branch logits, all three pooled embeddings,
gate weights, WavLM layer weights, acoustic query states and contribution
weights, text attention weights, modality presence flags, and optional
fusion-query states. `SERLossOutput` exposes every loss component separately.

## Objective

The default objective is:

```text
label-smoothed CE(final logits)
+ 0.10 * supervised contrastive loss(fused embedding)
+ 0.20 * (label-smoothed CE(audio logits) + label-smoothed CE(text logits))
+ 0.05 * label-smoothed CE(fused logits)
```

Auxiliary classification ignores a modality when it was removed by modality
dropout. The v2 training loader forms class-balanced batches so each contrastive
anchor has a same-class positive.

## Deliberate defaults

- `fusion_mode="interaction"`: the simpler fusion is the first experimental
  baseline; cross-modal learned queries are an explicit ablation. Acoustic
  query pooling remains active in either fusion mode.
- Modality dropout probabilities are zero: dropout must be enabled consciously
  after the deterministic model is audited.
- There is no MFCC, mel-spectrogram, statistical, Whisper, config, cache, or
  trainer dependency.
- There is no automatic loss computation inside the model forward pass. Model
  and objective are separate `nn.Module` objects so inference and transfer are
  not coupled to a training loss.

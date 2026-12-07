# Modules v2

This package is deliberately independent of the repository trainer and JSON
configuration. It contains only the proposed model components and objective so
they can be audited before feature extraction or training integration changes.

## Default architecture

`ReliabilityAwareSERModel` defaults to:

1. A learned convex mixture of four cached WavLM hidden layers.
2. A 768-to-128 acoustic projection.
3. Two residual multi-scale depthwise temporal blocks with kernel sizes
   `(3, 7, 15)`.
4. Attentive mean and standard-deviation pooling.
5. A 768-to-128 DistilBERT token projection and gated token pooling.
6. Compact interaction fusion over audio, text, elementwise agreement, and
   absolute disagreement.
7. Independent audio, text, and fused classifiers.
8. A per-sample reliability gate that combines the three logits.

The default interaction model has 757,272 trainable parameters for four output
classes. `fusion_mode="query"` replaces interaction fusion with eight learned
text-then-audio query slots and has 808,473 trainable parameters under the same
defaults.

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

The current repository feature extractor caches only WavLM's final layer. It
will need a later, separately audited change before this model can be connected
to the training pipeline.

## Basic use

```python
from src.modules_v2 import MultimodalSERObjective, ReliabilityAwareSERModel

model = ReliabilityAwareSERModel(
    num_classes=4,
    fusion_mode="interaction",
)
objective = MultimodalSERObjective(
    label_smoothing=0.1,
    contrastive_weight=0.10,
    auxiliary_weight=0.20,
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
gate weights, WavLM layer weights, acoustic and text attention weights, modality
presence flags, and optional query states. `SERLossOutput` exposes every loss
component separately.

## Objective

The default objective is:

```text
label-smoothed CE(final logits)
+ 0.10 * supervised contrastive loss(fused embedding)
+ 0.20 * (label-smoothed CE(audio logits) + label-smoothed CE(text logits))
```

Auxiliary classification ignores a modality when it was removed by modality
dropout. Supervised contrastive learning expects a future class-balanced batch
sampler; data sampling is intentionally outside this model-only package.

## Deliberate defaults

- `fusion_mode="interaction"`: the simpler fusion is the first experimental
  baseline; learned queries are an explicit ablation.
- Modality dropout probabilities are zero: dropout must be enabled consciously
  after the deterministic model is audited.
- There is no MFCC, mel-spectrogram, statistical, Whisper, config, cache, or
  trainer dependency.
- There is no automatic loss computation inside the model forward pass. Model
  and objective are separate `nn.Module` objects so inference and transfer are
  not coupled to a training loss.

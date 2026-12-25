"""Minimal forward-pass smoke test for modules_v2."""

from dataclasses import fields

import torch

from src.modules_v2 import MultimodalSERModel, MultimodalSERObjective


def show_shape(name: str, value: torch.Tensor) -> None:
    print(f"{name:<28} {tuple(value.shape)}")


def main() -> None:
    torch.manual_seed(42)

    batch_size = 8
    num_classes = 4
    num_wavlm_layers = 4
    audio_frames = 48
    text_tokens = 16
    backbone_dim = 768

    wavlm_hidden_states = torch.rand(
        batch_size,
        num_wavlm_layers,
        audio_frames,
        backbone_dim,
    )
    wavlm_mask = torch.ones(batch_size, audio_frames, dtype=torch.bool)
    bert_tokens = torch.rand(batch_size, text_tokens, backbone_dim)
    bert_mask = torch.ones(batch_size, text_tokens, dtype=torch.bool)
    targets = torch.tensor([0, 0, 1, 1, 2, 2, 3, 3])

    model = MultimodalSERModel(
        num_classes=num_classes,
        fusion_mode="interaction",
    ).eval()
    objective = MultimodalSERObjective().eval()

    total_params = sum(parameter.numel() for parameter in model.parameters())
    trainable_params = sum(
        parameter.numel() for parameter in model.parameters()
        if parameter.requires_grad
    )
    print(f"PARAMETERS\n{trainable_params:,} trainable / {total_params:,} total\n")

    print("INPUTS")
    show_shape("wavlm_hidden_states", wavlm_hidden_states)
    show_shape("wavlm_mask", wavlm_mask)
    show_shape("bert_tokens", bert_tokens)
    show_shape("bert_mask", bert_mask)
    show_shape("targets", targets)

    with torch.no_grad():
        output = model(
            wavlm_hidden_states,
            wavlm_mask,
            bert_tokens,
            bert_mask,
        )
        losses = objective(output, targets)

    print("\nOUTPUTS")
    for field in fields(output):
        value = getattr(output, field.name)
        if torch.is_tensor(value):
            show_shape(field.name, value)
        else:
            print(f"{field.name:<28} {value}")

    print("\nLOSSES")
    for field in fields(losses):
        value = getattr(losses, field.name)
        print(f"{field.name:<28} {value.item():.6f}")


if __name__ == "__main__":
    main()

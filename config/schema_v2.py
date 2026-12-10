"""Configuration keys used only by the v2 architecture and objective."""

V2_CONFIG_KEYS = {
    "embed_dim",
    "wavlm_layer_indices",
    "num_acoustic_query_heads",
    "fusion_mode",
    "num_queries",
    "num_attention_heads",
    "audio_modality_dropout",
    "text_modality_dropout",
    "label_smoothing",
    "contrastive_weight",
    "auxiliary_weight",
    "fused_auxiliary_weight",
    "contrastive_temperature",
    "classes_per_batch",
    "samples_per_class",
}

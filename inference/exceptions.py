"""Exceptions raised by the speech-emotion inference engine."""


class InferenceEngineError(RuntimeError):
    """Base class for inference-engine failures."""


class CheckpointError(InferenceEngineError):
    """The supplied checkpoint is missing, incompatible, or malformed."""


class InputAudioError(InferenceEngineError, ValueError):
    """The supplied audio cannot be used for inference."""


class FeatureExtractionError(InferenceEngineError):
    """A frozen upstream feature extractor failed."""

"""Frame microphone PCM for speech detection independently of WebSocket packet size."""

import numpy as np
import webrtcvad


class SpeechFrames:
    frame_seconds = 0.02

    def __init__(self, sample_rate: int):
        self.sample_rate = sample_rate
        self.frame_size = int(sample_rate * self.frame_seconds)
        self.vad = webrtcvad.Vad(2) if sample_rate in (8000, 16000, 32000, 48000) else None
        self.remainder = np.empty(0, dtype=np.float32)

    def feed(self, samples: np.ndarray):
        audio = np.concatenate((self.remainder, samples))
        frame_end = len(audio) - len(audio) % self.frame_size
        self.remainder = audio[frame_end:].copy()
        for start in range(0, frame_end, self.frame_size):
            frame = audio[start : start + self.frame_size]
            rms = float(np.sqrt(np.mean(np.square(frame))))
            is_speech = True
            if self.vad is not None:
                pcm16 = (np.clip(frame, -1.0, 1.0) * 32767).astype("<i2").tobytes()
                is_speech = self.vad.is_speech(pcm16, self.sample_rate)
            yield frame, is_speech and rms >= 0.0015

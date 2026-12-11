/**
 * Real-time microphone PCM (16kHz mono float32) WebSocket streamer for Moodio Backend.
 * Connects to FastAPI /api/health and /ws/stream (via Vite proxy or VITE_BACKEND_URL).
 */

const TARGET_SAMPLE_RATE = 16000;

function getHttpBase() {
  const envUrl = import.meta.env.VITE_BACKEND_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, '');
  return '';
}

function getWsUrl() {
  const envUrl = import.meta.env.VITE_BACKEND_URL?.trim();
  if (envUrl) {
    const clean = envUrl.replace(/\/+$/, '');
    return clean.replace(/^http/i, 'ws') + '/ws/stream';
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/stream`;
}

export async function fetchBackendHealth(timeoutMs = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getHttpBase()}/api/health`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Linear-interpolation resampler from browser AudioContext rate (usually 48kHz/44.1kHz) to 16kHz.
 */
function downsampleFloat32(input, inputRate, targetRate = TARGET_SAMPLE_RATE) {
  if (inputRate === targetRate) {
    return new Float32Array(input);
  }
  const ratio = inputRate / targetRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i += 1) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    output[i] = s0 + (s1 - s0) * frac;
  }
  return output;
}

export class MoodioAudioStreamClient {
  constructor({
    onPrediction,
    onError,
    onClose,
    slidingWindowSec = 2.0,
    detectionMode = 'interval',
  }) {
    this.onPrediction = onPrediction;
    this.onError = onError;
    this.onClose = onClose;
    this.slidingWindowSec = slidingWindowSec;
    this.detectionMode = detectionMode;

    this.ws = null;
    this.mediaStream = null;
    this.audioCtx = null;
    this.sourceNode = null;
    this.processorNode = null;
    this.stopped = false;
  }

  async start() {
    this.stopped = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      const err = new Error('Microphone API unavailable');
      err.code = 'MIC_UNAVAILABLE';
      throw err;
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
    } catch (micErr) {
      const err = new Error(micErr?.message || 'Microphone permission denied');
      err.code = 'MIC_DENIED';
      throw err;
    }

    const wsUrl = getWsUrl();
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      ws.binaryType = 'arraybuffer';
      this.ws = ws;

      const connectTimeout = setTimeout(() => {
        ws.close();
        reject(new Error('WebSocket connection timeout'));
      }, 10000);

      ws.onopen = () => {
        clearTimeout(connectTimeout);
        ws.send(
          JSON.stringify({
            type: 'config',
            detection_mode: this.detectionMode,
            sliding_window_sec: this.slidingWindowSec,
            sample_rate: TARGET_SAMPLE_RATE,
          })
        );
        resolve();
      };

      ws.onerror = () => {
        clearTimeout(connectTimeout);
        reject(new Error('WebSocket connection error'));
      };

      ws.onmessage = (event) => {
        if (this.stopped || typeof event.data !== 'string') return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'prediction') {
            this.onPrediction?.(msg);
          } else if (msg.type === 'error') {
            this.onError?.(msg.message || 'Backend inference error');
          }
        } catch {
          // Ignore malformed non-JSON messages
        }
      };

      ws.onclose = () => {
        if (!this.stopped) {
          this.onClose?.();
        }
      };
    });

    if (this.stopped) {
      this.stop();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioCtx();
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }

    this.sourceNode = this.audioCtx.createMediaStreamSource(this.mediaStream);
    this.processorNode = this.audioCtx.createScriptProcessor(4096, 1, 1);

    this.processorNode.onaudioprocess = (event) => {
      if (this.stopped || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const monoInput = event.inputBuffer.getChannelData(0);
      const pcm16k = downsampleFloat32(monoInput, this.audioCtx.sampleRate, TARGET_SAMPLE_RATE);
      this.ws.send(pcm16k.buffer);
    };

    this.sourceNode.connect(this.processorNode);
    // Connect to a silent GainNode so onaudioprocess fires without echoing mic to speakers
    const silentGain = this.audioCtx.createGain();
    silentGain.gain.value = 0;
    this.processorNode.connect(silentGain);
    silentGain.connect(this.audioCtx.destination);
  }

  updateConfig({ slidingWindowSec, detectionMode }) {
    if (slidingWindowSec !== undefined) this.slidingWindowSec = slidingWindowSec;
    if (detectionMode !== undefined) this.detectionMode = detectionMode;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'config',
          detection_mode: this.detectionMode,
          sliding_window_sec: this.slidingWindowSec,
          sample_rate: TARGET_SAMPLE_RATE,
        })
      );
    }
  }

  stop() {
    this.stopped = true;
    try {
      if (this.processorNode) {
        this.processorNode.disconnect();
        this.processorNode.onaudioprocess = null;
        this.processorNode = null;
      }
      if (this.sourceNode) {
        this.sourceNode.disconnect();
        this.sourceNode = null;
      }
      if (this.audioCtx) {
        this.audioCtx.close().catch(() => {});
        this.audioCtx = null;
      }
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
        this.mediaStream = null;
      }
      if (this.ws) {
        if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
          this.ws.close();
        }
        this.ws = null;
      }
    } catch {
      // Safe cleanup
    }
  }
}

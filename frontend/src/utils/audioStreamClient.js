/**
 * Real-time microphone PCM (16kHz mono float32) WebSocket streamer for Moodio Backend.
 * Connects to FastAPI /ws/stream (via Vite proxy or VITE_BACKEND_URL).
 */

const TARGET_SAMPLE_RATE = 16000;
const CAPTURE_BUFFER_SAMPLES = 1024;

function getWsUrl() {
  const envUrl = import.meta.env.VITE_BACKEND_URL?.trim();
  if (envUrl) {
    const clean = envUrl.replace(/\/+$/, '');
    return clean.replace(/^http/i, 'ws') + '/ws/stream';
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/stream`;
}

function createPcmResampler(inputRate) {
  if (inputRate === TARGET_SAMPLE_RATE) return (input) => new Float32Array(input);

  // Keep the interpolation phase across callbacks to avoid losing fractional samples.
  let nextPosition = 0;
  let previousSample = 0;

  return (input) => {
    const lastPosition = (input.length - 1) * TARGET_SAMPLE_RATE;
    const outputLength = Math.max(0, Math.floor((lastPosition - nextPosition) / inputRate) + 1);
    const output = new Float32Array(outputLength);
    for (let i = 0; i < outputLength; i += 1) {
      const position = nextPosition + i * inputRate;
      const index = Math.floor(position / TARGET_SAMPLE_RATE);
      const fraction = (position - index * TARGET_SAMPLE_RATE) / TARGET_SAMPLE_RATE;
      const start = index < 0 ? previousSample : input[index];
      const end = input[index + 1] ?? start;
      output[i] = start + (end - start) * fraction;
    }
    nextPosition += outputLength * inputRate - input.length * TARGET_SAMPLE_RATE;
    previousSample = input[input.length - 1];
    return output;
  };
}

export class MoodioAudioStreamClient {
  constructor({
    onPrediction,
    onError,
    onClose,
    slidingWindowSec = 2.0,
    detectionMode = 'interval',
    language = 'en',
  }) {
    this.onPrediction = onPrediction;
    this.onError = onError;
    this.onClose = onClose;
    this.slidingWindowSec = slidingWindowSec;
    this.detectionMode = detectionMode;
    this.language = language;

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

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      const err = new Error('Web Audio API unavailable');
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
    if (this.stopped) {
      this.stop();
      return;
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

      ws.onopen = () => this.sendConfig();

      ws.onerror = () => {
        clearTimeout(connectTimeout);
        reject(new Error('WebSocket connection error'));
      };

      ws.onmessage = (event) => {
        if (this.stopped || typeof event.data !== 'string') return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ready') {
            clearTimeout(connectTimeout);
            if (msg.model_loaded) resolve();
            else reject(new Error('Moodio model is not ready'));
          } else if (msg.type === 'prediction') {
            this.onPrediction?.(msg);
          } else if (msg.type === 'error') {
            this.onError?.(msg.message || 'Backend inference error');
          }
        } catch {
          // Ignore malformed non-JSON messages
        }
      };

      ws.onclose = () => {
        clearTimeout(connectTimeout);
        reject(new Error('WebSocket closed'));
        if (!this.stopped) {
          this.onClose?.();
        }
      };
    });

    if (this.stopped) {
      this.stop();
      return;
    }

    let audioContext;
    try {
      audioContext = new AudioCtx({ sampleRate: TARGET_SAMPLE_RATE });
    } catch {
      audioContext = new AudioCtx();
    }
    this.audioCtx = audioContext;
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }
    if (this.stopped) return;

    this.sourceNode = audioContext.createMediaStreamSource(this.mediaStream);
    this.processorNode = audioContext.createScriptProcessor(CAPTURE_BUFFER_SAMPLES, 1, 1);
    const resample = createPcmResampler(audioContext.sampleRate);

    this.processorNode.onaudioprocess = (event) => {
      if (this.stopped || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const monoInput = event.inputBuffer.getChannelData(0);
      const pcm16k = resample(monoInput);
      if (pcm16k.length > 0) this.ws.send(pcm16k.buffer);
    };

    this.sourceNode.connect(this.processorNode);
    // Connect to a silent GainNode so onaudioprocess fires without echoing mic to speakers
    const silentGain = audioContext.createGain();
    silentGain.gain.value = 0;
    this.processorNode.connect(silentGain);
    silentGain.connect(audioContext.destination);
  }

  updateConfig({ slidingWindowSec, detectionMode, language }) {
    if (slidingWindowSec !== undefined) this.slidingWindowSec = slidingWindowSec;
    if (detectionMode !== undefined) this.detectionMode = detectionMode;
    if (language !== undefined) this.language = language;
    this.sendConfig();
  }

  sendConfig() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'config',
          detection_mode: this.detectionMode,
          sliding_window_sec: this.slidingWindowSec,
          sample_rate: TARGET_SAMPLE_RATE,
          language: this.language,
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

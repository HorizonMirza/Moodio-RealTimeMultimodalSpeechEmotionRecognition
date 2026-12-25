# Moodio backend for Hugging Face Spaces (Docker, port 7860).
# This image serves the full API without the public gateway and transcribes English only.
# For the production dashboard, use deploy/awan/Dockerfile.
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=7860 \
    MOODIO_HOST=0.0.0.0 \
    MOODIO_DEVICE=cpu \
    MOODIO_WHISPER_MODEL=base.en \
    MOODIO_WHISPER_BEAM_SIZE=3 \
    HF_HOME=/tmp/hf_cache \
    XDG_CACHE_HOME=/tmp/cache \
    TORCH_HOME=/tmp/torch \
    MPLCONFIGDIR=/tmp/matplotlib

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libsndfile1 \
    git \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user (UID 1000 required by Hugging Face Spaces)
RUN useradd -m -u 1000 user
WORKDIR /app

# Install CPU-only PyTorch first to keep the image small
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu

# Install FastAPI + WebSocket + Multimodal SER inference dependencies
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt && \
    pip install --no-cache-dir \
      "openai-whisper>=20250625" \
      "librosa>=0.10,<1" \
      "praat-parselmouth>=0.4,<1" \
      "pyroomacoustics>=0.8,<1" \
      "pandas>=2.0,<3" \
      "scipy>=1.12,<2" \
      "scikit-learn>=1.4,<2" \
      "transformers>=4.40,<6"

# Copy inference core & backend code + model checkpoint
COPY --chown=user:user config /app/config
COPY --chown=user:user inference /app/inference
COPY --chown=user:user src /app/src
COPY --chown=user:user backend /app/backend

RUN mkdir -p /tmp/hf_cache /tmp/cache /tmp/torch /tmp/matplotlib && \
    chown -R user:user /tmp/hf_cache /tmp/cache /tmp/torch /tmp/matplotlib

USER user
EXPOSE 7860

CMD ["sh", "-c", "python -m uvicorn backend.server:app --host 0.0.0.0 --port ${PORT:-7860}"]

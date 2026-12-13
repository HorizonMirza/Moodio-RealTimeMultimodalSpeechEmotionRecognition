FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MOODIO_DEVICE=cpu \
    MOODIO_WHISPER_MODEL=base.en \
    MOODIO_PUBLIC_DASHBOARD_ORIGIN=https://moodio-cs.vercel.app \
    OMP_NUM_THREADS=2 \
    MKL_NUM_THREADS=2 \
    XDG_CACHE_HOME=/home/moodio/.cache \
    HF_HOME=/home/moodio/.cache/huggingface \
    TORCH_HOME=/home/moodio/.cache/torch \
    MPLCONFIGDIR=/home/moodio/.cache/matplotlib

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates ffmpeg libsndfile1 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 1000 moodio

WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu \
    && pip install --no-cache-dir -r backend/requirements.txt \
       'openai-whisper>=20250625' 'librosa>=0.10,<1' 'praat-parselmouth>=0.4,<1' \
       'pyroomacoustics>=0.8,<1' 'pandas>=2,<3' 'scipy>=1.12,<2' \
       'scikit-learn>=1.4,<2' 'transformers>=4.40,<6'

COPY backend/ backend/
COPY config/ config/
COPY inference/ inference/
COPY src/ src/
COPY LICENSE .
COPY deploy/awan/run.py deploy/awan/warm_dashboard.py deploy/awan/warmup.wav ./

USER moodio
RUN python -c 'from backend.server import engine_service; status = engine_service.load(); assert status["model_loaded"], status["error"]' \
    && python -c 'import whisper; whisper.load_model("base.en", device="cpu")'

ENV HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1
EXPOSE 7860
CMD ["python", "run.py"]
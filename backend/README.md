# Backend Moodio

Server FastAPI dan WebSocket yang menerima audio mikrofon dari `frontend/`,
membuat transkrip, dan memprediksi emosi `angry`, `happy`, `sad`, atau `neutral`
melalui `SERInferenceEngine` di `inference/engine.py`.

## Menjalankan untuk pengembangan

Siapkan Python 3.11 atau lebih baru dan Node.js. Jalankan dari folder utama
repository:

```bash
pip install -e .
pip install -r backend/requirements.txt
uvicorn backend.server:app --host 127.0.0.1 --port 8008
```

Checkpoint model sudah tersedia di `backend/checkpoints/`. Saat pertama kali
berjalan, server mengunduh model publik WavLM, DistilBERT, dan Whisper. Server
siap jika `http://127.0.0.1:8008/api/health` menampilkan `"model_loaded": true`.

Jalankan frontend di terminal lain, lalu buka `http://localhost:5173/app`:

```bash
npm --prefix frontend ci
npm --prefix frontend run dev
```

## Alamat API

| Alamat | Fungsi |
| --- | --- |
| `GET /api/health` | Status server dan model |
| `WS /ws/stream` | Audio PCM float32 masuk, transkrip dan emosi keluar |
| `POST /api/predict/pcm` | Prediksi satu potongan audio |
| `POST /api/reload` | Memuat ulang checkpoint |

Server ini tidak memakai autentikasi. Jangan membukanya langsung ke internet.
Untuk akses publik gunakan `backend/funnel_gateway.py`, yang hanya meneruskan
`/api/health` dan `/ws/stream` dari dashboard Moodio.

## Pengaturan

Semua pengaturan bersifat opsional dan dibaca dari environment variable.

| Nama | Bawaan | Fungsi |
| --- | --- | --- |
| `MOODIO_CHECKPOINT_PATH` | `backend/checkpoints/best_multimodal_ser.pth` | Lokasi checkpoint |
| `MOODIO_DEVICE` | `auto` | `auto`, `cpu`, atau `cuda` |
| `MOODIO_WHISPER_MODEL` | `base` | Model Whisper |
| `MOODIO_WHISPER_BEAM_SIZE` | `3` | Lebar pencarian Whisper |
| `MOODIO_SILENCE_RMS` | `0.006` | Batas volume yang dianggap hening |
| `MOODIO_CONTEXT_SEC` | `6.0` | Panjang konteks audio dalam detik |

## Cara pemasangan lain

- [Windows](WINDOWS.md)
- [Windows dengan GPU NVIDIA](../deploy/local-gpu/SETUP.md)
- [VPS dengan Docker](../deploy/awan/README.md)

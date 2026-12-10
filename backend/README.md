# Moodio Real-Time Inference Backend

Server FastAPI + WebSocket yang menghubungkan `frontend/` langsung ke `inference/engine.py` (`SERInferenceEngine`) **tanpa mengubah file training/model yang sudah ada di repository**.

## 1. Letakkan File Model (`.pth`)
Taruh file checkpoint hasil pretraining IEMOCAP (4 emosi: `angry`, `happy`, `sad`, `neutral`) ke:
```
backend/checkpoints/best_multimodal_ser.pth
```
*(Atau atur environment variable `MOODIO_CHECKPOINT_PATH=/path/to/best_multimodal_ser.pth`)*

## 2. Install Dependency Backend
Jalankan dari folder root repository:
```powershell
pip install -r backend/requirements.txt
```
*(Pastikan dependency model utama dari `pyproject.toml` seperti `torch`, `transformers`, `openai-whisper`, `librosa` juga sudah terpasang di environment Python Anda.)*

## 3. Jalankan Server Backend
Jalankan dari folder root repository:
```powershell
uvicorn backend.server:app --host 127.0.0.1 --port 8000
```

## 4. Jalankan Frontend
Di terminal terpisah:
```powershell
cd frontend
npm run dev
```
- Jika backend aktif & file `.pth` terdeteksi (`GET http://127.0.0.1:8000/api/health` → `"model_loaded": true`), tombol **`START MIC`** otomatis merekam mikrofon asli (PCM 16kHz) dan mengirimkannya lewat WebSocket `ws://127.0.0.1:8000/ws/stream` ke model `SERInferenceEngine`.
- Jika backend belum dijalankan atau file `.pth` belum ditaruh di `backend/checkpoints/`, frontend otomatis fallback ke mode simulasi demo agar UI tetap bisa digunakan dengan lancar.

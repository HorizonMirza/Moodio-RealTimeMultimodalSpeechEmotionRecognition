# DEPLOYMENT.md — Moodio Local & Production Deployment Guide

## 1. Production

| Part | Platform | Built from | Address |
|---|---|---|---|
| Website | Vercel | `frontend/` | [moodio-cs.vercel.app](https://moodio-cs.vercel.app) |
| API | VPS with Docker and Tailscale Funnel | `deploy/awan/Dockerfile` | [Health check](https://moodio-backend.tail742318.ts.net/api/health) |

Every push to `main` deploys the website. The API is updated by hand, as described below.

### Website settings
| Vercel setting | Value |
|---|---|
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| `VITE_BACKEND_URL` | HTTPS address of the API |

Vercel reads `VITE_BACKEND_URL` during the build, so deploy again after changing it.

### API on a VPS
The current server runs Ubuntu 24.04 with 2 vCPU and 4 GB of RAM. It needs Docker Engine and a Tailscale account that allows Funnel.

Build the image from the root of a Git checkout. The build downloads every model, including multilingual Whisper `base`.
```bash
git archive HEAD backend config inference src deploy/awan LICENSE |
  docker build -f deploy/awan/Dockerfile -t moodio-backend:awan -
```

Each release also publishes this image. To skip the build, pull it and use its name in the next command.
```bash
docker pull ghcr.io/horizonmirza/moodio-backend:latest
```

Start the container.
```bash
docker run -d --name moodio-backend-warm --restart unless-stopped \
  --publish 127.0.0.1:18808:7860 \
  --log-opt max-size=10m --log-opt max-file=3 \
  moodio-backend:awan
```

The server processes a short speech sample before it reports that the model is ready. Wait until the health check returns `"model_loaded": true`, then open the public address.
```bash
curl -fsS http://127.0.0.1:18808/api/health
```
```bash
sudo tailscale funnel --bg http://127.0.0.1:18808
```

Use the HTTPS address from `tailscale funnel status` as `VITE_BACKEND_URL`. The gateway accepts only `https://moodio-cs.vercel.app`. For another website address, set `MOODIO_PUBLIC_DASHBOARD_ORIGIN` on the container.

To test a new version while the current one is running, use another container name and port. Move the public address after the new version works.

### Releases
Publish a GitHub release with a new tag such as `v1.0.1`. The [release workflow](../.github/workflows/release.yml) builds the image, checks that the model starts, and publishes it to GitHub Packages.

## 2. Run Locally
You need Python 3.11 or newer and Node.js 20 or newer. Run the commands from the repository root. The checkpoint is included, and the first start downloads the public WavLM, DistilBERT, and Whisper models.

Start the backend.
```bash
python -m venv .venv
source .venv/bin/activate
pip install -e .
pip install -r backend/requirements.txt
uvicorn backend.server:app --host 127.0.0.1 --port 8008
```

Then start the interface in a second terminal.
```bash
npm --prefix frontend ci
npm --prefix frontend run dev
```
Open <http://localhost:5173/app>. The development server sends `/api` and `/ws` to port 8008.

The backend has no authentication, so keep it on `127.0.0.1`. `backend/funnel_gateway.py` is the public entry point. It accepts only the Moodio website and forwards only `/api/health` and `/ws/stream`.

### Backend settings
All of these environment variables are optional.

| Name | Default | Purpose |
|---|---|---|
| `MOODIO_CHECKPOINT_PATH` | `backend/checkpoints/best_multimodal_ser.pth` | Emotion model to load |
| `MOODIO_DEVICE` | `auto` | `auto`, `cpu`, or `cuda` |
| `MOODIO_WHISPER_MODEL` | `base` | Whisper model |
| `MOODIO_WHISPER_BEAM_SIZE` | `3` | Whisper beam size |
| `MOODIO_SILENCE_RMS` | `0.006` | Volume treated as silence |
| `MOODIO_CONTEXT_SEC` | `6.0` | Audio context in seconds |

## 3. Run on Windows
The launchers in the repository root start the website and the model together.

| Launcher | Use |
|---|---|
| `Buka Moodio.cmd` | Local dashboard on the CPU |
| `Buka Moodio Publik.cmd` | Local model for the public dashboard |
| `Buka Moodio GPU Lokal.cmd` | Local dashboard on an NVIDIA GPU |

### CPU
Run these commands once in PowerShell. Leave `VITE_BACKEND_URL` unset.
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build
```
Double-click `Buka Moodio.cmd` to open <http://127.0.0.1:8765/app>. Logs are written to `.moodio-runtime/`.

### Public dashboard from a laptop
1. Install Tailscale and sign in.
2. Double-click `Buka Moodio Publik.cmd`.
3. Run `tailscale funnel --bg http://127.0.0.1:18808` and use its HTTPS address as `VITE_BACKEND_URL` in Vercel.

Keep the laptop awake and online. After restarting Windows, open the launcher again.

### NVIDIA GPU
You need a [driver that supports CUDA 12.4](https://docs.nvidia.com/cuda/archive/12.4.0/cuda-toolkit-release-notes/index.html) and Node.js. Run the setup once, and again after changing the frontend or the dependencies.
```powershell
.\deploy\local-gpu\Setup.ps1
```
Double-click `Buka Moodio GPU Lokal.cmd` to open <http://127.0.0.1:8766/app>. Everything it installs stays in `.moodio-runtime/local-gpu/`.

## 4. Common Problems
| Problem | Cause and fix |
|---|---|
| Live transcription is unavailable | The backend is not running or is still loading. Check `/api/health` |
| The public website cannot connect | `VITE_BACKEND_URL` is wrong, or the website address differs from `MOODIO_PUBLIC_DASHBOARD_ORIGIN` |
| The first start is slow | The public models are still being downloaded |
| A Windows launcher reports a missing build | Run `npm --prefix frontend run build` |

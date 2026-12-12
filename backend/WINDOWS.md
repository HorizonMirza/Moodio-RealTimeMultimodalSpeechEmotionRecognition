# Run Moodio on Windows

The Windows launcher serves the frontend and the audio model from one local process. An optional gateway lets the Vercel dashboard use this process over Tailscale Funnel. The model checkpoint is part of the repository. The first run may download the public pretrained models.

## One-time setup

Install Python 3.11 or newer and Node.js, then run these commands from the repository root in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build
```

Leave `VITE_BACKEND_URL` unset for the local build so the browser uses the local server. Double-click `Buka Moodio.cmd` to start the model and open `http://127.0.0.1:8765/app`. Logs are written to `.moodio-runtime/`.

## Connect the public dashboard

1. Install and sign into Tailscale. Double-click `Buka Moodio Publik.cmd` to start the local model and the gateway. The gateway listens on `127.0.0.1:18808` and serves only `/api/health` and `/ws/stream`.
2. Enable Funnel for this device and run `tailscale funnel --bg http://127.0.0.1:18808`. Check that the HTTPS URL returned by Tailscale reports `model_loaded: true` at `/api/health`.
3. Use that HTTPS URL as `VITE_BACKEND_URL` in the Vercel Production environment and redeploy the frontend. Open the public dashboard and verify that **Start Mic** produces a transcript from speech. The default browser origin allowed by the gateway is `https://moodio-cs.vercel.app`. For a different frontend domain, set `MOODIO_PUBLIC_DASHBOARD_ORIGIN` before starting the public launcher.

The laptop needs to stay awake and online while the public dashboard is in use. After restarting Windows, double-click `Buka Moodio Publik.cmd` again. The background Funnel configuration is retained by Tailscale.

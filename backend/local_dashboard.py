"""Launch the packaged Moodio dashboard and inference server on this PC."""

import asyncio
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import ProxyHandler, build_opener
import webbrowser

from backend.config import (
    LOCAL_DASHBOARD_ORIGIN,
    LOCAL_DASHBOARD_PORT,
    LOOPBACK_HOST,
    PUBLIC_DASHBOARD_ORIGIN,
    PUBLIC_GATEWAY_PORT,
    REPO_ROOT,
)


DIST = Path(os.getenv("MOODIO_FRONTEND_DIST", REPO_ROOT / "frontend" / "dist"))
LOG_DIR = Path(os.getenv("MOODIO_RUNTIME_DIR", REPO_ROOT / ".moodio-runtime"))
LOG_FILE = LOG_DIR / "moodio-local.log"
STATUS_URL = f"{LOCAL_DASHBOARD_ORIGIN}/api/local/status"
LOOPBACK_HTTP = build_opener(ProxyHandler({}))


def serve():
    os.environ.setdefault("MOODIO_DEVICE", "cpu")

    import uvicorn
    from starlette.datastructures import Headers
    from starlette.exceptions import HTTPException
    from starlette.staticfiles import StaticFiles

    if os.getenv("MOODIO_MODEL_WARMUP") == "1":
        from deploy.awan.warm_dashboard import app, engine_service
    else:
        from backend.dashboard_api import app, engine_service

    class DashboardFiles(StaticFiles):
        async def get_response(self, path, scope):
            if path.rstrip("/") in {".", "app", "welcome"}:
                return await super().get_response("index.html", scope)
            try:
                return await super().get_response(path, scope)
            except HTTPException as error:
                reserved_paths = {"api", "ws", "assets"}
                accept = Headers(scope=scope).get("accept", "")
                if (
                    error.status_code != 404
                    or path.split("/", 1)[0] in reserved_paths
                    or "text/html" not in accept
                ):
                    raise
                return await super().get_response("index.html", scope)

    @app.get("/api/local/status", include_in_schema=False)
    async def local_status():
        return {"application": "moodio-local", "model_loaded": engine_service.is_ready}

    app.mount("/", DashboardFiles(directory=DIST, html=True), name="dashboard")
    uvicorn.run(app, host=LOOPBACK_HOST, port=LOCAL_DASHBOARD_PORT, access_log=False)


async def prepare_models():
    from deploy.awan.warm_dashboard import app

    async with app.router.lifespan_context(app):
        print("Model Moodio sudah tersimpan di cache lokal.", flush=True)


def model_status():
    try:
        with LOOPBACK_HTTP.open(STATUS_URL, timeout=2) as response:
            status = json.load(response)
    except (HTTPError, ValueError) as error:
        raise RuntimeError(f"Port {LOCAL_DASHBOARD_PORT} sedang dipakai aplikasi lain.") from error
    except (URLError, TimeoutError):
        return None

    if not isinstance(status, dict) or status.get("application") != "moodio-local":
        raise RuntimeError(f"Port {LOCAL_DASHBOARD_PORT} sedang dipakai aplikasi lain.")
    return bool(status.get("model_loaded"))


def launch_background(args: list[str], log_path: Path) -> subprocess.Popen:
    log_path.parent.mkdir(exist_ok=True)
    with log_path.open("ab") as log:
        return subprocess.Popen(
            [sys.executable, "-B", "-u", "-m", *args],
            cwd=REPO_ROOT,
            stdin=subprocess.DEVNULL,
            stdout=log,
            stderr=subprocess.STDOUT,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )


def start(open_browser):
    if not (DIST / "index.html").is_file():
        raise RuntimeError("Build dashboard belum tersedia. Jalankan npm --prefix frontend run build.")

    ready = model_status()
    if ready is None:
        print("Menyalakan Moodio dan memuat model suara...", flush=True)
        process = launch_background(["backend.local_dashboard", "--serve"], LOG_FILE)
        deadline = time.monotonic() + 150
        while ready is None and time.monotonic() < deadline and process.poll() is None:
            time.sleep(1)
            ready = model_status()

    if not ready:
        raise RuntimeError(f"Model belum bisa dimuat. Log tersedia di {LOG_FILE}")

    url = f"{LOCAL_DASHBOARD_ORIGIN}/app"
    print(f"Moodio siap: {url}", flush=True)
    if open_browser:
        webbrowser.open(url)


def gateway_ready():
    url = f"http://{LOOPBACK_HOST}:{PUBLIC_GATEWAY_PORT}/api/health"
    try:
        with LOOPBACK_HTTP.open(url, timeout=3) as response:
            if response.headers.get("X-Moodio-Gateway") != "1":
                raise RuntimeError(f"Port {PUBLIC_GATEWAY_PORT} sedang dipakai aplikasi lain.")
            return json.load(response).get("model_loaded") is True
    except (URLError, TimeoutError):
        return False


def start_public(open_browser):
    start(open_browser=False)
    if not gateway_ready():
        with socket.socket() as probe:
            if probe.connect_ex((LOOPBACK_HOST, PUBLIC_GATEWAY_PORT)) == 0:
                raise RuntimeError(f"Gateway di port {PUBLIC_GATEWAY_PORT} belum siap.")
        gateway_log = LOG_DIR / "moodio-public.log"
        process = launch_background(
            [
                "uvicorn", "backend.funnel_gateway:app", "--host", LOOPBACK_HOST,
                "--port", str(PUBLIC_GATEWAY_PORT), "--ws-max-size", "65536", "--no-access-log",
            ],
            gateway_log,
        )
        for _ in range(20):
            if gateway_ready():
                break
            if process.poll() is not None:
                raise RuntimeError(f"Gateway belum siap. Periksa {gateway_log}")
            time.sleep(1)
        else:
            raise RuntimeError(f"Gateway belum siap. Periksa {gateway_log}")

    print("Backend untuk dashboard publik siap. Pastikan Tailscale tetap terhubung.")
    if open_browser:
        webbrowser.open(f"{PUBLIC_DASHBOARD_ORIGIN}/app")


if __name__ == "__main__":
    if "--serve" in sys.argv:
        serve()
    else:
        try:
            if "--prepare-models" in sys.argv:
                asyncio.run(prepare_models())
            else:
                launch = start_public if "--public" in sys.argv else start
                launch(open_browser="--no-browser" not in sys.argv)
        except (OSError, RuntimeError) as error:
            print(error, file=sys.stderr)
            raise SystemExit(1) from error

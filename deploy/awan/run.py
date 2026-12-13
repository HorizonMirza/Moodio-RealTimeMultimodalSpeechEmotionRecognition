"""Run the model on loopback and expose the existing Moodio gateway."""

import os
import signal
import subprocess
import sys
from threading import Event


def launch(module, host, port):
    return subprocess.Popen([
        sys.executable, "-m", "uvicorn", module, "--host", host, "--port", str(port),
        "--ws-max-size", "65536", "--no-access-log",
    ])


def main():
    model_port = int(os.environ.get("MOODIO_LOCAL_PORT", "8765"))
    gateway_port = int(os.environ.get("PORT", "7860"))
    gateway_host = os.environ.get("MOODIO_GATEWAY_HOST", "0.0.0.0")
    if model_port == gateway_port:
        raise ValueError("Moodio model and gateway must use separate ports")

    stopping = Event()
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, lambda *_: stopping.set())

    processes = []
    try:
        processes.append(launch("warm_dashboard:app", "127.0.0.1", model_port))
        processes.append(launch("backend.funnel_gateway:app", gateway_host, gateway_port))
        while not stopping.wait(0.25):
            for process in processes:
                code = process.poll()
                if code is not None:
                    return code or 1
        return 0
    finally:
        for process in processes:
            if process.poll() is None:
                process.terminate()
        for process in processes:
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()


if __name__ == "__main__":
    sys.exit(main())

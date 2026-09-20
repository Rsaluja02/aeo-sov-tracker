"""
dev.py — One-command dev launcher
Starts the Python backend API and opens the Vite dev server.
Usage:  py dev.py
"""
import subprocess
import sys
import os
import threading
import webbrowser
import time

REPO = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.join(REPO, "frontend")

def run_backend():
    subprocess.run(
        [sys.executable, os.path.join(REPO, "backend", "api.py")],
        cwd=REPO,
    )

def run_frontend():
    npm = "npm.cmd" if sys.platform == "win32" else "npm"
    subprocess.run([npm, "run", "dev"], cwd=FRONTEND)

if __name__ == "__main__":
    print("\n  ⚡ AEO SOV Tracker — Dev Server")
    print("  ──────────────────────────────────")
    print("  Backend  → http://localhost:8000")
    print("  Frontend → http://localhost:5173")
    print("  Press Ctrl+C to stop both\n")

    t_backend = threading.Thread(target=run_backend, daemon=True)
    t_backend.start()

    time.sleep(1.5)  # Let backend start first

    # Open browser after a short delay
    threading.Timer(3, lambda: webbrowser.open("http://localhost:5173")).start()

    run_frontend()

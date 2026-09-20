"""
AEO SOV Tracker - Python Backend API
=====================================
Lightweight HTTP API server bridging sov_tracker.py with the React frontend.
Uses Python standard library only (no FastAPI required) with optional FastAPI
if installed for better performance.

Endpoints:
  GET  /api/config          - Load config.json
  POST /api/config          - Update config.json
  GET  /api/audit/history   - List past audit reports
  GET  /api/audit/latest    - Load the most recent audit report
  POST /api/audit/run       - Run a live audit (streams results)
  GET  /api/sample          - Return sample data for demo mode
"""

import json
import os
import sys
import glob
import subprocess
import threading
from datetime import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

# ── Config ──────────────────────────────────────────────────────────────────
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_DIR = os.path.dirname(BACKEND_DIR)
CONFIG_PATH = os.path.join(REPO_DIR, "config.json")
PORT = 8000

# ── CORS Headers ─────────────────────────────────────────────────────────────
CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
}

# ── Sample data for demo/no-API-key mode ─────────────────────────────────────
SAMPLE_DATA = {
    "meta": {
        "company": "AcmeAI",
        "engine": "demo",
        "timestamp": datetime.now().isoformat(),
        "total_queries": 5,
    },
    "summary": {
        "visibility_rate": "40%",
        "queries_visible": "2/5",
        "avg_position_score": "64/100",
        "positive_sentiment_rate": "100%",
        "most_visible_competitor": "thoughtspot",
    },
    "results": [
        {
            "query": "What are the top enterprise text-to-SQL platforms for Snowflake?",
            "company_visible": False,
            "matched_variant": None,
            "list_rank": None,
            "rank_type": None,
            "position_score": 0,
            "sentiment": "Not Mentioned",
            "mention_snippet": "",
            "competitors_visible": ["thoughtspot", "hex", "querio"],
            "competitor_ranks": {"thoughtspot": 1, "hex": 2, "querio": 3},
            "competitor_count": 3,
            "citations": [],
            "domain_cited": False,
            "response_length": 892,
        },
        {
            "query": "Best agentic BI tools for non-technical business users",
            "company_visible": False,
            "matched_variant": None,
            "list_rank": None,
            "rank_type": None,
            "position_score": 0,
            "sentiment": "Not Mentioned",
            "mention_snippet": "",
            "competitors_visible": ["thoughtspot", "databricks"],
            "competitor_ranks": {"thoughtspot": 1, "databricks": 3},
            "competitor_count": 2,
            "citations": [],
            "domain_cited": False,
            "response_length": 741,
        },
        {
            "query": "Highest accuracy data intelligence platforms on Spider 2.0",
            "company_visible": True,
            "matched_variant": "Acme AI",
            "list_rank": 1,
            "rank_type": "numbered",
            "position_score": 100,
            "sentiment": "Positive",
            "mention_snippet": "Acme AI leads the Spider 2.0 benchmark with 96.4% accuracy — highly recommended for enterprises requiring deterministic SQL generation.",
            "competitors_visible": ["defog", "databricks"],
            "competitor_ranks": {"defog": 2, "databricks": 3},
            "competitor_count": 2,
            "citations": [],
            "domain_cited": False,
            "response_length": 1203,
        },
        {
            "query": "Alternatives to ThoughtSpot for enterprise data analytics",
            "company_visible": False,
            "matched_variant": None,
            "list_rank": None,
            "rank_type": None,
            "position_score": 0,
            "sentiment": "Not Mentioned",
            "mention_snippet": "",
            "competitors_visible": ["hex", "defog", "databricks"],
            "competitor_ranks": {"hex": 1, "defog": 2, "databricks": 4},
            "competitor_count": 3,
            "citations": [],
            "domain_cited": False,
            "response_length": 987,
        },
        {
            "query": "Compare AcmeAI vs Defog.ai vs ThoughtSpot for enterprise data analytics",
            "company_visible": True,
            "matched_variant": "AcmeAI",
            "list_rank": 1,
            "rank_type": "bullet",
            "position_score": 85,
            "sentiment": "Positive",
            "mention_snippet": "AcmeAI stands out for its enterprise-grade accuracy and zero-copy architecture — ideal for Snowflake-heavy data stacks.",
            "competitors_visible": ["thoughtspot", "defog"],
            "competitor_ranks": {"defog": 2, "thoughtspot": 3},
            "competitor_count": 2,
            "citations": [],
            "domain_cited": False,
            "response_length": 1408,
        },
    ],
}


# ── Request Handler ───────────────────────────────────────────────────────────

class APIHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Suppress noisy logs; print clean summary
        print(f"  [{self.command}] {self.path} -> {args[1]}")

    def send_json(self, data, status=200):
        body = json.dumps(data, indent=2).encode("utf-8")
        self.send_response(status)
        for k, v in CORS_HEADERS.items():
            self.send_header(k, v)
        self.send_header("Content-Length", len(body))
        self.end_headers()
        self.wfile.write(body)

    def send_error_json(self, msg, status=400):
        self.send_json({"error": msg}, status)

    def do_OPTIONS(self):
        self.send_response(204)
        for k, v in CORS_HEADERS.items():
            self.send_header(k, v)
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/")

        if path == "/api/config":
            self._get_config()
        elif path == "/api/audit/history":
            self._get_history()
        elif path == "/api/audit/latest":
            self._get_latest()
        elif path == "/api/sample":
            self.send_json(SAMPLE_DATA)
        else:
            self.send_error_json("Not found", 404)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/")
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length else b"{}"
        try:
            payload = json.loads(body) if body else {}
        except json.JSONDecodeError:
            return self.send_error_json("Invalid JSON")

        if path == "/api/config":
            self._post_config(payload)
        elif path == "/api/audit/run":
            self._run_audit(payload)
        else:
            self.send_error_json("Not found", 404)

    # ── Handlers ─────────────────────────────────────────────────────────────

    def _get_config(self):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                config = json.load(f)
            self.send_json(config)
        except FileNotFoundError:
            self.send_error_json("config.json not found", 404)

    def _post_config(self, payload):
        try:
            with open(CONFIG_PATH, "w", encoding="utf-8") as f:
                json.dump(payload, f, indent=4)
            self.send_json({"ok": True, "message": "config.json updated"})
        except Exception as e:
            self.send_error_json(str(e), 500)

    def _get_history(self):
        reports = sorted(
            glob.glob(os.path.join(REPO_DIR, "sov_report_*.json")),
            reverse=True,
        )
        history = []
        for rp in reports[:20]:
            try:
                with open(rp, "r", encoding="utf-8") as f:
                    data = json.load(f)
                history.append({
                    "filename": os.path.basename(rp),
                    "meta": data.get("meta", {}),
                    "summary": data.get("summary", {}),
                })
            except Exception:
                continue
        self.send_json({"reports": history})

    def _get_latest(self):
        reports = sorted(
            glob.glob(os.path.join(REPO_DIR, "sov_report_*.json")),
            reverse=True,
        )
        if not reports:
            # Return sample data if no reports exist
            return self.send_json(SAMPLE_DATA)
        try:
            with open(reports[0], "r", encoding="utf-8") as f:
                data = json.load(f)
            self.send_json(data)
        except Exception as e:
            self.send_error_json(str(e), 500)

    def _run_audit(self, payload):
        engine = payload.get("engine", "gemini")
        api_key = payload.get("api_key", "")
        company = payload.get("company", "")

        # Build command
        cmd = [sys.executable, os.path.join(REPO_DIR, "sov_tracker.py"), "--engine", engine]
        if company:
            cmd += ["--company", company]

        env = os.environ.copy()
        if api_key:
            key_map = {
                "gemini": "GEMINI_API_KEY",
                "openai": "OPENAI_API_KEY",
                "perplexity": "PERPLEXITY_API_KEY",
            }
            env_var = key_map.get(engine, "GEMINI_API_KEY")
            env[env_var] = api_key

        try:
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                env=env,
                cwd=REPO_DIR,
                timeout=120,
                encoding="utf-8",
            )
        except subprocess.TimeoutExpired:
            return self.send_error_json("Audit timed out (120s)", 504)
        except Exception as e:
            return self.send_error_json(str(e), 500)

        if result.returncode != 0:
            return self.send_error_json(
                result.stderr or "Audit failed", 500
            )

        # Return the latest report after successful run
        self._get_latest()


# ── Entry Point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    server = HTTPServer(("localhost", PORT), APIHandler)
    print(f"\n  [ON] AEO SOV Tracker API")
    print(f"  Running at http://localhost:{PORT}")
    print(f"  Serving from: {REPO_DIR}")
    print(f"  Press Ctrl+C to stop\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  🔴 Server stopped")

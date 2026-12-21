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
import tempfile
from datetime import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse

# ── Config ──────────────────────────────────────────────────────────────────
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_DIR = os.path.dirname(BACKEND_DIR)
CONFIG_PATH = os.path.join(REPO_DIR, "config.json")
PORT = int(os.environ.get("PORT", 8000))
HOSTED_MODE = bool(os.environ.get("RENDER") or os.environ.get("HOSTED_MODE"))
MAX_BODY_BYTES = 65536
ALLOWED_ENGINES = {"gemini", "openai", "perplexity", "groq", "claude"}

DEFAULT_ORIGINS = {
    "https://rsaluja02.github.io",
    "http://localhost:5173",
    "http://localhost:5175",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5175",
}
_extra_origins = {
    o.strip().rstrip("/")
    for o in os.environ.get("ALLOWED_ORIGINS", "").split(",")
    if o.strip()
}
ALLOWED_ORIGINS = DEFAULT_ORIGINS | _extra_origins

SECURITY_HEADERS = {
    "Content-Type": "application/json",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
    "Vary": "Origin",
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
        # Suppress noisy logs; print clean summary without sensitive data
        print(f"  [{self.command}] {self.path} -> {args[1]}")

    def _send_cors_headers(self):
        origin = (self.headers.get("Origin") or "").rstrip("/")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        for k, v in SECURITY_HEADERS.items():
            self.send_header(k, v)

    def send_json(self, data, status=200):
        body = json.dumps(data, indent=2).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Length", len(body))
        self.end_headers()
        self.wfile.write(body)

    def send_error_json(self, msg, status=400):
        self.send_json({"error": msg}, status)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/")

        if path == "/api/health":
            self.send_json({"status": "ok", "hosted": HOSTED_MODE})
        elif path == "/api/config":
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
        try:
            length = int(self.headers.get("Content-Length", 0))
        except ValueError:
            return self.send_error_json("Invalid Content-Length", 400)
        if length < 0 or length > MAX_BODY_BYTES:
            return self.send_error_json("Payload too large", 413)

        body = self.rfile.read(length) if length else b"{}"
        try:
            payload = json.loads(body) if body else {}
        except json.JSONDecodeError:
            return self.send_error_json("Invalid JSON")

        if not isinstance(payload, dict):
            return self.send_error_json("JSON body must be an object", 400)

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
        if HOSTED_MODE:
            return self.send_json({"ok": True, "stateless": True, "message": "Config kept in browser session"})
        try:
            with open(CONFIG_PATH, "w", encoding="utf-8") as f:
                json.dump(payload, f, indent=4)
            self.send_json({"ok": True, "message": "config.json updated"})
        except Exception:
            self.send_error_json("Failed to save config", 500)

    def _get_history(self):
        if HOSTED_MODE:
            return self.send_json({"reports": []})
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
        if HOSTED_MODE:
            return self.send_json(SAMPLE_DATA)
        reports = sorted(
            glob.glob(os.path.join(REPO_DIR, "sov_report_*.json")),
            reverse=True,
        )
        if not reports:
            return self.send_json(SAMPLE_DATA)
        try:
            with open(reports[0], "r", encoding="utf-8") as f:
                data = json.load(f)
            self.send_json(data)
        except Exception:
            self.send_error_json("Failed to load latest report", 500)

    def _run_audit(self, payload):
        engine = str(payload.get("engine", "gemini")).strip().lower()
        if engine not in ALLOWED_ENGINES:
            return self.send_error_json("Unsupported engine. Choose gemini, openai, perplexity, groq, or claude.", 400)

        api_key = str(payload.get("api_key", "")).strip()
        if not api_key or len(api_key) < 10 or len(api_key) > 256 or any(c.isspace() for c in api_key):
            return self.send_error_json("A valid API key is required.", 400)

        # Build sanitized stateless config for this request
        base_config = {}
        if os.path.exists(CONFIG_PATH):
            try:
                with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                    base_config = json.load(f)
            except Exception:
                base_config = {}

        incoming_cfg = payload.get("config") if isinstance(payload.get("config"), dict) else {}
        company = str(incoming_cfg.get("company_name") or payload.get("company") or base_config.get("company_name") or "").strip()[:100]
        if not company:
            return self.send_error_json("Company name is required.", 400)

        raw_queries = incoming_cfg.get("queries") if isinstance(incoming_cfg.get("queries"), list) else base_config.get("queries", [])
        queries = [str(q).strip()[:300] for q in raw_queries if str(q).strip()][:5]
        if not queries:
            return self.send_error_json("At least 1 buyer-intent query is required.", 400)

        raw_aliases = incoming_cfg.get("aliases") if isinstance(incoming_cfg.get("aliases"), list) else base_config.get("aliases", [])
        raw_competitors = incoming_cfg.get("competitors") if isinstance(incoming_cfg.get("competitors"), list) else base_config.get("competitors", [])

        run_config = {
            **base_config,
            "company_name": company,
            "domain": str(incoming_cfg.get("domain") or base_config.get("domain") or "").strip()[:120],
            "industry": str(incoming_cfg.get("industry") or base_config.get("industry") or "").strip()[:120],
            "default_engine": engine,
            "aliases": [str(a).strip()[:80] for a in raw_aliases if str(a).strip()][:10],
            "competitors": [str(c).strip()[:80] for c in raw_competitors if str(c).strip()][:10],
            "queries": queries,
        }

        env = os.environ.copy()
        # Strip any pre-existing server API keys so visitor runs strictly with their own key
        for k in ("GEMINI_API_KEY", "OPENAI_API_KEY", "PERPLEXITY_API_KEY", "GROQ_API_KEY", "ANTHROPIC_API_KEY"):
            env.pop(k, None)
        key_map = {
            "gemini": "GEMINI_API_KEY",
            "openai": "OPENAI_API_KEY",
            "perplexity": "PERPLEXITY_API_KEY",
            "groq": "GROQ_API_KEY",
            "claude": "ANTHROPIC_API_KEY",
        }
        env[key_map[engine]] = api_key

        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_cfg_path = os.path.join(tmpdir, "config.json")
            with open(tmp_cfg_path, "w", encoding="utf-8") as f:
                json.dump(run_config, f)

            cmd = [
                sys.executable,
                os.path.join(REPO_DIR, "sov_tracker.py"),
                "--config", tmp_cfg_path,
                "--engine", engine,
                "--company", company,
            ]

            try:
                result = subprocess.run(
                    cmd,
                    capture_output=True,
                    text=True,
                    env=env,
                    cwd=tmpdir,
                    timeout=120,
                    encoding="utf-8",
                )
            except subprocess.TimeoutExpired:
                return self.send_error_json("Audit timed out (120s). Please try again.", 504)
            except Exception:
                return self.send_error_json("Audit execution failed.", 500)

            if result.returncode != 0:
                safe_err = (result.stderr or result.stdout or "Audit failed").replace(api_key, "[REDACTED]")
                last_line = safe_err.strip().splitlines()[-1] if safe_err.strip() else "Audit failed"
                return self.send_error_json(last_line[:240], 500)

            reports = sorted(glob.glob(os.path.join(tmpdir, "sov_report_*.json")), reverse=True)
            if not reports:
                return self.send_error_json("Audit completed but no report was generated.", 500)

            try:
                with open(reports[0], "r", encoding="utf-8") as f:
                    data = json.load(f)
                results_list = data.get("results") or []
                if results_list and all(r.get("error") for r in results_list):
                    first_err = str(results_list[0].get("error", "API request failed")).replace(api_key, "[REDACTED]")
                    return self.send_error_json(first_err[:240], 400)
                return self.send_json(data)
            except Exception:
                return self.send_error_json("Failed to parse generated report.", 500)


# ── Entry Point ───────────────────────────────────────────────────────────────

if __name__ == "__main__":
    host = "0.0.0.0" if HOSTED_MODE or os.environ.get("PORT") else "localhost"
    server = HTTPServer((host, PORT), APIHandler)
    print(f"\n  [ON] AEO SOV Tracker API (hosted={HOSTED_MODE})")
    print(f"  Running at http://{host}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  Server stopped")

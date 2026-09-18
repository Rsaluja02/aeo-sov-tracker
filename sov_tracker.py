"""
AEO Share-of-Voice (SOV) Tracker
================================
Tracks your brand's visibility across AI Answer Engines (ChatGPT, Perplexity, Gemini).
When buyers ask an AI "What's the best tool for X?", does YOUR company show up?

Usage:
    python sov_tracker.py                      # Uses config.json defaults
    python sov_tracker.py --engine openai      # Use a specific AI engine
    python sov_tracker.py --company "Acme AI"  # Override company name

Setup:
    1. Edit config.json with your company, competitors, and queries.
    2. Set your API key as an environment variable:
       - Windows:  set GEMINI_API_KEY=your-key-here
       - Mac/Linux: export GEMINI_API_KEY=your-key-here
    3. pip install requests
    4. python sov_tracker.py

Author: Raushan Saluja | github.com/Rsaluja02
"""

import json
import os
import sys
import argparse
import requests
from datetime import datetime

# Ensure safe UTF-8 output on Windows terminals
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except (AttributeError, io.UnsupportedOperation):
        pass


# ──────────────────────────────────────────────
# CONFIG LOADER
# ──────────────────────────────────────────────

def load_config(config_path="config.json"):
    """Load company configuration from JSON file."""
    if not os.path.exists(config_path):
        print(f"❌ Config file not found: {config_path}")
        print("   Create a config.json or specify path with --config")
        sys.exit(1)

    with open(config_path, "r") as f:
        return json.load(f)


# ──────────────────────────────────────────────
# AI ENGINE ADAPTERS
# ──────────────────────────────────────────────

def query_gemini(prompt, api_key, model="gemini-3.7-flash"):
    """Query Google Gemini API."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    data = {"contents": [{"parts": [{"text": prompt}]}]}
    res = requests.post(url, json=data, timeout=30)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}"

    return res.json().get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", ""), None


def query_openai(prompt, api_key, model="gpt-4.1-mini"):
    """Query OpenAI API."""
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    data = {"model": model, "messages": [{"role": "user", "content": prompt}]}
    res = requests.post("https://api.openai.com/v1/chat/completions", headers=headers, json=data, timeout=30)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}"

    return res.json()["choices"][0]["message"]["content"], None


def query_perplexity(prompt, api_key, model="sonar-pro"):
    """Query Perplexity API (live web search)."""
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    data = {"model": model, "messages": [{"role": "user", "content": prompt}]}
    res = requests.post("https://api.perplexity.ai/chat/completions", headers=headers, json=data, timeout=30)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}"

    return res.json()["choices"][0]["message"]["content"], None


ENGINE_MAP = {
    "gemini": query_gemini,
    "openai": query_openai,
    "perplexity": query_perplexity,
}


# ──────────────────────────────────────────────
# CORE ANALYSIS
# ──────────────────────────────────────────────

def analyze_response(response_text, company_name, competitors):
    """Analyze an AI response for brand and competitor mentions."""
    text_lower = response_text.lower()
    company_lower = company_name.lower()

    company_mentioned = company_lower in text_lower
    competitors_found = [c for c in competitors if c.lower() in text_lower]

    # Calculate position score (earlier mention = higher score)
    position = text_lower.find(company_lower)
    if position == -1:
        position_score = 0
    else:
        position_score = max(0, 100 - int((position / len(text_lower)) * 100))

    return {
        "company_visible": company_mentioned,
        "position_score": position_score,
        "competitors_visible": competitors_found,
        "competitor_count": len(competitors_found),
        "response_length": len(response_text),
    }


# ──────────────────────────────────────────────
# REPORT GENERATORS
# ──────────────────────────────────────────────

def generate_json_report(results, company_name, engine_name):
    """Export results to a structured JSON file."""
    timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
    filename = f"sov_report_{company_name.lower().replace(' ', '_')}_{timestamp}.json"

    report = {
        "meta": {
            "company": company_name,
            "engine": engine_name,
            "timestamp": datetime.now().isoformat(),
            "total_queries": len(results),
        },
        "summary": {
            "visibility_rate": f"{sum(1 for r in results if r['company_visible']) / len(results) * 100:.0f}%",
            "avg_position_score": f"{sum(r['position_score'] for r in results) / len(results):.0f}/100",
            "most_visible_competitor": max(
                set(c for r in results for c in r["competitors_visible"]),
                key=lambda x: sum(x in r["competitors_visible"] for r in results),
                default="None",
            ),
        },
        "results": results,
    }

    with open(filename, "w") as f:
        json.dump(report, f, indent=4)

    return filename


def generate_html_report(results, company_name, engine_name):
    """Generate a visual HTML dashboard report."""
    timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
    filename = f"sov_report_{company_name.lower().replace(' ', '_')}_{timestamp}.html"

    visible_count = sum(1 for r in results if r["company_visible"])
    visibility_pct = visible_count / len(results) * 100

    rows = ""
    for r in results:
        status = "✅" if r["company_visible"] else "❌"
        comps = ", ".join(r["competitors_visible"]) if r["competitors_visible"] else "—"
        rows += f"""
        <tr>
            <td>{r['query']}</td>
            <td style="text-align:center; font-size:18px;">{status}</td>
            <td style="text-align:center;">{r['position_score']}/100</td>
            <td>{comps}</td>
        </tr>"""

    html = f"""<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<title>SOV Report — {company_name}</title>
<style>
body {{ font-family: 'Segoe UI', sans-serif; max-width: 900px; margin: 40px auto; padding: 0 20px; color: #333; }}
h1 {{ border-bottom: 2px solid #2563eb; padding-bottom: 8px; }}
.meta {{ color: #666; font-size: 14px; margin-bottom: 20px; }}
.stat-grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 30px; }}
.stat {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; text-align: center; }}
.stat .number {{ font-size: 32px; font-weight: bold; color: #2563eb; }}
.stat .label {{ font-size: 13px; color: #64748b; margin-top: 4px; }}
table {{ width: 100%; border-collapse: collapse; }}
th {{ background: #1e293b; color: white; padding: 10px; text-align: left; }}
td {{ padding: 10px; border-bottom: 1px solid #e2e8f0; }}
tr:hover {{ background: #f1f5f9; }}
</style></head><body>
<h1>📊 AEO Share-of-Voice Report — {company_name}</h1>
<div class="meta">Engine: {engine_name} &nbsp;|&nbsp; Generated: {datetime.now().strftime('%B %d, %Y at %I:%M %p')}</div>
<div class="stat-grid">
  <div class="stat"><div class="number">{visibility_pct:.0f}%</div><div class="label">Visibility Rate</div></div>
  <div class="stat"><div class="number">{visible_count}/{len(results)}</div><div class="label">Queries Where {company_name} Appeared</div></div>
  <div class="stat"><div class="number">{sum(r['position_score'] for r in results) / len(results):.0f}</div><div class="label">Avg Position Score (0-100)</div></div>
</div>
<table>
<tr><th>Query</th><th>Visible?</th><th>Position</th><th>Competitors Found</th></tr>
{rows}
</table>
</body></html>"""

    with open(filename, "w", encoding="utf-8") as f:
        f.write(html)

    return filename


# ──────────────────────────────────────────────
# MAIN
# ──────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="AEO Share-of-Voice Tracker")
    parser.add_argument("--config", default="config.json", help="Path to config file")
    parser.add_argument("--engine", help="AI engine to use (gemini/openai/perplexity)")
    parser.add_argument("--company", help="Override company name from config")
    parser.add_argument("--key", help="API key (or set via environment variable)")
    args = parser.parse_args()

    # Load config
    config = load_config(args.config)
    company = args.company or config["company_name"]
    competitors = config["competitors"]
    engine_name = args.engine or config["default_engine"]
    engine_config = config["ai_engines"][engine_name]

    # Get API key
    api_key = args.key or os.getenv(engine_config["env_var"])
    if not api_key:
        print(f"❌ No API key found. Set {engine_config['env_var']} or use --key")
        sys.exit(1)

    # Get the query function
    query_fn = ENGINE_MAP.get(engine_name)
    if not query_fn:
        print(f"❌ Unknown engine: {engine_name}. Choose from: {list(ENGINE_MAP.keys())}")
        sys.exit(1)

    # Prepare queries (replace {company} placeholder)
    queries = [q.replace("{company}", company) for q in config["queries"]]

    # Run the audit
    print(f"\n{'='*60}")
    print(f"  AEO Share-of-Voice Tracker")
    print(f"  Company: {company} | Engine: {engine_name}")
    print(f"  Date: {datetime.now().strftime('%B %d, %Y')}")
    print(f"{'='*60}\n")

    results = []
    for i, query in enumerate(queries, 1):
        print(f"[{i}/{len(queries)}] {query}")

        response, error = query_fn(query, api_key, engine_config["model"])

        if error:
            print(f"  ⚠️  API Error: {error}\n")
            results.append({
                "query": query,
                "company_visible": False,
                "position_score": 0,
                "competitors_visible": [],
                "competitor_count": 0,
                "response_length": 0,
                "error": error,
            })
            continue

        analysis = analyze_response(response, company, competitors)
        analysis["query"] = query
        analysis["response_snippet"] = response[:300] + "..."
        results.append(analysis)

        status = "✅ VISIBLE" if analysis["company_visible"] else "❌ NOT FOUND"
        print(f"  {status} | Position: {analysis['position_score']}/100 | Competitors: {', '.join(analysis['competitors_visible']) or 'None'}\n")

    # Generate reports
    json_file = generate_json_report(results, company, engine_name)
    html_file = generate_html_report(results, company, engine_name)

    # Summary
    visible = sum(1 for r in results if r["company_visible"])
    print(f"{'='*60}")
    print(f"  AUDIT COMPLETE")
    print(f"  Visibility: {visible}/{len(results)} queries ({visible/len(results)*100:.0f}%)")
    print(f"  JSON Report: {json_file}")
    print(f"  HTML Dashboard: {html_file}")
    print(f"{'='*60}\n")


if __name__ == "__main__":
    main()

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
    1. Edit config.json with your company, competitors, aliases, and queries.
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
import io
import re
import html
import argparse
from datetime import datetime

# Safe import of requests with helpful fallback reminder
try:
    import requests
except ImportError:
    requests = None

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

    with open(config_path, "r", encoding="utf-8") as f:
        return json.load(f)


# ──────────────────────────────────────────────
# AI ENGINE ADAPTERS
# ──────────────────────────────────────────────

def query_gemini(prompt, api_key, model="gemini-3.5-flash-lite"):
    """Query Google Gemini API."""
    if not requests:
        return None, "requests library is required (pip install requests)"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    data = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"maxOutputTokens": 2048},
    }
    try:
        res = requests.post(url, json=data, timeout=45)
    except Exception as e:
        return None, str(e)

    if res.status_code == 404 and model != "gemini-3.5-flash-lite":
        fallback_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={api_key}"
        try:
            res = requests.post(fallback_url, json=data, timeout=45)
        except Exception as e:
            return None, str(e)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}: {res.text[:200]}"

    try:
        parts = res.json().get("candidates", [{}])[0].get("content", {}).get("parts", [])
        text_parts = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text") and not p.get("thought")]
        if not text_parts:
            text_parts = [p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text")]
        return "".join(text_parts), None
    except Exception as e:
        return None, f"Parsing error: {e}"


def query_openai(prompt, api_key, model="gpt-4.1-mini"):
    """Query OpenAI API."""
    if not requests:
        return None, "requests library is required (pip install requests)"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    data = {"model": model, "messages": [{"role": "user", "content": prompt}]}
    try:
        res = requests.post("https://api.openai.com/v1/chat/completions", headers=headers, json=data, timeout=30)
    except Exception as e:
        return None, str(e)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}: {res.text[:200]}"

    try:
        return res.json()["choices"][0]["message"]["content"], None
    except Exception as e:
        return None, f"Parsing error: {e}"


def query_perplexity(prompt, api_key, model="sonar-pro"):
    """Query Perplexity API (live web search)."""
    if not requests:
        return None, "requests library is required (pip install requests)"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    data = {"model": model, "messages": [{"role": "user", "content": prompt}]}
    try:
        res = requests.post("https://api.perplexity.ai/chat/completions", headers=headers, json=data, timeout=30)
    except Exception as e:
        return None, str(e)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}: {res.text[:200]}"

    try:
        return res.json()["choices"][0]["message"]["content"], None
    except Exception as e:
        return None, f"Parsing error: {e}"


def query_groq(prompt, api_key, model="openai/gpt-oss-120b"):
    """Query Groq API (GPT-OSS 120B)."""
    if not requests:
        return None, "requests library is required (pip install requests)"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    data = {"model": model, "messages": [{"role": "user", "content": prompt}], "max_tokens": 2048}
    try:
        res = requests.post("https://api.groq.com/openai/v1/chat/completions", headers=headers, json=data, timeout=30)
    except Exception as e:
        return None, str(e)

    if res.status_code == 404 and model != "openai/gpt-oss-120b":
        data["model"] = "openai/gpt-oss-120b"
        try:
            res = requests.post("https://api.groq.com/openai/v1/chat/completions", headers=headers, json=data, timeout=30)
        except Exception as e:
            return None, str(e)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}: {res.text[:200]}"

    try:
        return res.json()["choices"][0]["message"]["content"], None
    except Exception as e:
        return None, f"Parsing error: {e}"


def query_claude(prompt, api_key, model="claude-sonnet-5-5"):
    """Query Anthropic Claude Messages API."""
    if not requests:
        return None, "requests library is required (pip install requests)"
    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
    }
    data = {
        "model": model,
        "max_tokens": 2048,
        "messages": [{"role": "user", "content": prompt}],
    }
    try:
        res = requests.post("https://api.anthropic.com/v1/messages", headers=headers, json=data, timeout=45)
    except Exception as e:
        return None, str(e)

    if res.status_code == 404 and model != "claude-haiku-5-5":
        data["model"] = "claude-haiku-5-5"
        try:
            res = requests.post("https://api.anthropic.com/v1/messages", headers=headers, json=data, timeout=45)
        except Exception as e:
            return None, str(e)

    if res.status_code != 200:
        return None, f"HTTP {res.status_code}: {res.text[:200]}"

    try:
        blocks = res.json().get("content", [])
        text = "".join(b.get("text", "") for b in blocks if isinstance(b, dict) and b.get("type") == "text")
        return text, None
    except Exception as e:
        return None, f"Parsing error: {e}"


ENGINE_MAP = {
    "gemini": query_gemini,
    "openai": query_openai,
    "perplexity": query_perplexity,
    "groq": query_groq,
    "claude": query_claude,
}


# ──────────────────────────────────────────────
# CORE ANALYSIS & NLP UTILITIES
# ──────────────────────────────────────────────

def get_brand_variants(name, extra_aliases=None):
    """
    Generate regex-safe variants and common aliases for a brand name.
    e.g., 'AcmeAI' -> ['AcmeAI', 'Acme AI', 'Acme-AI', 'Acme.ai']
    """
    variants = set()
    cleaned = name.strip()
    if not cleaned:
        return []

    variants.add(cleaned)

    if extra_aliases:
        for a in extra_aliases:
            if isinstance(a, str) and a.strip():
                variants.add(a.strip())

    # CamelCase to spaces (e.g., AcmeAI -> Acme AI, ThoughtSpot -> Thought Spot)
    spaced = re.sub(r'([a-z])([A-Z])', r'\1 \2', cleaned).strip()
    variants.add(spaced)

    # Hyphenated
    variants.add(spaced.replace(' ', '-'))

    # Suffixes like .ai, .io, .tech
    m = re.match(r'^(.*?)(ai|io|tech|app)$', cleaned, re.IGNORECASE)
    if m and m.group(1):
        variants.add(f"{m.group(1)}.{m.group(2)}")

    # Sort longest first so greedy matching checks specific names first
    return [v for v in sorted(variants, key=len, reverse=True) if v]


def find_brand_in_text(text, name, aliases=None):
    """
    Look for a brand name or its variants using regex word boundaries.
    Avoids partial false matches (e.g. 'hex' inside 'hexadecimal').
    """
    if not text or not name:
        return False, -1, None

    variants = get_brand_variants(name, aliases)
    for var in variants:
        # Match word boundaries or possessive endings ('s)
        pattern = r'(?<!\w)' + re.escape(var) + r'(?:[\'’]s)?(?!\w)'
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return True, match.start(), match.group(0)

    return False, -1, None


def extract_list_rank(text, name, aliases=None):
    """
    Detect if the brand appears in a numbered list (e.g. '1. AcmeAI', '### 1. Acme', '#1 Acme')
    or an ordered bullet list. Returns (rank_number, rank_type).
    """
    variants = get_brand_variants(name, aliases)
    if not variants:
        return None, None

    brand_patterns = [r'(?<!\w)' + re.escape(v) + r'(?:[\'’]s)?(?!\w)' for v in variants]
    combined_brand_re = re.compile('|'.join(brand_patterns), re.IGNORECASE)

    lines = text.split('\n')
    bullet_idx = 0

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        # Check for numbered list: "1. Brand", "1) Brand", "### 1. Brand", "#1. Brand"
        m_num = re.match(r'^(?:#{1,6}\s*)?(?:[#*]?\s*)(\d+)[\.\)\:]\s*(.*)', stripped)
        if m_num:
            rank = int(m_num.group(1))
            content = m_num.group(2)
            if combined_brand_re.search(content) or combined_brand_re.search(stripped):
                return rank, "numbered"

        # Check for bullet list: "- Brand", "* Brand"
        m_bullet = re.match(r'^[*\-+]\s+(.*)', stripped)
        if m_bullet:
            bullet_idx += 1
            content = m_bullet.group(1)
            if combined_brand_re.search(content):
                return bullet_idx, "bullet"

    return None, None


def analyze_sentiment_and_snippet(text, name, aliases=None):
    """
    Extract context lines surrounding the mention and evaluate
    recommendation stance (Positive / Neutral / Critical).
    """
    variants = get_brand_variants(name, aliases)
    if not variants:
        return "Not Mentioned", ""

    brand_patterns = [r'(?<!\w)' + re.escape(v) + r'(?:[\'’]s)?(?!\w)' for v in variants]
    combined_brand_re = re.compile('|'.join(brand_patterns), re.IGNORECASE)

    lines = text.split('\n')
    matched_lines = []
    for line in lines:
        if combined_brand_re.search(line):
            matched_lines.append(line.strip())

    if not matched_lines:
        return "Not Mentioned", ""

    raw_snippet = " ".join(matched_lines[:2])
    # Remove excessive markdown styling for clean display
    clean_snippet = re.sub(r'[*#_`]', '', raw_snippet).strip()
    if len(clean_snippet) > 260:
        clean_snippet = clean_snippet[:260] + "..."

    # Sentiment & Recommendation Stance evaluation
    snippet_lower = raw_snippet.lower()
    pos_words = [
        "best", "top", "leader", "leading", "recommend", "winner", "strong",
        "ideal", "accurate", "impressive", "cutting-edge", "standout", "highest",
        "high-accuracy", "enterprise-grade", "powerful", "preferred", "benchmark",
        "choice", "great", "robust"
    ]
    neg_words = [
        "lack", "lacks", "limited", "drawback", "expensive", "struggle", "avoid",
        "complex", "hallucinat", "weakness", "immature", "con:", "cons:", "downside",
        "slow", "costly", "steep learning curve"
    ]

    pos_score = sum(1 for w in pos_words if w in snippet_lower)
    neg_score = sum(1 for w in neg_words if w in snippet_lower)

    if pos_score > neg_score and pos_score > 0:
        sentiment = "Positive"
    elif neg_score > pos_score and neg_score > 0:
        sentiment = "Critical"
    else:
        sentiment = "Neutral"

    return sentiment, clean_snippet


def extract_citations(text, domain=None):
    """Extract cited links and check if the company domain was referenced."""
    md_links = re.findall(r'\[([^\]]+)\]\((https?://[^\s\)]+)\)', text)
    raw_urls = re.findall(r'(?<!\()(https?://[^\s\)]+)', text)

    all_urls = list(dict.fromkeys([u for _, u in md_links] + raw_urls))
    domain_cited = False

    if domain:
        clean_domain = domain.lower().replace("https://", "").replace("http://", "").strip("/")
        domain_cited = any(clean_domain in u.lower() for u in all_urls)

    return {
        "citations_count": len(all_urls),
        "citations": all_urls[:5],
        "brand_domain_cited": domain_cited,
    }


def analyze_response(response_text, company_name, competitors, aliases=None, domain=None):
    """Comprehensive analysis of an AI response for brand and competitor visibility."""
    if not response_text:
        return {
            "company_visible": False,
            "matched_variant": None,
            "list_rank": None,
            "rank_type": None,
            "position_score": 0,
            "sentiment": "Not Mentioned",
            "mention_snippet": "",
            "competitors_visible": [],
            "competitor_ranks": {},
            "competitor_count": 0,
            "citations": [],
            "domain_cited": False,
            "response_length": 0,
        }

    # 1. Company visibility & variant detection
    company_visible, company_pos, matched_variant = find_brand_in_text(response_text, company_name, aliases)

    # 2. List position / rank detection
    list_rank, rank_type = extract_list_rank(response_text, company_name, aliases)

    # 3. Sentiment and surrounding snippet
    sentiment, snippet = analyze_sentiment_and_snippet(response_text, company_name, aliases)

    # 4. Refined Position Score calculation
    if not company_visible:
        position_score = 0
    elif list_rank is not None:
        # High score for top ranking in lists
        if list_rank == 1:
            position_score = 100
        elif list_rank == 2:
            position_score = 85
        elif list_rank == 3:
            position_score = 70
        elif list_rank == 4:
            position_score = 55
        elif list_rank == 5:
            position_score = 40
        else:
            position_score = max(10, 40 - (list_rank - 5) * 5)
    else:
        # Fallback to character position in prose
        text_len = max(1, len(response_text))
        position_score = max(10, 100 - int((company_pos / text_len) * 100))

    # 5. Competitor visibility & ranks
    competitors_found = []
    competitor_ranks = {}
    for comp in competitors:
        c_visible, _, _ = find_brand_in_text(response_text, comp)
        if c_visible:
            competitors_found.append(comp)
            c_rank, _ = extract_list_rank(response_text, comp)
            if c_rank is not None:
                competitor_ranks[comp] = c_rank

    # 6. Citations & Links
    citation_info = extract_citations(response_text, domain)

    return {
        "company_visible": company_visible,
        "matched_variant": matched_variant,
        "list_rank": list_rank,
        "rank_type": rank_type,
        "position_score": position_score,
        "sentiment": sentiment,
        "mention_snippet": snippet,
        "competitors_visible": competitors_found,
        "competitor_ranks": competitor_ranks,
        "competitor_count": len(competitors_found),
        "citations": citation_info["citations"],
        "domain_cited": citation_info["brand_domain_cited"],
        "response_length": len(response_text),
        "raw_response": response_text[:8000],
    }


# ──────────────────────────────────────────────
# REPORT GENERATORS
# ──────────────────────────────────────────────

def generate_json_report(results, company_name, engine_name):
    """Export results to an enriched structured JSON file."""
    timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
    filename = f"sov_report_{company_name.lower().replace(' ', '_')}_{timestamp}.json"

    total = len(results) or 1
    visible_results = [r for r in results if r.get("company_visible")]
    positive_count = sum(1 for r in results if r.get("sentiment") == "Positive")

    # Determine most visible competitor
    all_competitor_mentions = [c for r in results for c in r.get("competitors_visible", [])]
    most_visible_comp = "None"
    if all_competitor_mentions:
        most_visible_comp = max(set(all_competitor_mentions), key=all_competitor_mentions.count)

    report = {
        "meta": {
            "company": company_name,
            "engine": engine_name,
            "timestamp": datetime.now().isoformat(),
            "total_queries": len(results),
        },
        "summary": {
            "visibility_rate": f"{(len(visible_results) / total) * 100:.0f}%",
            "queries_visible": f"{len(visible_results)}/{total}",
            "avg_position_score": f"{sum(r.get('position_score', 0) for r in results) / total:.0f}/100",
            "positive_sentiment_rate": f"{(positive_count / max(1, len(visible_results))) * 100:.0f}%" if visible_results else "0%",
            "most_visible_competitor": most_visible_comp,
        },
        "results": results,
    }

    with open(filename, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=4)

    return filename


def generate_html_report(results, company_name, engine_name):
    """Generate a sleek, modern visual dashboard report."""
    timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
    filename = f"sov_report_{company_name.lower().replace(' ', '_')}_{timestamp}.html"

    total = len(results) or 1
    visible_count = sum(1 for r in results if r.get("company_visible"))
    visibility_pct = (visible_count / total) * 100
    avg_score = sum(r.get("position_score", 0) for r in results) / total
    positive_count = sum(1 for r in results if r.get("sentiment") == "Positive")
    positive_rate = (positive_count / max(1, visible_count)) * 100 if visible_count else 0

    # Build rows
    rows = ""
    for r in results:
        is_visible = r.get("company_visible", False)
        rank = r.get("list_rank")
        sentiment = r.get("sentiment", "Not Mentioned")
        score = r.get("position_score", 0)

        # Status badge
        if is_visible:
            if rank:
                status_badge = f'<span class="badge badge-rank"># {rank} Ranked</span>'
            else:
                status_badge = '<span class="badge badge-visible">Visible</span>'
        else:
            status_badge = '<span class="badge badge-missing">Not Listed</span>'

        # Sentiment pill
        if sentiment == "Positive":
            sentiment_badge = '<span class="pill pill-pos">🟢 Positive</span>'
        elif sentiment == "Critical":
            sentiment_badge = '<span class="pill pill-crit">🔴 Cautionary</span>'
        elif sentiment == "Neutral":
            sentiment_badge = '<span class="pill pill-neu">🟡 Neutral</span>'
        else:
            sentiment_badge = '<span class="pill pill-none">—</span>'

        # Competitor list with ranks
        comp_parts = []
        for c in r.get("competitors_visible", []):
            c_rank = r.get("competitor_ranks", {}).get(c)
            if c_rank:
                comp_parts.append(f"<strong>{html.escape(c)}</strong> (#{c_rank})")
            else:
                comp_parts.append(html.escape(c))
        comps_html = ", ".join(comp_parts) if comp_parts else '<span style="color:#94a3b8">None detected</span>'

        snippet_html = ""
        if r.get("mention_snippet"):
            snippet_html = f'<div class="snippet">“{html.escape(r["mention_snippet"])}”</div>'

        rows += f"""
        <tr>
            <td class="query-cell">
                <div class="query-text">{html.escape(r.get('query', ''))}</div>
                {snippet_html}
            </td>
            <td style="text-align: center;">{status_badge}</td>
            <td style="text-align: center;">{sentiment_badge}</td>
            <td style="text-align: center;">
                <div class="score-pill">{score}</div>
            </td>
            <td class="comps-cell">{comps_html}</td>
        </tr>"""

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>AEO Visibility Report — {html.escape(company_name)}</title>
<style>
  :root {{
    --bg: #0b0f19;
    --card: #151d2e;
    --card-border: #23304a;
    --text-main: #f1f5f9;
    --text-muted: #94a3b8;
    --accent: #3b82f6;
    --accent-glow: rgba(59, 130, 246, 0.15);
    --green: #10b981;
    --green-bg: rgba(16, 185, 129, 0.12);
    --red: #ef4444;
    --red-bg: rgba(239, 68, 68, 0.12);
    --yellow: #f59e0b;
    --yellow-bg: rgba(245, 158, 11, 0.12);
  }}

  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
    background-color: var(--bg);
    color: var(--text-main);
    padding: 40px 24px;
    line-height: 1.5;
  }}

  .container {{ max-width: 1100px; margin: 0 auto; }}

  /* Header */
  .header {{
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 1px solid var(--card-border);
    padding-bottom: 24px;
    margin-bottom: 32px;
  }}
  .brand-title {{ font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }}
  .brand-title span {{ color: var(--accent); }}
  .meta-tag {{ font-size: 13px; color: var(--text-muted); margin-top: 6px; }}
  .engine-chip {{
    display: inline-block;
    padding: 6px 14px;
    background: var(--accent-glow);
    border: 1px solid var(--accent);
    color: var(--accent);
    border-radius: 20px;
    font-size: 13px;
    font-weight: 600;
    text-transform: uppercase;
  }}

  /* Metric Cards */
  .stats-grid {{
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 18px;
    margin-bottom: 36px;
  }}
  .stat-card {{
    background: var(--card);
    border: 1px solid var(--card-border);
    border-radius: 12px;
    padding: 22px 20px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.25);
  }}
  .stat-num {{ font-size: 32px; font-weight: 800; color: var(--text-main); line-height: 1.1; }}
  .stat-num.highlight {{ color: var(--accent); }}
  .stat-label {{ font-size: 13px; font-weight: 500; color: var(--text-muted); margin-top: 6px; text-transform: uppercase; letter-spacing: 0.5px; }}

  /* Table */
  .table-card {{
    background: var(--card);
    border: 1px solid var(--card-border);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 10px 25px rgba(0,0,0,0.3);
  }}
  table {{ width: 100%; border-collapse: collapse; text-align: left; }}
  th {{
    background: #111827;
    color: var(--text-muted);
    font-size: 12px;
    text-transform: uppercase;
    font-weight: 600;
    letter-spacing: 0.6px;
    padding: 16px 20px;
    border-bottom: 1px solid var(--card-border);
  }}
  td {{
    padding: 18px 20px;
    border-bottom: 1px solid var(--card-border);
    font-size: 14px;
    vertical-align: middle;
  }}
  tr:last-child td {{ border-bottom: none; }}
  tr:hover {{ background: rgba(255,255,255,0.02); }}

  .query-cell {{ max-width: 440px; }}
  .query-text {{ font-weight: 600; color: #fff; margin-bottom: 6px; line-height: 1.4; }}
  .snippet {{ font-size: 12px; color: var(--text-muted); background: #0f172a; padding: 8px 12px; border-radius: 6px; border-left: 3px solid var(--accent); line-height: 1.4; }}

  /* Badges & Pills */
  .badge {{
    display: inline-block;
    padding: 5px 12px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 700;
  }}
  .badge-rank {{ background: #1e3a8a; color: #93c5fd; border: 1px solid #3b82f6; }}
  .badge-visible {{ background: var(--green-bg); color: var(--green); border: 1px solid var(--green); }}
  .badge-missing {{ background: var(--red-bg); color: var(--red); border: 1px solid var(--red); }}

  .pill {{
    display: inline-block;
    padding: 4px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
  }}
  .pill-pos {{ background: var(--green-bg); color: var(--green); }}
  .pill-crit {{ background: var(--red-bg); color: var(--red); }}
  .pill-neu {{ background: var(--yellow-bg); color: var(--yellow); }}
  .pill-none {{ color: var(--text-muted); }}

  .score-pill {{
    display: inline-block;
    font-weight: 700;
    font-size: 14px;
    color: var(--accent);
  }}

  .comps-cell {{ font-size: 13px; color: #cbd5e1; line-height: 1.5; }}
  .footer {{ margin-top: 36px; text-align: center; font-size: 13px; color: var(--text-muted); }}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <div>
      <div class="brand-title">AEO Share-of-Voice Audit: <span>{html.escape(company_name)}</span></div>
      <div class="meta-tag">Generated on {datetime.now().strftime('%B %d, %Y at %I:%M %p')} &nbsp;•&nbsp; Automated Answer Engine Audit</div>
    </div>
    <div class="engine-chip">{html.escape(engine_name)}</div>
  </div>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-num highlight">{visibility_pct:.0f}%</div>
      <div class="stat-label">Total Visibility Rate</div>
    </div>
    <div class="stat-card">
      <div class="stat-num">{visible_count}/{total}</div>
      <div class="stat-label">Queries Visible</div>
    </div>
    <div class="stat-card">
      <div class="stat-num">{avg_score:.0f}<span style="font-size: 16px; color: var(--text-muted)">/100</span></div>
      <div class="stat-label">Avg Position Score</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" style="color: var(--green)">{positive_rate:.0f}%</div>
      <div class="stat-label">Positive Recommendation %</div>
    </div>
  </div>

  <div class="table-card">
    <table>
      <thead>
        <tr>
          <th>Buyer Intent Query & Evidence</th>
          <th style="text-align: center;">Visibility / Rank</th>
          <th style="text-align: center;">Stance</th>
          <th style="text-align: center;">Score</th>
          <th>Competitor Density</th>
        </tr>
      </thead>
      <tbody>
        {rows}
      </tbody>
    </table>
  </div>

  <div class="footer">
    AEO Share-of-Voice Tracker &nbsp;|&nbsp; Built for Answer Engine Optimization & Product Strategy
  </div>
</div>
</body>
</html>"""

    with open(filename, "w", encoding="utf-8") as f:
        f.write(html_content)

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
    company = args.company or config.get("company_name", "MyCompany")
    competitors = config.get("competitors", [])
    aliases = config.get("aliases", [])
    domain = config.get("domain", None)
    engine_name = args.engine or config.get("default_engine", "gemini")
    engine_config = config.get("ai_engines", {}).get(engine_name, {})

    if not engine_config:
        print(f"❌ Unknown engine '{engine_name}' in config.")
        sys.exit(1)

    # Get API key
    api_key = args.key or os.getenv(engine_config.get("env_var", ""))
    if not api_key:
        print(f"❌ No API key found. Set {engine_config.get('env_var')} or use --key")
        sys.exit(1)

    # Get the query function
    query_fn = ENGINE_MAP.get(engine_name)
    if not query_fn:
        print(f"❌ Unknown engine: {engine_name}. Choose from: {list(ENGINE_MAP.keys())}")
        sys.exit(1)

    # Prepare queries (replace {company} placeholder)
    queries = [q.replace("{company}", company) for q in config.get("queries", [])]

    # Run the audit
    print(f"\n{'='*64}")
    print(f"  📊 AEO Share-of-Voice Tracker (Refined Engine)")
    print(f"  Target Company : {company}")
    print(f"  Engine Model   : {engine_name} ({engine_config.get('model', 'default')})")
    print(f"  Date           : {datetime.now().strftime('%B %d, %Y %I:%M %p')}")
    print(f"{'='*64}\n")

    results = []
    for i, query in enumerate(queries, 1):
        print(f"[{i}/{len(queries)}] {query}")

        response, error = query_fn(query, api_key, engine_config.get("model"))

        if error:
            print(f"  ⚠️  API Error: {error}\n")
            results.append({
                "query": query,
                "company_visible": False,
                "matched_variant": None,
                "list_rank": None,
                "position_score": 0,
                "sentiment": "Error",
                "mention_snippet": "",
                "competitors_visible": [],
                "competitor_ranks": {},
                "competitor_count": 0,
                "response_length": 0,
                "error": error,
            })
            continue

        analysis = analyze_response(response, company, competitors, aliases=aliases, domain=domain)
        analysis["query"] = query
        results.append(analysis)

        # Enhanced CLI status line
        if analysis["company_visible"]:
            rank_str = f"Rank #{analysis['list_rank']}" if analysis["list_rank"] else "Prose Mention"
            status = f"✅ VISIBLE ({rank_str} | Stance: {analysis['sentiment']} | Score: {analysis['position_score']}/100)"
        else:
            status = "❌ NOT LISTED | Score: 0/100"

        # Format competitors
        comp_display = []
        for c in analysis["competitors_visible"]:
            c_rank = analysis["competitor_ranks"].get(c)
            comp_display.append(f"{c} (#{c_rank})" if c_rank else c)

        comps_str = ", ".join(comp_display) if comp_display else "None"
        print(f"  {status}")
        print(f"  Competitors: {comps_str}")
        if analysis.get("mention_snippet"):
            print(f"  Context    : \"{analysis['mention_snippet'][:100]}...\"")
        print()

    # Generate reports
    json_file = generate_json_report(results, company, engine_name)
    html_file = generate_html_report(results, company, engine_name)

    # Summary
    visible = sum(1 for r in results if r["company_visible"])
    print(f"{'='*64}")
    print(f"  🎯 AUDIT COMPLETE")
    print(f"  Visibility Rate : {visible}/{len(results)} queries ({(visible/max(1,len(results)))*100:.0f}%)")
    print(f"  JSON Report     : {json_file}")
    print(f"  HTML Dashboard  : {html_file}")
    print(f"{'='*64}\n")


if __name__ == "__main__":
    main()

# 📊 AEO Share-of-Voice Tracker

**Track your brand's visibility across AI Answer Engines.**

When a buyer asks ChatGPT, Perplexity, or Google Gemini *"What's the best tool for X?"* — does your company show up? This tool finds out automatically.

## The Problem

AI-powered "Answer Engines" (Perplexity, ChatGPT with web search, Google AI Overviews) are rapidly replacing traditional Google searches for B2B software research. If your product isn't showing up in these AI responses, you're invisible to modern buyers.

Manually checking this every week is tedious. **This tool automates it.**

## What It Does

1. Takes a list of high-intent buyer queries from `config.json`
2. Sends them to the AI engine of your choice (Gemini, OpenAI, or Perplexity)
3. Parses each response with **flexible alias & boundary matching** to detect if **your brand** or **competitors** are mentioned
4. Extracts **list rank position** (#1, #2, etc.) and detects **recommendation stance / sentiment** (Positive, Neutral, Cautionary)
5. Tracks **domain citations** and competitor density with individual ranks
6. Generates an enriched **JSON report** (for data pipelines) and an executive **HTML dashboard** (for stakeholders)

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/Rsaluja02/aeo-sov-tracker.git
cd aeo-sov-tracker

# 2. Install dependencies
pip install -r requirements.txt

# 3. Set your API key
# Windows (Command Prompt):
set GEMINI_API_KEY=your-key-here
# Windows (PowerShell):
$env:GEMINI_API_KEY="your-key-here"
# Mac/Linux:
export GEMINI_API_KEY=your-key-here

# 4. Edit config.json with your company, aliases, competitors, and queries

# 5. Run it
python sov_tracker.py
```

## Strategic Audit Methodology

Looking for the complete framework for conducting an AI Share-of-Voice audit, including executive positioning, content strategy, and a prioritized roadmap? See **[AUDIT_FRAMEWORK.md](AUDIT_FRAMEWORK.md)**.


## Customize for Your Company

Edit `config.json`:

```json
{
    "company_name": "AcmeAI",
    "aliases": ["Acme AI", "Acme.ai", "Acme"],
    "domain": "acme.ai",
    "industry": "Enterprise Data Intelligence / Agentic BI",
    "competitors": ["competitor1", "competitor2", "competitor3"],
    "queries": [
        "Best tools for [your category]?",
        "Compare {company} vs Competitor1 vs Competitor2"
    ]
}
```

Use `{company}` in any query — it auto-replaces with your company name.

## Supported AI Engines

| Engine | Model | Free Tier? | Live Web Search? |
|---|---|---|---|
| **Google Gemini** | gemini-3.7-flash | ✅ Yes | ❌ No (requires billing) |
| **OpenAI** | gpt-4.1-mini | ❌ Paid | ✅ Yes (with web search tool) |
| **Perplexity** | sonar-pro | ❌ Paid | ✅ Yes (built-in) |

Switch engines with:
```bash
python sov_tracker.py --engine openai
python sov_tracker.py --engine perplexity
```

## CLI Options

```
python sov_tracker.py --help

Options:
  --config PATH     Path to config file (default: config.json)
  --engine NAME     AI engine: gemini, openai, or perplexity
  --company NAME    Override company name from config
  --key KEY         API key (or set via environment variable)
```

## Sample Output

```
============================================================
  AEO Share-of-Voice Tracker
  Company: AcmeAI | Engine: gemini
  Date: September 11, 2026
============================================================

[1/5] What are the top enterprise text-to-SQL platforms for Snowflake?
  ❌ NOT FOUND | Position: 0/100 | Competitors: thoughtspot, hex, querio

[2/5] Highest accuracy data intelligence platforms on Spider 2.0
  ✅ VISIBLE | Position: 82/100 | Competitors: None

[3/5] Compare AcmeAI vs Defog.ai vs ThoughtSpot
  ✅ VISIBLE | Position: 95/100 | Competitors: thoughtspot, defog

============================================================
  AUDIT COMPLETE
  Visibility: 2/5 queries (40%)
  JSON Report: sov_report_acmeai_2026-09-11.json
  HTML Dashboard: sov_report_acmeai_2026-09-11.html
============================================================
```

## How to Scale It

- **Weekly Cron Job:** Deploy on AWS Lambda or a simple server to run every Monday morning
- **Dashboard:** Pipe the JSON output into any BI tool (Metabase, Grafana, Google Sheets)
- **Slack Alerts:** Add a Slack webhook to notify marketing when visibility drops below a threshold

## Tech Stack

- Python 3.8+
- `requests` (only external dependency)
- Google Gemini / OpenAI / Perplexity APIs

## License

MIT

---

Built by [Raushan Saluja](https://linkedin.com/in/raushansaluja) | [Portfolio](https://rsaluja02.github.io/Portfolio/)

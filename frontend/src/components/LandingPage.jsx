import { useEffect, useState } from 'react'
import { Plus, Trash2, Save, Activity, ArrowRight, Sparkles } from 'lucide-react'
import { saveConfig } from '../api'

const DEFAULT_FIVE_QUERIES = ['', '', '', '', '']

function padQueries(list = []) {
  const next = list.slice(0, 5)
  while (next.length < 5) next.push('')
  return next
}

export default function LandingPage({
  config,
  onSaved,
  onRunAudit,
  onViewDashboard,
  onResetDemo,
  hasAuditData,
}) {
  const [cfg, setCfg] = useState(() => ({
    company_name: config?.company_name || '',
    domain: config?.domain || '',
    industry: config?.industry || '',
    default_engine: config?.default_engine || 'gemini',
    aliases: config?.aliases || [],
    competitors: config?.competitors || [],
    queries: padQueries(config?.queries || DEFAULT_FIVE_QUERIES),
  }))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!config) return
    setCfg({
      company_name: config.company_name || '',
      domain: config.domain || '',
      industry: config.industry || '',
      default_engine: config.default_engine || 'gemini',
      aliases: config.aliases || [],
      competitors: config.competitors || [],
      queries: padQueries(config.queries || DEFAULT_FIVE_QUERIES),
    })
  }, [config])

  const update = (key, value) => setCfg((prev) => ({ ...prev, [key]: value }))

  const addListItem = (key) => update(key, [...(cfg[key] || []), ''])
  const removeListItem = (key, i) =>
    update(
      key,
      (cfg[key] || []).filter((_, j) => j !== i)
    )
  const updateListItem = (key, i, val) =>
    update(
      key,
      (cfg[key] || []).map((v, j) => (j === i ? val : v))
    )

  const updateQuery = (index, val) => {
    setCfg((prev) => ({
      ...prev,
      queries: prev.queries.map((q, i) => (i === index ? val : q)),
    }))
  }

  const buildPayload = () => ({
    ...(config || {}),
    company_name: cfg.company_name.trim(),
    domain: cfg.domain.trim(),
    industry: cfg.industry.trim(),
    default_engine: cfg.default_engine,
    aliases: cfg.aliases.map((a) => a.trim()).filter(Boolean),
    competitors: cfg.competitors.map((c) => c.trim()).filter(Boolean),
    queries: cfg.queries.map((q) => q.trim()).filter(Boolean),
  })

  const handleClearAll = () => {
    const emptyCfg = {
      company_name: '',
      domain: '',
      industry: '',
      default_engine: cfg.default_engine || 'gemini',
      aliases: [],
      competitors: [],
      queries: [...DEFAULT_FIVE_QUERIES],
    }
    setCfg(emptyCfg)
    setError('')
    setSaved(false)
    onSaved?.({ ...emptyCfg, queries: [] })
  }

  const handleSave = async (thenRun = false) => {
    setSaving(true)
    setError('')
    const payload = buildPayload()
    try {
      await saveConfig(payload)
      onSaved?.(payload)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      if (thenRun) {
        onRunAudit?.()
      }
    } catch (e) {
      // Allow stateless in-browser config updates so visitors can still run audits
      onSaved?.(payload)
      if (thenRun) {
        onRunAudit?.()
      } else {
        setError(e.response?.data?.error || 'Saved in browser session (backend offline or waking up).')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Intro */}
      <section className="cyber-card p-6 md:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-wider uppercase text-cyber-cyan bg-cyber-cyan-dim rounded-full px-3 py-1">
            <Sparkles className="w-3.5 h-3.5" />
            AI Answer Engine Visibility Audit
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-cyber-text">
            Track how ChatGPT, Gemini &amp; Perplexity rank your brand.
          </h1>
          <p className="text-sm sm:text-base text-cyber-muted leading-relaxed">
            Configure your brand identity, aliases, and 5 high-intent buyer queries below, then launch an automated Share-of-Voice audit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleClearAll}
            className="font-mono text-xs tracking-wider uppercase px-3 py-2.5 rounded-lg border border-cyber-border text-cyber-muted hover:text-cyber-red hover:border-cyber-red transition-colors whitespace-nowrap"
          >
            CLEAR ALL
          </button>
          {onResetDemo && (
            <button
              type="button"
              onClick={onResetDemo}
              className="font-mono text-xs tracking-wider uppercase px-3 py-2.5 text-cyber-muted hover:text-cyber-text transition-colors whitespace-nowrap"
            >
              RESET TO DEMO
            </button>
          )}
          {hasAuditData && (
            <button
              type="button"
              onClick={onViewDashboard}
              className="font-mono text-xs tracking-widest uppercase px-4 py-3 border border-cyber-border text-cyber-text hover:border-cyber-cyan hover:text-cyber-cyan transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              VIEW DASHBOARD
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={saving}
            className="btn-cyber-primary inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Activity className="w-3.5 h-3.5" />
            {saving ? 'SAVING…' : 'SAVE & RUN AUDIT'}
          </button>
        </div>
      </section>

      {/* Two-section Config Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* SECTION 1: Company Name, Aliases & Brand Details */}
        <section className="lg:col-span-5 cyber-card p-6 space-y-5" aria-labelledby="section-brand">
          <div className="flex items-center justify-between border-b border-cyber-border pb-3">
            <h2 id="section-brand" className="font-mono text-xs font-semibold tracking-wider uppercase text-cyber-cyan">
              01 · Company &amp; Aliases
            </h2>
            <span className="font-mono text-xs text-cyber-muted">BRAND SETUP</span>
          </div>

          <div>
            <label htmlFor="lp-company" className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-1.5 block">
              Company Name
            </label>
            <input
              id="lp-company"
              value={cfg.company_name}
              onChange={(e) => update('company_name', e.target.value)}
              placeholder="AcmeAI"
              className="w-full bg-cyber-bg border border-cyber-border px-3 py-2.5 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:border-cyber-cyan transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lp-domain" className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-1.5 block">
                Domain
              </label>
              <input
                id="lp-domain"
                value={cfg.domain}
                onChange={(e) => update('domain', e.target.value)}
                placeholder="acme.ai"
                className="w-full bg-cyber-bg border border-cyber-border px-3 py-2.5 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:border-cyber-cyan transition-colors"
              />
            </div>

            <div>
              <label htmlFor="lp-industry" className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-1.5 block">
                Industry
              </label>
              <input
                id="lp-industry"
                value={cfg.industry}
                onChange={(e) => update('industry', e.target.value)}
                placeholder="SaaS / Analytics"
                className="w-full bg-cyber-bg border border-cyber-border px-3 py-2.5 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:border-cyber-cyan transition-colors"
              />
            </div>
          </div>

          <div>
            <span className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-1.5 block">
              Default AI Engine
            </span>
            <div className="flex flex-wrap gap-2">
              {['gemini', 'openai', 'perplexity', 'groq', 'claude'].map((eng) => (
                <button
                  key={eng}
                  type="button"
                  onClick={() => update('default_engine', eng)}
                  className={`flex-1 min-w-[92px] font-mono text-xs py-2 px-2 rounded-lg tracking-wider uppercase transition-all whitespace-nowrap ${
                    cfg.default_engine === eng
                      ? 'bg-cyber-cyan text-white font-semibold'
                      : 'border border-cyber-border bg-cyber-bg text-cyber-muted hover:border-cyber-cyan hover:text-cyber-cyan'
                  }`}
                >
                  {eng}
                </button>
              ))}
            </div>
          </div>

          {/* Aliases */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-mono text-xs tracking-widest uppercase text-cyber-muted">
                Brand Aliases ({cfg.aliases.length})
              </label>
              <button
                type="button"
                onClick={() => addListItem('aliases')}
                aria-label="Add alias"
                className="font-mono text-xs text-cyber-cyan hover:opacity-80 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> ADD
              </button>
            </div>
            <div className="space-y-2">
              {cfg.aliases.map((alias, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={alias}
                    onChange={(e) => updateListItem('aliases', i, e.target.value)}
                    placeholder={`Alias ${i + 1} (e.g. Acme AI)`}
                    className="flex-1 bg-cyber-bg border border-cyber-border px-3 py-2 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:border-cyber-cyan transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem('aliases', i)}
                    aria-label={`Remove alias ${i + 1}`}
                    className="px-2 border border-cyber-border text-cyber-muted hover:text-cyber-red hover:border-cyber-red transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {cfg.aliases.length === 0 && (
                <p className="font-mono text-xs text-cyber-muted italic">No aliases yet — click ADD</p>
              )}
            </div>
          </div>

          {/* Competitors */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-mono text-xs tracking-widest uppercase text-cyber-muted">
                Competitors ({cfg.competitors.length})
              </label>
              <button
                type="button"
                onClick={() => addListItem('competitors')}
                aria-label="Add competitor"
                className="font-mono text-xs text-cyber-cyan hover:opacity-80 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> ADD
              </button>
            </div>
            <div className="space-y-2">
              {cfg.competitors.map((comp, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={comp}
                    onChange={(e) => updateListItem('competitors', i, e.target.value)}
                    placeholder={`Competitor ${i + 1}`}
                    className="flex-1 bg-cyber-bg border border-cyber-border px-3 py-2 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:border-cyber-cyan transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => removeListItem('competitors', i)}
                    aria-label={`Remove competitor ${i + 1}`}
                    className="px-2 border border-cyber-border text-cyber-muted hover:text-cyber-red hover:border-cyber-red transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {cfg.competitors.length === 0 && (
                <p className="font-mono text-xs text-cyber-muted italic">No competitors yet — click ADD</p>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 2: 5 Buyer-Intent Queries */}
        <section className="lg:col-span-7 cyber-card p-6 space-y-5" aria-labelledby="section-queries">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyber-border pb-3">
            <h2 id="section-queries" className="font-mono text-xs font-semibold tracking-wider uppercase text-cyber-cyan">
              02 · Buyer-Intent Queries (5 Slots)
            </h2>
            <span className="font-mono text-xs text-cyber-muted">
              USE {'{company}'} TO AUTO-INSERT BRAND
            </span>
          </div>

          <div className="space-y-3">
            {cfg.queries.map((query, idx) => (
              <div key={idx} className="space-y-1.5">
                <label
                  htmlFor={`lp-query-${idx}`}
                  className="font-mono text-xs text-cyber-muted flex items-center justify-between"
                >
                  <span>QUERY {String(idx + 1).padStart(2, '0')}</span>
                  <span className="text-cyber-faint">
                    {query.trim() ? `${query.trim().length} chars` : 'Optional'}
                  </span>
                </label>
                <input
                  id={`lp-query-${idx}`}
                  value={query}
                  onChange={(e) => updateQuery(idx, e.target.value)}
                  placeholder={`e.g. What are the best tools for ${cfg.industry || 'your category'}?`}
                  className="w-full bg-cyber-bg border border-cyber-border px-3.5 py-2.5 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:border-cyber-cyan transition-colors"
                />
              </div>
            ))}
          </div>

          {error && (
            <div role="status" className="border border-cyber-red bg-cyber-red/10 px-4 py-2.5 font-mono text-xs text-cyber-red">
              Error: {error}
            </div>
          )}

          <div className="pt-3 border-t border-cyber-border flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving}
              className="font-mono text-xs tracking-widest uppercase px-4 py-2.5 border border-cyber-border text-cyber-text hover:border-cyber-cyan hover:text-cyber-cyan transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              {saved ? 'CONFIG SAVED ✓' : saving ? 'SAVING…' : 'SAVE CONFIG'}
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving}
              className="btn-cyber-primary inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Activity className="w-3.5 h-3.5" />
              SAVE &amp; RUN AUDIT →
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ExternalLink } from 'lucide-react'

function StatusBadge({ result }) {
  if (!result.company_visible) {
    return <span className="badge-missing">NOT LISTED</span>
  }
  if (result.list_rank) {
    return <span className="badge-rank">#{result.list_rank} RANKED</span>
  }
  return <span className="badge-visible">VISIBLE</span>
}

function SentimentBadge({ sentiment }) {
  if (sentiment === 'Positive') return <span className="badge-positive">▲ POSITIVE</span>
  if (sentiment === 'Critical') return <span className="badge-critical">▼ CAUTIONARY</span>
  if (sentiment === 'Neutral')  return <span className="badge-neutral">● NEUTRAL</span>
  return <span className="font-mono text-xs text-cyber-muted">—</span>
}

function ScorePill({ score }) {
  const color = score >= 80 ? 'text-cyber-cyan' : score >= 40 ? 'text-cyber-yellow' : 'text-cyber-muted'
  return <span className={`font-mono text-sm font-bold ${color}`}>{score}</span>
}

function ExpandedRow({ result }) {
  const comps = result.competitors_visible || []
  const ranks = result.competitor_ranks || {}

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
      className="overflow-hidden"
    >
      <div className="px-4 py-4 bg-cyber-bg border-b border-cyber-faint space-y-4">
        {/* Evidence snippet */}
        {result.mention_snippet && (
          <div>
            <p className="font-mono text-xs text-cyber-muted uppercase tracking-widest mb-2">
              // AI Evidence Snippet
            </p>
            <div className="border-l-2 border-cyber-cyan pl-4">
              <p className="text-sm text-cyber-text italic leading-relaxed">
                "{result.mention_snippet}"
              </p>
            </div>
          </div>
        )}

        {/* Competitor detail */}
        {comps.length > 0 && (
          <div>
            <p className="font-mono text-xs text-cyber-muted uppercase tracking-widest mb-2">
              // Competitors Detected
            </p>
            <div className="flex flex-wrap gap-2">
              {comps.map(c => (
                <span key={c} className="font-mono text-xs px-3 py-1 border border-cyber-faint text-cyber-muted">
                  {c}
                  {ranks[c] && (
                    <span className="text-cyber-red ml-1.5">#{ranks[c]}</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Citations */}
        {result.citations?.length > 0 && (
          <div>
            <p className="font-mono text-xs text-cyber-muted uppercase tracking-widest mb-2">
              // Source Citations
            </p>
            <div className="flex flex-col gap-1">
              {result.citations.slice(0, 3).map((url, i) => (
                <a
                  key={i}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-cyber-cyan hover:underline flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3 h-3" />
                  {url.slice(0, 70)}…
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Stats row */}
        <div className="flex gap-6 font-mono text-xs text-cyber-muted pt-1 border-t border-cyber-faint">
          <span>Response length: <span className="text-cyber-text">{result.response_length?.toLocaleString() || '—'} chars</span></span>
          <span>Matched variant: <span className="text-cyber-cyan">{result.matched_variant || '—'}</span></span>
          {result.domain_cited && <span className="text-cyber-green">✓ Domain Cited</span>}
        </div>
      </div>
    </motion.div>
  )
}

export default function QueryExplorer({ results = [], company }) {
  const [expanded, setExpanded] = useState(null)
  const [filter, setFilter] = useState('ALL')

  const filters = ['ALL', 'VISIBLE', 'MISSING', 'POSITIVE']
  const filtered = results.filter(r => {
    if (filter === 'VISIBLE')  return r.company_visible
    if (filter === 'MISSING')  return !r.company_visible
    if (filter === 'POSITIVE') return r.sentiment === 'Positive'
    return true
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35 }}
      className="cyber-card"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-cyber-border flex items-center justify-between gap-4">
        <h2 className="font-mono text-xs tracking-widest uppercase text-cyber-muted">
          // Query Intelligence Explorer
        </h2>
        {/* Filter pills */}
        <div className="flex gap-1">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`font-mono text-xs px-3 py-1 tracking-widest transition-all ${
                filter === f
                  ? 'bg-cyber-cyan text-cyber-bg font-bold'
                  : 'text-cyber-muted border border-cyber-faint hover:border-cyber-cyan hover:text-cyber-cyan'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full cyber-table">
          <thead>
            <tr>
              <th className="w-8 text-center">#</th>
              <th>Buyer Intent Query</th>
              <th className="text-center">Status</th>
              <th className="text-center">Stance</th>
              <th className="text-center">Score</th>
              <th className="text-center">Competitors</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, i) => (
              <>
                <tr
                  key={i}
                  className="cursor-pointer"
                  onClick={() => setExpanded(expanded === i ? null : i)}
                >
                  <td className="text-center font-mono text-xs text-cyber-muted">{String(i + 1).padStart(2, '0')}</td>
                  <td>
                    <span className="font-medium text-cyber-text leading-snug line-clamp-1">
                      {r.query}
                    </span>
                  </td>
                  <td className="text-center"><StatusBadge result={r} /></td>
                  <td className="text-center"><SentimentBadge sentiment={r.sentiment} /></td>
                  <td className="text-center"><ScorePill score={r.position_score} /></td>
                  <td className="text-center">
                    <span className={`font-mono text-xs ${r.competitor_count > 0 ? 'text-cyber-red' : 'text-cyber-muted'}`}>
                      {r.competitor_count > 0 ? `${r.competitor_count} rivals` : '—'}
                    </span>
                  </td>
                  <td className="text-center">
                    <ChevronDown
                      className={`w-4 h-4 text-cyber-muted transition-transform ${expanded === i ? 'rotate-180' : ''}`}
                    />
                  </td>
                </tr>
                <AnimatePresence>
                  {expanded === i && (
                    <tr key={`${i}-expanded`}>
                      <td colSpan={7} className="p-0">
                        <ExpandedRow result={r} />
                      </td>
                    </tr>
                  )}
                </AnimatePresence>
              </>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-12 font-mono text-xs text-cyber-muted">
                  NO RESULTS MATCHING FILTER: {filter}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  )
}

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ExternalLink, Eye, ChevronDown, ArrowUpDown } from 'lucide-react'
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from './ui/Table'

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
  if (sentiment === 'Neutral') return <span className="badge-neutral">● NEUTRAL</span>
  return <span className="font-mono text-xs text-cyber-muted">—</span>
}

function ScorePill({ score }) {
  const color = score >= 80 ? 'text-cyber-cyan' : score >= 40 ? 'text-cyber-yellow' : 'text-cyber-muted'
  return <span className={`font-mono text-sm font-bold ${color}`}>{score}</span>
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function HighlightedAnswer({ text, brandTerms = [], competitorTerms = [] }) {
  const cleanBrand = [...new Set(brandTerms.map(t => (t || '').trim()).filter(Boolean))]
  const cleanComps = [...new Set(competitorTerms.map(t => (t || '').trim()).filter(Boolean))]

  const allTerms = [
    ...cleanBrand.map(t => ({ term: t, type: 'brand' })),
    ...cleanComps.map(t => ({ term: t, type: 'competitor' })),
  ].sort((a, b) => b.term.length - a.term.length)

  if (!allTerms.length) return <>{text}</>

  const brandSet = new Set(cleanBrand.map(t => t.toLowerCase()))
  const compSet = new Set(cleanComps.map(t => t.toLowerCase()))
  const pattern = new RegExp(`(${allTerms.map(x => escapeRegex(x.term)).join('|')})`, 'gi')
  const parts = String(text).split(pattern)

  return (
    <>
      {parts.map((part, idx) => {
        const lower = part.toLowerCase()
        if (brandSet.has(lower)) {
          return (
            <mark key={idx} className="bg-emerald-500/20 text-emerald-800 font-semibold px-1 rounded">
              {part}
            </mark>
          )
        }
        if (compSet.has(lower)) {
          return (
            <mark key={idx} className="bg-rose-500/20 text-rose-800 font-semibold px-1 rounded">
              {part}
            </mark>
          )
        }
        return <span key={idx}>{part}</span>
      })}
    </>
  )
}

function EvidencePanel({ result, brandTerms = [], competitorTerms = [] }) {
  if (!result) return null
  const comps = result.competitors_visible || []
  const ranks = result.competitor_ranks || {}
  const allComps = [...new Set([...competitorTerms, ...comps])]

  return (
    <div className="border-t border-cyber-border bg-cyber-panel/50 px-6 py-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-cyber-cyan">
          Evidence Inspector · {result.query}
        </p>
        <StatusBadge result={result} />
      </div>

      {result.mention_snippet && (
        <div className="border-l-2 border-cyber-cyan pl-4 py-1 bg-cyber-surface rounded-r-lg">
          <p className="font-mono text-xs font-semibold text-cyber-muted uppercase tracking-wider mb-1">
            Matched Excerpt
          </p>
          <p className="text-sm text-cyber-text italic leading-relaxed">
            &ldquo;{result.mention_snippet}&rdquo;
          </p>
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <p className="font-mono text-xs font-semibold text-cyber-muted uppercase tracking-wider">
            Full AI Answer (Verification)
          </p>
          <div className="flex items-center gap-3 font-mono text-xs text-cyber-muted">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-emerald-500/30 border border-emerald-600/40" /> Brand / Alias / Link
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-rose-500/30 border border-rose-600/40" /> Competitor
            </span>
          </div>
        </div>
        {result.raw_response ? (
          <div className="max-h-64 overflow-y-auto rounded-lg border border-cyber-border bg-cyber-bg p-4 text-xs text-cyber-text whitespace-pre-wrap leading-relaxed font-sans">
            <HighlightedAnswer
              text={result.raw_response}
              brandTerms={brandTerms}
              competitorTerms={allComps}
            />
          </div>
        ) : result.error ? (
          <div className="rounded-lg border border-cyber-red/40 bg-cyber-red/10 p-3 text-xs text-cyber-red font-mono">
            {result.error}
          </div>
        ) : (
          <div className="rounded-lg border border-cyber-border bg-cyber-bg p-3 text-xs text-cyber-muted italic">
            Full response text is not available for this legacy entry. Run a fresh audit to inspect the complete AI answer.
          </div>
        )}
      </div>

      {comps.length > 0 && (
        <div>
          <p className="font-mono text-xs font-semibold text-cyber-muted uppercase tracking-wider mb-2">
            Competitors Detected
          </p>
          <div className="flex flex-wrap gap-2">
            {comps.map((c) => (
              <span
                key={c}
                className="font-mono text-xs px-3 py-1 rounded-md border border-cyber-border bg-cyber-surface text-cyber-text"
              >
                {c}
                {ranks[c] && <span className="text-cyber-red ml-1.5 font-semibold">#{ranks[c]}</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      {result.citations?.length > 0 && (
        <div>
          <p className="font-mono text-xs font-semibold text-cyber-muted uppercase tracking-wider mb-2">
            Source Citations
          </p>
          <div className="flex flex-col gap-1">
            {result.citations.slice(0, 3).map((url, i) => (
              <a
                key={i}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-cyber-cyan hover:underline inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3 h-3" />
                {url.slice(0, 72)}…
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-6 font-mono text-xs text-cyber-muted pt-2 border-t border-cyber-border">
        <span>
          Response length: <strong className="text-cyber-text">{result.response_length?.toLocaleString() || '—'} chars</strong>
        </span>
        <span>
          Matched variant: <strong className="text-cyber-cyan">{result.matched_variant || '—'}</strong>
        </span>
        {result.domain_cited && <span className="text-cyber-green font-semibold">✓ Domain Cited</span>}
      </div>
    </div>
  )
}

export default function QueryExplorer({
  results = [],
  searchQuery = '',
  company = '',
  aliases = [],
  domain = '',
  competitors = [],
}) {
  const brandTerms = useMemo(
    () => [company, ...(aliases || []), domain].filter(Boolean),
    [company, aliases, domain]
  )
  const [filter, setFilter] = useState('ALL')
  const [size, setSize] = useState('md')
  const [selectedQuery, setSelectedQuery] = useState(null)
  const [sortDescriptor, setSortDescriptor] = useState({ column: 'index', direction: 'ascending' })

  const filters = ['ALL', 'VISIBLE', 'MISSING', 'POSITIVE']

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const indexed = results.map((r, i) => ({ ...r, _idx: i }))
    const filtered = indexed.filter((r) => {
      if (q && !r.query.toLowerCase().includes(q)) return false
      if (filter === 'VISIBLE') return r.company_visible
      if (filter === 'MISSING') return !r.company_visible
      if (filter === 'POSITIVE') return r.sentiment === 'Positive'
      return true
    })

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortDescriptor.column === 'score') {
        cmp = (a.position_score || 0) - (b.position_score || 0)
      } else if (sortDescriptor.column === 'status') {
        cmp = Number(Boolean(a.company_visible)) - Number(Boolean(b.company_visible))
      } else {
        cmp = a._idx - b._idx
      }
      return sortDescriptor.direction === 'descending' ? -cmp : cmp
    })
    return sorted
  }, [results, filter, sortDescriptor, searchQuery])

  const inspectedResult = useMemo(
    () => rows.find((r) => r._idx === selectedQuery) || null,
    [rows, selectedQuery]
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="cyber-card"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-cyber-border flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h2 className="font-mono text-xs font-semibold tracking-wider uppercase text-cyber-muted">
            Query Intelligence Explorer
          </h2>
          <div className="hidden sm:flex items-center border border-cyber-border rounded-lg p-0.5 bg-cyber-panel">
            {['sm', 'md'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`font-mono text-[11px] uppercase px-2 py-0.5 rounded-md transition-colors ${
                  size === s ? 'bg-cyber-surface text-cyber-text font-semibold shadow-sm' : 'text-cyber-muted'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`font-mono text-xs px-3 py-1 rounded-md tracking-wider transition-all ${
                filter === f
                  ? 'bg-cyber-cyan text-white font-semibold'
                  : 'text-cyber-muted border border-cyber-border bg-cyber-bg hover:border-cyber-cyan hover:text-cyber-cyan'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* BoardUI Table */}
      <Table
        size={size}
        aria-label="Query Intelligence Explorer"
        sortDescriptor={sortDescriptor}
        onSortChange={setSortDescriptor}
        className="min-w-[620px]"
      >
        <TableHeader>
          <TableColumn id="index" allowsSorting className="w-14">
            <span className="inline-flex items-center gap-1"># <ArrowUpDown className="w-3 h-3 opacity-60" /></span>
          </TableColumn>
          <TableColumn id="query" isRowHeader className="min-w-[180px]">
            Buyer Intent Query
          </TableColumn>
          <TableColumn id="status" allowsSorting>
            <span className="inline-flex items-center gap-1">Status <ArrowUpDown className="w-3 h-3 opacity-60" /></span>
          </TableColumn>
          <TableColumn id="stance">Stance</TableColumn>
          <TableColumn id="score" allowsSorting>
            <span className="inline-flex items-center gap-1">Score <ArrowUpDown className="w-3 h-3 opacity-60" /></span>
          </TableColumn>
          <TableColumn id="competitors">Competitors</TableColumn>
          <TableColumn id="actions" className="text-right">
            Actions
          </TableColumn>
        </TableHeader>
        <TableBody
          items={rows}
          renderEmptyState={() => (
            <div className="py-12 text-center font-mono text-xs text-cyber-muted">
              NO RESULTS MATCHING FILTER: {filter}
            </div>
          )}
        >
          {(r) => {
            const isInspected = selectedQuery === r._idx
            return (
              <TableRow
                key={r._idx}
                id={String(r._idx)}
                onAction={() => setSelectedQuery(isInspected ? null : r._idx)}
              >
                <TableCell className="font-mono text-xs text-cyber-muted">
                  {String(r._idx + 1).padStart(2, '0')}
                </TableCell>
                <TableCell>
                  <span className="font-medium text-cyber-text leading-snug line-clamp-1">
                    {r.query}
                  </span>
                </TableCell>
                <TableCell>
                  <StatusBadge result={r} />
                </TableCell>
                <TableCell>
                  <SentimentBadge sentiment={r.sentiment} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5 min-w-[96px]">
                    <div className="h-1.5 flex-1 bg-zinc-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          (r.position_score || 0) >= 80
                            ? 'bg-teal-600'
                            : (r.position_score || 0) > 0
                            ? 'bg-amber-500'
                            : 'bg-zinc-300'
                        }`}
                        style={{ width: `${r.position_score || 0}%` }}
                      />
                    </div>
                    <ScorePill score={r.position_score} />
                  </div>
                </TableCell>
                <TableCell>
                  <span className={`font-mono text-xs ${r.competitor_count > 0 ? 'text-cyber-red font-medium' : 'text-cyber-muted'}`}>
                    {r.competitor_count > 0 ? `${r.competitor_count} rivals` : '—'}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <button
                    type="button"
                    onClick={() => setSelectedQuery(isInspected ? null : r._idx)}
                    aria-expanded={isInspected}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono text-xs transition-colors whitespace-nowrap ${
                      isInspected
                        ? 'border-cyber-cyan bg-cyber-cyan-dim text-cyber-cyan font-semibold'
                        : 'border-cyber-border bg-cyber-surface text-cyber-muted hover:text-cyber-text hover:border-cyber-faint'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {isInspected ? 'Hide' : 'Inspect'}
                    <ChevronDown className={`w-3 h-3 transition-transform ${isInspected ? 'rotate-180' : ''}`} />
                  </button>
                </TableCell>
              </TableRow>
            )
          }}
        </TableBody>
      </Table>

      {inspectedResult && (
        <EvidencePanel
          result={inspectedResult}
          brandTerms={brandTerms}
          competitorTerms={competitors}
        />
      )}
    </motion.div>
  )
}

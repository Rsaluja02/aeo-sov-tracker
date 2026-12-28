function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function PrintHighlightedText({ text, brandTerms = [], competitorTerms = [] }) {
  const cleanBrand = [...new Set(brandTerms.map((t) => (t || '').trim()).filter(Boolean))]
  const cleanComps = [...new Set(competitorTerms.map((t) => (t || '').trim()).filter(Boolean))]

  const allTerms = [
    ...cleanBrand.map((t) => ({ term: t, type: 'brand' })),
    ...cleanComps.map((t) => ({ term: t, type: 'competitor' })),
  ].sort((a, b) => b.term.length - a.term.length)

  if (!allTerms.length) return <>{text}</>

  const brandSet = new Set(cleanBrand.map((t) => t.toLowerCase()))
  const compSet = new Set(cleanComps.map((t) => t.toLowerCase()))
  const pattern = new RegExp(`(${allTerms.map((x) => escapeRegex(x.term)).join('|')})`, 'gi')
  const parts = String(text).split(pattern)

  return (
    <>
      {parts.map((part, idx) => {
        const lower = part.toLowerCase()
        if (brandSet.has(lower)) {
          return (
            <mark
              key={idx}
              style={{
                backgroundColor: '#d1fae5',
                color: '#065f46',
                fontWeight: 700,
                padding: '0 3px',
                borderRadius: '3px',
              }}
            >
              {part}
            </mark>
          )
        }
        if (compSet.has(lower)) {
          return (
            <mark
              key={idx}
              style={{
                backgroundColor: '#ffe4e6',
                color: '#9f1239',
                fontWeight: 700,
                padding: '0 3px',
                borderRadius: '3px',
              }}
            >
              {part}
            </mark>
          )
        }
        return <span key={idx}>{part}</span>
      })}
    </>
  )
}

export default function PrintReport({ data, config }) {
  if (!data) return null

  const company = config?.company_name || data.meta?.company || 'Brand'
  const domain = config?.domain || ''
  const engine = (data.meta?.engine || config?.default_engine || 'gemini').toUpperCase()
  const timestamp = data.meta?.timestamp
    ? new Date(data.meta.timestamp).toLocaleString()
    : new Date().toLocaleString()
  const results = data.results || []
  const summary = data.summary || {}

  const brandTerms = [company, ...(config?.aliases || []), domain].filter(Boolean)
  const configuredComps = config?.competitors || []

  // Aggregate competitor stats
  const compStats = {}
  results.forEach((r) => {
    const ranks = r.competitor_ranks || {}
    ;(r.competitors_visible || []).forEach((c) => {
      if (!compStats[c]) compStats[c] = { name: c, count: 0, ranks: [] }
      compStats[c].count += 1
      if (ranks[c]) compStats[c].ranks.push(ranks[c])
    })
  })
  const topCompetitors = Object.values(compStats).sort((a, b) => b.count - a.count)

  return (
    <div className="hidden print:block text-zinc-900 bg-white font-sans text-xs leading-normal">
      {/* Executive Header */}
      <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-4 mb-5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widest text-teal-700 font-bold">
            AEO / GEO Share-of-Voice Audit Report
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 mt-1">
            {company} {domain && <span className="text-sm font-normal text-zinc-500">({domain})</span>}
          </h1>
        </div>
        <div className="text-right font-mono text-[10px] text-zinc-600 space-y-0.5">
          <div>ENGINE: <strong className="text-zinc-950">{engine}</strong></div>
          <div>QUERIES: <strong className="text-zinc-950">{results.length}</strong></div>
          <div>GENERATED: <strong className="text-zinc-950">{timestamp}</strong></div>
        </div>
      </div>

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        <div className="border border-zinc-300 rounded-lg p-3 bg-zinc-50">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Visibility Rate</div>
          <div className="text-xl font-bold text-zinc-950 mt-1">{summary.visibility_rate || '0%'}</div>
        </div>
        <div className="border border-zinc-300 rounded-lg p-3 bg-zinc-50">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Queries Visible</div>
          <div className="text-xl font-bold text-zinc-950 mt-1">{summary.queries_visible || `0/${results.length}`}</div>
        </div>
        <div className="border border-zinc-300 rounded-lg p-3 bg-zinc-50">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Avg Position Score</div>
          <div className="text-xl font-bold text-teal-700 mt-1">{summary.avg_position_score || '0/100'}</div>
        </div>
        <div className="border border-zinc-300 rounded-lg p-3 bg-zinc-50">
          <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Top Competitor</div>
          <div className="text-xl font-bold text-rose-700 mt-1 truncate capitalize">
            {summary.most_visible_competitor || '—'}
          </div>
        </div>
      </div>

      {/* Query Scorecard Table */}
      <div className="mb-5">
        <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-700 mb-2">
          01 · Buyer-Intent Query Scorecard
        </h2>
        <table className="w-full border-collapse border border-zinc-300 text-[11px]">
          <thead>
            <tr className="bg-zinc-100 text-left font-mono text-[10px] uppercase text-zinc-700">
              <th className="border border-zinc-300 px-2.5 py-2 w-8">#</th>
              <th className="border border-zinc-300 px-2.5 py-2">Query</th>
              <th className="border border-zinc-300 px-2.5 py-2 w-24">Status</th>
              <th className="border border-zinc-300 px-2.5 py-2 w-20">Stance</th>
              <th className="border border-zinc-300 px-2.5 py-2 w-14 text-right">Score</th>
              <th className="border border-zinc-300 px-2.5 py-2 w-36">Competitors</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i} className="break-inside-avoid">
                <td className="border border-zinc-300 px-2.5 py-2 font-mono text-zinc-500">{i + 1}</td>
                <td className="border border-zinc-300 px-2.5 py-2 font-medium text-zinc-900">{r.query}</td>
                <td className="border border-zinc-300 px-2.5 py-2 font-mono font-semibold">
                  {r.company_visible ? (
                    <span className="text-teal-700">{r.list_rank ? `#${r.list_rank} RANKED` : 'VISIBLE'}</span>
                  ) : (
                    <span className="text-rose-700">NOT LISTED</span>
                  )}
                </td>
                <td className="border border-zinc-300 px-2.5 py-2">{r.sentiment || '—'}</td>
                <td className="border border-zinc-300 px-2.5 py-2 text-right font-mono font-bold">
                  {r.position_score ?? 0}
                </td>
                <td className="border border-zinc-300 px-2.5 py-2 text-zinc-700">
                  {(r.competitors_visible || []).join(', ') || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Competitor Breakdown */}
      {topCompetitors.length > 0 && (
        <div className="mb-5 break-inside-avoid">
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-700 mb-2">
            02 · Competitor Share-of-Voice
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            {topCompetitors.slice(0, 6).map((c) => {
              const avgRank = c.ranks.length
                ? (c.ranks.reduce((a, b) => a + b, 0) / c.ranks.length).toFixed(1)
                : null
              return (
                <div key={c.name} className="border border-zinc-300 rounded-md px-3 py-2 flex items-center justify-between">
                  <span className="font-semibold capitalize">{c.name}</span>
                  <span className="font-mono text-[10px] text-zinc-600">
                    {c.count}/{results.length} queries{avgRank ? ` · avg #${avgRank}` : ''}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Full AI Answer Verification Appendix */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-700">
            03 · AI Response Verification
          </h2>
          <span className="font-mono text-[10px] text-zinc-500">
            Green = Brand / Alias / Link · Red = Competitor
          </span>
        </div>
        <div className="space-y-3">
          {results.map((r, i) => {
            const allComps = [...new Set([...configuredComps, ...(r.competitors_visible || [])])]
            const bodyText = r.raw_response || r.mention_snippet || r.error || 'No response captured.'
            return (
              <div key={i} className="border border-zinc-300 rounded-lg p-3 break-inside-avoid">
                <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-1.5 mb-2">
                  <span className="font-semibold text-zinc-950">
                    Q{i + 1}: {r.query}
                  </span>
                  <span className="font-mono text-[10px] font-bold shrink-0">
                    {r.company_visible ? `SCORE ${r.position_score}/100` : 'NOT LISTED'}
                  </span>
                </div>
                <div className="text-[10.5px] text-zinc-800 whitespace-pre-wrap leading-relaxed">
                  <PrintHighlightedText
                    text={bodyText.slice(0, 1400)}
                    brandTerms={brandTerms}
                    competitorTerms={allComps}
                  />
                  {bodyText.length > 1400 ? '…' : ''}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

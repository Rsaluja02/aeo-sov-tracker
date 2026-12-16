export default function CompetitorMatrix({ results = [] }) {
  if (!results.length) return null

  const competitorMap = {}
  results.forEach((r) => {
    ;(r.competitors_visible || []).forEach((c) => {
      if (!competitorMap[c]) competitorMap[c] = { appearances: 0, rank1: 0, ranks: [] }
      competitorMap[c].appearances++
      const rank = r.competitor_ranks?.[c]
      if (rank === 1) competitorMap[c].rank1++
      if (rank) competitorMap[c].ranks.push(rank)
    })
  })

  const rivals = Object.entries(competitorMap)
    .map(([name, d]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      initial: name.charAt(0).toUpperCase(),
      appearances: d.appearances,
      rank1: d.rank1,
      avgRank: d.ranks.length ? (d.ranks.reduce((a, b) => a + b, 0) / d.ranks.length).toFixed(1) : '—',
    }))
    .sort((a, b) => b.appearances - a.appearances)

  const badgeTints = [
    'bg-zinc-900 text-white',
    'bg-teal-500/10 text-teal-700',
    'bg-orange-500/10 text-orange-700',
    'bg-sky-500/10 text-sky-700',
    'bg-zinc-100 text-zinc-700',
  ]

  return (
    <div className="cyber-card p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-medium text-zinc-950">Top Competitors</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Appearances across {results.length} queries</p>
          </div>
        </div>

        <div className="divide-y divide-zinc-100">
          {rivals.map((rival, idx) => (
            <div key={rival.name} className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-semibold shrink-0 ${
                    badgeTints[idx % badgeTints.length]
                  }`}
                >
                  {rival.initial}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-950 truncate">{rival.name}</p>
                  <p className="text-xs text-zinc-500">Avg rank #{rival.avgRank}</p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-sm font-semibold text-zinc-950 tabular-nums">
                  {rival.appearances} {rival.appearances === 1 ? 'query' : 'queries'}
                </p>
                {rival.rank1 > 0 ? (
                  <span className="inline-block text-[11px] font-medium text-red-600">
                    {rival.rank1}× #1 spot
                  </span>
                ) : (
                  <span className="inline-block text-[11px] text-zinc-400">No #1 spots</span>
                )}
              </div>
            </div>
          ))}

          {rivals.length === 0 && (
            <p className="py-8 text-center text-xs text-zinc-500">No competitors detected.</p>
          )}
        </div>
      </div>
    </div>
  )
}

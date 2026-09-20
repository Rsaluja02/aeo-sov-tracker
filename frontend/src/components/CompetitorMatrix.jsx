import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { motion } from 'framer-motion'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="cyber-card border-neon-cyan px-4 py-3 text-xs font-mono">
      <p className="text-cyber-cyan mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} className="text-cyber-text">
          {p.name}: <span className="text-cyber-cyan font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export default function CompetitorMatrix({ results = [], company }) {
  if (!results.length) return null

  // Aggregate competitor data across all queries
  const competitorMap = {}
  results.forEach(r => {
    ;(r.competitors_visible || []).forEach(c => {
      if (!competitorMap[c]) competitorMap[c] = { appearances: 0, rank1: 0, avgRank: [] }
      competitorMap[c].appearances++
      const rank = r.competitor_ranks?.[c]
      if (rank === 1) competitorMap[c].rank1++
      if (rank) competitorMap[c].avgRank.push(rank)
    })
  })

  const chartData = Object.entries(competitorMap)
    .map(([name, d]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      appearances: d.appearances,
      rank1Count: d.rank1,
      avgRank: d.avgRank.length ? (d.avgRank.reduce((a, b) => a + b, 0) / d.avgRank.length).toFixed(1) : '—',
    }))
    .sort((a, b) => b.appearances - a.appearances)

  // Company visibility per query (for the mini heatmap)
  const visibilityRow = results.map(r => ({
    short: r.query.slice(0, 28) + '…',
    visible: r.company_visible,
    rank: r.list_rank,
    score: r.position_score,
  }))

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="cyber-card p-6"
    >
      <h2 className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-6">
        // Competitor Density Matrix
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Bar chart */}
        <div>
          <p className="font-mono text-xs text-cyber-muted mb-4 uppercase tracking-wider">
            Query Appearances
          </p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} layout="vertical" barCategoryGap={8}>
              <XAxis
                type="number"
                tick={{ fill: '#4a6080', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={{ stroke: '#1a2d4a' }}
                allowDecimals={false}
              />
              <YAxis
                dataKey="name"
                type="category"
                width={90}
                tick={{ fill: '#e2e8f0', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,229,255,0.04)' }} />
              <Bar dataKey="appearances" radius={0} maxBarSize={14}>
                {chartData.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={i === 0 ? '#ff2d6e' : i === 1 ? '#9b30ff' : '#1a2d4a'}
                    stroke={i === 0 ? '#ff2d6e' : 'transparent'}
                    strokeWidth={0.5}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Company query heatmap */}
        <div>
          <p className="font-mono text-xs text-cyber-muted mb-4 uppercase tracking-wider">
            {company} — Query Visibility
          </p>
          <div className="space-y-2">
            {visibilityRow.map((r, i) => (
              <div key={i} className="flex items-center gap-3">
                <div
                  className={`flex-shrink-0 w-2 h-2 rounded-full ${
                    r.visible ? 'bg-cyber-green shadow-neon-green' : 'bg-cyber-red'
                  }`}
                />
                <span className="font-mono text-xs text-cyber-muted flex-1 truncate" title={r.short}>
                  {r.short}
                </span>
                {r.visible ? (
                  <span className="font-mono text-xs text-cyber-cyan ml-auto">
                    #{r.rank ?? '—'} · {r.score}/100
                  </span>
                ) : (
                  <span className="font-mono text-xs text-cyber-red ml-auto">NOT LISTED</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

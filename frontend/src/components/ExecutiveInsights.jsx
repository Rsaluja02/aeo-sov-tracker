import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'

const DONUT_COLORS = ['#0d9488', '#ea580c', '#18181b', '#d4d4d8']

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-sm">
      {label && <p className="font-medium text-zinc-900 mb-1">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="text-zinc-500">
          {p.name}: <span className="font-semibold text-zinc-950 tabular-nums">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export default function ExecutiveInsights({ data, company = 'Brand', onRunAudit }) {
  const results = data?.results || []
  if (!results.length) return null

  // 1. Query Position Scores (Capsule Bar Chart)
  const barData = results.map((r, idx) => ({
    name: `Q${idx + 1}`,
    Score: r.position_score || 0,
    Rivals: (r.competitor_count || 0) * 15,
  }))

  // 2. Share of Voice Donut (teal, orange, black)
  const brandMentions = results.filter((r) => r.company_visible).length
  const compCounts = {}
  results.forEach((r) => {
    ;(r.competitors_visible || []).forEach((c) => {
      const k = c.charAt(0).toUpperCase() + c.slice(1)
      compCounts[k] = (compCounts[k] || 0) + 1
    })
  })
  const sortedComps = Object.entries(compCounts).sort((a, b) => b[1] - a[1])
  const donutData = [
    { name: company, value: brandMentions },
    ...sortedComps.slice(0, 2).map(([name, value]) => ({ name, value })),
    ...(sortedComps.slice(2).length
      ? [{ name: 'Other Rivals', value: sortedComps.slice(2).reduce((s, [, v]) => s + v, 0) }]
      : []),
  ].filter((d) => d.value > 0)

  const totalMentions = donutData.reduce((s, d) => s + d.value, 0)
  const brandSharePct = totalMentions ? Math.round((brandMentions / totalMentions) * 100) : 0
  const avgScore = Math.round(results.reduce((s, r) => s + (r.position_score || 0), 0) / results.length)
  const citedCount = results.filter((r) => r.domain_cited).length
  const positiveCount = results.filter((r) => r.sentiment === 'Positive').length

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left 8 cols: Capsule Bar Chart + Summary Column (Revenue Updates pattern) */}
      <div className="xl:col-span-8 cyber-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-medium text-zinc-950">Query Position Scores</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Brand score (0–100) vs. competitor density across tracked prompts
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-900" />
              Brand Score
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-200" />
              Rival Pressure
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#71717a', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#71717a', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f4f4f5' }} />
                <Bar dataKey="Score" fill="#18181b" radius={[6, 6, 6, 6]} maxBarSize={22} />
                <Bar dataKey="Rivals" fill="#e4e4e7" radius={[6, 6, 6, 6]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Right Summary Column */}
          <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-zinc-100 pt-5 md:pt-0 md:pl-6 space-y-5">
            <div>
              <p className="text-xs text-zinc-500">Average Position</p>
              <p className="text-2xl font-semibold text-zinc-950 tabular-nums mt-1">{avgScore}/100</p>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-zinc-600">
                  <span className="w-2 h-2 rounded-full bg-teal-600" />
                  Positive Stance
                </span>
                <span className="font-medium text-zinc-950 tabular-nums">
                  {positiveCount}/{results.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-zinc-600">
                  <span className="w-2 h-2 rounded-full bg-zinc-900" />
                  Domain Cited
                </span>
                <span className="font-medium text-zinc-950 tabular-nums">
                  {citedCount}/{results.length}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onRunAudit}
              className="w-full btn-cyber-primary"
            >
              Run Full Audit
            </button>
          </div>
        </div>
      </div>

      {/* Right 4 cols: Stacked Sparkline Card + Donut Card */}
      <div className="xl:col-span-4 flex flex-col gap-6">
        {/* Top Sparkline Card (Monthly earnings pattern) */}
        <div className="cyber-card p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <p className="text-sm font-medium text-zinc-500">Share-of-Voice Momentum</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-2xl font-medium text-zinc-950 tabular-nums">{brandSharePct}%</span>
                <span className="rounded-full bg-teal-500/10 text-teal-600 px-2 py-0.5 text-xs font-medium">
                  {brandMentions} mentions
                </span>
              </div>
            </div>
          </div>
          <div className="h-[72px] w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={barData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="sovSpark" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#18181b" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#18181b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="Score"
                  stroke="#18181b"
                  strokeWidth={2}
                  fill="url(#sovSpark)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bottom Donut Card (Yearly Backup pattern) */}
        <div className="cyber-card p-6 flex items-center justify-between gap-4">
          <div className="space-y-3 min-w-0">
            <div>
              <h3 className="text-base font-medium text-zinc-950">Mention Share</h3>
              <p className="text-xs text-zinc-500">{totalMentions} total mentions</p>
            </div>
            <div className="space-y-1.5">
              {donutData.map((d, idx) => (
                <div key={d.name} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  <span className="text-zinc-600 truncate">{d.name}</span>
                  <span className="font-medium text-zinc-950 tabular-nums ml-auto">{d.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="w-[128px] h-[128px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={38}
                  outerRadius={58}
                  paddingAngle={2}
                >
                  {donutData.map((d, idx) => (
                    <Cell key={d.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

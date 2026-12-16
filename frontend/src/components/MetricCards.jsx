import { Eye, BarChart2, ArrowRight, Sparkles } from 'lucide-react'

function DeltaPill({ text, positive = true }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
        positive ? 'bg-teal-500/10 text-teal-600' : 'bg-red-500/10 text-red-600'
      }`}
    >
      {text}
    </span>
  )
}

export default function MetricCards({ data, company, onJumpToQueries, onJumpToSetup }) {
  if (!data) return null

  const { summary, results = [] } = data
  const [vis, total] = (summary?.queries_visible || '0/0').split('/').map(Number)
  const missed = Math.max(0, total - vis)
  const avgScore = parseInt(summary?.avg_position_score, 10) || 0
  const posRate = summary?.positive_sentiment_rate || '0%'

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Col 1-6: Hero Welcome & Dual KPI Card (ShadcnSpace signature) */}
      <div className="xl:col-span-6 cyber-card p-6 flex flex-col justify-between gap-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-medium text-zinc-950">
              {company || data.meta?.company || 'Brand'} Visibility Overview
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Engine: <span className="font-medium text-zinc-700 uppercase">{data.meta?.engine || 'demo'}</span> · {results.length} buyer-intent queries tracked
            </p>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
        </div>

        <div className="grid grid-cols-2 gap-6 pt-2 border-t border-zinc-100">
          <div>
            <p className="text-xs text-zinc-500 mb-1">Queries Visible</p>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl font-medium text-zinc-950 tabular-nums">
                {vis}/{total}
              </span>
              <DeltaPill text={summary?.visibility_rate || '0%'} positive={vis > 0} />
            </div>
          </div>

          <div>
            <p className="text-xs text-zinc-500 mb-1">Queries Missed</p>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl font-medium text-zinc-950 tabular-nums">
                {missed}
              </span>
              <DeltaPill text={missed > 0 ? `${Math.round((missed / (total || 1)) * 100)}% gap` : '0% gap'} positive={missed === 0} />
            </div>
          </div>
        </div>
      </div>

      {/* Col 7-9: Visibility Rate KPI */}
      <div className="xl:col-span-3 cyber-card p-6 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-500">Visibility Rate</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-2xl font-medium text-zinc-950 tabular-nums">
                {summary?.visibility_rate || '0%'}
              </span>
              <DeltaPill text={posRate + ' pos'} positive />
            </div>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 shrink-0">
            <Eye className="w-4 h-4" />
          </span>
        </div>

        <button
          type="button"
          onClick={onJumpToQueries}
          className="self-start inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap"
        >
          See Queries <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Col 10-12: Avg Position Score KPI */}
      <div className="xl:col-span-3 cyber-card p-6 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-zinc-500">Avg Position Score</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-2xl font-medium text-zinc-950 tabular-nums">
                {avgScore}/100
              </span>
              <DeltaPill text={avgScore >= 60 ? 'Strong' : 'Needs work'} positive={avgScore >= 60} />
            </div>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 shrink-0">
            <BarChart2 className="w-4 h-4" />
          </span>
        </div>

        <button
          type="button"
          onClick={onJumpToSetup}
          className="self-start inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors whitespace-nowrap"
        >
          Edit Prompts <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}

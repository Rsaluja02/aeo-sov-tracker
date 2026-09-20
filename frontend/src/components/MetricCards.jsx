import { motion } from 'framer-motion'
import { Eye, BarChart2, ThumbsUp, Target } from 'lucide-react'

function MetricCard({ icon: Icon, label, value, sub, accent = 'cyan', index }) {
  const colors = {
    cyan:   { border: 'border-cyber-cyan', text: 'text-cyber-cyan', glow: 'shadow-neon-cyan' },
    purple: { border: 'border-cyber-purple', text: 'text-cyber-purple', glow: 'shadow-neon-purple' },
    green:  { border: 'border-cyber-green', text: 'text-cyber-green', glow: 'shadow-neon-green' },
    red:    { border: 'border-cyber-red', text: 'text-cyber-red', glow: 'shadow-neon-red' },
  }
  const c = colors[accent] || colors.cyan

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className={`cyber-card corner-accent p-5 border-l-2 ${c.border} relative`}
    >
      {/* Icon top-right */}
      <div className={`absolute top-4 right-4 ${c.text} opacity-20`}>
        <Icon className="w-8 h-8" />
      </div>

      {/* Label */}
      <p className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-3">
        {label}
      </p>

      {/* Value */}
      <p className={`font-mono text-3xl font-bold ${c.text} leading-none`}>
        {value}
      </p>

      {/* Sub */}
      {sub && (
        <p className="font-mono text-xs text-cyber-muted mt-2 tracking-wide">
          {sub}
        </p>
      )}
    </motion.div>
  )
}

export default function MetricCards({ data }) {
  if (!data) return null

  const { summary, results = [] } = data
  const company = data.meta?.company || 'Brand'

  // Parse visibility fraction e.g. "2/5"
  const [vis, total] = (summary?.queries_visible || '0/0').split('/').map(Number)
  const avgScore = parseInt(summary?.avg_position_score) || 0

  // Most common competitor
  const topComp = summary?.most_visible_competitor || 'None'

  // Positive sentiment rate
  const posRate = summary?.positive_sentiment_rate || '0%'

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <MetricCard
        icon={Eye}
        label="Visibility Rate"
        value={summary?.visibility_rate || '0%'}
        sub={`${vis} of ${total} queries — engine: ${data.meta?.engine || '—'}`}
        accent="cyan"
        index={0}
      />
      <MetricCard
        icon={BarChart2}
        label="Avg Position Score"
        value={`${avgScore}/100`}
        sub="Higher = earlier or higher-ranked mention"
        accent="purple"
        index={1}
      />
      <MetricCard
        icon={ThumbsUp}
        label="Positive Stance"
        value={posRate}
        sub="Of queries where brand was mentioned"
        accent="green"
        index={2}
      />
      <MetricCard
        icon={Target}
        label="Top Competitor"
        value={topComp}
        sub="Most frequently appearing rival"
        accent="red"
        index={3}
      />
    </div>
  )
}

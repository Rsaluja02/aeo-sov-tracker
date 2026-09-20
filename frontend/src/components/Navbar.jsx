import { Zap, Activity, Shield, ChevronRight } from 'lucide-react'

const ENGINE_ICONS = { gemini: '◈', openai: '◉', perplexity: '◆', demo: '◇' }

export default function Navbar({ company, engine, onRunAudit, running, onSettings }) {
  return (
    <header className="border-b border-cyber-border bg-cyber-bg sticky top-0 z-50">
      {/* thin accent line top */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-cyber-cyan to-transparent opacity-60" />

      <nav className="max-w-screen-2xl mx-auto px-6 h-14 flex items-center justify-between gap-6">
        {/* Left: Brand */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyber-cyan" />
            <span className="font-mono text-sm font-bold tracking-[0.2em] text-cyber-cyan uppercase flicker">
              AEO_SOV
            </span>
          </div>
          <ChevronRight className="w-3 h-3 text-cyber-muted" />
          <span className="font-mono text-xs text-cyber-muted tracking-widest uppercase">
            {company || 'unset'}
          </span>
        </div>

        {/* Center: Status row */}
        <div className="hidden md:flex items-center gap-6 font-mono text-xs text-cyber-muted tracking-wider">
          <span className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${running ? 'bg-cyber-yellow animate-pulse' : 'bg-cyber-green'}`} />
            {running ? 'SCANNING' : 'IDLE'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-cyber-faint">//</span>
            ENGINE:
            <span className="text-cyber-cyan ml-1">
              {ENGINE_ICONS[engine] || '◇'} {engine?.toUpperCase() || 'NONE'}
            </span>
          </span>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={onSettings}
            className="font-mono text-xs tracking-widest uppercase px-3 py-2 text-cyber-muted border border-cyber-faint hover:border-cyber-cyan hover:text-cyber-cyan transition-colors"
          >
            CONFIG
          </button>
          <button
            onClick={onRunAudit}
            disabled={running}
            className="btn-cyber-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {running ? (
              <>
                <div className="cyber-spinner !w-3 !h-3" />
                SCANNING...
              </>
            ) : (
              <>
                <Activity className="w-3 h-3" />
                RUN AUDIT
              </>
            )}
          </button>
        </div>
      </nav>
    </header>
  )
}

import { Zap, Activity, Shield, ChevronRight } from 'lucide-react'

const ENGINE_ICONS = { gemini: '◈', openai: '◉', perplexity: '◆', demo: '◇' }

export default function Navbar({ company, engine, view, onChangeView, onRunAudit, running, onSettings }) {
  return (
    <header className="border-b border-cyber-border bg-cyber-bg sticky top-0 z-50">
      {/* thin accent line top */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-cyber-cyan to-transparent opacity-60" />

      <nav className="max-w-screen-2xl mx-auto px-6 h-14 flex items-center justify-between gap-6">
        {/* Left: Brand */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyber-cyan" />
            <span className="font-display text-sm font-bold tracking-tight text-cyber-text whitespace-nowrap">
              AEO Share of Voice
            </span>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-cyber-muted" />
          <span className="font-mono text-xs font-medium text-cyber-muted tracking-wider uppercase whitespace-nowrap">
            {company || 'unset'}
          </span>
        </div>

        {/* Center: Status row */}
        <div className="hidden md:flex items-center gap-5 font-mono text-xs text-cyber-muted">
          <span className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${running ? 'bg-cyber-yellow animate-pulse' : 'bg-cyber-green'}`} />
            {running ? 'Scanning' : 'Ready'}
          </span>
          <span className="flex items-center gap-1.5">
            <span>Engine:</span>
            <span className="text-cyber-cyan font-semibold">
              {ENGINE_ICONS[engine] || '◇'} {engine?.toUpperCase() || 'NONE'}
            </span>
          </span>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex rounded-lg border border-cyber-border bg-cyber-panel p-0.5">
            <button
              type="button"
              onClick={() => onChangeView?.('landing')}
              className={`font-mono text-xs tracking-wider uppercase px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                view === 'landing'
                  ? 'bg-cyber-cyan text-white font-semibold'
                  : 'text-cyber-muted hover:text-cyber-text'
              }`}
            >
              SETUP
            </button>
            <button
              type="button"
              onClick={() => onChangeView?.('dashboard')}
              className={`font-mono text-xs tracking-wider uppercase px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                view === 'dashboard'
                  ? 'bg-cyber-cyan text-white font-semibold'
                  : 'text-cyber-muted hover:text-cyber-text'
              }`}
            >
              DASHBOARD
            </button>
          </div>
          <button
            onClick={onSettings}
            className="hidden sm:inline-flex font-mono text-xs tracking-wider uppercase px-3 py-2 text-cyber-muted border border-cyber-border rounded-lg hover:border-cyber-cyan hover:text-cyber-cyan transition-colors whitespace-nowrap"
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

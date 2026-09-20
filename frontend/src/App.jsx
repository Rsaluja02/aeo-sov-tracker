import { useState, useEffect, useCallback } from 'react'
import Navbar from './components/Navbar'
import MetricCards from './components/MetricCards'
import CompetitorMatrix from './components/CompetitorMatrix'
import QueryExplorer from './components/QueryExplorer'
import AuditModal from './components/AuditModal'
import SettingsDrawer from './components/SettingsDrawer'
import { getConfig, getLatest, getSample } from './api'
import { RefreshCw, Wifi, WifiOff } from 'lucide-react'

function StatusBar({ data }) {
  if (!data) return null
  const ts = data.meta?.timestamp
    ? new Date(data.meta.timestamp).toLocaleString()
    : null
  return (
    <div className="flex items-center gap-3 font-mono text-xs text-cyber-muted">
      <span className="w-1.5 h-1.5 rounded-full bg-cyber-green shadow-neon-green" />
      <span>
        LAST SCAN: <span className="text-cyber-text">{ts || 'demo data'}</span>
      </span>
      <span className="text-cyber-faint">//</span>
      <span>
        QUERIES: <span className="text-cyber-cyan">{data.meta?.total_queries || 0}</span>
      </span>
      <span className="text-cyber-faint">//</span>
      <span>
        SOURCE: <span className="text-cyber-cyan uppercase">{data.meta?.engine || '—'}</span>
      </span>
    </div>
  )
}

function EmptyState({ onRun }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center space-y-6">
      <div className="w-16 h-16 border border-cyber-cyan flex items-center justify-center text-cyber-cyan">
        <RefreshCw className="w-8 h-8 opacity-60" />
      </div>
      <div>
        <p className="font-mono text-sm text-cyber-muted tracking-widest uppercase mb-2">No Audit Data Found</p>
        <p className="font-mono text-xs text-cyber-muted max-w-sm">
          Run your first audit to start tracking brand visibility across AI answer engines.
        </p>
      </div>
      <button onClick={onRun} className="btn-cyber-primary">
        RUN FIRST AUDIT
      </button>
    </div>
  )
}

function BackendOffline() {
  return (
    <div className="fixed bottom-4 right-4 cyber-card border-neon-cyan px-4 py-3 flex items-center gap-3 z-40 font-mono text-xs">
      <WifiOff className="w-4 h-4 text-cyber-red" />
      <div>
        <p className="text-cyber-red font-bold tracking-wider">BACKEND OFFLINE</p>
        <p className="text-cyber-muted mt-0.5">Showing sample data · Start: <span className="text-cyber-cyan">py backend/api.py</span></p>
      </div>
    </div>
  )
}

export default function App() {
  const [data, setData] = useState(null)
  const [config, setConfig] = useState(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [auditOpen, setAuditOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [backendOnline, setBackendOnline] = useState(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [cfg, latest] = await Promise.all([getConfig(), getLatest()])
      setConfig(cfg)
      setData(latest)
      setBackendOnline(true)
    } catch {
      // Backend offline — fall back to sample data
      setBackendOnline(false)
      try {
        const sample = await getSample()
        setData(sample)
      } catch {
        // completely offline
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const handleAuditComplete = (result) => {
    setData(result)
    setAuditOpen(false)
  }

  const handleConfigSaved = (newConfig) => {
    setConfig(newConfig)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cyber-bg flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="cyber-spinner w-8 h-8 mx-auto !border-2" />
          <p className="font-mono text-xs tracking-widest uppercase text-cyber-muted animate-pulse">
            Initializing…
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cyber-bg">
      <Navbar
        company={config?.company_name || data?.meta?.company}
        engine={config?.default_engine || data?.meta?.engine}
        onRunAudit={() => setAuditOpen(true)}
        running={running}
        onSettings={() => setSettingsOpen(true)}
      />

      <main className="max-w-screen-2xl mx-auto px-6 py-8 space-y-6">
        {/* Status bar */}
        {data && <StatusBar data={data} />}

        {/* Metric KPIs */}
        {data ? (
          <>
            <MetricCards data={data} />
            <CompetitorMatrix
              results={data.results}
              company={data.meta?.company || config?.company_name}
            />
            <QueryExplorer
              results={data.results}
              company={data.meta?.company || config?.company_name}
            />
          </>
        ) : (
          <EmptyState onRun={() => setAuditOpen(true)} />
        )}
      </main>

      {/* Modals */}
      <AuditModal
        open={auditOpen}
        onClose={() => setAuditOpen(false)}
        config={config}
        onComplete={handleAuditComplete}
      />

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={config}
        onSaved={handleConfigSaved}
      />

      {!backendOnline && <BackendOffline />}
    </div>
  )
}

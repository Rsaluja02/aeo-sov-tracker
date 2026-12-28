import { useState, useEffect, useCallback } from 'react'
import SidebarShell from './components/SidebarShell'
import MetricCards from './components/MetricCards'
import ExecutiveInsights from './components/ExecutiveInsights'
import CompetitorMatrix from './components/CompetitorMatrix'
import QueryExplorer from './components/QueryExplorer'
import AuditModal from './components/AuditModal'
import SettingsDrawer from './components/SettingsDrawer'
import LandingPage from './components/LandingPage'
import PrintReport from './components/PrintReport'
import { getConfig, getLatest, getSample, isHostedBackendConfigured, wakeUpBackend } from './api'
import { DEMO_CONFIG, DEMO_AUDIT_DATA } from './demoData'
import {
  loadSavedConfig,
  saveConfigToStorage,
  loadSavedAudit,
  saveAuditToStorage,
  clearSavedState,
} from './storage'
import { RefreshCw, WifiOff, Download } from 'lucide-react'

function StatusBar({ data, onExportPdf }) {
  if (!data) return null
  const ts = data.meta?.timestamp
    ? new Date(data.meta.timestamp).toLocaleString()
    : null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-cyber-muted">
      <div className="flex flex-wrap items-center gap-3">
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
      {onExportPdf && (
        <button
          type="button"
          onClick={onExportPdf}
          className="print:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyber-border bg-white text-cyber-text hover:border-cyber-cyan hover:text-cyber-cyan transition-colors font-sans font-medium"
        >
          <Download className="w-3.5 h-3.5" />
          Save PDF Report
        </button>
      )}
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
    <div className="fixed bottom-4 right-4 cyber-card px-4 py-2.5 flex items-center gap-2.5 z-40 text-xs">
      <WifiOff className="w-3.5 h-3.5 text-zinc-500" />
      <span className="text-zinc-600 font-medium">
        Static Demo Mode · Run <code className="font-mono text-zinc-900">py backend/api.py</code> locally for live AI scans
      </span>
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
  const [view, setView] = useState('dashboard')
  const [searchQuery, setSearchQuery] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    const savedCfg = loadSavedConfig()
    const savedAudit = loadSavedAudit()

    // In hosted mode (GitHub Pages + Render), load saved browser state immediately
    // instead of overwriting with Render's default AcmeAI config.json
    if (isHostedBackendConfigured()) {
      setConfig(savedCfg || DEMO_CONFIG)
      setData(savedAudit || DEMO_AUDIT_DATA)
      setBackendOnline(true)
      setLoading(false)
      return
    }

    try {
      const [cfg, latest] = await Promise.all([getConfig(), getLatest()])
      setConfig(savedCfg || cfg)
      setData(savedAudit || latest)
      setBackendOnline(true)
    } catch {
      // Backend offline — fall back to saved browser state or static demo data
      setBackendOnline(false)
      setConfig(savedCfg || DEMO_CONFIG)
      if (savedAudit) {
        setData(savedAudit)
      } else {
        try {
          const sample = await getSample()
          setData(sample)
        } catch {
          setData(DEMO_AUDIT_DATA)
        }
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
    if (isHostedBackendConfigured()) {
      wakeUpBackend()
        .then(() => setBackendOnline(true))
        .catch(() => {})
    }
  }, [loadData])

  const handleAuditComplete = (result) => {
    saveAuditToStorage(result)
    setData(result)
    setAuditOpen(false)
    setView('dashboard')
  }

  const handleConfigSaved = (newConfig) => {
    saveConfigToStorage(newConfig)
    setConfig(newConfig)
  }

  const handleResetDemo = () => {
    clearSavedState()
    setConfig(DEMO_CONFIG)
    setData(DEMO_AUDIT_DATA)
  }

  const handleClearAll = () => {
    clearSavedState()
    const emptyCfg = {
      company_name: '',
      domain: '',
      industry: '',
      default_engine: config?.default_engine || 'gemini',
      aliases: [],
      competitors: [],
      queries: [],
    }
    saveConfigToStorage(emptyCfg)
    setConfig(emptyCfg)
    setData(null)
    setView('landing')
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
    <>
      <PrintReport data={data} config={config} />
      <div className="print:hidden">
      <SidebarShell
        company={config?.company_name || data?.meta?.company}
        engine={config?.default_engine || data?.meta?.engine}
        view={view}
        onChangeView={setView}
        onRunAudit={() => setAuditOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onClearAll={handleClearAll}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        running={running}
      >
        {view === 'landing' ? (
          <LandingPage
            config={config}
            onSaved={handleConfigSaved}
            onRunAudit={() => setAuditOpen(true)}
            onViewDashboard={() => setView('dashboard')}
            onResetDemo={handleResetDemo}
            hasAuditData={Boolean(data)}
          />
        ) : data ? (
          <div className="space-y-6">
            <StatusBar data={data} onExportPdf={() => window.print()} />

            {/* Row 1: Hero Overview (6) + Visibility Rate (3) + Avg Position (3) */}
            <MetricCards
              data={data}
              company={data.meta?.company || config?.company_name}
              onJumpToQueries={() => document.getElementById('query-explorer')?.scrollIntoView({ behavior: 'smooth' })}
              onJumpToSetup={() => setView('landing')}
            />

            {/* Row 2: Capsule Bar Chart (8) + Sparkline & Donut (4) */}
            <ExecutiveInsights
              data={data}
              company={data.meta?.company || config?.company_name}
              onRunAudit={() => setAuditOpen(true)}
            />

            {/* Row 3: BoardUI Query Table (8) + Top Competitors List (4) */}
            <div id="query-explorer" className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-8">
                <QueryExplorer
                  results={data.results}
                  searchQuery={searchQuery}
                  company={config?.company_name || data.meta?.company}
                  aliases={config?.aliases}
                  domain={config?.domain}
                  competitors={config?.competitors}
                />
              </div>
              <div className="xl:col-span-4">
                <CompetitorMatrix results={data.results} />
              </div>
            </div>
          </div>
        ) : (
          <EmptyState onRun={() => setAuditOpen(true)} />
        )}
      </SidebarShell>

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
    </>
  )
}

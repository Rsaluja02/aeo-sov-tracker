import { useState } from 'react'
import {
  LayoutDashboard,
  SlidersHorizontal,
  Settings,
  Play,
  PanelLeft,
  Search,
  Sparkles,
  X,
} from 'lucide-react'

const ENGINE_LABELS = {
  gemini: 'Gemini',
  openai: 'OpenAI',
  perplexity: 'Perplexity',
  groq: 'Groq',
  claude: 'Claude',
  demo: 'Demo Data',
}

export default function SidebarShell({
  company,
  engine,
  view,
  onChangeView,
  onRunAudit,
  onOpenSettings,
  onClearAll,
  searchQuery,
  onSearchChange,
  running,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems = [
    { id: 'dashboard', label: 'Analytics', icon: LayoutDashboard },
    { id: 'landing', label: 'Setup & Queries', icon: SlidersHorizontal },
  ]

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            type="button"
            onClick={() => onChangeView('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-white text-xs font-bold">
              A
            </span>
            <span className="text-base font-bold tracking-tight text-zinc-950">
              aeo.sov<span className="text-zinc-400">.</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-md text-zinc-500 hover:bg-zinc-200/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Group: WORKSPACE */}
        <div>
          <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Dashboard
          </p>
          <nav className="space-y-1" aria-label="Primary">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = view === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onChangeView(id)
                    setMobileOpen(false)
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                    active
                      ? 'bg-zinc-900 text-white font-medium'
                      : 'text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Navigation Group: TOOLS */}
        <div>
          <p className="px-2.5 mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Configuration
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onOpenSettings()
                setMobileOpen(false)
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-md text-sm text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 shrink-0" />
                <span>Brand Settings</span>
              </span>
              <span className="text-[11px] font-mono text-zinc-400 truncate max-w-[70px]">
                {company || 'Unset'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar Footer Promo / Quick Audit Card (ShadcnSpace signature) */}
      <div className="rounded-xl bg-zinc-900/[0.04] border border-zinc-200/80 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-900">
          <Sparkles className="w-4 h-4 text-teal-600" />
          <span>Run Live AI Scan</span>
        </div>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Query {ENGINE_LABELS[engine] || 'AI'} across your 5 buyer-intent prompts.
        </p>
        <button
          type="button"
          onClick={onRunAudit}
          disabled={running}
          className="w-full btn-cyber-primary flex items-center justify-center gap-2"
        >
          <Play className="w-3.5 h-3.5" />
          {running ? 'Scanning…' : 'Run Audit'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-[100dvh] bg-zinc-50 text-zinc-950 flex">
      {/* Desktop Flush Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 overflow-hidden ${
          sidebarOpen ? 'w-64' : 'w-0'
        }`}
      >
        <div className="w-64 h-full">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-zinc-50 border-r border-zinc-200 h-full">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Inset Rounded Main Viewport (SidebarInset) */}
      <div className="flex-1 min-w-0 lg:p-2">
        <div className="min-h-full bg-white lg:rounded-xl lg:border lg:border-zinc-200 lg:shadow-sm flex flex-col overflow-hidden">
          {/* Sticky 57px Top Bar */}
          <header className="sticky top-0 z-30 h-[57px] border-b border-zinc-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 1024) setMobileOpen(true)
                  else setSidebarOpen((p) => !p)
                }}
                aria-label="Toggle sidebar"
                className="p-2 rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 transition-colors"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <div className="h-4 w-px bg-zinc-200 hidden sm:block" />
              <div className="relative max-w-xs w-full hidden sm:block">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search queries…"
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-zinc-200 bg-zinc-50/70 text-sm text-zinc-900 placeholder-zinc-400 focus:bg-white focus:border-zinc-400 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                {ENGINE_LABELS[engine] || 'Gemini'}
              </span>
              {onClearAll && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="btn-cyber-secondary text-zinc-600 hover:text-rose-600 hover:border-rose-300"
                >
                  Clear All
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSettings}
                className="btn-cyber-secondary"
              >
                Config
              </button>
              <button
                type="button"
                onClick={onRunAudit}
                disabled={running}
                className="btn-cyber-primary"
              >
                {running ? 'Scanning…' : 'Run Audit'}
              </button>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

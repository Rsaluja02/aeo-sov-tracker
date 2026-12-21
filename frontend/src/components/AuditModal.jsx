import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Zap, AlertTriangle } from 'lucide-react'
import { runAudit } from '../api'

export default function AuditModal({ open, onClose, config, onComplete }) {
  const [engine, setEngine] = useState(config?.default_engine || 'gemini')
  const [apiKey, setApiKey] = useState('')
  const [status, setStatus] = useState('idle')   // idle | running | done | error
  const [log, setLog] = useState([])
  const [errMsg, setErrMsg] = useState('')

  const engines = ['gemini', 'openai', 'perplexity', 'groq', 'claude']

  const handleRun = async () => {
    if (!apiKey.trim()) {
      setErrMsg('API key is required')
      return
    }
    setStatus('running')
    setErrMsg('')
    const msgs = [
      `Connecting to ${engine.toUpperCase()} API…`,
      `Running ${config?.queries?.length || '?'} queries…`,
      'Parsing responses…',
      'Detecting brand mentions & rankings…',
      'Calculating sentiment…',
      'Generating reports…',
    ]

    // Animate log
    for (let i = 0; i < msgs.length - 1; i++) {
      setLog(prev => [...prev, msgs[i]])
      await new Promise(r => setTimeout(r, 700))
    }

    try {
      const result = await runAudit({
        engine,
        api_key: apiKey,
        company: config?.company_name,
        config,
      })
      setLog(prev => [...prev, msgs[msgs.length - 1], '✓ AUDIT COMPLETE'])
      setStatus('done')
      setApiKey('')
      onComplete?.(result)
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Audit failed'
      setLog(prev => [...prev, `✗ ERROR: ${msg}`])
      setStatus('error')
      setErrMsg(msg)
    }
  }

  const handleClose = () => {
    setApiKey('')
    setStatus('idle')
    setLog([])
    setErrMsg('')
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[88vh] overflow-y-auto cyber-card border-neon-cyan shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-cyber-border">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-cyber-cyan" />
                <span className="font-mono text-xs tracking-widest uppercase text-cyber-cyan">
                  INITIATE SCAN
                </span>
              </div>
              <button onClick={handleClose} className="text-cyber-muted hover:text-cyber-text transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Engine selector */}
              <div>
                <label className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-2 block">
                  Engine
                </label>
                <div className="flex flex-wrap gap-2">
                  {engines.map(e => (
                    <button
                      key={e}
                      onClick={() => setEngine(e)}
                      className={`flex-1 min-w-[90px] font-mono text-xs py-2 px-2 rounded-lg tracking-wider uppercase transition-all ${
                        engine === e
                          ? 'bg-cyber-cyan text-white font-semibold'
                          : 'border border-cyber-border text-cyber-muted hover:border-cyber-cyan hover:text-cyber-cyan'
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              {/* API Key input */}
              <div>
                <label className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-2 block">
                  API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder={`${engine === 'claude' ? 'ANTHROPIC' : engine.toUpperCase()}_API_KEY`}
                  autoComplete="off"
                  className="w-full rounded-lg bg-cyber-bg border border-cyber-border px-4 py-2.5 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:outline-none focus:border-cyber-cyan transition-colors"
                />
                <p className="text-[11px] text-cyber-muted mt-1.5">
                  Used in memory for this scan only — never saved to browser storage or config.
                </p>
                {errMsg && (
                  <p className="font-mono text-xs text-cyber-red mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> {errMsg}
                  </p>
                )}
              </div>

              {/* Terminal log */}
              {log.length > 0 && (
                <div className="bg-cyber-bg border border-cyber-faint p-4 font-mono text-xs text-cyber-muted space-y-1 max-h-40 overflow-y-auto">
                  {log.map((line, i) => (
                    <p key={i} className={line.startsWith('✓') ? 'text-cyber-green' : line.startsWith('✗') ? 'text-cyber-red' : ''}>
                      <span className="text-cyber-cyan mr-2">&gt;</span>{line}
                    </p>
                  ))}
                  {status === 'running' && (
                    <p className="flex items-center gap-2">
                      <span className="text-cyber-cyan">&gt;</span>
                      <span className="inline-block w-1.5 h-3 bg-cyber-cyan animate-pulse" />
                    </p>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={handleClose}
                  className="flex-1 font-mono text-xs py-2.5 border border-cyber-faint text-cyber-muted hover:border-cyber-cyan hover:text-cyber-cyan tracking-widest uppercase transition-all"
                >
                  CANCEL
                </button>
                <button
                  onClick={status === 'done' ? handleClose : handleRun}
                  disabled={status === 'running'}
                  className="flex-1 btn-cyber-primary disabled:opacity-50 disabled:cursor-not-allowed justify-center"
                >
                  {status === 'done' ? 'CLOSE' : status === 'running' ? 'SCANNING…' : 'EXECUTE'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

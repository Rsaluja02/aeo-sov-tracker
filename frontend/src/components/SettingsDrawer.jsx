import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus, Trash2, Save } from 'lucide-react'
import { saveConfig } from '../api'

export default function SettingsDrawer({ open, onClose, config: initial, onSaved }) {
  const [cfg, setCfg] = useState(initial || {})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const update = (key, value) => setCfg(prev => ({ ...prev, [key]: value }))

  const addItem = (key) => update(key, [...(cfg[key] || []), ''])
  const removeItem = (key, i) => update(key, (cfg[key] || []).filter((_, j) => j !== i))
  const updateItem = (key, i, val) => update(key, (cfg[key] || []).map((v, j) => j === i ? val : v))

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveConfig(cfg)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      onSaved?.(cfg)
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }

  const Field = ({ label, value, onChange, placeholder }) => (
    <div>
      <label className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-1.5 block">{label}</label>
      <input
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-cyber-bg border border-cyber-border px-3 py-2 font-mono text-xs text-cyber-text placeholder-cyber-muted focus:outline-none focus:border-cyber-cyan transition-colors"
      />
    </div>
  )

  const ListEditor = ({ label, fieldKey }) => (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="font-mono text-xs tracking-widest uppercase text-cyber-muted">{label}</label>
        <button onClick={() => addItem(fieldKey)} className="text-cyber-cyan hover:opacity-70">
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="space-y-1.5">
        {(cfg[fieldKey] || []).map((v, i) => (
          <div key={i} className="flex gap-2">
            <input
              value={v}
              onChange={e => updateItem(fieldKey, i, e.target.value)}
              className="flex-1 bg-cyber-bg border border-cyber-border px-3 py-1.5 font-mono text-xs text-cyber-text focus:outline-none focus:border-cyber-cyan transition-colors"
            />
            <button onClick={() => removeItem(fieldKey, i)} className="text-cyber-muted hover:text-cyber-red transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
        {(cfg[fieldKey] || []).length === 0 && (
          <p className="font-mono text-xs text-cyber-muted italic">None — click + to add</p>
        )}
      </div>
    </div>
  )

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-cyber-surface border-l border-cyber-border z-50 flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-cyber-border flex items-center justify-between flex-shrink-0">
              <span className="font-mono text-xs tracking-widest uppercase text-cyber-cyan">// CONFIG</span>
              <button onClick={onClose} className="text-cyber-muted hover:text-cyber-text">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <Field label="Company Name" value={cfg.company_name} onChange={v => update('company_name', v)} placeholder="AcmeAI" />
              <Field label="Domain" value={cfg.domain} onChange={v => update('domain', v)} placeholder="acme.ai" />
              <Field label="Industry" value={cfg.industry} onChange={v => update('industry', v)} placeholder="SaaS / Analytics" />

              <div>
                <label className="font-mono text-xs tracking-widest uppercase text-cyber-muted mb-1.5 block">Default Engine</label>
                <div className="flex gap-2">
                  {['gemini', 'openai', 'perplexity'].map(e => (
                    <button
                      key={e}
                      onClick={() => update('default_engine', e)}
                      className={`flex-1 font-mono text-xs py-1.5 tracking-widest uppercase transition-all ${
                        cfg.default_engine === e
                          ? 'bg-cyber-cyan text-cyber-bg font-bold'
                          : 'border border-cyber-border text-cyber-muted hover:border-cyber-cyan hover:text-cyber-cyan'
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <ListEditor label="Aliases" fieldKey="aliases" />
              <ListEditor label="Competitors" fieldKey="competitors" />
              <ListEditor label="Queries" fieldKey="queries" />
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-cyber-border flex-shrink-0">
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full btn-cyber-primary justify-center flex items-center gap-2"
              >
                <Save className="w-3 h-3" />
                {saved ? 'SAVED ✓' : saving ? 'SAVING…' : 'SAVE CONFIG'}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

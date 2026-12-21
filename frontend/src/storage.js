// Secure browser state persistence — strictly whitelists non-sensitive fields.
// API keys are NEVER written to localStorage or sessionStorage.

const CONFIG_STORAGE_KEY = 'aeo_sov_config_v1'
const AUDIT_STORAGE_KEY = 'aeo_sov_last_audit_v1'

export function sanitizeConfig(raw) {
  if (!raw || typeof raw !== 'object') return null
  const toStringList = (arr, maxLen = 10, maxChars = 300) =>
    Array.isArray(arr)
      ? arr.map((item) => String(item ?? '').slice(0, maxChars)).slice(0, maxLen)
      : []

  const engine = String(raw.default_engine || 'gemini').toLowerCase()
  return {
    company_name: String(raw.company_name || '').slice(0, 100),
    domain: String(raw.domain || '').slice(0, 120),
    industry: String(raw.industry || '').slice(0, 120),
    default_engine: ['gemini', 'openai', 'perplexity', 'groq', 'claude'].includes(engine) ? engine : 'gemini',
    aliases: toStringList(raw.aliases, 10, 80),
    competitors: toStringList(raw.competitors, 10, 80),
    queries: toStringList(raw.queries, 5, 300),
  }
}

export function loadSavedConfig() {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return sanitizeConfig(parsed)
  } catch {
    return null
  }
}

export function saveConfigToStorage(cfg) {
  const clean = sanitizeConfig(cfg)
  if (!clean) return
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(clean))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadSavedAudit() {
  try {
    const raw = window.localStorage.getItem(AUDIT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.results)) return null
    return parsed
  } catch {
    return null
  }
}

export function saveAuditToStorage(audit) {
  if (!audit || typeof audit !== 'object' || !Array.isArray(audit.results)) return
  try {
    // Strip any accidental secret fields before saving
    const { api_key: _a, apiKey: _b, key: _c, ...safeAudit } = audit
    window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(safeAudit))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearSavedState() {
  try {
    window.localStorage.removeItem(CONFIG_STORAGE_KEY)
    window.localStorage.removeItem(AUDIT_STORAGE_KEY)
  } catch {
    // Ignore errors
  }
}

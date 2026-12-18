// Central API client — uses VITE_API_BASE_URL in hosted production
// (e.g. Render) or relative /api/* paths with Vite's local dev proxy.
import axios from 'axios'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120000,
  withCredentials: false,
})

export const isHostedBackendConfigured = () => Boolean(BASE_URL)
export const wakeUpBackend = () => api.get('/api/health', { timeout: 60000 }).then(r => r.data)
export const getConfig = () => api.get('/api/config').then(r => r.data)
export const saveConfig = (cfg) => api.post('/api/config', cfg).then(r => r.data)
export const getLatest = () => api.get('/api/audit/latest').then(r => r.data)
export const getHistory = () => api.get('/api/audit/history').then(r => r.data)
export const getSample = () => api.get('/api/sample').then(r => r.data)
export const runAudit = (payload) => api.post('/api/audit/run', payload).then(r => r.data)

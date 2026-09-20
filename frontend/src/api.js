// Central API client — uses relative paths so Vite's dev proxy
// forwards /api/* to http://localhost:8000 automatically.
// No CORS issues, no hardcoded ports in browser requests.
import axios from 'axios'

const api = axios.create({ timeout: 120000 })

export const getConfig = () => api.get('/api/config').then(r => r.data)
export const saveConfig = (cfg) => api.post('/api/config', cfg).then(r => r.data)
export const getLatest = () => api.get('/api/audit/latest').then(r => r.data)
export const getHistory = () => api.get('/api/audit/history').then(r => r.data)
export const getSample = () => api.get('/api/sample').then(r => r.data)
export const runAudit = (payload) => api.post('/api/audit/run', payload).then(r => r.data)

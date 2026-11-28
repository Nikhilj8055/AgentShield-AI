// src/api/client.js
// Axios instance with JWT auth header injection and 401 auto-logout.

import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT from localStorage on every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('agentshield_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On 401, clear auth and redirect to login
client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('agentshield_token')
      localStorage.removeItem('agentshield_user')
      // Avoid redirect loop on the login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default client

// ── API helpers ──────────────────────────────────────────────

export const authAPI = {
  register: (data) => client.post('/api/auth/register', data),
  login:    (data) => client.post('/api/auth/login', data),
  me:       ()     => client.get('/api/auth/me'),
}

export const gatewayAPI = {
  invoke: (toolName, args) => client.post('/api/gateway/invoke', { toolName, args }),
  tools:  ()               => client.get('/api/gateway/tools'),
}

export const auditAPI = {
  logs:  (params) => client.get('/api/audit/logs', { params }),
  stats: ()       => client.get('/api/audit/stats'),
}

export const approvalAPI = {
  pending: ()                       => client.get('/api/approvals/pending'),
  get:     (id)                     => client.get(`/api/approvals/${id}`),
  approve: (id, reviewNote = '')    => client.post(`/api/approvals/${id}/approve`, { reviewNote }),
  reject:  (id, reviewNote = '')    => client.post(`/api/approvals/${id}/reject`,  { reviewNote }),
}

export const adminAPI = {
  users:      ()               => client.get('/api/admin/users'),
  updateRole: (id, role)       => client.patch(`/api/admin/users/${id}/role`, { role }),
  deactivate: (id)             => client.patch(`/api/admin/users/${id}/deactivate`),
  seed:       ()               => client.post('/api/admin/seed'),
}

export const healthAPI = {
  check: () => client.get('/api/health'),
}

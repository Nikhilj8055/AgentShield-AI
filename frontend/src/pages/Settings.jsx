// src/pages/Settings.jsx
import { useEffect, useState } from 'react'
import { User, Server, ShieldCheck, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react'
import { healthAPI, adminAPI, authAPI } from '../api/client.js'
import { useAuthStore } from '../store/authStore.js'
import Button from '../components/ui/Button.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import Badge from '../components/ui/Badge.jsx'
import Alert from '../components/ui/Alert.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx'

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className={`text-sm font-medium text-navy ${mono ? 'font-mono text-xs' : ''}`}>{value ?? '—'}</span>
    </div>
  )
}

export default function Settings() {
  const { user, logout } = useAuthStore()
  const [health, setHealth] = useState(null)
  const [healthLoading, setHealthLoading] = useState(true)
  const [seedLoading, setSeedLoading] = useState(false)
  const [seedMsg, setSeedMsg] = useState('')
  const [seedError, setSeedError] = useState('')
  const isAdmin = user?.role === 'admin'

  async function checkHealth() {
    setHealthLoading(true)
    try {
      const res = await healthAPI.check()
      setHealth(res.data)
    } catch {
      setHealth({ status: 'offline', db: 'disconnected' })
    } finally {
      setHealthLoading(false)
    }
  }

  useEffect(() => { checkHealth() }, [])

  async function seedAdmin() {
    setSeedLoading(true)
    setSeedMsg('')
    setSeedError('')
    try {
      const res = await adminAPI.seed()
      setSeedMsg(`Admin account created: ${res.data.user.email}`)
    } catch (err) {
      setSeedError(err.response?.data?.error ?? 'Seed failed')
    } finally {
      setSeedLoading(false)
    }
  }

  const isHealthy = health?.status === 'ok'
  const isDBConnected = health?.db === 'connected'

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Account information, backend connection status, and application configuration."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {/* Account */}
        <Card>
          <CardHeader
            title="Account Information"
            description="Your current profile and access level"
            action={
              <div className="p-2 bg-brand-50 rounded-lg">
                <User size={16} className="text-brand-600" />
              </div>
            }
          />
          <InfoRow label="Name" value={user?.name} />
          <InfoRow label="Email" value={user?.email} />
          <InfoRow label="Role" value={
            <Badge variant={user?.role === 'admin' ? 'admin' : 'employee'}>
              {user?.role ?? 'employee'}
            </Badge>
          } />
          <InfoRow label="Status" value={<Badge variant="allow">Active</Badge>} />

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Button variant="danger" size="sm" onClick={() => { logout(); window.location.href = '/login' }}>
              Sign Out
            </Button>
          </div>
        </Card>

        {/* Backend health */}
        <Card>
          <CardHeader
            title="Backend Connection"
            description="Live status of your API server and database"
            action={
              <Button variant="secondary" size="sm" onClick={checkHealth} loading={healthLoading}>
                <RefreshCw size={13} />
              </Button>
            }
          />
          {healthLoading ? (
            <LoadingSpinner size="sm" label="Checking…" />
          ) : (
            <>
              <div className="flex items-center gap-2 mb-3">
                {isHealthy
                  ? <CheckCircle size={16} className="text-green-500" />
                  : <AlertCircle size={16} className="text-red-500" />
                }
                <span className={`text-sm font-medium ${isHealthy ? 'text-green-700' : 'text-red-700'}`}>
                  API Server: {isHealthy ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="flex items-center gap-2 mb-4">
                {isDBConnected
                  ? <CheckCircle size={16} className="text-green-500" />
                  : <AlertCircle size={16} className="text-red-500" />
                }
                <span className={`text-sm font-medium ${isDBConnected ? 'text-green-700' : 'text-red-700'}`}>
                  MongoDB: {health?.db ?? 'Unknown'}
                </span>
              </div>
              {health?.uptime && <InfoRow label="Server uptime" value={health.uptime} />}
              {health?.version && <InfoRow label="API version" value={health.version} mono />}
              <InfoRow
                label="API Base URL"
                value={import.meta.env.VITE_API_BASE_URL || '(proxy)'}
                mono
              />
            </>
          )}
        </Card>

        {/* Security gateway info */}
        <Card>
          <CardHeader
            title="Security Gateway"
            description="Active security policies and enforcement rules"
            action={
              <div className="p-2 bg-green-50 rounded-lg">
                <ShieldCheck size={16} className="text-green-600" />
              </div>
            }
          />
          <InfoRow label="Gateway Status" value={<Badge variant="allow">Active</Badge>} />
          <InfoRow label="Authentication" value="JWT (Bearer token)" />
          <InfoRow label="Role enforcement" value="Server-side (DB-sourced)" />
          <InfoRow label="Arg validation" value="Zod schema per tool" />
          <InfoRow label="Injection detection" value="11 regex patterns" />
          <InfoRow label="High-risk threshold" value="Score ≥ 70 → BLOCK" />
          <InfoRow label="Approval threshold" value="Score ≥ 35 → CONFIRM" />
          <InfoRow label="Audit logging" value="Immutable MongoDB" />
        </Card>

        {/* Admin utilities */}
        <Card>
          <CardHeader
            title="Admin Utilities"
            description="One-time setup and admin-only actions"
          />

          {!isAdmin && (
            <Alert
              type="info"
              message="These actions require admin role. Use the seed function below to create the first admin account, then log in with admin credentials and promote your account."
              className="mb-4"
            />
          )}

          <div className="space-y-3">
            <div className="p-3 border border-slate-200 rounded-lg">
              <p className="text-sm font-medium text-navy mb-1">Seed First Admin</p>
              <p className="text-xs text-slate-500 mb-3">
                Creates <code className="bg-slate-100 px-1 rounded">admin@agentshield.internal</code> with password{' '}
                <code className="bg-slate-100 px-1 rounded">AdminPass123!</code> if no admin exists yet.
              </p>
              {seedMsg && <Alert type="success" message={seedMsg} className="mb-2" />}
              {seedError && <Alert type="error" message={seedError} className="mb-2" />}
              <Button
                variant="secondary" size="sm"
                loading={seedLoading}
                onClick={seedAdmin}
              >
                Seed Admin Account
              </Button>
            </div>

            <div className="p-3 border border-slate-200 rounded-lg">
              <p className="text-sm font-medium text-navy mb-1">Environment</p>
              <InfoRow label="Mode" value={import.meta.env.MODE} />
              <InfoRow label="Build" value={import.meta.env.PROD ? 'Production' : 'Development'} />
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

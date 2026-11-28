// src/pages/Overview.jsx
import { useEffect, useState } from 'react'
import { Activity, CheckCircle, XCircle, Clock, Shield } from 'lucide-react'
import { auditAPI, approvalAPI } from '../api/client.js'
import { useAuthStore } from '../store/authStore.js'
import StatCard from '../components/ui/StatCard.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { DecisionBadge } from '../components/ui/Badge.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import Alert from '../components/ui/Alert.jsx'

function formatTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function Overview() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [statsRes, logsRes] = await Promise.all([
          auditAPI.stats(),
          auditAPI.logs({ limit: 8, page: 1 }),
        ])
        setStats(statsRes.data.stats)
        setLogs(logsRes.data.logs ?? [])

        if (user?.role === 'admin') {
          try {
            const ap = await approvalAPI.pending()
            setPendingCount(ap.data.count ?? 0)
          } catch { /* ignore if admin endpoint fails */ }
        }
      } catch (err) {
        setError(err.response?.data?.error ?? 'Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user?.role])

  const securityStatus = !stats
    ? 'Loading…'
    : stats.BLOCK > 0
    ? `${stats.BLOCK} threat${stats.BLOCK !== 1 ? 's' : ''} blocked`
    : 'All clear'

  return (
    <div>
      <PageHeader
        title="Overview"
        description={`Welcome back, ${user?.name ?? 'User'}. Here's your security summary.`}
      />

      {error && <Alert type="error" message={error} className="mb-4" />}

      {/* Security status banner */}
      <div className={`flex items-center gap-3 p-4 rounded-xl border mb-6 ${
        stats?.BLOCK > 0
          ? 'bg-red-50 border-red-200'
          : 'bg-green-50 border-green-200'
      }`}>
        <Shield size={18} className={stats?.BLOCK > 0 ? 'text-red-500' : 'text-green-500'} />
        <div>
          <p className={`text-sm font-medium ${stats?.BLOCK > 0 ? 'text-red-800' : 'text-green-800'}`}>
            Firewall Active — {securityStatus}
          </p>
          <p className={`text-xs mt-0.5 ${stats?.BLOCK > 0 ? 'text-red-600' : 'text-green-600'}`}>
            All agent requests are being inspected in real-time
          </p>
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <LoadingSpinner label="Loading stats…" />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              label="Total Requests"
              value={stats?.total ?? 0}
              icon={Activity}
              color="blue"
            />
            <StatCard
              label="Allowed"
              value={(stats?.ALLOW ?? 0) + (stats?.APPROVED ?? 0)}
              icon={CheckCircle}
              color="green"
            />
            <StatCard
              label="Blocked"
              value={(stats?.BLOCK ?? 0) + (stats?.REJECTED ?? 0)}
              icon={XCircle}
              color="red"
            />
            <StatCard
              label={user?.role === 'admin' ? 'Pending Approvals' : 'Pending Review'}
              value={user?.role === 'admin' ? pendingCount : (stats?.CONFIRM ?? 0)}
              icon={Clock}
              color="amber"
            />
          </div>

          {/* Recent activity */}
          <Card padding={false}>
            <div className="px-5 py-4 border-b border-slate-200">
              <CardHeader
                title="Recent Security Activity"
                description="Latest audit log entries"
              />
            </div>
            {logs.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No activity yet"
                description="Tool requests will appear here once agents start making calls."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">Tool</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">User</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">Decision</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">Risk</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-3 font-mono text-xs text-navy">{log.toolName}</td>
                        <td className="px-5 py-3 text-slate-600 max-w-[140px] truncate">{log.userEmail}</td>
                        <td className="px-5 py-3"><DecisionBadge decision={log.decision} /></td>
                        <td className="px-5 py-3">
                          <span className={`text-xs font-medium ${
                            log.riskScore >= 70 ? 'text-red-600' :
                            log.riskScore >= 35 ? 'text-amber-600' : 'text-green-600'
                          }`}>
                            {log.riskScore ?? 0}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-slate-400 text-xs whitespace-nowrap">{formatTime(log.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}

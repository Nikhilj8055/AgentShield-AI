// src/pages/FirewallMonitor.jsx
import { useEffect, useState, useCallback } from 'react'
import { RefreshCw, Filter, Shield } from 'lucide-react'
import { auditAPI } from '../api/client.js'
import { useAuthStore } from '../store/authStore.js'
import { DecisionBadge } from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Card from '../components/ui/Card.jsx'
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Alert from '../components/ui/Alert.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'

function formatTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function RiskBar({ score }) {
  const color = score >= 70 ? 'bg-red-500' : score >= 35 ? 'bg-amber-400' : 'bg-green-500'
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-xs font-medium ${
        score >= 70 ? 'text-red-600' : score >= 35 ? 'text-amber-600' : 'text-green-600'
      }`}>{score}</span>
    </div>
  )
}

const DECISIONS = ['', 'ALLOW', 'BLOCK', 'CONFIRM', 'APPROVED', 'REJECTED']

export default function FirewallMonitor() {
  const { user } = useAuthStore()
  const [logs, setLogs] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ decision: '', toolName: '' })
  const [page, setPage] = useState(1)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { page, limit: 15 }
      if (filters.decision) params.decision = filters.decision
      if (filters.toolName) params.toolName = filters.toolName
      const res = await auditAPI.logs(params)
      setLogs(res.data.logs ?? [])
      setPagination(res.data.pagination ?? { page: 1, total: 0, pages: 1 })
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to load firewall logs')
    } finally {
      setLoading(false)
    }
  }, [page, filters])

  useEffect(() => { load() }, [load])

  function applyFilter(key, val) {
    setFilters((p) => ({ ...p, [key]: val }))
    setPage(1)
  }

  return (
    <div>
      <PageHeader
        title="Firewall Monitor"
        description="Real-time view of all agent requests inspected by the security gateway."
        action={
          <Button variant="secondary" size="sm" onClick={load} loading={loading}>
            <RefreshCw size={14} />
            Refresh
          </Button>
        }
      />

      {error && <Alert type="error" message={error} className="mb-4" />}

      {/* Filters */}
      <Card className="mb-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Decision</label>
            <select
              value={filters.decision}
              onChange={(e) => applyFilter('decision', e.target.value)}
              className="border border-slate-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {DECISIONS.map((d) => (
                <option key={d} value={d}>{d || 'All decisions'}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Tool name</label>
            <input
              value={filters.toolName}
              onChange={(e) => applyFilter('toolName', e.target.value)}
              placeholder="e.g. read_file"
              className="border border-slate-200 rounded-lg text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 w-40"
            />
          </div>
          {(filters.decision || filters.toolName) && (
            <Button
              variant="ghost" size="sm"
              onClick={() => { setFilters({ decision: '', toolName: '' }); setPage(1) }}
            >
              Clear filters
            </Button>
          )}
          <span className="ml-auto text-xs text-slate-400">
            {pagination.total} total entries
          </span>
        </div>
      </Card>

      {/* Table */}
      <Card padding={false}>
        {loading ? (
          <LoadingSpinner label="Loading firewall events…" />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={Shield}
            title="No firewall events"
            description="Requests will appear here once agents make tool calls through the gateway."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Request ID', 'User', 'Tool', 'Attack Flags', 'Risk', 'Decision', 'Timestamp'].map((h) => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-slate-400 max-w-[90px] truncate">
                      {String(log._id).slice(-8)}
                    </td>
                    <td className="px-5 py-3 text-slate-600 max-w-[150px] truncate">{log.userEmail}</td>
                    <td className="px-5 py-3 font-mono text-xs text-navy">{log.toolName}</td>
                    <td className="px-5 py-3">
                      {log.flags?.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {log.flags.slice(0, 2).map((f) => (
                            <span key={f} className="text-xs px-1.5 py-0.5 bg-red-50 text-red-600 rounded font-mono">
                              {f}
                            </span>
                          ))}
                          {log.flags.length > 2 && (
                            <span className="text-xs text-slate-400">+{log.flags.length - 2}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3"><RiskBar score={log.riskScore ?? 0} /></td>
                    <td className="px-5 py-3"><DecisionBadge decision={log.decision} /></td>
                    <td className="px-5 py-3 text-slate-400 text-xs whitespace-nowrap">{formatTime(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200">
            <span className="text-xs text-slate-400">
              Page {pagination.page} of {pagination.pages}
            </span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button variant="secondary" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

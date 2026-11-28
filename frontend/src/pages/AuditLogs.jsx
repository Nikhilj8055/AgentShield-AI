// src/pages/AuditLogs.jsx
import { useEffect, useState, useCallback } from 'react'
import { FileText, Search, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'
import { auditAPI } from '../api/client.js'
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

function ExpandableRow({ log }) {
  const [open, setOpen] = useState(false)
  const statusColor = log.executed ? 'text-green-600' : 'text-red-500'
  const flags = log.flags ?? []

  return (
    <>
      <tr
        className="hover:bg-slate-50 cursor-pointer transition-colors"
        onClick={() => setOpen((p) => !p)}
      >
        <td className="px-5 py-3 text-xs text-slate-400 whitespace-nowrap">{formatTime(log.createdAt)}</td>
        <td className="px-5 py-3 text-sm text-slate-700 max-w-[150px] truncate">{log.userEmail}</td>
        <td className="px-5 py-3 text-xs font-mono text-slate-500 max-w-[200px] truncate">
          {JSON.stringify(log.toolArgs ?? {}).slice(0, 60)}
        </td>
        <td className="px-5 py-3 font-mono text-xs text-navy">{log.toolName}</td>
        <td className="px-5 py-3"><DecisionBadge decision={log.decision} /></td>
        <td className="px-5 py-3 text-xs text-slate-500 max-w-[200px] truncate">{log.reason}</td>
        <td className="px-5 py-3">
          <span className={`text-xs font-medium ${statusColor}`}>
            {log.executed ? 'Executed' : 'Blocked'}
          </span>
        </td>
        <td className="px-5 py-3 text-slate-300">
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </td>
      </tr>
      {open && (
        <tr className="bg-slate-50 border-t border-slate-100">
          <td colSpan={8} className="px-5 py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs mb-3">
              <div>
                <p className="text-slate-400 mb-0.5">Risk Score</p>
                <p className={`font-semibold ${log.riskScore >= 70 ? 'text-red-600' : log.riskScore >= 35 ? 'text-amber-600' : 'text-green-600'}`}>
                  {log.riskScore ?? 0} / 100
                </p>
              </div>
              <div>
                <p className="text-slate-400 mb-0.5">Role</p>
                <p className="font-medium text-navy">{log.userRole}</p>
              </div>
              <div>
                <p className="text-slate-400 mb-0.5">Audit ID</p>
                <p className="font-mono text-slate-500">{String(log._id).slice(-12)}</p>
              </div>
              {log.approvalId && (
                <div>
                  <p className="text-slate-400 mb-0.5">Approval ID</p>
                  <p className="font-mono text-slate-500">{log.approvalId}</p>
                </div>
              )}
            </div>
            {flags.length > 0 && (
              <div className="mb-3">
                <p className="text-slate-400 text-xs mb-1">Security Flags</p>
                <div className="flex flex-wrap gap-1">
                  {flags.map((f) => (
                    <span key={f} className="text-xs px-1.5 py-0.5 bg-red-100 text-red-700 rounded font-mono">{f}</span>
                  ))}
                </div>
              </div>
            )}
            {log.toolArgs && Object.keys(log.toolArgs).length > 0 && (
              <div>
                <p className="text-slate-400 text-xs mb-1">Tool Arguments</p>
                <pre className="font-mono text-xs bg-white rounded p-2 border border-slate-200 overflow-x-auto">
                  {JSON.stringify(log.toolArgs, null, 2)}
                </pre>
              </div>
            )}
            {log.executionResult && (
              <div className="mt-2">
                <p className="text-slate-400 text-xs mb-1">Execution Result</p>
                <pre className="font-mono text-xs bg-white rounded p-2 border border-slate-200 overflow-x-auto">
                  {JSON.stringify(log.executionResult, null, 2)}
                </pre>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  )
}

const DECISIONS = ['', 'ALLOW', 'BLOCK', 'CONFIRM', 'APPROVED', 'REJECTED']

export default function AuditLogs() {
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
      const params = { page, limit: 20 }
      if (filters.decision) params.decision = filters.decision
      if (filters.toolName) params.toolName = filters.toolName
      const res = await auditAPI.logs(params)
      setLogs(res.data.logs ?? [])
      setPagination(res.data.pagination ?? { page: 1, total: 0, pages: 1 })
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to load audit logs')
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
        title="Audit Logs"
        description="Immutable record of every security decision. Click any row to expand details."
        action={
          <Button variant="secondary" size="sm" onClick={load} loading={loading}>
            <RefreshCw size={14} /> Refresh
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
            <label className="block text-xs font-medium text-slate-500 mb-1">Search tool</label>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={filters.toolName}
                onChange={(e) => applyFilter('toolName', e.target.value)}
                placeholder="e.g. read_file"
                className="border border-slate-200 rounded-lg text-sm pl-8 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 w-40"
              />
            </div>
          </div>
          {(filters.decision || filters.toolName) && (
            <Button variant="ghost" size="sm" onClick={() => { setFilters({ decision: '', toolName: '' }); setPage(1) }}>
              Clear
            </Button>
          )}
          <span className="ml-auto text-xs text-slate-400">{pagination.total} records</span>
        </div>
      </Card>

      {/* Table */}
      <Card padding={false}>
        {loading ? (
          <LoadingSpinner label="Loading audit logs…" />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No audit logs"
            description="Security decisions will appear here after agents make tool calls."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  {['Timestamp', 'User', 'Prompt Summary', 'Tool', 'Decision', 'Reason', 'Status', ''].map((h, i) => (
                    <th key={i} className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => <ExpandableRow key={log._id} log={log} />)}
              </tbody>
            </table>
          </div>
        )}

        {!loading && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200">
            <span className="text-xs text-slate-400">Page {pagination.page} of {pagination.pages}</span>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

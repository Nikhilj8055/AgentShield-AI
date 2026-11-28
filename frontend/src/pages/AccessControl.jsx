// src/pages/AccessControl.jsx
import { useEffect, useState } from 'react'
import { Users, Shield, RefreshCw, Check, X } from 'lucide-react'
import { adminAPI, approvalAPI, gatewayAPI } from '../api/client.js'
import { useAuthStore } from '../store/authStore.js'
import Button from '../components/ui/Button.jsx'
import Card, { CardHeader } from '../components/ui/Card.jsx'
import Badge from '../components/ui/Badge.jsx'
import { DecisionBadge } from '../components/ui/Badge.jsx'
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Alert from '../components/ui/Alert.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'

function formatTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })
}

// ── Users table (admin only) ───────────────────────────────────
function UsersTable({ users, onRoleChange, onDeactivate, loading }) {
  const [updating, setUpdating] = useState({})

  async function changeRole(userId, newRole) {
    setUpdating((p) => ({ ...p, [userId]: true }))
    try { await onRoleChange(userId, newRole) }
    finally { setUpdating((p) => ({ ...p, [userId]: false })) }
  }

  if (loading) return <LoadingSpinner label="Loading users…" />
  if (!users?.length) return <EmptyState icon={Users} title="No users found" />

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            {['Name', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map((h) => (
              <th key={h} className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((u) => (
            <tr key={u._id} className="hover:bg-slate-50">
              <td className="px-5 py-3 font-medium text-navy">{u.name}</td>
              <td className="px-5 py-3 text-slate-600">{u.email}</td>
              <td className="px-5 py-3">
                <Badge variant={u.role === 'admin' ? 'admin' : 'employee'}>{u.role}</Badge>
              </td>
              <td className="px-5 py-3">
                <Badge variant={u.isActive ? 'allow' : 'block'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
              </td>
              <td className="px-5 py-3 text-slate-400 text-xs">{formatTime(u.createdAt)}</td>
              <td className="px-5 py-3">
                <div className="flex items-center gap-2">
                  <select
                    value={u.role}
                    disabled={updating[u._id]}
                    onChange={(e) => changeRole(u._id, e.target.value)}
                    className="text-xs border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                  {u.isActive && (
                    <Button
                      variant="ghost" size="sm"
                      onClick={() => onDeactivate(u._id)}
                      className="text-red-500 hover:bg-red-50 text-xs"
                    >
                      Deactivate
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Tool permissions table ─────────────────────────────────────
function ToolPermissions({ tools, loading }) {
  if (loading) return <LoadingSpinner />
  if (!tools?.length) return <EmptyState icon={Shield} title="No tools registered" />
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            {['Tool', 'Allowed Roles', 'Sensitive (needs approval)'].map((h) => (
              <th key={h} className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tools.map((t) => (
            <tr key={t.name} className="hover:bg-slate-50">
              <td className="px-5 py-3 font-mono text-xs text-navy">{t.name}</td>
              <td className="px-5 py-3">
                <div className="flex gap-1">
                  {t.allowedRoles.map((r) => (
                    <Badge key={r} variant={r === 'admin' ? 'admin' : 'employee'}>{r}</Badge>
                  ))}
                </div>
              </td>
              <td className="px-5 py-3">
                {t.sensitive
                  ? <span className="flex items-center gap-1 text-amber-600 text-xs"><Check size={12} /> Yes</span>
                  : <span className="flex items-center gap-1 text-slate-400 text-xs"><X size={12} /> No</span>
                }
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Pending approvals ──────────────────────────────────────────
function PendingApprovals({ approvals, onApprove, onReject, loading }) {
  const [notes, setNotes] = useState({})
  const [acting, setActing] = useState({})

  async function act(id, fn) {
    setActing((p) => ({ ...p, [id]: true }))
    try { await fn(id, notes[id] ?? '') }
    finally { setActing((p) => ({ ...p, [id]: false })) }
  }

  if (loading) return <LoadingSpinner />
  if (!approvals?.length) return (
    <EmptyState icon={Shield} title="No pending approvals" description="All agent requests have been reviewed." />
  )

  return (
    <div className="space-y-3">
      {approvals.map((a) => (
        <div key={a._id} className="border border-amber-200 rounded-xl p-4 bg-amber-50">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <p className="text-sm font-medium text-navy">
                <code className="font-mono text-xs bg-white/60 px-1 rounded">{a.toolName}</code>
                {' '}requested by <strong>{a.requestedByEmail}</strong>
              </p>
              <p className="text-xs text-amber-700 mt-0.5">{a.policyReason}</p>
            </div>
            <span className="text-xs text-slate-400 whitespace-nowrap">{formatTime(a.createdAt)}</span>
          </div>
          <div className="font-mono text-xs bg-white/60 rounded p-2 mb-3 border border-amber-100">
            {JSON.stringify(a.toolArgs, null, 2)}
          </div>
          <div className="flex items-center gap-2">
            <input
              placeholder="Optional review note…"
              value={notes[a.approvalId] ?? ''}
              onChange={(e) => setNotes((p) => ({ ...p, [a.approvalId]: e.target.value }))}
              className="flex-1 text-xs border border-slate-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            <Button
              variant="success" size="sm" loading={acting[a.approvalId]}
              onClick={() => act(a.approvalId, onApprove)}
            >
              <Check size={12} /> Approve
            </Button>
            <Button
              variant="danger" size="sm" loading={acting[a.approvalId]}
              onClick={() => act(a.approvalId, onReject)}
            >
              <X size={12} /> Reject
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────
export default function AccessControl() {
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'admin'

  const [users, setUsers] = useState([])
  const [tools, setTools] = useState([])
  const [approvals, setApprovals] = useState([])
  const [loading, setLoading] = useState({ users: true, tools: true, approvals: true })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadAll() {
    setError('')
    const promises = [
      gatewayAPI.tools().then((r) => setTools(r.data.tools ?? [])).catch(() => {}),
    ]
    if (isAdmin) {
      promises.push(
        adminAPI.users().then((r) => setUsers(r.data.users ?? [])).catch(() => {}),
        approvalAPI.pending().then((r) => setApprovals(r.data.pending ?? [])).catch(() => {}),
      )
    }
    setLoading({ users: true, tools: true, approvals: true })
    await Promise.all(promises)
    setLoading({ users: false, tools: false, approvals: false })
  }

  useEffect(() => { loadAll() }, [isAdmin])

  async function handleRoleChange(userId, role) {
    try {
      await adminAPI.updateRole(userId, role)
      setUsers((p) => p.map((u) => u._id === userId ? { ...u, role } : u))
      setSuccess('Role updated successfully')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to update role')
    }
  }

  async function handleDeactivate(userId) {
    if (!confirm('Deactivate this user?')) return
    try {
      await adminAPI.deactivate(userId)
      setUsers((p) => p.map((u) => u._id === userId ? { ...u, isActive: false } : u))
      setSuccess('User deactivated')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Failed to deactivate user')
    }
  }

  async function handleApprove(id, note) {
    try {
      await approvalAPI.approve(id, note)
      setApprovals((p) => p.filter((a) => a.approvalId !== id))
      setSuccess('Request approved and executed')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Approval failed')
    }
  }

  async function handleReject(id, note) {
    try {
      await approvalAPI.reject(id, note)
      setApprovals((p) => p.filter((a) => a.approvalId !== id))
      setSuccess('Request rejected')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Rejection failed')
    }
  }

  return (
    <div>
      <PageHeader
        title="Access Control"
        description="Manage users, roles, tool permissions and pending approval requests."
        action={
          <Button variant="secondary" size="sm" onClick={loadAll}>
            <RefreshCw size={14} /> Refresh
          </Button>
        }
      />

      {error   && <Alert type="error"   message={error}   className="mb-4" dismissible />}
      {success && <Alert type="success" message={success} className="mb-4" dismissible />}

      {!isAdmin && (
        <Alert type="info" message="You are viewing in read-only mode. Admin access is required to modify users or approve requests." className="mb-4" />
      )}

      {/* Pending Approvals — admin only */}
      {isAdmin && (
        <Card padding={false} className="mb-4">
          <div className="px-5 py-4 border-b border-slate-200">
            <CardHeader
              title="Pending Approvals"
              description={`${approvals.length} request${approvals.length !== 1 ? 's' : ''} awaiting your review`}
            />
          </div>
          <div className="p-5">
            <PendingApprovals
              approvals={approvals}
              onApprove={handleApprove}
              onReject={handleReject}
              loading={loading.approvals}
            />
          </div>
        </Card>
      )}

      {/* Tool Permissions */}
      <Card padding={false} className="mb-4">
        <div className="px-5 py-4 border-b border-slate-200">
          <CardHeader title="Tool Permissions" description="Available tools and their role-based access rules" />
        </div>
        <ToolPermissions tools={tools} loading={loading.tools} />
      </Card>

      {/* Users table — admin only */}
      {isAdmin && (
        <Card padding={false}>
          <div className="px-5 py-4 border-b border-slate-200">
            <CardHeader title="User Management" description={`${users.length} registered users`} />
          </div>
          <UsersTable
            users={users}
            onRoleChange={handleRoleChange}
            onDeactivate={handleDeactivate}
            loading={loading.users}
          />
        </Card>
      )}
    </div>
  )
}

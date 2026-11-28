// src/components/ui/Badge.jsx
export default function Badge({ variant = 'default', children, className = '' }) {
  const variants = {
    default:  'bg-slate-100 text-slate-700',
    allow:    'bg-green-50 text-green-700 ring-1 ring-green-200',
    block:    'bg-red-50 text-red-700 ring-1 ring-red-200',
    confirm:  'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    approved: 'bg-green-50 text-green-700 ring-1 ring-green-200',
    rejected: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    admin:    'bg-brand-50 text-brand-700 ring-1 ring-brand-100',
    employee: 'bg-slate-100 text-slate-600',
    pending:  'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    timeout:  'bg-slate-100 text-slate-500',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${variants[variant] ?? variants.default} ${className}`}>
      {children}
    </span>
  )
}

export function DecisionBadge({ decision }) {
  const map = {
    ALLOW:    'allow',
    BLOCK:    'block',
    CONFIRM:  'confirm',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    TIMEOUT:  'timeout',
    pending:  'pending',
    approved: 'approved',
    rejected: 'rejected',
    timeout:  'timeout',
  }
  return <Badge variant={map[decision] ?? 'default'}>{decision}</Badge>
}

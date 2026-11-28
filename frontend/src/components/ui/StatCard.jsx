// src/components/ui/StatCard.jsx
export default function StatCard({ label, value, icon: Icon, color = 'slate', sub }) {
  const colorMap = {
    slate:  { bg: 'bg-slate-100', text: 'text-slate-600' },
    green:  { bg: 'bg-green-100', text: 'text-green-600' },
    red:    { bg: 'bg-red-100',   text: 'text-red-600' },
    amber:  { bg: 'bg-amber-100', text: 'text-amber-600' },
    blue:   { bg: 'bg-brand-100', text: 'text-brand-600' },
  }
  const { bg, text } = colorMap[color] ?? colorMap.slate
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-500 font-medium">{label}</span>
        {Icon && (
          <div className={`p-2 rounded-lg ${bg}`}>
            <Icon size={16} className={text} />
          </div>
        )}
      </div>
      <p className="text-2xl font-semibold text-navy">{value ?? '—'}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  )
}

// src/components/ui/Button.jsx
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  onClick,
  type = 'button',
  className = '',
}) {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    primary:   'bg-brand-600 text-white border-brand-600 hover:bg-brand-700 focus:ring-brand-500',
    secondary: 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 focus:ring-slate-300',
    danger:    'bg-red-600 text-white border-red-600 hover:bg-red-700 focus:ring-red-500',
    ghost:     'bg-transparent text-slate-600 border-transparent hover:bg-slate-100 focus:ring-slate-300',
    success:   'bg-green-600 text-white border-green-600 hover:bg-green-700 focus:ring-green-500',
  }

  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-sm px-5 py-2.5',
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading && (
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      )}
      {children}
    </button>
  )
}

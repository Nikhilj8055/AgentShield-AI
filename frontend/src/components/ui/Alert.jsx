// src/components/ui/Alert.jsx
import { AlertCircle, CheckCircle, Info, XCircle, X } from 'lucide-react'
import { useState } from 'react'

const configs = {
  error:   { bg: 'bg-red-50',   border: 'border-red-200',   text: 'text-red-800',   icon: XCircle,       iconColor: 'text-red-500' },
  success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: CheckCircle,   iconColor: 'text-green-500' },
  warning: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-800', icon: AlertCircle,   iconColor: 'text-amber-500' },
  info:    { bg: 'bg-blue-50',  border: 'border-blue-200',  text: 'text-blue-800',  icon: Info,          iconColor: 'text-blue-500' },
}

export default function Alert({ type = 'info', message, dismissible = false, className = '' }) {
  const [visible, setVisible] = useState(true)
  if (!visible || !message) return null
  const { bg, border, text, icon: Icon, iconColor } = configs[type] ?? configs.info
  return (
    <div className={`flex items-start gap-3 p-4 rounded-lg border ${bg} ${border} ${className}`}>
      <Icon size={16} className={`flex-shrink-0 mt-0.5 ${iconColor}`} />
      <p className={`text-sm flex-1 ${text}`}>{message}</p>
      {dismissible && (
        <button onClick={() => setVisible(false)} className={`${text} hover:opacity-70`}>
          <X size={14} />
        </button>
      )}
    </div>
  )
}

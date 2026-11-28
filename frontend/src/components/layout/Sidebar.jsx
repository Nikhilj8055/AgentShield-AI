// src/components/layout/Sidebar.jsx
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore.js'
import {
  LayoutDashboard, Terminal, Shield, Zap,
  Users, FileText, Settings, LogOut, ShieldCheck
} from 'lucide-react'
import Badge from '../ui/Badge.jsx'

const NAV = [
  { to: '/overview',   icon: LayoutDashboard, label: 'Overview' },
  { to: '/playground', icon: Terminal,         label: 'AI Playground' },
  { to: '/firewall',   icon: Shield,           label: 'Firewall Monitor' },
  { to: '/simulator',  icon: Zap,              label: 'Attack Simulator' },
  { to: '/access',     icon: Users,            label: 'Access Control' },
  { to: '/audit',      icon: FileText,         label: 'Audit Logs' },
  { to: '/settings',   icon: Settings,         label: 'Settings' },
]

export default function Sidebar({ onClose }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64 flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-200">
        <div className="p-1.5 bg-brand-600 rounded-lg">
          <ShieldCheck size={18} className="text-white" />
        </div>
        <span className="font-semibold text-navy text-sm">AgentShield AI</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={16} className="flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      <div className="border-t border-slate-200 px-4 py-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-8 w-8 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold text-brand-700">
              {user?.name?.[0]?.toUpperCase() ?? '?'}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-navy truncate">{user?.name ?? 'User'}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email ?? ''}</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Badge variant={user?.role === 'admin' ? 'admin' : 'employee'}>
            {user?.role ?? 'employee'}
          </Badge>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-500 transition-colors"
          >
            <LogOut size={13} />
            Logout
          </button>
        </div>
      </div>
    </div>
  )
}

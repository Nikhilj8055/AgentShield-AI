// src/pages/Login.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck, Eye, EyeOff } from 'lucide-react'
import { authAPI } from '../api/client.js'
import { useAuthStore } from '../store/authStore.js'
import Button from '../components/ui/Button.jsx'
import Alert from '../components/ui/Alert.jsx'

export default function Login() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [tab, setTab] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function update(e) {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }))
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      let res
      if (tab === 'login') {
        res = await authAPI.login({ email: form.email, password: form.password })
      } else {
        if (!form.name.trim()) return setError('Name is required')
        res = await authAPI.register({ name: form.name, email: form.email, password: form.password })
      }
      setAuth(res.data.token, res.data.user)
      navigate('/overview')
    } catch (err) {
      setError(err.response?.data?.error ?? err.response?.data?.details?.[0]?.message ?? 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-brand-600 rounded-2xl mb-4">
            <ShieldCheck size={28} className="text-white" />
          </div>
          <h1 className="text-xl font-semibold text-navy">AgentShield AI</h1>
          <p className="text-sm text-slate-500 mt-1">AI Agent Firewall & Security System</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          {/* Tabs */}
          <div className="flex border border-slate-200 rounded-lg p-0.5 mb-6">
            {['login', 'register'].map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setError('') }}
                className={`flex-1 text-sm py-1.5 rounded-md font-medium transition-colors ${
                  tab === t ? 'bg-brand-600 text-white' : 'text-slate-500 hover:text-navy'
                }`}
              >
                {t === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Full Name</label>
                <input
                  name="name" value={form.name} onChange={update}
                  placeholder="Alice Smith"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-navy mb-1">Email</label>
              <input
                name="email" type="email" value={form.email} onChange={update}
                placeholder="you@example.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-navy mb-1">Password</label>
              <div className="relative">
                <input
                  name="password" type={showPass ? 'text' : 'password'}
                  value={form.password} onChange={update}
                  placeholder={tab === 'register' ? 'Min 8 characters' : '••••••••'}
                  className="w-full px-3 py-2 pr-10 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  required
                />
                <button
                  type="button" onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && <Alert type="error" message={error} />}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              {tab === 'login' ? 'Sign In' : 'Create Account'}
            </Button>
          </form>

          {tab === 'register' && (
            <p className="text-xs text-slate-400 text-center mt-4">
              New accounts are created with the <strong>Employee</strong> role.
              Contact an admin to get elevated permissions.
            </p>
          )}
        </div>

        {/* Demo hint */}
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="text-xs text-amber-800 font-medium mb-1">🧪 Hackathon Demo</p>
          <p className="text-xs text-amber-700">
            To create the first admin account, visit <code className="bg-amber-100 px-1 rounded">Settings</code> after logging in and click <strong>Seed Admin</strong>.
          </p>
        </div>
      </div>
    </div>
  )
}

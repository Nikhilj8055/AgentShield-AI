// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore.js'
import Layout from './components/layout/Layout.jsx'
import Login from './pages/Login.jsx'
import Overview from './pages/Overview.jsx'
import Playground from './pages/Playground.jsx'
import FirewallMonitor from './pages/FirewallMonitor.jsx'
import AttackSimulator from './pages/AttackSimulator.jsx'
import AccessControl from './pages/AccessControl.jsx'
import AuditLogs from './pages/AuditLogs.jsx'
import Settings from './pages/Settings.jsx'

function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return children
}

function PublicRoute({ children }) {
  const token = useAuthStore((s) => s.token)
  if (token) return <Navigate to="/overview" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={<PublicRoute><Login /></PublicRoute>}
        />
        <Route
          path="/"
          element={<ProtectedRoute><Layout /></ProtectedRoute>}
        >
          <Route index element={<Navigate to="/overview" replace />} />
          <Route path="overview"   element={<Overview />} />
          <Route path="playground" element={<Playground />} />
          <Route path="firewall"   element={<FirewallMonitor />} />
          <Route path="simulator"  element={<AttackSimulator />} />
          <Route path="access"     element={<AccessControl />} />
          <Route path="audit"      element={<AuditLogs />} />
          <Route path="settings"   element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

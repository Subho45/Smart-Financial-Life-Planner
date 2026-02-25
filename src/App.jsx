import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import LoginPage from './pages/LoginPage.jsx'
import InputPage from './pages/InputPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import { loadUser } from './lib/storage.js'

function Page({ children }) {
  const { pathname } = useLocation()
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

function AppShell({ children }) {
  const user = loadUser()
  return (
    <div style={{ minHeight: '100vh', padding: '28px 0 40px' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
          <div style={{ display: 'grid', gap: 4 }}>
            <div style={{ fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase' }} className="muted">
              Smart Financial Life Planner
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>
              Personalized finance dashboard
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {user?.name ? (
              <span className="badge">
                <span style={{ width: 8, height: 8, borderRadius: 99, background: 'rgba(124, 92, 255, 0.9)' }} />
                {user.name}{user.phone ? ` (${user.phone})` : ''}
              </span>
            ) : null}
          </div>
        </div>

        <div style={{ height: 18 }} />
        <div className="surface" style={{ padding: 18 }}>
          {children}
        </div>
        <div style={{ height: 14 }} />
        <div className="muted2" style={{ fontSize: 12, textAlign: 'center' }}>
          Rule-based planning • Alerts • Affordability guidance • Optimization scenario
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Page>
            <AppShell>
              <Navigate to="/login" replace />
            </AppShell>
          </Page>
        }
      />
      <Route
        path="/login"
        element={
          <Page>
            <AppShell>
              <LoginPage />
            </AppShell>
          </Page>
        }
      />
      <Route
        path="/input"
        element={
          <Page>
            <AppShell>
              <InputPage />
            </AppShell>
          </Page>
        }
      />
      <Route
        path="/dashboard"
        element={
          <Page>
            <AppShell>
              <DashboardPage />
            </AppShell>
          </Page>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

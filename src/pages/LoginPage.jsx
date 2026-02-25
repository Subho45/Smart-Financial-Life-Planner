import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loadInput, loadUser, saveUser } from '../lib/storage.js'

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())
}

export default function LoginPage() {
  const nav = useNavigate()
  const existingUser = useMemo(() => loadUser(), [])
  const existingInput = useMemo(() => loadInput(), [])

  const [name, setName] = useState(existingUser?.name || '')
  const [email, setEmail] = useState(existingUser?.email || '')
  const [phone, setPhone] = useState(existingUser?.phone || '')
  const [error, setError] = useState('')

  const canContinue = Boolean(existingUser?.name && (existingUser?.email || existingUser?.phone) && existingInput)

  function onSubmit(e) {
    e.preventDefault()
    setError('')

    const trimmedName = (name || '').trim()
    const trimmedEmail = (email || '').trim()
    const trimmedPhone = (phone || '').trim()

    if (!trimmedName) return setError('Please enter your name.')
    if (!trimmedEmail) return setError('Please enter your email.')
    if (!isValidEmail(trimmedEmail)) return setError('Please enter a valid email address.')
    if (!trimmedPhone) return setError('Please enter your phone number.')

    saveUser({ name: trimmedName, email: trimmedEmail, phone: trimmedPhone })
    nav('/input')
  }

  return (
    <div className="fadeIn loginPage">
      <div className="cardWrapper">
        <div style={{ padding: '2rem 1.5rem 1rem', textAlign: 'center' }}>
          <div className="illustration" role="img" aria-label="analytics icon">
            📊
          </div>
          <div className="welcomeText">Welcome back.</div>
          <div className="tagline">
            Login to start planning your income split, emergency fund, goals, and smart purchases using
            a private, rule‑based dashboard.
          </div>
          <div className="badge" style={{ width: 'fit-content', margin: '0 auto' }}>
            Rule-based • No external data • Instant dashboard
          </div>
        </div>

        <form onSubmit={onSubmit} style={{ padding: '0 1.5rem 2rem' }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 16, fontWeight: 800 }}>Login</div>
            <div className="muted2" style={{ fontSize: 12, marginTop: 2 }}>
              Your data stays in this browser only.
            </div>
          </div>

          <div style={{ height: 16 }} />

          <div className="field">
            <div className="label">Full name</div>
            <input className="control" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Senjuti" />
          </div>

          <div style={{ height: 12 }} />

          <div className="field">
            <div className="label">Email</div>
            <input
              className="control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g., name@example.com"
              inputMode="email"
            />
          </div>

          <div style={{ height: 12 }} />

          <div className="field">
            <div className="label">Phone number</div>
            <input
              className="control"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="digits only, e.g. 919876543210"
              inputMode="tel"
            />
          </div>

          {error ? (
            <>
              <div style={{ height: 10 }} />
              <div className="badge red" style={{ justifyContent: 'center' }}>
                {error}
              </div>
            </>
          ) : null}

          <div style={{ height: 20 }} />
          <button className="btn primary" type="submit" style={{ width: '100%' }}>
            Start planning
          </button>

          {canContinue ? (
            <>
              <div style={{ height: 12 }} />
              <button
                type="button"
                className="btn primary"
                style={{ width: '100%', opacity: 0.85 }}
                onClick={() => nav('/dashboard')}
              >
                Continue to dashboard
              </button>
            </>
          ) : null}

          <div className="muted2" style={{ marginTop: 14, fontSize: 12, textAlign: 'center' }}>
            Next: enter financial details → get your dashboard.
          </div>
        </form>
      </div>
    </div>
  )
}

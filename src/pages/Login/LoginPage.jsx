import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Eye, EyeOff, Leaf } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { getApiErrorMessage, SESSION_EXPIRED_MESSAGE } from '../../services/api'
import { IMAGE_PATHS } from '../../data/mockData'
import '../../styles/Dashboard.css'

export default function LoginPage() {
  const { login, sessionExpired, clearSessionExpired } = useAuth()
  const { notify } = useAppData()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)

  const showExpiredBanner =
    sessionExpired ||
    searchParams.get('expired') === '1' ||
    (() => {
      try {
        return sessionStorage.getItem('locora_session_expired') === '1'
      } catch {
        return false
      }
    })()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)
    try {
      const res = await login({ email, password })
      if (res.ok && res.user) {
        clearSessionExpired?.()
        notify(`Welcome back, ${res.user.name}!`, 'success')
        // Always redirect to LOCORA home page after login
        navigate('/')
      } else {
        setErrorMsg(res.message || 'Invalid credentials.')
      }
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(err, 'Invalid email or password. Please check your credentials and try again.'),
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card card">
        <div
          className="auth-visual"
          style={{ backgroundImage: `url(${IMAGE_PATHS.waterfallMain})` }}
        >
          <div className="auth-visual-content">
            <span className="badge badge-solid" style={{ marginBottom: 10 }}>
              <Leaf size={13} /> LOCORA
            </span>
            <h2>Welcome back to LOCORA.</h2>
            <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.9rem' }}>
              Sign in to explore community-verified destinations, local businesses, events, and
              nearby essential services.
            </p>
          </div>
        </div>

        <form className="auth-form-wrap" onSubmit={handleSubmit}>
          <h1>Sign In</h1>
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            Enter your LOCORA account credentials to continue.
          </p>

          {showExpiredBanner && (
            <div
              role="alert"
              style={{
                background: '#FEF3C7',
                border: '1px solid #F59E0B',
                color: '#92400E',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: '0.86rem',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 600,
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>{SESSION_EXPIRED_MESSAGE}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingRight: 44, width: '100%' }}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  padding: 4,
                  cursor: 'pointer',
                  color: '#64748B',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 12px', borderRadius: 10, fontSize: '0.86rem' }}>
              {errorMsg}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <p className="text-muted" style={{ fontSize: '0.86rem', textAlign: 'center' }}>
            New to LOCORA?{' '}
            <Link to="/register" style={{ color: '#075B36', fontWeight: 700 }}>
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}

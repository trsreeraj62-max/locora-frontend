import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Leaf } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { getApiErrorMessage } from '../../services/api'
import { IMAGE_PATHS } from '../../data/mockData'
import '../../styles/Dashboard.css'

export default function RegisterPage() {
  const { register } = useAuth()
  const { notify } = useAppData()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (password !== passwordConfirmation) {
      setErrorMsg('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      // Simple registration: defaults to Visitor role, district selected optionally on Home page
      const res = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      })
      if (res.ok) {
        notify('Welcome to LOCORA! Your account is ready.', 'success')
        // Automatically authenticated -> redirect to LOCORA home page
        navigate('/')
      } else {
        setErrorMsg(res.message || 'Could not create account.')
      }
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(err, 'Registration failed. Please check your details and try again.'),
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
          style={{ backgroundImage: `url(${IMAGE_PATHS.hillsMunnar})` }}
        >
          <div className="auth-visual-content">
            <span className="badge badge-solid" style={{ marginBottom: 10 }}>
              <Leaf size={13} /> Join LOCORA
            </span>
            <h2>Discover real local places.</h2>
            <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.9rem' }}>
              Create your free LOCORA account in seconds. You can choose your preferred district
              anytime from the home page.
            </p>
          </div>
        </div>

        <form className="auth-form-wrap" onSubmit={handleSubmit}>
          <h1>Create Account</h1>
          <p className="text-muted" style={{ fontSize: '0.86rem' }}>
            New accounts start as <strong>Visitor</strong>. Local Contributor access can be
            assigned by an Administrator.
          </p>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              className="form-input"
              placeholder="Meera Krishnan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              className="form-input"
              placeholder="meera@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password (min 8 chars, letters &amp; numbers)
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingRight: 44, width: '100%' }}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                autoComplete="new-password"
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

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="reg-confirm"
                type={showConfirmPassword ? 'text' : 'password'}
                className="form-input"
                style={{ paddingRight: 44, width: '100%' }}
                placeholder="Re-enter your password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                onClick={() => setShowConfirmPassword((v) => !v)}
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
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 12px', borderRadius: 10, fontSize: '0.86rem' }}>
              {errorMsg}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>

          <p className="text-muted" style={{ fontSize: '0.86rem', textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#075B36', fontWeight: 700 }}>
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}

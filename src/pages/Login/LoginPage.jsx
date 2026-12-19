import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Leaf } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { IMAGE_PATHS } from '../../data/mockData'
import '../../styles/Dashboard.css'

export default function LoginPage() {
  const { login } = useAuth()
  const { notify } = useAppData()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    const res = await login({ email, password })
    setLoading(false)
    notify(
      res.mode === 'api'
        ? 'Signed in to LOCORA!'
        : 'Signed in using local preview mode.',
      'success',
    )
    navigate(email.toLowerCase().includes('admin') ? '/admin' : '/dashboard')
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
              <Leaf size={13} /> Hidden Kerala
            </span>
            <h2>Welcome back, explorer.</h2>
            <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.9rem' }}>
              Continue discovering verified waterfalls, local kitchens, and calm trails across
              Kerala.
            </p>
          </div>
        </div>

        <form className="auth-form-wrap" onSubmit={handleSubmit}>
          <h1>Sign In</h1>
          <p className="text-muted" style={{ fontSize: '0.9rem' }}>
            Tip: use an email containing <strong>admin</strong> to preview the Admin Console.
          </p>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="arjun@hiddenkerala.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <p className="text-muted" style={{ fontSize: '0.86rem', textAlign: 'center' }}>
            New to Hidden Kerala?{' '}
            <Link to="/register" style={{ color: '#075B36', fontWeight: 700 }}>
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}

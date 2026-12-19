import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Leaf } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { IMAGE_PATHS } from '../../data/mockData'
import '../../styles/Dashboard.css'

export default function RegisterPage() {
  const { register } = useAuth()
  const { notify } = useAppData()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    await register({ name, email, password })
    setLoading(false)
    notify('Welcome to Hidden Kerala! Your guide profile is ready.', 'success')
    navigate('/dashboard')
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
              <Leaf size={13} /> Become a Local Guide
            </span>
            <h2>Share the Kerala you know.</h2>
            <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.9rem' }}>
              Add verified hidden destinations, rate local food spots, and build smart itineraries.
            </p>
          </div>
        </div>

        <form className="auth-form-wrap" onSubmit={handleSubmit}>
          <h1>Create Account</h1>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="Meera Krishnan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="meera@example.com"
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
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading ? 'Creating account...' : 'Join Hidden Kerala'}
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

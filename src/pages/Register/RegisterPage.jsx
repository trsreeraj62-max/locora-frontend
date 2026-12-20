import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Compass, Eye, EyeOff, Leaf, MapPinPlus, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import api, { getApiErrorMessage } from '../../services/api'
import { IMAGE_PATHS } from '../../data/mockData'
import '../../styles/Dashboard.css'

const ROLE_OPTIONS = [
  {
    id: 'visitor',
    title: 'Visitor',
    icon: Compass,
    description:
      'Explore Kerala, discover destinations, view businesses and events, search maps, and access personal features.',
    note: 'Cannot directly submit new places, businesses, or events.',
  },
  {
    id: 'contributor',
    title: 'Local Contributor',
    icon: MapPinPlus,
    description:
      'Discover and contribute new destinations, businesses, events, and community photographs to LOCORA.',
    note: 'Submitted content requires Administrator verification before public approval.',
  },
]

export default function RegisterPage() {
  const { register } = useAuth()
  const { notify } = useAppData()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [role, setRole] = useState('visitor')
  const [acceptedDeclaration, setAcceptedDeclaration] = useState(false)
  const [declaration, setDeclaration] = useState({
    version: '2026-12-20-v1',
    title: 'LOCORA – User Safety, Responsibility and Participation Declaration',
    checkbox_label:
      'I have read and understood the LOCORA User Safety, Responsibility and Participation Declaration, and I agree to follow its applicable terms.',
    points: [
      'Community information may be incomplete, inaccurate, or outdated.',
      'External maps and third-party services may contain errors.',
      'Independently verify routes, access, weather, fees, and opening hours.',
      'Respect private property, restricted areas, local communities, and the environment.',
      'Avoid dangerous or prohibited locations.',
      'Contributors must submit truthful information and have permission to upload photographs.',
      'Administrator verification does not guarantee the safety of a location.',
      'LOCORA is not an emergency, medical, rescue, or professional travel safety service.',
      'Contact appropriate official authorities directly for emergencies.',
    ],
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    api
      .get('/declaration')
      .then((res) => {
        if (active && res?.data?.data?.version) {
          setDeclaration(res.data.data)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (!password || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMsg('Password must be at least 8 characters and include both letters and numbers.')
      return
    }
    if (password !== passwordConfirmation) {
      setErrorMsg('Passwords do not match.')
      return
    }
    if (!acceptedDeclaration) {
      setErrorMsg('Please accept the community declaration before creating your account.')
      return
    }
    setLoading(true)
    try {
      const safeRole = role === 'contributor' ? 'contributor' : 'visitor'
      const res = await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        password_confirmation: passwordConfirmation,
        role: safeRole,
        declaration_accepted: true,
        declaration_version: declaration.version,
      })
      if (res.ok) {
        notify(
          safeRole === 'contributor'
            ? 'Welcome to LOCORA! Your Local Contributor account is ready.'
            : 'Welcome to LOCORA! Your Visitor account is ready.',
          'success',
        )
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
      <div className="auth-card card" style={{ maxWidth: 980 }}>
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
              Create your LOCORA account in seconds. You can select your preferred district
              anytime from the home page.
            </p>
          </div>
        </div>

        <form className="auth-form-wrap" onSubmit={handleSubmit}>
          <h1>Create Account</h1>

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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">
                Password (min 8 chars)
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingRight: 42, width: '100%' }}
                  placeholder="Letters & numbers"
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
                  style={{ paddingRight: 42, width: '100%' }}
                  placeholder="Re-enter password"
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
          </div>

          {/* Interactive Role Selection Cards */}
          <div style={{ marginTop: 4 }}>
            <h3 style={{ margin: '0 0 2px', fontSize: '1.02rem' }}>
              How would you like to use LOCORA?
            </h3>
            <p className="text-muted" style={{ margin: '0 0 10px', fontSize: '0.82rem' }}>
              Choose your account role below. Administrator accounts cannot be self-registered.
            </p>
            <div
              role="radiogroup"
              aria-label="Account Role"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 10,
              }}
            >
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const selected = role === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setRole(opt.id)}
                    style={{
                      textAlign: 'left',
                      padding: 14,
                      borderRadius: 14,
                      border: selected ? '2px solid #138A4B' : '1.5px solid #E2E8F0',
                      background: selected ? '#ECFDF5' : '#FFFFFF',
                      cursor: 'pointer',
                      position: 'relative',
                      transition: 'all 0.16s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: selected ? '#138A4B' : '#F1F5F9',
                          color: selected ? '#FFFFFF' : '#0F172A',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Icon size={18} />
                      </span>
                      <span
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          border: selected ? 'none' : '1.5px solid #CBD5E1',
                          background: selected ? '#138A4B' : 'transparent',
                          color: '#FFFFFF',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {selected && <Check size={13} strokeWidth={3} />}
                      </span>
                    </div>
                    <strong style={{ fontSize: '0.96rem', color: '#0F172A' }}>{opt.title}</strong>
                    <span style={{ fontSize: '0.79rem', color: '#475569', lineHeight: 1.45 }}>
                      {opt.description}
                    </span>
                    <small style={{ fontSize: '0.73rem', color: selected ? '#047857' : '#64748B', marginTop: 2 }}>
                      {opt.note}
                    </small>
                  </button>
                )
              })}
            </div>
          </div>

          {/* LOCORA User Safety, Responsibility and Participation Declaration */}
          <div style={{ border: '1px solid #CBD5E1', borderRadius: 12, padding: 12, background: '#F8FAFC' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', color: '#0F172A', marginBottom: 6 }}>
              <ShieldAlert size={15} color="#075B36" /> {declaration.title}
            </strong>
            <ul style={{ margin: '0 0 10px', paddingLeft: 18, fontSize: '0.75rem', color: '#475569', maxHeight: 112, overflowY: 'auto', lineHeight: 1.45 }}>
              {(declaration.points || []).map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.79rem', color: '#0F172A', cursor: 'pointer', fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={acceptedDeclaration}
                onChange={(e) => setAcceptedDeclaration(e.target.checked)}
                style={{ marginTop: 3 }}
                required
              />
              <span>{declaration.checkbox_label}</span>
            </label>
          </div>

          {errorMsg && (
            <div
              role="alert"
              style={{
                background: '#FEE2E2',
                color: '#991B1B',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: '0.86rem',
                border: '1px solid #FCA5A5',
              }}
            >
              {errorMsg}
            </div>
          )}

          <div
            style={{
              fontSize: '0.83rem',
              color: '#075B36',
              background: '#ECFDF5',
              padding: '8px 12px',
              borderRadius: 10,
              fontWeight: 600,
              textAlign: 'center',
            }}
          >
            Selected Role: {role === 'contributor' ? 'Local Contributor' : 'Visitor'}
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
            {loading
              ? 'Creating account...'
              : role === 'contributor'
                ? 'Create Local Contributor Account'
                : 'Create Visitor Account'}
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

import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../../services/api'
import { useTheme } from '../../hooks/useTheme'

export default function Signup() {
  useTheme()
  const navigate = useNavigate()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) { setError('Email and password are required.'); return }
    if (password.length < 6)  { setError('Password must be at least 6 characters.'); return }
    setLoading(true)
    setError('')
    try {
      const data = await api.signup(email.trim().toLowerCase(), password.trim())
      if (data.error) { setError(data.error); return }
      navigate('/login')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const benefits = [
    'Free AI-powered tax analysis',
    'Instant New vs Old regime comparison',
    'Personalised investment suggestions',
  ]

  return (
    <div className="auth-page">
      <div className="bg-orb orb1" style={{ top: '-150px', right: '-150px', left: 'auto' }} />
      <div className="bg-orb orb2" style={{ bottom: '-100px', left: '-100px' }} />
      <div className="auth-card">

        <Link to="/" className="back-link">
          <svg width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
            <path d="M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z"/>
          </svg>
          Back to Home
        </Link>

        <Link to="/" className="card-logo">
          <div className="nav-logo">T</div>
          <span className="nav-title">TaxAI Pro</span>
        </Link>

        <h1 className="auth-heading">Create your account</h1>
        <p className="auth-sub">Start optimizing your taxes with AI</p>

        <div className="benefits-list">
          {benefits.map((b, i) => (
            <div key={i} className="benefit-item">
              <span className="benefit-dot" />{b}
            </div>
          ))}
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="Choose a strong password (min 6 chars)"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Free Account'}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign In</Link>
        </p>
      </div>
    </div>
  )
}

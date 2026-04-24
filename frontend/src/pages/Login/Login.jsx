import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../../services/api'
import { useTheme } from '../../hooks/useTheme'

export default function Login({ setUser }) {
  useTheme()
  const navigate = useNavigate()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) { setError('Email and password are required.'); return }
    setLoading(true)
    setError('')
    try {
      const data = await api.login(email.trim().toLowerCase(), password.trim())
      if (data.error) { setError(data.error); return }
      if (setUser) setUser(data.user)
      navigate('/app')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="bg-orb orb1" />
      <div className="bg-orb orb2" />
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

        <h1 className="auth-heading">Welcome back</h1>
        <p className="auth-sub">Sign in to access your tax advisor</p>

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
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In to TaxAI Pro'}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>
        <p className="auth-footer">
          New to TaxAI Pro? <Link to="/signup">Create a free account</Link>
        </p>
      </div>
    </div>
  )
}

/**
 * components/Navbar/Navbar.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared navigation bar used by Advisor and Dashboard pages.
 * Receives user, darkMode, toggleTheme as props — no internal state.
 */

import { useNavigate } from 'react-router-dom'
import { api } from '../../services/api'
import styles from './Navbar.module.css'

export default function Navbar({ user, darkMode, toggleTheme, setUser }) {
  const navigate = useNavigate()

  async function handleLogout() {
    await api.logout()
    if (setUser) setUser(null)
    navigate('/')
  }

  return (
    <nav className="navbar">
      <a href="/" className="nav-brand">
        <div className="nav-logo">T</div>
        <span className="nav-title">TaxAI Pro</span>
      </a>

      <div className="navbar-links">
        {/* Logged-in user pill */}
        <div className="user-pill">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--primary)">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
          </svg>
          {user}
        </div>

        {/* Dark / Light toggle */}
        <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
          {darkMode ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5"/>
              <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
              <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
          <span>{darkMode ? 'Light' : 'Dark'}</span>
        </button>

        {/* Nav links */}
        <a href="/dashboard" className="btn-nav-outline">Dashboard</a>
        <button className="btn-nav-danger" onClick={handleLogout}>Sign Out</button>
      </div>
    </nav>
  )
}

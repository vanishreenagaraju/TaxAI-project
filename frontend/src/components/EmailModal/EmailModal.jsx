/**
 * components/EmailModal/EmailModal.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Modal dialog for sending the tax report to an email address.
 * Uses api.sendReport() instead of a raw fetch call.
 *
 * Props:
 *   onClose — close the modal
 *   result  — full API response object { advice, new_regime_tax, old_regime_tax, tax_saved }
 *   income  — annual income number
 *   user    — logged-in user email (pre-fills the To field)
 */

import { useState } from 'react'
import { api } from '../../services/api'

export default function EmailModal({ onClose, result, income, user }) {
  const [email, setEmail]     = useState(user || '')
  const [sending, setSending] = useState(false)
  const [sent, setSent]       = useState(false)
  const [err, setErr]         = useState('')

  async function sendReport() {
    if (!email) { setErr('Please enter an email address.'); return }
    setSending(true)
    setErr('')
    try {
      const data = await api.sendReport({
        to_email:       email,
        income,
        advice:         result.advice,
        new_regime_tax: result.new_regime_tax,
        old_regime_tax: result.old_regime_tax,
        tax_saved:      result.tax_saved,
      })
      if (data.success) {
        setSent(true)
      } else {
        setErr(data.error || 'Failed to send. Please check email configuration.')
      }
    } catch {
      setErr('Network error. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="modal-header">
          <div className="modal-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6C63FF" strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <div>
            <div className="modal-title">Send Tax Report</div>
            <div className="modal-sub">Receive your full tax analysis by email</div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Success state */}
        {sent ? (
          <div className="modal-success">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#43E97B" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <p>Report sent successfully to <strong>{email}</strong></p>
            <button className="btn-primary" onClick={onClose} style={{ marginTop: '1rem' }}>
              Close
            </button>
          </div>
        ) : (
          /* Form state */
          <div className="modal-body">
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="modal-info">
              <span>📊 Includes: Tax calculation, regime comparison, investment advice, tax reduction tips</span>
            </div>
            {err && <div className="error-box">{err}</div>}
            <div className="modal-actions">
              <button className="btn-primary" onClick={sendReport} disabled={sending}>
                {sending ? 'Sending...' : 'Send Report'}
              </button>
              <button className="btn-secondary-btn" onClick={onClose}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

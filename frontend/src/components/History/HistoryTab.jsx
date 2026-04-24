/**
 * components/History/HistoryTab.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Displays and manages the user's local session history.
 * Uses shared formatters so the HISTORY_KEY is consistent across the app.
 *
 * Props:
 *   user — logged-in user email (used to namespace localStorage key)
 */

import { useState } from 'react'
import { fmt, getHistory, saveHistory, HISTORY_KEY } from '../../utils/formatters'

export default function HistoryTab({ user }) {
  const [filter, setFilter]   = useState('')
  const [history, setHistory] = useState(() => getHistory(user))

  // Filter by income or date string
  const filtered = filter
    ? history.filter(h =>
        String(h.income).includes(filter) ||
        (h.date || '').toLowerCase().includes(filter.toLowerCase())
      )
    : history

  function clearAll() {
    if (!confirm('Clear all history?')) return
    localStorage.removeItem(HISTORY_KEY(user))
    setHistory([])
  }

  function deleteOne(id) {
    if (!confirm('Delete this history entry?')) return
    const updated = history.filter(h => h.id !== id)
    saveHistory(user, updated)
    setHistory(updated)
  }

  // Empty state
  if (!history.length) {
    return (
      <div className="history-empty">
        <p style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.4rem' }}>
          No sessions yet
        </p>
        <p>Use the Tax Advisor tab to generate your first analysis.</p>
      </div>
    )
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="history-toolbar">
        <input
          className="history-search"
          placeholder="Search by income, date..."
          value={filter}
          onChange={e => setFilter(e.target.value)}
        />
        <button className="btn-clear" onClick={clearAll}>Clear All</button>
      </div>

      {/* History cards */}
      <div className="history-list">
        {filtered.map(h => (
          <div key={h.id} className="history-card">
            <div className="hcard-top">
              <div>
                <div className="hcard-income">{fmt(h.income)} / yr</div>
                <div className="hcard-date">{h.date}</div>
              </div>
              <div style={{
                textAlign: 'right',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '0.4rem',
              }}>
                <div style={{ fontSize: '0.82rem', color: 'var(--accent)' }}>
                  New Tax: {fmt(h.new_tax)}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--gold)' }}>
                  Saved: {fmt(h.tax_saved)}
                </div>
                <button
                  onClick={() => deleteOne(h.id)}
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--red, #FF6584)',
                    background: 'rgba(255,101,132,0.1)',
                    border: '1px solid rgba(255,101,132,0.25)',
                    borderRadius: '6px',
                    padding: '0.25rem 0.6rem',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,101,132,0.22)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,101,132,0.1)'}
                >
                  Delete
                </button>
              </div>
            </div>

            {/* Investment pills */}
            <div className="hcard-meta">
              {Object.entries(h.investments || {}).map(([k, v]) => (
                <span key={k} className="hcard-pill">
                  {k}: {fmt(v)}
                </span>
              ))}
            </div>

            {/* Advice preview */}
            {h.advice && (
              <div className="hcard-advice">{h.advice.slice(0, 200)}...</div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

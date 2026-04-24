/**
 * components/InvestmentRow/InvestmentRow.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * A single row in the investment portfolio selector.
 * Extracted from the old Index.jsx monolith into its own reusable component.
 *
 * Props:
 *   name       — e.g. "PPF"
 *   label      — e.g. "Public Provident Fund"
 *   section    — e.g. "80C"
 *   defaultVal — pre-filled amount string
 *   checked    — whether this investment is selected
 *   onChange   — (name, checked, amount) => void
 */

import { useState, useEffect } from 'react'

export default function InvestmentRow({ name, label, section, defaultVal, checked, onChange }) {
  const [amount, setAmount] = useState(defaultVal || '')

  function handleCheck(e) {
    onChange(name, e.target.checked, amount)
  }

  function handleAmount(e) {
    const val = e.target.value
    setAmount(val)
    // Auto-check the row when the user types an amount
    onChange(name, true, val)
  }

  return (
    <div className={`inv-item ${checked ? 'inv-item-active' : ''}`}>
      <label className="inv-check-label">
        <input
          type="checkbox"
          className="inv-check-hidden"
          checked={checked}
          onChange={handleCheck}
        />
        <span className={`inv-check-box ${checked ? 'inv-check-box-on' : ''}`} />
        <div>
          <div className="inv-name">{name}</div>
          <div className="inv-desc">{label} — {section}</div>
        </div>
      </label>
      <input
        type="number"
        className="inv-amount"
        placeholder="Rs 0"
        min="0"
        value={amount}
        onChange={handleAmount}
        onClick={e => e.stopPropagation()}
      />
    </div>
  )
}

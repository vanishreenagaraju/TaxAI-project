/**
 * utils/formatters.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure helper functions extracted from the old inline code so they can be
 * shared across all pages without duplication.
 */

/** Format a number as Indian Rupee string — e.g. 1200000 → "Rs 12,00,000" */
export const fmt = (n) =>
  n !== null && n !== undefined && n !== ''
    ? 'Rs ' + Number(n).toLocaleString('en-IN')
    : '—'

/** Compact format for dashboard charts — e.g. 1200000 → "Rs 12.0L" */
export const fmtCompact = (n) => {
  if (!n && n !== 0) return '—'
  if (n >= 100_000) return 'Rs ' + (n / 100_000).toFixed(1) + 'L'
  if (n >= 1_000)   return 'Rs ' + (n / 1_000).toFixed(0)   + 'K'
  return 'Rs ' + n
}

// ── localStorage keys ─────────────────────────────────────────────────────────
export const HISTORY_KEY = (user) => `taxai_history_${user || 'guest'}`
export const THEME_KEY   = 'taxai_theme'

/** Load session history from localStorage. Returns array (never throws). */
export const getHistory = (user) => {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY(user)) || '[]')
  } catch {
    return []
  }
}

/** Persist session history (capped at 50 entries). */
export const saveHistory = (user, history) => {
  localStorage.setItem(HISTORY_KEY(user), JSON.stringify(history.slice(0, 50)))
}

/**
 * Parse the AI advice string into named sections.
 * Returns an object keyed by section name, e.g.:
 * { 'TAX CALCULATION SUMMARY': '...', 'REGIME COMPARISON ANALYSIS': '...' }
 */
export const parseAdvice = (text = '') => {
  const names = [
    'TAX CALCULATION SUMMARY',
    'REGIME COMPARISON ANALYSIS',
    'INVESTMENT PLAN ADVICE',
    'TAX REDUCTION INVESTMENT SUGGESTIONS',
    'NEXT YEAR TAX PREDICTION',
  ]
  const out = {}
  names.forEach((name, i) => {
    const start = text.indexOf(name)
    if (start === -1) return
    const after = start + name.length
    const next  =
      names.slice(i + 1)
           .map(n => text.indexOf(n, after))
           .find(p => p > -1) || text.length
    out[name] = text.slice(after, next).trim()
  })
  if (!Object.keys(out).length) {
    out['TAX CALCULATION SUMMARY'] = text
  }
  return out
}

/** Quick client-side new-regime tax estimate (for dashboard charts). */
export const calcNewTax = (income) => {
  const taxable = Math.max(0, income - 75_000)
  const slabs   = [
    [300_000, 0], [600_000, 0.05], [900_000, 0.10],
    [1_200_000, 0.15], [1_500_000, 0.20], [Infinity, 0.30],
  ]
  let tax = 0, prev = 0
  for (const [lim, rate] of slabs) {
    if (taxable <= prev) break
    tax += (Math.min(taxable, lim) - prev) * rate
    prev = lim
  }
  return Math.round((tax - Math.min(taxable <= 700_000 ? tax : 0, 25_000)) * 1.04)
}

/** Quick client-side old-regime tax estimate (for dashboard charts). */
export const calcOldTax = (income, ded) => {
  const taxable = Math.max(0, income - ded)
  const slabs   = [
    [250_000, 0], [500_000, 0.05], [1_000_000, 0.20], [Infinity, 0.30],
  ]
  let tax = 0, prev = 0
  for (const [lim, rate] of slabs) {
    if (taxable <= prev) break
    tax += (Math.min(taxable, lim) - prev) * rate
    prev = lim
  }
  return Math.round((tax - Math.min(taxable <= 500_000 ? tax : 0, 12_500)) * 1.04)
}

/**
 * pages/Advisor/Advisor.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Main tax advisor page. Converted from static/react/Index.jsx:
 *   - Removed CDN React globals, ReactDOM.createRoot call at bottom
 *   - window.TAXAI_USER  →  user prop from App.jsx
 *   - fetch('/tax-advice')  →  api.taxAdvice()
 *   - fetch('/send-report') →  api.sendReport() (inside EmailModal)
 *   - Shared components (Navbar, InvestmentRow, ResultCard, ChatBot, HistoryTab, EmailModal)
 *     are imported instead of defined inline
 *   - window.jspdf  →  dynamic import('jspdf') at call time
 *   - useTheme() hook replaces duplicated inline theme logic
 */

import { useState, useEffect, useRef } from 'react'
import Navbar       from '../../components/Navbar/Navbar'
import InvestmentRow from '../../components/InvestmentRow/InvestmentRow'
import ResultCard   from '../../components/ResultCard/ResultCard'
import ChatBot      from '../../components/ChatBot/ChatBot'
import HistoryTab   from '../../components/History/HistoryTab'
import EmailModal   from '../../components/EmailModal/EmailModal'
import { useTheme } from '../../hooks/useTheme'
import { api }      from '../../services/api'
import { fmt, parseAdvice, getHistory, saveHistory } from '../../utils/formatters'

/* Investment portfolio definitions */
const INV_DEFS = [
  { name: 'PPF',              label: 'Public Provident Fund',   section: '80C',   defaultVal: '50000'  },
  { name: 'ELSS',             label: 'Equity Linked Savings',   section: '80C',   defaultVal: '100000' },
  { name: 'NPS',              label: 'National Pension Scheme', section: '80CCD', defaultVal: ''       },
  { name: 'Home Loan',        label: 'Principal Repayment',     section: '80C',   defaultVal: ''       },
  { name: 'Health Insurance', label: 'Premium',                 section: '80D',   defaultVal: '25000'  },
  { name: 'NSC',              label: 'National Savings Cert.',  section: '80C',   defaultVal: ''       },
]

const LOAD_STEPS = ['Retrieving tax knowledge', 'Running ML prediction', 'Generating AI advice']

const TABS = [
  { id: 'advisor', label: 'Tax Advisor' },
  { id: 'chatbot', label: 'AI Assistant' },
  { id: 'history', label: 'History' },
]

export default function Advisor({ user, setUser }) {
  const { darkMode, toggleTheme } = useTheme()

  /* ── Form state ── */
  const [income,      setIncome]      = useState('')
  const [capGain,     setCapGain]     = useState('0')
  const [capLoss,     setCapLoss]     = useState('0')
  const [age,         setAge]         = useState('30')
  const [education,   setEducation]   = useState('13')
  const [hours,       setHours]       = useState('40')
  const [investments, setInvestments] = useState({})

  /* ── UI state ── */
  const [tab,       setTab]       = useState('advisor')
  const [loading,   setLoading]   = useState(false)
  const [loadStep,  setLoadStep]  = useState(0)
  const [result,    setResult]    = useState(null)
  const [histCount, setHistCount] = useState(() => getHistory(user).length)
  const [showEmail, setShowEmail] = useState(false)
  const [copiedAll, setCopiedAll] = useState(false)

  const resultRef = useRef()

  /* Animate loading steps while waiting for API */
  useEffect(() => {
    if (!loading) return
    const t = setInterval(() => setLoadStep(s => Math.min(s + 1, 2)), 1200)
    return () => clearInterval(t)
  }, [loading])

  /* ── Investment checkbox handler ── */
  function handleInv(name, checked, amount) {
    setInvestments(prev => {
      const next = { ...prev }
      if (checked) {
        next[name] = parseFloat(amount) || 0
      } else {
        delete next[name]
      }
      return next
    })
  }

  /* ── Main API call ── */
  async function getAdvice() {
    if (!income || parseFloat(income) <= 0) {
      alert('Please enter a valid annual income.')
      return
    }
    setLoading(true)
    setLoadStep(0)
    setResult(null)

    try {
      const data = await api.taxAdvice({
        income:         parseFloat(income),
        investments,
        age:            parseFloat(age)       || 30,
        education_num:  parseFloat(education) || 13,
        hours_per_week: parseFloat(hours)     || 40,
        capital_gain:   parseFloat(capGain)   || 0,
        capital_loss:   parseFloat(capLoss)   || 0,
      })

      if (data.error) {
        alert('Error: ' + data.error)
        return
      }

      setResult(data)

      /* Save to local history */
      const h = getHistory(user)
      h.unshift({
        id:        Date.now(),
        date:      new Date().toLocaleString('en-IN'),
        income:    parseFloat(income),
        investments,
        new_tax:   data.new_regime_tax?.total_tax || 0,
        old_tax:   data.old_regime_tax?.total_tax || 0,
        tax_saved: data.tax_saved || 0,
        advice:    data.advice || '',
      })
      saveHistory(user, h)
      setHistCount(h.length)

      /* Scroll to results */
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    } catch {
      alert('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  /* ── Reset form ── */
  function resetForm() {
    setIncome('')
    setCapGain('0')
    setCapLoss('0')
    setAge('30')
    setHours('40')
    setInvestments({})
    setResult(null)
  }

  /* ── Copy full response ── */
  function copyFullResponse() {
    const text = resultRef.current?.innerText || ''
    navigator.clipboard.writeText(text).then(() => {
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 2000)
    })
  }

  /* ── Export PDF (dynamic import — no CDN needed) ── */
  async function exportPDF() {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })

    doc.setFillColor(10, 14, 26)
    doc.rect(0, 0, 210, 297, 'F')
    doc.setFontSize(20)
    doc.setTextColor(108, 99, 255)
    doc.text('TaxAI Pro — Tax Advice Report', 20, 22)
    doc.setFontSize(9)
    doc.setTextColor(136, 146, 168)
    doc.text(`User: ${user}  |  Income: Rs ${parseFloat(income).toLocaleString('en-IN')}  |  ${new Date().toLocaleDateString('en-IN')}`, 20, 30)
    doc.setDrawColor(108, 99, 255)
    doc.line(20, 34, 190, 34)

    let y = 42
    const parsed = parseAdvice(result?.advice || '')
    const secList = [
      ['Tax Calculation',     [108, 99, 255]],
      ['Regime Comparison',   [67, 233, 123]],
      ['Investment Plan',     [255, 215, 0]],
      ['Tax Reduction',       [255, 101, 132]],
      ['Next Year Prediction',[56, 189, 248]],
    ]
    const sectionNames = Object.keys(parsed)

    secList.forEach(([title, clr], i) => {
      const content = parsed[sectionNames[i]] || ''
      if (!content) return
      if (y > 260) { doc.addPage(); y = 20; doc.setFillColor(10, 14, 26); doc.rect(0, 0, 210, 297, 'F') }
      doc.setFontSize(11); doc.setTextColor(...clr)
      doc.text(title, 20, y); y += 5
      doc.setFontSize(8); doc.setTextColor(200, 210, 230)
      doc.splitTextToSize(content.slice(0, 900), 168).slice(0, 35).forEach(line => {
        if (y > 275) { doc.addPage(); y = 20; doc.setFillColor(10, 14, 26); doc.rect(0, 0, 210, 297, 'F') }
        doc.text(line, 22, y); y += 4.5
      })
      y += 4
    })
    doc.save(`TaxAI_Report_${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  /* ── Derived values from API result ── */
  const newT      = result?.new_regime_tax || {}
  const oldT      = result?.old_regime_tax || {}
  const nextY     = result?.next_year      || {}
  const mlPred    = result?.ml_prediction  || {}
  const saved     = result?.tax_saved      || 0
  const newBetter = (newT.total_tax || 0) <= (oldT.total_tax || 0)
  const sections  = result ? parseAdvice(result.advice || '') : {}

  /* ── Tabs with history badge ── */
  const tabsWithBadge = TABS.map(t =>
    t.id === 'history' ? { ...t, badge: histCount } : t
  )

  return (
    <div>
      <Navbar
        user={user}
        darkMode={darkMode}
        toggleTheme={toggleTheme}
        setUser={setUser}
      />

      <div className="main-container">
        {/* Page header */}
        <div className="page-header">
          <div className="page-header-left">
            <div className="page-tag-fy">FY 2025-26</div>
            <h1 className="page-title">Tax Optimization Advisor</h1>
            <p className="page-sub">AI-powered tax analysis — Gemini + RAG + ML</p>
          </div>
          <div className="header-stats">
            <div className="hstat">
              <div className="hstat-val">{histCount}</div>
              <div className="hstat-label">Sessions</div>
            </div>
            <div className="hstat">
              <div className="hstat-val">{saved > 0 ? fmt(saved) : '—'}</div>
              <div className="hstat-label">Last Saved</div>
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <div className="tab-nav">
          {tabsWithBadge.map(t => (
            <button
              key={t.id}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
              {t.badge > 0 && <span className="tab-badge">{t.badge}</span>}
            </button>
          ))}
        </div>

        {/* ── ADVISOR TAB ── */}
        {tab === 'advisor' && (
          <div className="advisor-stack">

            {/* ── INPUT FORM ── */}
            <div className="form-panel">

              {/* Income section */}
              <div className="form-section">
                <div className="form-section-header">
                  <div className="section-icon" style={{ background: 'rgba(108,99,255,0.15)' }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="#6C63FF" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                    </svg>
                  </div>
                  <div>
                    <div className="fsec-title">Income Information</div>
                    <div className="fsec-sub">Your financial profile</div>
                  </div>
                </div>
                <div className="form-row-3">
                  <div className="form-group">
                    <label>Annual Income (Rs)</label>
                    <input type="number" placeholder="e.g. 1200000" min="0"
                      value={income} onChange={e => setIncome(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label>Capital Gains (Rs)</label>
                    <input type="number" placeholder="0" min="0"
                      value={capGain} onChange={e => setCapGain(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Capital Loss (Rs)</label>
                    <input type="number" placeholder="0" min="0"
                      value={capLoss} onChange={e => setCapLoss(e.target.value)} />
                  </div>
                </div>
              </div>

              {/* Personal info section */}
              <div className="form-section">
                <div className="form-section-header">
                  <div className="section-icon" style={{ background: 'rgba(67,233,123,0.12)' }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="#43E97B" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                  </div>
                  <div>
                    <div className="fsec-title">Personal Information</div>
                    <div className="fsec-sub">Used for ML bracket prediction</div>
                  </div>
                </div>
                <div className="form-row-3">
                  <div className="form-group">
                    <label>Age</label>
                    <input type="number" placeholder="30" min="18" max="100"
                      value={age} onChange={e => setAge(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Education</label>
                    <select value={education} onChange={e => setEducation(e.target.value)}>
                      <option value="9">High School</option>
                      <option value="13">Bachelors</option>
                      <option value="14">Masters</option>
                      <option value="16">Doctorate</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Hours / Week</label>
                    <input type="number" placeholder="40" min="0" max="100"
                      value={hours} onChange={e => setHours(e.target.value)} />
                  </div>
                </div>
              </div>

              {/* Investment portfolio section */}
              <div className="form-section">
                <div className="form-section-header">
                  <div className="section-icon" style={{ background: 'rgba(255,215,0,0.12)' }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="#FFD700" strokeWidth="2">
                      <path d="M3 3h18v18H3z"/><path d="M3 9h18"/><path d="M9 21V9"/>
                    </svg>
                  </div>
                  <div>
                    <div className="fsec-title">Investment Portfolio</div>
                    <div className="fsec-sub">Select and enter amounts</div>
                  </div>
                </div>
                <div className="investments-grid">
                  {INV_DEFS.map(d => (
                    <InvestmentRow
                      key={d.name}
                      {...d}
                      checked={d.name in investments}
                      onChange={handleInv}
                    />
                  ))}
                </div>
              </div>

              <div className="form-actions">
                <button className="btn-primary" onClick={getAdvice} disabled={loading}>
                  {loading ? 'Analyzing...' : 'Get AI Tax Advice'}
                </button>
                <button className="btn-secondary-btn" onClick={resetForm}>Reset</button>
              </div>
            </div>

            {/* ── RESULTS PANEL ── */}
            <div className="results-panel" ref={resultRef}>

              {/* Empty state */}
              {!loading && !result && (
                <div className="results-empty">
                  <div className="empty-icon">
                    <svg width="52" height="52" viewBox="0 0 24 24" fill="none"
                      stroke="rgba(108,99,255,0.4)" strokeWidth="1.4">
                      <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
                    </svg>
                  </div>
                  <p className="empty-title">Ready to analyze your taxes</p>
                  <p className="empty-sub">Fill in your income and investments, then click "Get AI Tax Advice".</p>
                </div>
              )}

              {/* Loading state */}
              {loading && (
                <div className="results-loading">
                  <div className="loading-spinner" />
                  <p className="loading-text">Analyzing your profile with Gemini AI...</p>
                  <div className="loading-steps">
                    {LOAD_STEPS.map((s, i) => (
                      <div key={i} className={`lstep ${i < loadStep ? 'done' : i === loadStep ? 'active' : ''}`}>
                        {s}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Results */}
              {!loading && result && (
                <div>
                  {/* Quick stats row */}
                  <div className="result-stats">
                    {[
                      { label: 'New Regime Tax', val: fmt(newT.total_tax), sub: `Eff. rate: ${newT.effective_rate}%`, color: 'var(--accent)' },
                      { label: 'Old Regime Tax', val: fmt(oldT.total_tax), sub: `Eff. rate: ${oldT.effective_rate}%`, color: 'var(--red)'    },
                      { label: 'Tax Saved',      val: fmt(saved),          sub: 'via 80C, 80D, NPS',                  color: 'var(--gold)'   },
                      { label: 'Best Regime',    val: newBetter ? 'New' : 'Old', sub: `ML: ${mlPred.bracket || 'N/A'}`, color: 'var(--blue)' },
                    ].map((s, i) => (
                      <div key={i} className="rstat">
                        <div className="rstat-label">{s.label}</div>
                        <div className="rstat-value" style={{ color: s.color }}>{s.val}</div>
                        <div className="rstat-sub">{s.sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* ── Result section cards ── */}
                  <div className="result-sections">

                    {/* Tax Calculation */}
                    <ResultCard
                      color="#6C63FF"
                      title="Tax Calculation"
                      sub="Slab-wise breakdown — FY 2025-26"
                      iconPath='<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 9h6M9 12h6M9 15h4"/>'
                    >
                      <table className="slab-table">
                        <thead>
                          <tr><th>Income Range</th><th>Rate</th><th style={{ textAlign: 'right' }}>Tax</th></tr>
                        </thead>
                        <tbody>
                          {(newT.breakdown || []).map((s, i) => (
                            <tr key={i}>
                              <td>{s.range}</td>
                              <td style={{ color: 'var(--muted)' }}>{s.rate}</td>
                              <td style={{ textAlign: 'right' }}>{fmt(s.tax)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="tax-summary-bar">
                        Std. Deduction: {fmt(newT.standard_deduction)} &nbsp;|&nbsp;
                        Rebate 87A: {fmt(newT.rebate_87a)} &nbsp;|&nbsp;
                        Cess: {fmt(newT.health_education_cess)} &nbsp;|&nbsp;
                        <strong>Total: <span style={{ color: 'var(--accent)' }}>{fmt(newT.total_tax)}</span></strong>
                      </div>
                      {sections['TAX CALCULATION SUMMARY'] && (
                        <div className="advice-text" style={{ marginTop: '0.8rem' }}>
                          {sections['TAX CALCULATION SUMMARY']}
                        </div>
                      )}
                    </ResultCard>

                    {/* Regime Comparison */}
                    <ResultCard
                      color="#43E97B"
                      title="Regime Comparison"
                      sub="New Regime vs Old Regime analysis"
                      iconPath='<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>'
                    >
                      <div className="regime-compare">
                        <div className={`regime-box ${newBetter ? 'recommended' : ''}`}>
                          <div className="regime-label">New Regime</div>
                          <div className="regime-tax" style={{ color: 'var(--accent)' }}>{fmt(newT.total_tax)}</div>
                          <div className="regime-rate">Eff. rate: {newT.effective_rate}%</div>
                          <span className={`regime-badge ${newBetter ? 'green' : 'red'}`}>
                            {newBetter ? 'Recommended' : 'Higher Tax'}
                          </span>
                        </div>
                        <div className={`regime-box ${!newBetter ? 'recommended' : ''}`}>
                          <div className="regime-label">Old Regime</div>
                          <div className="regime-tax" style={{ color: 'var(--red)' }}>{fmt(oldT.total_tax)}</div>
                          <div className="regime-rate">Eff. rate: {oldT.effective_rate}%</div>
                          <span className={`regime-badge ${!newBetter ? 'green' : 'red'}`}>
                            {!newBetter ? 'Recommended' : 'Higher Tax'}
                          </span>
                        </div>
                      </div>
                      {sections['REGIME COMPARISON ANALYSIS'] && (
                        <div className="advice-text" style={{ marginTop: '1rem' }}>
                          {sections['REGIME COMPARISON ANALYSIS']}
                        </div>
                      )}
                    </ResultCard>

                    {/* Investment Plan */}
                    <ResultCard
                      color="#FFD700"
                      title="Investment Plan Advice"
                      sub="AI-generated portfolio recommendations"
                      iconPath='<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>'
                    >
                      <div className="advice-text">
                        {sections['INVESTMENT PLAN ADVICE'] || 'See the full advice for investment recommendations.'}
                      </div>
                    </ResultCard>

                    {/* Tax Reduction */}
                    <ResultCard
                      color="#FF6584"
                      title="Tax Reduction Suggestions"
                      sub="Deduction strategies to minimize tax liability"
                      iconPath='<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
                    >
                      <div className="advice-text">
                        {sections['TAX REDUCTION INVESTMENT SUGGESTIONS'] || ''}
                      </div>
                    </ResultCard>

                    {/* Next Year Prediction */}
                    <ResultCard
                      color="#38BDF8"
                      title="Next Year Tax Prediction"
                      sub="FY 2026-27 forecast and advance planning"
                      iconPath='<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'
                    >
                      <div className="result-stats" style={{ marginBottom: '0.8rem' }}>
                        <div className="rstat">
                          <div className="rstat-label">Projected Income</div>
                          <div className="rstat-value" style={{ color: 'var(--blue)' }}>{fmt(nextY.projected_income)}</div>
                          <div className="rstat-sub">+{nextY.growth_rate || '10%'} growth</div>
                        </div>
                        <div className="rstat">
                          <div className="rstat-label">Projected Tax</div>
                          <div className="rstat-value" style={{ color: 'var(--gold)' }}>{fmt(nextY.projected_tax)}</div>
                          <div className="rstat-sub">new regime estimate</div>
                        </div>
                      </div>
                      <div className="advice-text">{sections['NEXT YEAR TAX PREDICTION'] || ''}</div>
                    </ResultCard>

                  </div>{/* end result-sections */}

                  {/* Action bar */}
                  <div className="pdf-export-bar">
                    <button className="btn-pdf" onClick={exportPDF}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                      Download PDF Report
                    </button>
                    <button className="btn-email" onClick={() => setShowEmail(true)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                        <polyline points="22,6 12,13 2,6"/>
                      </svg>
                      Email Report
                    </button>
                    <button className="btn-copy-all" onClick={copyFullResponse}>
                      {copiedAll ? (
                        <>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                          Copied!
                        </>
                      ) : (
                        <>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="9" y="9" width="13" height="13" rx="2"/>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                          </svg>
                          Copy Response
                        </>
                      )}
                    </button>
                  </div>

                </div>
              )}{/* end result block */}

            </div>{/* end results-panel */}
          </div>
        )}{/* end advisor tab */}

        {/* ── CHATBOT TAB ── */}
        {tab === 'chatbot' && <ChatBot />}

        {/* ── HISTORY TAB ── */}
        {tab === 'history' && <HistoryTab user={user} />}

      </div>{/* end main-container */}

      {/* Email modal */}
      {showEmail && result && (
        <EmailModal
          onClose={() => setShowEmail(false)}
          result={result}
          income={income}
          user={user}
        />
      )}
    </div>
  )
}

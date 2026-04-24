/**
 * pages/Dashboard/Dashboard.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Analytics dashboard. Converted from static/react/Dashboard.jsx:
 *   - Removed CDN React globals, ReactDOM.createRoot call
 *   - window.TAXAI_USER  →  user prop from App.jsx
 *   - window.Chart  →  dynamic import('chart.js/auto') at component mount
 *   - window.jspdf  →  dynamic import('jspdf') at call time
 *   - useTheme() hook replaces duplicated inline theme logic
 *   - Navbar imported as shared component
 *   - getHistory() / calcNewTax() / calcOldTax() imported from utils
 */

import { useState, useEffect, useRef } from 'react'
import Navbar from '../../components/Navbar/Navbar'
import { useTheme } from '../../hooks/useTheme'
import { fmtCompact, getHistory, calcNewTax, calcOldTax } from '../../utils/formatters'

/* Colour palette used in charts */
const COLORS = {
  primary: '#6C63FF',
  accent:  '#43E97B',
  gold:    '#FFD700',
  red:     '#FF6584',
  blue:    '#38BDF8',
  purple:  '#A78BFA',
}

/* ── Stat Card ── */
function StatCard({ color, icon, label, value, sub }) {
  return (
    <div className="stat-card" style={{ '--clr': color }}>
      <div className="stat-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"
          dangerouslySetInnerHTML={{ __html: icon }} />
      </div>
      <div className="stat-info">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        <div className="stat-sub">{sub}</div>
      </div>
    </div>
  )
}

/* ── Chart Card wrapper ── */
function ChartCard({ title, sub, children }) {
  return (
    <div className="chart-card">
      <div className="chart-header">
        <div className="chart-title">{title}</div>
        <div className="chart-sub">{sub}</div>
      </div>
      <div className="chart-wrap">{children}</div>
    </div>
  )
}

/* ── Chart canvas rendered via useRef + Chart.js ── */
function LiveChart({ config, chartTextColor, chartGridColor }) {
  const ref  = useRef(null)
  const inst = useRef(null)

  useEffect(() => {
    if (!ref.current) return

    /* Dynamically import Chart.js to avoid bundling it up-front */
    import('chart.js/auto').then(({ Chart }) => {
      if (inst.current) inst.current.destroy()
      inst.current = new Chart(ref.current, config)
    })

    return () => {
      if (inst.current) {
        inst.current.destroy()
        inst.current = null
      }
    }
  }, [JSON.stringify(config)])   // re-render when data changes

  return <canvas ref={ref} />
}

/* ── Main Dashboard ── */
export default function Dashboard({ user, setUser }) {
  const { darkMode, toggleTheme } = useTheme()
  const sessions = getHistory(user)
  const hasData  = sessions.length > 0

  /* ── Computed statistics ── */
  const avgIncome   = hasData ? Math.round(sessions.reduce((s, e) => s + (e.income || 0), 0) / sessions.length) : 0
  const totalInvArr = sessions.map(e =>
    Object.values(e.investments || {}).reduce((a, b) => a + parseFloat(b || 0), 0)
  )
  const avgInv    = hasData ? Math.round(totalInvArr.reduce((a, b) => a + b, 0) / sessions.length) : 0
  const newTaxes  = sessions.map(e => e.new_tax || calcNewTax(e.income || 0))
  const oldTaxes  = sessions.map(e =>
    e.old_tax || calcOldTax(e.income || 0, Math.min(totalInvArr[sessions.indexOf(e)] + 75_000, 350_000))
  )
  const avgTax    = hasData ? Math.round(newTaxes.reduce((a, b) => a + b, 0) / sessions.length) : 0
  const avgSaved  = hasData ? Math.round(sessions.reduce((s, e) => s + (e.tax_saved || 0), 0) / sessions.length) : 0

  /* ── Chart data ── */
  const labels  = sessions.slice(0, 10).map((_, i) => `S${i + 1}`)
  const incomes = sessions.slice(0, 10).map(e => e.income || 0)
  const taxes   = newTaxes.slice(0, 10)
  const rates   = sessions.slice(0, 10).map((e, i) =>
    e.income > 0 ? +((taxes[i] || 0) / e.income * 100).toFixed(2) : 0
  )

  /* Aggregate investments across all sessions */
  const invAgg = {}
  sessions.forEach(s =>
    Object.entries(s.investments || {}).forEach(([k, v]) => {
      invAgg[k] = (invAgg[k] || 0) + parseFloat(v || 0)
    })
  )

  /* Theme-aware chart colours */
  const chartTextColor = darkMode ? '#8892A8' : '#555e6e'
  const chartGridColor = darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'

  const baseOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: chartTextColor, font: { family: 'DM Sans', size: 11 }, boxWidth: 12 } },
    },
  }
  const axisOpts = {
    x: { ticks: { color: chartTextColor, font: { family: 'DM Sans', size: 10 } }, grid: { color: chartGridColor } },
    y: { ticks: { color: chartTextColor, font: { family: 'DM Sans', size: 10 } }, grid: { color: chartGridColor } },
  }

  const rateColors = rates.map(r =>
    r <= 10 ? 'rgba(67,233,123,.8)' : r <= 20 ? 'rgba(255,179,64,.8)' : 'rgba(255,101,132,.8)'
  )

  /* ── PDF export ── */
  async function exportPDF() {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })

    doc.setFillColor(10, 14, 26); doc.rect(0, 0, 210, 297, 'F')
    doc.setFontSize(18); doc.setTextColor(108, 99, 255)
    doc.text('TaxAI Pro — Dashboard Report', 20, 22)
    doc.setFontSize(9); doc.setTextColor(136, 146, 168)
    doc.text(`${user}  |  ${new Date().toLocaleDateString('en-IN')}`, 20, 30)
    doc.setDrawColor(108, 99, 255); doc.line(20, 34, 190, 34)

    let y = 42
    sessions.slice(0, 15).forEach((s, i) => {
      if (y > 270) { doc.addPage(); y = 20; doc.setFillColor(10, 14, 26); doc.rect(0, 0, 210, 297, 'F') }
      doc.setFontSize(9); doc.setTextColor(240, 244, 255)
      doc.text(`${i + 1}. Income: Rs ${Number(s.income).toLocaleString('en-IN')}`, 22, y)
      doc.setTextColor(136, 146, 168)
      doc.text(`   New Tax: Rs ${Number(s.new_tax || 0).toLocaleString('en-IN')}  |  Saved: Rs ${Number(s.tax_saved || 0).toLocaleString('en-IN')}  |  ${s.date}`, 22, y + 4)
      y += 10
    })
    doc.save(`TaxAI_Dashboard_${new Date().toISOString().slice(0, 10)}.pdf`)
  }

  /* ── Stat card definitions ── */
  const statCards = [
    { color: COLORS.primary, icon: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 9h6M9 12h6M9 15h4"/>',       label: 'Total Sessions',    value: sessions.length,     sub: 'tax advice requests'    },
    { color: COLORS.accent,  icon: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',                                  label: 'Avg Annual Income', value: fmtCompact(avgIncome), sub: 'across all sessions'    },
    { color: COLORS.gold,    icon: '<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>',                            label: 'Avg Investment',    value: fmtCompact(avgInv),   sub: 'total portfolio avg'    },
    { color: COLORS.red,     icon: '<path d="M20 12V22H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/>',               label: 'Avg Est. Tax',      value: fmtCompact(avgTax),   sub: 'new regime FY 2025-26'  },
    { color: COLORS.blue,    icon: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>', label: 'Avg Tax Saved',     value: fmtCompact(avgSaved), sub: 'via investments'         },
  ]

  return (
    <div>
      <Navbar user={user} darkMode={darkMode} toggleTheme={toggleTheme} setUser={setUser} />

      <div className="main-container">
        {/* Header */}
        <div className="page-header">
          <div className="page-header-left">
            <div className="page-tag">Analytics</div>
            <h1 className="page-title">Tax Dashboard</h1>
            <p className="page-sub">Visual overview of your tax profile and sessions</p>
          </div>
          <button className="btn-pdf" onClick={exportPDF}>Export PDF</button>
        </div>

        {/* Stat cards */}
        <div className="dash-stats">
          {statCards.map((s, i) => <StatCard key={i} {...s} />)}
        </div>

        {/* No data state */}
        {!hasData ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--muted)' }}>
            <p style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.5rem' }}>
              No sessions yet
            </p>
            <p>Use the Tax Advisor to generate your first analysis.</p>
            <a href="/app" style={{
              display: 'inline-block', marginTop: '1rem',
              padding: '0.6rem 1.5rem',
              background: 'linear-gradient(135deg,var(--primary),#8B7CF6)',
              color: '#fff', borderRadius: '50px', textDecoration: 'none', fontSize: '0.9rem',
            }}>
              Go to Advisor
            </a>
          </div>
        ) : (
          <>
            {/* Charts row 1 */}
            <div className="charts-row">
              <ChartCard title="Income Allocation" sub="Tax vs Investments vs Take-home">
                <LiveChart config={{
                  type: 'doughnut',
                  data: {
                    labels: ['Take-Home', 'Tax', 'Investments'],
                    datasets: [{
                      data: [Math.max(0, avgIncome - avgTax - avgInv), avgTax, avgInv],
                      backgroundColor: [COLORS.accent, COLORS.red, COLORS.primary],
                      borderWidth: 0, hoverOffset: 8,
                    }],
                  },
                  options: { ...baseOpts, cutout: '65%' },
                }} />
              </ChartCard>

              <ChartCard title="Income vs Tax Per Session" sub="Comparison across sessions">
                <LiveChart config={{
                  type: 'bar',
                  data: {
                    labels,
                    datasets: [
                      { label: 'Income', data: incomes, backgroundColor: 'rgba(108,99,255,.7)', borderRadius: 6 },
                      { label: 'Tax',    data: taxes,   backgroundColor: 'rgba(255,101,132,.7)', borderRadius: 6 },
                    ],
                  },
                  options: { ...baseOpts, scales: axisOpts },
                }} />
              </ChartCard>
            </div>

            {/* Charts row 2 */}
            <div className="charts-row">
              <ChartCard title="Investment Portfolio Mix" sub="Distribution across instruments">
                <LiveChart config={{
                  type: 'pie',
                  data: {
                    labels: Object.keys(invAgg).length ? Object.keys(invAgg) : ['No Investments'],
                    datasets: [{
                      data: Object.values(invAgg).length ? Object.values(invAgg) : [1],
                      backgroundColor: [COLORS.primary, COLORS.accent, COLORS.gold, COLORS.red, COLORS.blue, COLORS.purple],
                      borderWidth: 0, hoverOffset: 8,
                    }],
                  },
                  options: { ...baseOpts },
                }} />
              </ChartCard>

              <ChartCard title="Income and Investment Trend" sub="Changes across sessions">
                <LiveChart config={{
                  type: 'line',
                  data: {
                    labels,
                    datasets: [
                      {
                        label: 'Income', data: incomes,
                        borderColor: COLORS.primary, backgroundColor: 'rgba(108,99,255,.1)',
                        fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: COLORS.primary,
                      },
                      {
                        label: 'Investment', data: totalInvArr.slice(0, 10),
                        borderColor: COLORS.accent, backgroundColor: 'rgba(67,233,123,.08)',
                        fill: true, tension: 0.4, pointRadius: 4, pointBackgroundColor: COLORS.accent,
                      },
                    ],
                  },
                  options: { ...baseOpts, scales: axisOpts },
                }} />
              </ChartCard>
            </div>

            {/* Charts row 3 */}
            <div className="charts-row">
              <ChartCard title="Effective Tax Rate Per Session" sub="Green ≤10%, Amber ≤20%, Red >20%">
                <LiveChart config={{
                  type: 'bar',
                  data: {
                    labels,
                    datasets: [{ label: 'Tax Rate (%)', data: rates, backgroundColor: rateColors, borderRadius: 6 }],
                  },
                  options: {
                    ...baseOpts,
                    scales: {
                      x: axisOpts.x,
                      y: { ...axisOpts.y, ticks: { ...axisOpts.y.ticks, callback: v => v + '%' } },
                    },
                  },
                }} />
              </ChartCard>

              <ChartCard title="New vs Old Regime Comparison" sub="Which regime was better each session">
                <LiveChart config={{
                  type: 'bar',
                  data: {
                    labels,
                    datasets: [
                      { label: 'New Regime', data: taxes,             backgroundColor: 'rgba(108,99,255,.75)', borderRadius: 6 },
                      { label: 'Old Regime', data: oldTaxes.slice(0, 10), backgroundColor: 'rgba(255,215,0,.65)',   borderRadius: 6 },
                    ],
                  },
                  options: { ...baseOpts, scales: axisOpts },
                }} />
              </ChartCard>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

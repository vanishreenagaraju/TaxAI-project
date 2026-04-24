import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../../hooks/useTheme'

function LandingNavbar() {
  const { darkMode, toggleTheme } = useTheme()
  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        <div className="nav-logo">T</div>
        <span className="nav-title">TaxAI Pro</span>
      </Link>
      <div className="navbar-links">
        <a href="#features" className="nav-link-plain">Features</a>
        <a href="#how"      className="nav-link-plain">How it Works</a>
        <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
          {darkMode ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5"/>
              <line x1="12" y1="1"  x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
              <line x1="4.22" y1="4.22"  x2="5.64"  y2="5.64"/>
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
              <line x1="1"  y1="12" x2="3"  y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
              <line x1="4.22"  y1="19.78" x2="5.64"  y2="18.36"/>
              <line x1="18.36" y1="5.64"  x2="19.78" y2="4.22"/>
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
          <span>{darkMode ? 'Light' : 'Dark'}</span>
        </button>
        <Link to="/login"  className="btn-nav-outline">Log In</Link>
        <Link to="/signup" className="btn-nav-primary">Get Started Free</Link>
      </div>
    </nav>
  )
}

function FeatureCard({ icon, title, desc, color }) {
  return (
    <div className="feature-card">
      <div className="feature-icon" style={{ background: `${color}18` }}>
        <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2"
          dangerouslySetInnerHTML={{ __html: icon }} />
      </div>
      <div className="feature-title">{title}</div>
      <div className="feature-desc">{desc}</div>
    </div>
  )
}

function StepCard({ num, title, desc }) {
  return (
    <div className="step-card">
      <div className="step-num">{num}</div>
      <div className="step-title">{title}</div>
      <div className="step-desc">{desc}</div>
    </div>
  )
}

function StatItem({ value, label }) {
  return (
    <div className="stat-item">
      <div className="stat-num">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

export default function Landing() {
  const [visible, setVisible] = useState(false)
  useEffect(() => { setTimeout(() => setVisible(true), 50) }, [])

  const features = [
    { color: '#6C63FF', title: 'Tax Calculation Engine',    desc: 'Instant slab-wise computation under New and Old regimes for FY 2025-26.',          icon: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 9h6M9 12h6M9 15h4"/>' },
    { color: '#43E97B', title: 'Regime Comparison',         desc: 'Side-by-side analysis with a clear AI-backed recommendation on which saves more.',  icon: '<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>' },
    { color: '#FFD700', title: 'Investment Plan Advice',     desc: 'Personalised portfolio recommendations across PPF, ELSS, NPS and more.',            icon: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>' },
    { color: '#FF6584', title: 'Tax Reduction Suggestions',  desc: 'Actionable 80C, 80D and 80CCD strategies with exact rupee amounts.',               icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
    { color: '#A78BFA', title: 'RAG Knowledge Base',         desc: 'FAISS semantic search retrieves the most relevant tax rules for every response.',   icon: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>' },
    { color: '#FF6584', title: 'AI Tax Chatbot',             desc: 'Ask any tax question in plain English — answered instantly by Gemini AI.',         icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
  ]

  const steps = [
    { num: '1', title: 'Enter Your Profile',    desc: 'Input income, age, investments and capital gains.' },
    { num: '2', title: 'ML Bracket Prediction', desc: 'Random Forest model predicts your income bracket.' },
    { num: '3', title: 'RAG + Gemini Analysis', desc: 'FAISS retrieves tax rules; Gemini synthesises your report.' },
    { num: '4', title: 'Act on Insights',       desc: 'Get full report with calculations and investment suggestions.' },
  ]

  const compareRows = [
    ['Standard Deduction',     'Rs 75,000',          'Rs 50,000'],
    ['Section 80C Deductions', 'Not Available',       'Up to Rs 1.5 Lakh'],
    ['HRA Exemption',          'Not Available',       'Available'],
    ['Home Loan Interest',     'Not Available',       'Up to Rs 2 Lakh'],
    ['Section 80D Health',     'Not Available',       'Up to Rs 50,000'],
    ['NPS 80CCD(1B)',          'Not Available',       'Rs 50,000 extra'],
    ['Best For',               'Income below Rs 15L', 'Income above Rs 15L with deductions'],
  ]

  return (
    <div style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.4s' }}>
      <LandingNavbar />

      {/* HERO */}
      <section className="hero">
        <div className="hero-bg" /><div className="hero-grid" />
        <div className="hero-content">
          <div className="hero-badge"><span className="badge-dot" />One Click. Full Tax Clarity.</div>
          <h1 className="hero-h1">
            Calculate Smarter.<br />
            <span className="hero-gradient">Invest Better. Save Bigger.</span>
          </h1>
          <p className="hero-para">
            TaxAI Pro uses Google Gemini AI, machine learning and RAG-powered knowledge retrieval
            to give you personalised, accurate tax advice under FY 2025-26 Indian tax laws.
          </p>
          <div className="hero-cta">
            <Link to="/signup" className="btn-primary-hero">Start Saving Now</Link>
            <Link to="/login"  className="btn-secondary-hero">Already have an account? Sign In</Link>
          </div>
        </div>
      </section>

      {/* STATS */}
      <div className="stats-row">
        <StatItem value="Rs 2.4L+" label="Average Tax Saved Per Year" />
        <StatItem value="50K+"     label="Tax Analyses Completed" />
        <StatItem value="99.2%"    label="Accuracy Rate" />
        <StatItem value="60s"      label="Average Time to Advice" />
      </div>

      {/* FEATURES */}
      <section id="features" className="section">
        <div className="section-label">What We Offer</div>
        <h2 className="section-title">Everything You Need for Smart Tax Planning</h2>
        <p className="section-sub">From AI-powered advice to next-year predictions, TaxAI Pro covers every aspect of your tax journey.</p>
        <div className="features-grid">
          {features.map((f, i) => <FeatureCard key={i} {...f} />)}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="how-section">
        <div className="section-label" style={{ textAlign: 'center' }}>How It Works</div>
        <h2 className="section-title" style={{ textAlign: 'center', maxWidth: '100%' }}>From Input to Insight in 4 Steps</h2>
        <div className="steps-grid">
          {steps.map((s, i) => <StepCard key={i} {...s} />)}
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section className="compare-section">
        <div className="section-label">Comparison</div>
        <h2 className="section-title">New Regime vs Old Regime</h2>
        <br />
        <table className="compare-table">
          <thead>
            <tr><th>Feature</th><th>New Regime (Default)</th><th>Old Regime</th></tr>
          </thead>
          <tbody>
            {compareRows.map(([feat, n, o], i) => (
              <tr key={i}>
                <td>{feat}</td>
                <td><span className={n.startsWith('Not') ? 'pill-no' : 'pill-yes'}>{n}</span></td>
                <td><span className={o.startsWith('Not') ? 'pill-no' : 'pill-yes'}>{o}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-glow" />
        <h2 className="section-title" style={{ textAlign: 'center', maxWidth: '100%' }}>Ready to Optimize Your Taxes?</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '2rem' }}>Join thousands of Indian taxpayers who save more with AI-powered advice.</p>
        <Link to="/signup" className="btn-primary-hero">Get Started — It is Free</Link>
      </section>

      {/* FOOTER */}
      <footer className="site-footer">
        <p>2025 TaxAI Pro. Built for Indian Taxpayers, Powered by Gemini AI.</p>
        <div className="foot-links">
          <Link to="/login">Login</Link>
          <Link to="/signup">Sign Up</Link>
        </div>
      </footer>
    </div>
  )
}

/**
 * components/ResultCard/ResultCard.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * A styled card that wraps a section of the AI tax advice result.
 * Includes a "Copy" button that copies the card's text to clipboard.
 *
 * Props:
 *   color    — stroke colour for the icon SVG
 *   iconPath — raw SVG path string (injected via dangerouslySetInnerHTML)
 *   title    — card heading
 *   sub      — card subheading
 *   children — card body content
 */

import { useState, useRef } from 'react'

export default function ResultCard({ color, iconPath, title, sub, children }) {
  const [copied, setCopied] = useState(false)
  const bodyRef = useRef()

  function copyContent() {
    const text = bodyRef.current?.innerText || ''
    navigator.clipboard.writeText(`${title}\n${text}`).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="result-section-card">
      <div className="rsc-header">
        {/* Icon */}
        <div className="rsc-icon">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth="2"
            dangerouslySetInnerHTML={{ __html: iconPath }}
          />
        </div>

        {/* Title + sub */}
        <div style={{ flex: 1 }}>
          <div className="rsc-title">{title}</div>
          <div className="rsc-sub">{sub}</div>
        </div>

        {/* Copy button */}
        <button className="copy-btn" onClick={copyContent} title="Copy section">
          {copied ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#43E97B" strokeWidth="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
          )}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      <div className="rsc-body" ref={bodyRef}>
        {children}
      </div>
    </div>
  )
}

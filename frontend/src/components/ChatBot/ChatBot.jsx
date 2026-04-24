/**
 * components/ChatBot/ChatBot.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * The AI Tax Assistant chatbot tab.
 * Extracted from Index.jsx ChatbotTab into a standalone component.
 * Uses api.chat() instead of raw fetch('/chat').
 */

import { useState, useEffect, useRef } from 'react'
import { api } from '../../services/api'

const SUGGESTIONS = [
  'Which regime should I choose for Rs 12L income?',
  'How much can I save under Section 80C?',
  'When is the ITR filing deadline?',
  'What is the rebate under Section 87A?',
  'How does NPS save additional tax?',
]

const INITIAL_MESSAGE = {
  role: 'assistant',
  text: 'Hello! I am your TaxAI Assistant. Ask me anything about Indian taxes — deductions, regimes, deadlines, investments, or how to save more tax. 💡',
}

export default function ChatBot() {
  const [messages, setMessages] = useState([INITIAL_MESSAGE])
  const [input, setInput]       = useState('')
  const [loading, setLoading]   = useState(false)
  const bottomRef = useRef()

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage() {
    const q = input.trim()
    if (!q) return

    setMessages(m => [...m, { role: 'user', text: q }])
    setInput('')
    setLoading(true)

    try {
      const data = await api.chat(q)
      setMessages(m => [
        ...m,
        { role: 'assistant', text: data.reply || 'Sorry, I could not process that.' },
      ])
    } catch {
      setMessages(m => [
        ...m,
        { role: 'assistant', text: 'Network error. Please try again.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="chatbot-tab">
      {/* Message list */}
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`chat-bubble chat-${m.role}`}>
            {m.role === 'assistant' && (
              <div className="chat-avatar">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6C63FF" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4l3 3"/>
                </svg>
              </div>
            )}
            <div className="chat-text">{m.text}</div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="chat-bubble chat-assistant">
            <div className="chat-avatar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6C63FF" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 8v4l3 3"/>
              </svg>
            </div>
            <div className="chat-text chat-typing">
              <span/><span/><span/>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick-reply suggestions (shown on fresh chat only) */}
      {messages.length <= 2 && (
        <div className="chat-suggestions">
          {SUGGESTIONS.map((s, i) => (
            <button key={i} className="chat-suggest-btn" onClick={() => setInput(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <div className="chat-input-bar">
        <input
          className="chat-input"
          placeholder="Ask about tax deductions, regimes, deadlines..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          className="chat-send-btn"
          onClick={sendMessage}
          disabled={loading || !input.trim()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

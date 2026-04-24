/**
 * hooks/useTheme.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Custom hook that manages dark/light mode.
 * Extracted from the old inline theme logic duplicated across every page.
 *
 * Usage:
 *   const { darkMode, toggleTheme } = useTheme()
 */

import { useState, useEffect } from 'react'
import { THEME_KEY } from '../utils/formatters'

export function useTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark'
  const [darkMode, setDarkMode] = useState(saved === 'dark')

  // Apply theme attribute to <html> whenever darkMode changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  const toggleTheme = () => {
    const next = !darkMode
    setDarkMode(next)
    localStorage.setItem(THEME_KEY, next ? 'dark' : 'light')
  }

  return { darkMode, toggleTheme }
}

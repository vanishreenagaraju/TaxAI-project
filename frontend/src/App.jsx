import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { api } from './services/api'
import Landing from './pages/Landing/Landing'
import Login from './pages/Login/Login'
import Signup from './pages/Signup/Signup'
import Advisor from './pages/Advisor/Advisor'
import Dashboard from './pages/Dashboard/Dashboard'

/**
 * PrivateRoute — redirects to /login if the user is not authenticated.
 * user=undefined means we're still loading (show nothing).
 * user=null means not logged in (redirect).
 * user=string means logged in (render children).
 */
function PrivateRoute({ user, children }) {
  if (user === undefined) return null  // still loading session
  if (user === null) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  // undefined = loading, null = not logged in, string = email of logged-in user
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    // Check existing Flask session on app load
    api.me()
      .then(data => setUser(data.user || null))
      .catch(() => setUser(null))
  }, [])

  // Show nothing while we check the session (prevents flash of login page)
  if (user === undefined) return null

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route
          path="/"
          element={user ? <Navigate to="/app" replace /> : <Landing />}
        />
        <Route path="/login"  element={<Login setUser={setUser} />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected routes */}
        <Route
          path="/app"
          element={
            <PrivateRoute user={user}>
              <Advisor user={user} setUser={setUser} />
            </PrivateRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <PrivateRoute user={user}>
              <Dashboard user={user} setUser={setUser} />
            </PrivateRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

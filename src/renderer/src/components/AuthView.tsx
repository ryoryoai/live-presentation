import { useState, useEffect } from 'react'

interface UserInfo {
  email: string
  displayName: string
  avatarUrl: string | null
}

type SessionLike = {
  user: {
    email?: string
    user_metadata?: {
      full_name?: string
      avatar_url?: string
    }
  }
}

function isSessionLike(value: unknown): value is SessionLike {
  if (!value || typeof value !== 'object') return false
  if (!('user' in value)) return false
  const user = (value as { user?: unknown }).user
  return !!user && typeof user === 'object'
}

export default function AuthView(): JSX.Element {
  const [user, setUser] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Check for existing session on mount
    checkSession()
  }, [])

  const checkSession = async (): Promise<void> => {
    try {
      const session = await window.api.getSession()
      if (isSessionLike(session)) {
        setUser({
          email: session.user.email || '',
          displayName: session.user.user_metadata?.full_name || session.user.email || '',
          avatarUrl: session.user.user_metadata?.avatar_url || null
        })
      }
    } catch {
      // No session
    }
  }

  const handleLogin = async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const session = await window.api.login()
      if (isSessionLike(session)) {
        setUser({
          email: session.user.email || '',
          displayName: session.user.user_metadata?.full_name || session.user.email || '',
          avatarUrl: session.user.user_metadata?.avatar_url || null
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async (): Promise<void> => {
    await window.api.logout()
    setUser(null)
  }

  if (user) {
    return (
      <div className="auth-card">
        <div className="auth-user">
          {user.avatarUrl && <img src={user.avatarUrl} className="auth-avatar" alt="" />}
          <div>
            <div className="auth-name">{user.displayName}</div>
            <div className="auth-email">{user.email}</div>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
      </div>
    )
  }

  return (
    <div className="auth-card">
      <h3>Sign in to sync across devices</h3>
      <p className="auth-description">
        Sign in with your Google account to share songs and services with your church.
      </p>
      {error && <p className="auth-error">{error}</p>}
      <button className="btn btn-primary" onClick={handleLogin} disabled={loading}>
        {loading ? 'Opening browser...' : 'Sign in with Google'}
      </button>
    </div>
  )
}

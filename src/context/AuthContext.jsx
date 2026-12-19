import { createContext, useContext, useState } from 'react'
import { MOCK_USER } from '../data/mockData'
import { authService } from '../services'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('locora_user')
      return saved ? JSON.parse(saved) : MOCK_USER
    } catch {
      return MOCK_USER
    }
  })
  const [isAuthenticated, setIsAuthenticated] = useState(true)

  const persistUser = (nextUser, token = null) => {
    setUser(nextUser)
    setIsAuthenticated(Boolean(nextUser))
    if (nextUser) {
      localStorage.setItem('locora_user', JSON.stringify(nextUser))
    } else {
      localStorage.removeItem('locora_user')
    }
    if (token) localStorage.setItem('locora_token', token)
  }

  const login = async ({ email, password }) => {
    try {
      const data = await authService.login({ email, password })
      if (data?.user) {
        persistUser(data.user, data.token)
        return { ok: true, mode: 'api' }
      }
    } catch {
      // Fallback demo login when Laravel backend isn't running
    }
    const role = email?.toLowerCase().includes('admin') ? 'admin' : 'user'
    persistUser({
      ...MOCK_USER,
      email: email || MOCK_USER.email,
      name: role === 'admin' ? 'LOCORA Admin' : MOCK_USER.name,
      role,
      badge: role === 'admin' ? 'Platform Administrator' : MOCK_USER.badge,
    })
    return { ok: true, mode: 'demo' }
  }

  const register = async ({ name, email, password }) => {
    try {
      const data = await authService.register({ name, email, password })
      if (data?.user) {
        persistUser(data.user, data.token)
        return { ok: true, mode: 'api' }
      }
    } catch {
      // Fallback demo registration when Laravel backend isn't running
    }
    persistUser({
      ...MOCK_USER,
      name: name || 'New Explorer',
      email: email || 'explorer@hiddenkerala.in',
      username: (name || 'explorer').toLowerCase().replace(/\s+/g, '_'),
      role: 'user',
      badge: 'Community Explorer',
      stats: { totalPlaces: 0, totalReviews: 0, savedPlaces: 0, contributionScore: 50 },
    })
    return { ok: true, mode: 'demo' }
  }

  const switchRole = (role) => {
    persistUser({
      ...MOCK_USER,
      name: role === 'admin' ? 'LOCORA Admin' : MOCK_USER.name,
      role,
      badge: role === 'admin' ? 'Platform Administrator' : MOCK_USER.badge,
    })
  }

  const logout = async () => {
    try {
      await authService.logout()
    } catch {
      // Ignore if backend is offline
    }
    localStorage.removeItem('locora_token')
    persistUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, register, logout, switchRole }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}

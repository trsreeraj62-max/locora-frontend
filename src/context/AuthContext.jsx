import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authService, profileService } from '../services'
import { clearStoredAuthSession, isStoredSessionExpired } from '../services/api'

const AuthContext = createContext(null)
const SESSION_DURATION_MS = 72 * 60 * 60 * 1000 // 3 days (72 hours)

/**
 * Normalizes backend UserResource role object into a clean slug & label.
 * Supported roles: 'visitor' | 'contributor' | 'admin' (NO moderator role).
 */
function normalizeUser(raw) {
  if (!raw || typeof raw !== 'object') return null
  const roleSlug =
    typeof raw.role === 'object' ? raw.role?.slug : String(raw.role || 'visitor')
  const safeRole = ['visitor', 'contributor', 'admin'].includes(roleSlug)
    ? roleSlug
    : 'visitor'
  const roleLabel =
    safeRole === 'admin'
      ? 'Administrator'
      : safeRole === 'contributor'
        ? 'Local Contributor'
        : 'Visitor'
  const initials = (raw.name || 'LC')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  return {
    ...raw,
    role: safeRole,
    roleLabel,
    badge: raw.badge || roleLabel,
    avatarInitials: raw.avatarInitials || initials || 'LC',
  }
}

function readInitialUser() {
  try {
    const token = localStorage.getItem('locora_token')
    if (!token) return null
    if (isStoredSessionExpired()) {
      clearStoredAuthSession()
      sessionStorage.setItem('locora_session_expired', '1')
      return null
    }
    const saved = localStorage.getItem('locora_user')
    return saved ? normalizeUser(JSON.parse(saved)) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readInitialUser)
  const [expiresAt, setExpiresAt] = useState(() => {
    try {
      return localStorage.getItem('locora_token') ? localStorage.getItem('locora_expires_at') : null
    } catch {
      return null
    }
  })
  const [sessionExpired, setSessionExpired] = useState(() => {
    try {
      return sessionStorage.getItem('locora_session_expired') === '1'
    } catch {
      return false
    }
  })
  const [loadingAuth, setLoadingAuth] = useState(() => {
    try {
      return Boolean(localStorage.getItem('locora_token')) && !isStoredSessionExpired()
    } catch {
      return false
    }
  })

  const isAuthenticated = Boolean(user)
  const isAdmin = user?.role === 'admin'
  const isContributor = user?.role === 'contributor' || user?.role === 'admin'

  const persistUser = useCallback((nextUser, token = null, nextExpiresAt = null) => {
    const normalized = nextUser ? normalizeUser(nextUser) : null
    setUser(normalized)
    if (normalized) {
      localStorage.setItem('locora_user', JSON.stringify(normalized))
    } else {
      localStorage.removeItem('locora_user')
    }
    if (token) {
      localStorage.setItem('locora_token', token)
      // Store backend-issued expiry ONLY when a fresh login/register creates a token.
      const resolvedExpiry =
        nextExpiresAt || new Date(Date.now() + SESSION_DURATION_MS).toISOString()
      localStorage.setItem('locora_expires_at', resolvedExpiry)
      setExpiresAt(resolvedExpiry)
      setSessionExpired(false)
      try {
        sessionStorage.removeItem('locora_session_expired')
      } catch {
        // ignore storage errors
      }
    } else if (!normalized) {
      localStorage.removeItem('locora_expires_at')
      setExpiresAt(null)
    }
  }, [])

  const expireNow = useCallback(() => {
    clearStoredAuthSession()
    try {
      sessionStorage.setItem('locora_session_expired', '1')
    } catch {
      // ignore storage errors
    }
    setUser(null)
    setExpiresAt(null)
    setSessionExpired(true)
  }, [])

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false)
    try {
      sessionStorage.removeItem('locora_session_expired')
    } catch {
      // ignore storage errors
    }
  }, [])

  // Listen for backend-rejected expired tokens from Axios interceptor
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      setExpiresAt(null)
      setSessionExpired(true)
      setLoadingAuth(false)
    }
    window.addEventListener('locora:session-expired', onExpired)
    return () => window.removeEventListener('locora:session-expired', onExpired)
  }, [])

  // Enforce exact 72-hour timeout locally even if tab stays open or wakes from sleep
  useEffect(() => {
    if (!user || !expiresAt) return
    const checkExpiry = () => {
      const ms = new Date(expiresAt).getTime()
      if (Number.isFinite(ms) && Date.now() >= ms) {
        expireNow()
      }
    }
    const msLeft = new Date(expiresAt).getTime() - Date.now()
    if (!Number.isFinite(msLeft) || msLeft <= 0) {
      const id = setTimeout(expireNow, 0)
      return () => clearTimeout(id)
    }
    // Cap setTimeout to 24h chunks to avoid 32-bit overflow (2^31 - 1 ms ~ 24.8 days)
    const timer = setTimeout(checkExpiry, Math.min(msLeft, 24 * 60 * 60 * 1000))
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkExpiry()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', checkExpiry)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', checkExpiry)
    }
  }, [user, expiresAt, expireNow])

  // Re-validate saved token with backend so frontend never trusts stale localStorage roles or expired tokens.
  useEffect(() => {
    const token = localStorage.getItem('locora_token')
    if (!token) return
    if (isStoredSessionExpired()) {
      const id = setTimeout(() => {
        expireNow()
        setLoadingAuth(false)
      }, 0)
      return () => clearTimeout(id)
    }

    let active = true
    authService
      .me()
      .then((res) => {
        if (!active) return
        const apiUser = res?.data || res?.user || res
        const serverExpiry = res?.meta?.expires_at || null
        if (apiUser?.email) {
          persistUser(apiUser)
          // Synchronize expiry with backend without ever extending past backend's issued value
          if (serverExpiry) {
            const currentStored = localStorage.getItem('locora_expires_at')
            const serverMs = new Date(serverExpiry).getTime()
            const currentMs = currentStored ? new Date(currentStored).getTime() : Infinity
            if (Number.isFinite(serverMs) && serverMs <= currentMs) {
              localStorage.setItem('locora_expires_at', serverExpiry)
              setExpiresAt(serverExpiry)
            }
          }
        }
      })
      .catch((err) => {
        if (!active) return
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          if (err?.response?.status === 401) {
            expireNow()
          } else {
            clearStoredAuthSession()
            persistUser(null)
          }
        }
      })
      .finally(() => {
        if (active) setLoadingAuth(false)
      })

    return () => {
      active = false
    }
  }, [persistUser, expireNow])

  const login = async ({ email, password }) => {
    const res = await authService.login({ email, password })
    const payload = res?.data || res
    if (payload?.user && payload?.token) {
      persistUser(payload.user, payload.token, payload.expires_at || null)
      return { ok: true, user: normalizeUser(payload.user) }
    }
    return { ok: false, message: res?.message || 'Unable to sign in.' }
  }

  const register = async ({
    name,
    email,
    password,
    password_confirmation,
    role,
    declaration_accepted,
    declaration_version,
    district,
    phone,
  }) => {
    // Public registration allows ONLY 'visitor' or 'contributor' (backend also enforces this strictly).
    const safeRole = role === 'contributor' ? 'contributor' : 'visitor'
    const res = await authService.register({
      name,
      email,
      password,
      password_confirmation: password_confirmation ?? password,
      role: safeRole,
      declaration_accepted: Boolean(declaration_accepted),
      declaration_version: declaration_version || undefined,
      district: district || undefined,
      phone: phone || undefined,
    })
    const payload = res?.data || res
    if (payload?.user && payload?.token) {
      persistUser(payload.user, payload.token, payload.expires_at || null)
      return { ok: true, user: normalizeUser(payload.user) }
    }
    return { ok: false, message: res?.message || 'Unable to register.' }
  }

  const updateUserDistrict = async (district) => {
    if (!user) return { ok: false }
    const res = await profileService.update({ district: district || null })
    const updated = res?.data || res
    if (updated?.email) {
      persistUser(updated)
      return { ok: true, user: normalizeUser(updated) }
    }
    return { ok: false }
  }

  const logout = async () => {
    try {
      if (localStorage.getItem('locora_token')) {
        await authService.logout()
      }
    } catch {
      // Proceed clearing client session even if token already expired
    }
    clearStoredAuthSession()
    persistUser(null)
    clearSessionExpired()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        expiresAt,
        sessionExpired,
        clearSessionExpired,
        loadingAuth,
        isAuthenticated,
        isAdmin,
        isContributor,
        login,
        register,
        logout,
        updateUserDistrict,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}

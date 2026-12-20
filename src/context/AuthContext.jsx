import { createContext, useContext, useEffect, useState } from 'react'
import { authService, profileService } from '../services'

const AuthContext = createContext(null)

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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('locora_user')
      return saved ? normalizeUser(JSON.parse(saved)) : null
    } catch {
      return null
    }
  })
  const [loadingAuth, setLoadingAuth] = useState(Boolean(localStorage.getItem('locora_token')))

  const isAuthenticated = Boolean(user)
  const isAdmin = user?.role === 'admin'
  const isContributor = user?.role === 'contributor' || user?.role === 'admin'

  const persistUser = (nextUser, token = null) => {
    const normalized = nextUser ? normalizeUser(nextUser) : null
    setUser(normalized)
    if (normalized) {
      localStorage.setItem('locora_user', JSON.stringify(normalized))
    } else {
      localStorage.removeItem('locora_user')
    }
    if (token) {
      localStorage.setItem('locora_token', token)
    }
  }

  // Re-validate saved token with backend so frontend never trusts stale localStorage roles.
  useEffect(() => {
    const token = localStorage.getItem('locora_token')
    if (!token) return
    let active = true
    authService
      .me()
      .then((res) => {
        if (!active) return
        const apiUser = res?.data || res?.user || res
        if (apiUser?.email) {
          persistUser(apiUser)
        }
      })
      .catch((err) => {
        if (!active) return
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          localStorage.removeItem('locora_token')
          persistUser(null)
        }
      })
      .finally(() => {
        if (active) setLoadingAuth(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = async ({ email, password }) => {
    const res = await authService.login({ email, password })
    const payload = res?.data || res
    if (payload?.user && payload?.token) {
      persistUser(payload.user, payload.token)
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
      persistUser(payload.user, payload.token)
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
    localStorage.removeItem('locora_token')
    persistUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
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

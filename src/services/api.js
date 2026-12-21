import axios from 'axios'

/**
 * Centralised Axios instance for communicating with the Laravel backend.
 * Base URL comes from .env (VITE_API_URL=http://127.0.0.1:8000/api).
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 25000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.'

export function clearStoredAuthSession() {
  try {
    localStorage.removeItem('locora_token')
    localStorage.removeItem('locora_user')
    localStorage.removeItem('locora_expires_at')
  } catch {
    // ignore storage errors
  }
}

export function isStoredSessionExpired() {
  try {
    const token = localStorage.getItem('locora_token')
    if (!token) return false
    const expiresAt = localStorage.getItem('locora_expires_at')
    if (!expiresAt) return false
    const ms = new Date(expiresAt).getTime()
    return Number.isFinite(ms) && Date.now() >= ms
  } catch {
    return false
  }
}

function notifySessionExpired() {
  clearStoredAuthSession()
  try {
    sessionStorage.setItem('locora_session_expired', '1')
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('locora:session-expired'))
  }
}

// Attach saved Sanctum / Bearer token automatically when valid & unexpired
api.interceptors.request.use((config) => {
  const url = String(config?.url || '')
  const isLoginOrRegister = url.includes('/auth/login') || url.includes('/auth/register')
  if (!isLoginOrRegister && isStoredSessionExpired()) {
    notifySessionExpired()
    const err = new Error(SESSION_EXPIRED_MESSAGE)
    err.code = 'SESSION_EXPIRED'
    err.response = {
      status: 401,
      data: { success: false, code: 'session_expired', message: SESSION_EXPIRED_MESSAGE },
    }
    return Promise.reject(err)
  }

  const token = localStorage.getItem('locora_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Retry transient single-threaded dev server hiccups once on safe GET requests;
// handle backend-enforced 72-hour session expiry cleanly.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config
    const url = String(config?.url || '')
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register')
    const status = error?.response?.status
    const code = error?.response?.data?.code

    if (
      !isAuthAttempt &&
      status === 401 &&
      (code === 'session_expired' || Boolean(localStorage.getItem('locora_token')))
    ) {
      notifySessionExpired()
    }

    const isGet = (config?.method || '').toLowerCase() === 'get'
    const isTransient =
      error?.message === 'Network Error' || error?.code === 'ECONNABORTED'
    const notCanceled = error?.name !== 'CanceledError' && error?.code !== 'ERR_CANCELED'

    if (config && isGet && isTransient && notCanceled && !config.__retried) {
      config.__retried = true
      await new Promise((r) => setTimeout(r, 350))
      return api(config)
    }
    return Promise.reject(error)
  },
)

// Friendly error helper used across services
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.response?.data?.errors) {
    const firstKey = Object.keys(error.response.data.errors)[0]
    if (firstKey) return error.response.data.errors[firstKey][0]
  }
  if (error?.code === 'ECONNABORTED') {
    return 'The request took too long to respond. Please try again.'
  }
  if (error?.message === 'Network Error') {
    return 'Unable to reach the LOCORA server. Make sure the backend server is running and try again.'
  }
  return fallback
}

export default api

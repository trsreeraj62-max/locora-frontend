import axios from 'axios'

/**
 * Centralised Axios instance for communicating with the Laravel backend.
 * Base URL comes from .env (VITE_API_URL=http://127.0.0.1:8000/api).
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

// Attach saved Sanctum / Bearer token automatically when available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('locora_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Friendly error helper used across services
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.response?.data?.errors) {
    const firstKey = Object.keys(error.response.data.errors)[0]
    if (firstKey) return error.response.data.errors[firstKey][0]
  }
  if (error?.message === 'Network Error') {
    return 'Unable to reach the LOCORA server. Showing local preview data.'
  }
  return fallback
}

export default api

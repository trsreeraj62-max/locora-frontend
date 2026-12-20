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

// Attach saved Sanctum / Bearer token automatically when available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('locora_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Retry transient single-threaded dev server hiccups once on safe GET requests
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config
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

import api from './api'

/**
 * ============================================================
 * Centralised API Service Modules (Ready for Laravel Backend)
 * ============================================================
 * When the Laravel API is running, these functions hit real
 * endpoints. Components never scatter raw axios calls.
 */

export const authService = {
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials)
    return data
  },
  async register(payload) {
    const { data } = await api.post('/auth/register', payload)
    return data
  },
  async logout() {
    const { data } = await api.post('/auth/logout')
    return data
  },
  async me() {
    const { data } = await api.get('/auth/me')
    return data
  },
}

export const placesService = {
  async getAll(params = {}) {
    const { data } = await api.get('/places', { params })
    return data
  },
  async getById(id) {
    const { data } = await api.get(`/places/${id}`)
    return data
  },
  async create(formData) {
    const { data } = await api.post('/places', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },
  async toggleSave(placeId) {
    const { data } = await api.post(`/places/${placeId}/save`)
    return data
  },
  async addReview(placeId, payload) {
    const { data } = await api.post(`/places/${placeId}/reviews`, payload)
    return data
  },
  async report(placeId, payload) {
    const { data } = await api.post(`/places/${placeId}/reports`, payload)
    return data
  },
}

export const categoriesService = {
  async getAll() {
    const { data } = await api.get('/categories')
    return data
  },
}

export const eventsService = {
  async getAll(status = 'all') {
    const { data } = await api.get('/events', { params: { status } })
    return data
  },
}

export const tripService = {
  async getAll() {
    const { data } = await api.get('/trips')
    return data
  },
  async create(payload) {
    const { data } = await api.post('/trips', payload)
    return data
  },
  async remove(id) {
    const { data } = await api.delete(`/trips/${id}`)
    return data
  },
}

export const dashboardService = {
  async getUserSummary() {
    const { data } = await api.get('/dashboard/user')
    return data
  },
  async getModeratorSummary() {
    const { data } = await api.get('/dashboard/moderator')
    return data
  },
  async getAdminSummary() {
    const { data } = await api.get('/dashboard/admin')
    return data
  },
  async verifyPlace(placeId, status) {
    const { data } = await api.patch(`/admin/places/${placeId}/verify`, { status })
    return data
  },
}

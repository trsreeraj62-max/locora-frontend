import api from './api'

/**
 * Centralised API Service Modules aligned with the LOCORA Laravel backend.
 * Three roles only: visitor | contributor | admin.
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

export const profileService = {
  async update(payload) {
    const { data } = await api.put('/profile', payload)
    return data
  },
}

export const locationApi = {
  async districts(signal) {
    const { data } = await api.get('/locations/districts', {
      timeout: 12000,
      signal,
    })
    return data
  },
  async localities({ district = '', q = '', type = '', signal } = {}) {
    const params = {}
    if (district && district !== 'Kerala') params.district = district
    if (q) params.q = q
    if (type) params.type = type
    const { data } = await api.get('/locations/localities', {
      params,
      timeout: 12000,
      signal,
    })
    return data
  },
  async search(q, signal, district = '') {
    const params = { q }
    if (district && district !== 'Kerala') params.district = district
    const { data } = await api.get('/location/search', {
      params,
      timeout: 12000,
      signal,
    })
    return data
  },
  async tripRoute(waypoints, signal, { steps = false } = {}) {
    const { data } = await api.post(
      '/location/trip-route',
      { waypoints, steps },
      { timeout: 15000, signal },
    )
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
  async update(id, payload) {
    const { data } = await api.put(`/places/${id}`, payload)
    return data
  },
  async getSaved(params = { per_page: 50 }) {
    const { data } = await api.get('/saved-places', { params })
    return data
  },
  async toggleSave(placeId) {
    const { data } = await api.post('/saved-places', { place_id: placeId })
    return data
  },
  async unsave(placeId) {
    const { data } = await api.delete(`/saved-places/${placeId}`)
    return data
  },
  async addReview(placeId, payload) {
    const { data } = await api.post(`/places/${placeId}/reviews`, payload)
    return data
  },
  async reportContent(payload) {
    const { data } = await api.post('/reports', payload)
    return data
  },
  async reportIncorrectLocation(placeId, payload) {
    const isFormData = payload instanceof FormData
    const { data } = await api.post(
      `/places/${placeId}/report-location`,
      payload,
      isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined,
    )
    return data
  },
  async getMyLocationReports() {
    const { data } = await api.get('/my-location-reports')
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
    const params = status && status !== 'all' ? { status } : {}
    const { data } = await api.get('/events', { params })
    return data
  },
  async create(formData) {
    const { data } = await api.post('/events', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },
}

export const contributionsService = {
  async getMine(params = {}) {
    const { data } = await api.get('/contributions', { params })
    return data
  },
  async respondToCorrection(placeId, response) {
    const { data } = await api.post(`/contributions/${placeId}/respond-correction`, { response })
    return data
  },
}

export const galleryService = {
  async getApproved(params = {}) {
    const { data } = await api.get('/gallery', { params })
    return data
  },
  async getMine(params = {}) {
    const { data } = await api.get('/my-gallery', { params })
    return data
  },
  async upload(formData) {
    const { data } = await api.post('/gallery', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data
  },
  async remove(imageId) {
    const { data } = await api.delete(`/gallery/${imageId}`)
    return data
  },
}

export const essentialServicesApi = {
  async search({
    lat,
    lng,
    district,
    locality,
    category,
    radius = 10000,
    scope = 'radius',
    openNow = false,
    wheelchair = false,
    partiallyAccessible = false,
    ramp = false,
    lift = false,
    accessibleToilet = false,
    accessibleParking = false,
    freeParking = false,
    signal,
  }) {
    const params = { category, scope }
    if (scope === 'radius' && Number.isFinite(Number(radius))) {
      params.radius = Math.max(500, Math.min(500000, Math.round(Number(radius))))
    }
    if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      params.lat = lat
      params.lng = lng
    }
    if (district && district !== 'Kerala' && scope !== 'kerala') params.district = district
    if (locality && scope !== 'kerala') params.locality = locality
    if (openNow) params.open_now = 1
    if (wheelchair) params.wheelchair = 1
    if (partiallyAccessible) params.partially_accessible = 1
    if (ramp) params.ramp = 1
    if (lift) params.lift = 1
    if (accessibleToilet) params.accessible_toilet = 1
    if (accessibleParking) params.accessible_parking = 1
    if (freeParking) params.free_parking = 1
    const { data } = await api.get('/essential-services', {
      params,
      timeout: 22000,
      signal,
    })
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

export const adminService = {
  async getDashboard() {
    const { data } = await api.get('/admin/dashboard')
    return data
  },
  async getSubmissions(params = {}) {
    const { data } = await api.get('/admin/submissions', { params })
    return data
  },
  async getSubmissionDetail(placeId) {
    const { data } = await api.get(`/admin/submissions/${placeId}`)
    return data
  },
  async getSubmissionHistory(placeId) {
    const { data } = await api.get(`/admin/submissions/${placeId}/history`)
    return data
  },
  async approveSubmission(placeId, notes = '') {
    const { data } = await api.post(`/admin/submissions/${placeId}/approve`, { notes })
    return data
  },
  async rejectSubmission(placeId, reason, notes = '') {
    const { data } = await api.post(`/admin/submissions/${placeId}/reject`, { reason, notes })
    return data
  },
  async requestCorrection(placeId, reason, notes = '') {
    const { data } = await api.post(`/admin/submissions/${placeId}/request-correction`, { reason, notes })
    return data
  },
  async markNeedsRecheck(placeId, reason, notes = '') {
    const { data } = await api.post(`/admin/submissions/${placeId}/reverify`, { reason, notes })
    return data
  },
  async markOutdated(placeId, reason, notes = '') {
    const { data } = await api.post(`/admin/submissions/${placeId}/outdated`, { reason, notes })
    return data
  },
  async refreshFreshness() {
    const { data } = await api.post('/admin/verification/refresh-freshness')
    return data
  },
  async approveEvent(eventId, payload = {}) {
    const { data } = await api.post(`/admin/events/${eventId}/approve`, payload)
    return data
  },
  async rejectEvent(eventId, reason, notes = '') {
    const { data } = await api.post(`/admin/events/${eventId}/reject`, { reason, notes })
    return data
  },
  async requestEventCorrection(eventId, reason, notes = '') {
    const { data } = await api.post(`/admin/events/${eventId}/request-correction`, { reason, notes })
    return data
  },
  async updatePlaceAccessibility(placeId, payload) {
    const { data } = await api.patch(`/admin/places/${placeId}/accessibility`, payload)
    return data
  },
  async updateEventAccessibility(eventId, payload) {
    const { data } = await api.patch(`/admin/events/${eventId}/accessibility`, payload)
    return data
  },
  async deletePlace(placeId) {
    const { data } = await api.delete(`/admin/places/${placeId}`)
    return data
  },
  async deleteEvent(eventId) {
    const { data } = await api.delete(`/admin/events/${eventId}`)
    return data
  },
  async getAuditLogs(params = {}) {
    const { data } = await api.get('/admin/audit-logs', { params })
    return data
  },
  async getReports(params = {}) {
    const { data } = await api.get('/admin/reports', { params })
    return data
  },
  async updateReport(reportId, payload) {
    const { data } = await api.patch(`/admin/reports/${reportId}`, payload)
    return data
  },
  async getLocationReports(params = {}) {
    const { data } = await api.get('/admin/location-reports', { params })
    return data
  },
  async updateLocationReport(reportId, payload) {
    const { data } = await api.patch(`/admin/location-reports/${reportId}`, payload)
    return data
  },
  async getGallery(params = {}) {
    const { data } = await api.get('/admin/gallery', { params })
    return data
  },
  async approvePhoto(imageId) {
    const { data } = await api.post(`/admin/gallery/${imageId}/approve`)
    return data
  },
  async rejectPhoto(imageId, reason) {
    const { data } = await api.post(`/admin/gallery/${imageId}/reject`, { reason })
    return data
  },
  async updatePhotoAssociation(imageId, payload) {
    const { data } = await api.patch(`/admin/gallery/${imageId}`, payload)
    return data
  },
  async deletePhoto(imageId) {
    const { data } = await api.delete(`/admin/gallery/${imageId}`)
    return data
  },
  async getUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params })
    return data
  },
  async updateUserStatus(userId, status) {
    const { data } = await api.patch(`/admin/users/${userId}/status`, { status })
    return data
  },
  async updateUserRole(userId, role) {
    const { data } = await api.patch(`/admin/users/${userId}/role`, { role })
    return data
  },
}

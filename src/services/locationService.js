import { locationApi } from '../services'

export const KERALA_DISTRICTS = [
  { name: 'Alappuzha', lat: 9.4981, lng: 76.3388 },
  { name: 'Ernakulam', lat: 9.9312, lng: 76.2673 },
  { name: 'Idukki', lat: 9.8494, lng: 76.9682 },
  { name: 'Kannur', lat: 11.8745, lng: 75.3704 },
  { name: 'Kasaragod', lat: 12.4996, lng: 74.9869 },
  { name: 'Kollam', lat: 8.8932, lng: 76.6141 },
  { name: 'Kottayam', lat: 9.5916, lng: 76.5222 },
  { name: 'Kozhikode', lat: 11.2588, lng: 75.7804 },
  { name: 'Malappuram', lat: 11.0510, lng: 76.0711 },
  { name: 'Palakkad', lat: 10.7867, lng: 76.6548 },
  { name: 'Pathanamthitta', lat: 9.2648, lng: 76.7870 },
  { name: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
  { name: 'Thrissur', lat: 10.5276, lng: 76.2144 },
  { name: 'Wayanad', lat: 11.6103, lng: 76.0824 },
]

export function haversineKm(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every((v) => Number.isFinite(Number(v)))) return null
  const toRad = (deg) => (Number(deg) * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)))
  return Number((R * c).toFixed(1))
}

/**
 * Requests fresh high-accuracy coordinates directly from the browser Geolocation API
 * (maximumAge: 0 so stale cached coordinates are never treated as current location),
 * then reverse-geocodes using our backend Nominatim proxy.
 * NEVER falls back to any hardcoded district (such as Malappuram or Thrissur).
 */
export function detectCurrentLocation({ signal } = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject({
        code: 'UNSUPPORTED',
        message: 'Location detection is not supported by this browser. Please select your district manually.',
      })
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        const accuracy = Number.isFinite(position.coords.accuracy)
          ? Math.round(position.coords.accuracy)
          : null
        const lowAccuracy = accuracy !== null && accuracy > 1000

        let district = null
        let locality = null
        let displayName = null
        let geocodeError = null

        try {
          const res = await locationApi.reverseGeocode(lat, lng, signal)
          const data = res?.data
          district = data?.district || null
          locality = data?.locality || null
          displayName = data?.display_name || null
        } catch (err) {
          if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
            reject({ code: 'CANCELLED', message: 'Location request cancelled.' })
            return
          }
          geocodeError = 'Could not resolve the district name right now, using your exact GPS coordinates.'
        }

        resolve({
          source: 'gps',
          latitude: lat,
          longitude: lng,
          accuracy,
          lowAccuracy,
          district,
          locality,
          displayName,
          geocodeError,
          label: [locality, district].filter(Boolean).join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        })
      },
      (err) => {
        let code = 'UNAVAILABLE'
        let message = 'Unable to determine your current location. You can select your district manually.'
        if (err.code === err.PERMISSION_DENIED) {
          code = 'PERMISSION_DENIED'
          message = 'Location permission was denied. Allow location access in your browser settings or select a district manually.'
        } else if (err.code === err.TIMEOUT) {
          code = 'TIMEOUT'
          message = 'Location detection timed out. Please retry or select a district manually.'
        }
        reject({ code, message })
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    )
  })
}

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

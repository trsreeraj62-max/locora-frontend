import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

function pin(color, label) {
  return L.divIcon({
    className: 'custom-locora-marker',
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);display:grid;place-items:center;"><span style="transform:rotate(45deg);color:#fff;font-size:11px;font-weight:800;">${label}</span></div>`,
  })
}

export default function LocationCompareMap({ currentLat, currentLng, suggestedLat, suggestedLng }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current) return
    if (mapRef.current) {
      mapRef.current.remove()
      mapRef.current = null
    }

    const hasCurrent = Number.isFinite(Number(currentLat)) && Number.isFinite(Number(currentLng))
    const hasSuggested = Number.isFinite(Number(suggestedLat)) && Number.isFinite(Number(suggestedLng))
    if (!hasCurrent && !hasSuggested) return

    const center = hasCurrent ? [Number(currentLat), Number(currentLng)] : [Number(suggestedLat), Number(suggestedLng)]
    const map = L.map(containerRef.current, { center, zoom: 14 })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    const points = []
    if (hasCurrent) {
      const cPt = [Number(currentLat), Number(currentLng)]
      L.marker(cPt, { icon: pin('#DC2626', 'O') })
        .bindPopup(`<strong>Original Location</strong><br/>${Number(currentLat).toFixed(5)}, ${Number(currentLng).toFixed(5)}`)
        .addTo(map)
      points.push(cPt)
    }
    if (hasSuggested) {
      const sPt = [Number(suggestedLat), Number(suggestedLng)]
      L.marker(sPt, { icon: pin('#138A4B', 'S') })
        .bindPopup(`<strong>Suggested Location</strong><br/>${Number(suggestedLat).toFixed(5)}, ${Number(suggestedLng).toFixed(5)}`)
        .addTo(map)
      points.push(sPt)
    }
    if (points.length === 2) {
      L.polyline(points, { color: '#D97706', weight: 3, dashArray: '6, 6' }).addTo(map)
      map.fitBounds(points, { padding: [44, 44], maxZoom: 16 })
    }

    mapRef.current = map
    setTimeout(() => map.invalidateSize(), 120)

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [currentLat, currentLng, suggestedLat, suggestedLng])

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: 240, borderRadius: 12, overflow: 'hidden', border: '1px solid #E2E8F0' }}
    />
  )
}

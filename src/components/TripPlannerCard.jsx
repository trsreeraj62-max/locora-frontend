import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Download,
  MapPin,
  Plus,
  Route,
  Save,
  Trash2,
} from 'lucide-react'
import { KERALA_CENTER } from '../data/mockData'
import { useAppData } from '../context/AppDataContext'
import './TripPlannerCard.css'

// Haversine helper to calculate realistic straight-line road estimate between stops
function calcDistanceKm(a, b) {
  if (!a?.coordinates || !b?.coordinates) return 0
  const toRad = (v) => (v * Math.PI) / 180
  const R = 6371
  const dLat = toRad(b.coordinates[0] - a.coordinates[0])
  const dLng = toRad(b.coordinates[1] - a.coordinates[1])
  const lat1 = toRad(a.coordinates[0])
  const lat2 = toRad(b.coordinates[0])
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * 1.28 // road factor
}

export default function TripPlannerCard() {
  const {
    places,
    tripPlaceIds,
    toggleTripPlace,
    reorderTripStop,
    clearTrip,
    notify,
  } = useAppData()

  const mapBoxRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)

  const tripPlaces = useMemo(
    () => tripPlaceIds.map((id) => places.find((p) => p.id === id)).filter(Boolean),
    [places, tripPlaceIds],
  )

  const availableToAdd = useMemo(
    () => places.filter((p) => !tripPlaceIds.includes(p.id)).slice(0, 4),
    [places, tripPlaceIds],
  )

  const totalDistanceKm = useMemo(() => {
    let sum = 0
    for (let i = 0; i < tripPlaces.length - 1; i += 1) {
      sum += calcDistanceKm(tripPlaces[i], tripPlaces[i + 1])
    }
    return Math.round(sum)
  }, [tripPlaces])

  const estHours = Math.max(1, Math.round((totalDistanceKm / 42) * 10) / 10)

  useEffect(() => {
    if (!mapBoxRef.current || mapRef.current) return
    const map = L.map(mapBoxRef.current, {
      center: KERALA_CENTER,
      zoom: 8,
      scrollWheelZoom: false,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      className: 'kerala-map-tiles',
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    setTimeout(() => map.invalidateSize(), 150)

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return
    layer.clearLayers()

    const pts = []
    tripPlaces.forEach((p, idx) => {
      if (!p.coordinates) return
      pts.push(p.coordinates)
      const icon = L.divIcon({
        className: 'custom-locora-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        html: `<div class="trip-num-pin">${idx + 1}</div>`,
      })
      L.marker(p.coordinates, { icon })
        .bindPopup(`<div style="padding:8px 12px"><strong>${idx + 1}. ${p.name}</strong><br/><small>${p.district}</small></div>`)
        .addTo(layer)
    })

    if (pts.length > 1) {
      L.polyline(pts, {
        color: '#075B36',
        weight: 4,
        dashArray: '8, 8',
      }).addTo(layer)
      map.fitBounds(pts, { padding: [38, 38], maxZoom: 11 })
    } else if (pts.length === 1) {
      map.setView(pts[0], 11)
    }
  }, [tripPlaces])

  const handleSavePlan = () => {
    localStorage.setItem('locora_saved_trip_snapshot', JSON.stringify(tripPlaceIds))
    notify('Trip plan saved to your browser profile!', 'success')
  }

  const handleDownloadPdf = () => {
    window.print()
  }

  return (
    <div className="trip-card card">
      <div className="trip-head">
        <div>
          <span className="section-kicker">
            <Route size={14} /> Smart Itinerary Builder
          </span>
          <h3>Kerala Trip Planner</h3>
        </div>
        <div className="trip-head-btns no-print">
          <button type="button" className="btn btn-outline btn-sm" onClick={clearTrip}>
            <Plus size={15} /> New Plan
          </button>
          <button type="button" className="btn btn-light btn-sm" onClick={handleSavePlan}>
            <Save size={15} /> Save Plan
          </button>
          <button type="button" className="btn btn-dark btn-sm" onClick={handleDownloadPdf}>
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      {/* Trip Metrics */}
      <div className="trip-metrics">
        <div className="metric-box">
          <small>Destinations</small>
          <strong>{tripPlaces.length} Stops</strong>
        </div>
        <div className="metric-box">
          <small>Total Distance</small>
          <strong>{totalDistanceKm} km</strong>
        </div>
        <div className="metric-box">
          <small>Estimated Travel Time</small>
          <strong>
            <Clock size={14} /> {estHours} hrs
          </strong>
        </div>
      </div>

      <div className="trip-grid">
        {/* Ordered Stops */}
        <div className="trip-stops-col">
          <h4>Visit Order</h4>
          {tripPlaces.length === 0 ? (
            <div className="state-box" style={{ padding: 24 }}>
              <MapPin size={24} />
              <p>Your plan is empty. Add destinations below!</p>
            </div>
          ) : (
            <div className="trip-stops-list">
              {tripPlaces.map((place, index) => (
                <div key={place.id} className="trip-stop-item">
                  <span className="stop-order">{index + 1}</span>
                  <img src={place.images?.[0]} alt={place.name} />
                  <div className="stop-info">
                    <strong>{place.name}</strong>
                    <span>{place.district} · Hidden Score {place.hiddenScore}</span>
                  </div>
                  <div className="stop-controls no-print">
                    <button
                      type="button"
                      onClick={() => reorderTripStop(index, -1)}
                      disabled={index === 0}
                      aria-label="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => reorderTripStop(index, 1)}
                      disabled={index === tripPlaces.length - 1}
                      aria-label="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="del"
                      onClick={() => toggleTripPlace(place.id)}
                      aria-label="Remove stop"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {availableToAdd.length > 0 && (
            <div className="quick-add-box no-print">
              <small>Quick Add Destinations</small>
              <div className="quick-add-chips">
                {availableToAdd.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => toggleTripPlace(p.id)}
                  >
                    <Plus size={13} /> {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Route Map */}
        <div className="trip-map-col">
          <div ref={mapBoxRef} className="trip-leaflet-map" />
        </div>
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FolderOpen,
  MapPin,
  Navigation2,
  Plus,
  Route,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { locationApi } from '../services'
import { KERALA_DISTRICTS, haversineKm } from '../services/locationService'
import { isValidCoordinatePair } from '../utils/normalizeApi'
import { useAppData } from '../context/AppDataContext'
import './TripPlannerCard.css'

const KERALA_ORIGINS = KERALA_DISTRICTS.map((d) => ({
  id: `dist:${d.name}`,
  label: `${d.name} (manual)`,
  lat: d.lat,
  lng: d.lng,
}))

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function isValidTripCoord(lat, lng) {
  if (!isValidCoordinatePair(lat, lng)) return false
  const nLat = Number(lat)
  const nLng = Number(lng)
  return nLat >= 8.0 && nLat <= 13.0 && nLng >= 74.0 && nLng <= 78.0
}

function formatDuration(mins) {
  if (!Number.isFinite(mins)) return '—'
  const h = Math.floor(mins / 60)
  const m = Math.round(mins % 60)
  return h > 0 ? `${h}h ${m}m` : `${m} min`
}

export default function TripPlannerCard() {
  const {
    places,
    tripPlaceIds,
    guestTrips,
    selectedDistrict,
    toggleTripPlace,
    reorderTripStop,
    clearTrip,
    saveGuestTrip,
    deleteGuestTrip,
    loadGuestTrip,
    notify,
  } = useAppData()

  // Starting location (explicit manual start across any of 14 Kerala districts)
  const [startPoint, setStartPoint] = useState(null) // { label, lat, lng, source: 'manual' }
  // Store route response together with the exact routeKey it was computed for (prevents stale polylines!)
  const [routeState, setRouteState] = useState({ key: '', data: null })
  const [routeError, setRouteError] = useState('')
  const [calculatingRoute, setCalculatingRoute] = useState(false)

  // Kerala-wide quick add search/filter
  const [addDistrict, setAddDistrict] = useState(selectedDistrict || '')
  const [addSearch, setAddSearch] = useState('')

  // Guest trip save form
  const [tripTitle, setTripTitle] = useState('')

  // Live Navigation Coming Soon modal (NO GPS tracking, NO watchPosition)
  const [showNavComingSoon, setShowNavComingSoon] = useState(false)

  // Quick Add horizontal carousel controls
  const carouselRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const mapBoxRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const markerMapRef = useRef(new Map())

  // Index all valid DB places strictly by stable stringified database ID (never by name or array index)
  const placesById = useMemo(() => {
    const map = new Map()
    for (const p of places) {
      if (p && p.id != null) {
        map.set(String(p.id), p)
      }
    }
    return map
  }, [places])

  // Deduplicate ordered trip stops and strictly resolve from DB ID -> exact record
  const tripPlaces = useMemo(() => {
    const seen = new Set()
    const resolved = []
    for (const rawId of tripPlaceIds) {
      const idKey = String(rawId)
      if (seen.has(idKey)) continue
      seen.add(idKey)
      const record = placesById.get(idKey)
      if (record) {
        resolved.push(record)
      }
    }
    return resolved
  }, [placesById, tripPlaceIds])

  const selectedIdSet = useMemo(() => new Set(tripPlaces.map((p) => String(p.id))), [tripPlaces])

  const availableToAdd = useMemo(() => {
    const q = addSearch.trim().toLowerCase().replace('payyannur', 'payyanur')
    return places
      .filter((p) => !selectedIdSet.has(String(p.id)) && isValidTripCoord(p.latitude, p.longitude))
      .filter((p) => {
        if (addDistrict && (p.district || '').trim().toLowerCase() !== addDistrict.trim().toLowerCase()) {
          return false
        }
        if (q) {
          const hay = `${p.name} ${p.district || ''} ${p.locality || ''} ${p.subcategory || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .slice(0, 50)
  }, [places, selectedIdSet, addDistrict, addSearch])

  const waypoints = useMemo(() => {
    const list = []
    if (startPoint && isValidTripCoord(startPoint.lat, startPoint.lng)) {
      list.push({
        key: 'start',
        id: 'start',
        label: startPoint.label,
        district: '',
        locality: '',
        lat: Number(startPoint.lat),
        lng: Number(startPoint.lng),
        isStart: true,
      })
    }
    tripPlaces.forEach((p, idx) => {
      if (!isValidTripCoord(p.latitude, p.longitude)) return
      list.push({
        key: `place:${p.id}`,
        id: p.id,
        stopNumber: idx + 1,
        label: p.name,
        district: p.district || '',
        locality: p.locality || '',
        lat: Number(p.latitude),
        lng: Number(p.longitude),
        isStart: false,
      })
    })
    return list
  }, [startPoint, tripPlaces])

  // Unique deterministic key for the current ordered waypoints + coordinates
  const routeKey = useMemo(
    () =>
      waypoints
        .map((w) => `${w.key}@${w.lat.toFixed(6)},${w.lng.toFixed(6)}`)
        .join('|'),
    [waypoints],
  )

  // Only trust routeData when it matches the exact current ordered waypoints & coordinates!
  const activeRouteData = routeState.key === routeKey ? routeState.data : null

  const straightSegments = useMemo(() => {
    const segs = []
    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const from = waypoints[i]
      const to = waypoints[i + 1]
      const km = haversineKm(from.lat, from.lng, to.lat, to.lng)
      segs.push({
        key: `${from.key}->${to.key}`,
        from: from.label,
        to: to.label,
        distance_km: km ?? 0,
      })
    }
    return segs
  }, [waypoints])

  const straightTotalKm = useMemo(
    () => Number(straightSegments.reduce((acc, s) => acc + s.distance_km, 0).toFixed(1)),
    [straightSegments],
  )

  // Fetch road route geometry and segment distances via OSRM proxy
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const currentKey = routeKey
    const currentPoints = waypoints.map((w) => ({ lat: w.lat, lng: w.lng }))

    const id = setTimeout(async () => {
      if (currentPoints.length < 2) {
        if (active) {
          setRouteState({ key: currentKey, data: null })
          setRouteError('')
          setCalculatingRoute(false)
        }
        return
      }
      setCalculatingRoute(true)
      setRouteError('')
      try {
        const res = await locationApi.tripRoute(
          currentPoints,
          controller.signal,
          { steps: false },
        )
        if (active && res?.data) {
          setRouteState({ key: currentKey, data: res.data })
        }
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
        if (active) {
          setRouteState({ key: currentKey, data: null })
          setRouteError('Road routing is temporarily unavailable — showing straight-line approximation below.')
        }
      } finally {
        if (active) setCalculatingRoute(false)
      }
    }, 120)

    return () => {
      active = false
      clearTimeout(id)
      controller.abort()
    }
  }, [routeKey, waypoints])

  const syncCarouselArrows = () => {
    const el = carouselRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }

  useEffect(() => {
    const id = setTimeout(syncCarouselArrows, 60)
    window.addEventListener('resize', syncCarouselArrows)
    return () => {
      clearTimeout(id)
      window.removeEventListener('resize', syncCarouselArrows)
    }
  }, [availableToAdd.length])

  const scrollCarousel = (dir) => {
    carouselRef.current?.scrollBy({ left: dir * 260, behavior: 'smooth' })
  }

  // Leaflet map initialization centered on Kerala
  useEffect(() => {
    if (!mapBoxRef.current || mapRef.current) return
    const map = L.map(mapBoxRef.current, {
      center: [10.45, 76.25],
      zoom: 7,
      scrollWheelZoom: false,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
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

  // Synchronize markers & route polyline strictly with current validated waypoints
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    // Always remove every previous marker and polyline before re-rendering
    layer.clearLayers()
    markerMapRef.current.clear()

    const pts = []

    waypoints.forEach((wp) => {
      const coord = [wp.lat, wp.lng]
      pts.push(coord)

      if (wp.isStart) {
        const startIcon = L.divIcon({
          className: 'custom-locora-marker',
          iconSize: [30, 30],
          iconAnchor: [15, 15],
          html: `<div class="trip-num-pin" style="background:#0F172A;">S</div>`,
        })
        const marker = L.marker(coord, { icon: startIcon })
          .bindPopup(`<strong>Start:</strong> ${escapeHtml(wp.label)}<br/><small>${wp.lat.toFixed(5)}, ${wp.lng.toFixed(5)}</small>`)
          .addTo(layer)
        markerMapRef.current.set('start', marker)
      } else {
        const icon = L.divIcon({
          className: 'custom-locora-marker',
          iconSize: [30, 30],
          iconAnchor: [15, 15],
          html: `<div class="trip-num-pin">${wp.stopNumber}</div>`,
        })
        const metaLine = [wp.locality, wp.district].filter(Boolean).join(', ')
        const marker = L.marker(coord, { icon })
          .bindPopup(
            `<div style="padding:6px 10px;min-width:170px">
              <strong>${wp.stopNumber}. ${escapeHtml(wp.label)}</strong>
              <div style="font-size:12px;color:#475569;margin-top:2px;">${escapeHtml(metaLine || 'Kerala')}</div>
              <div style="font-size:10px;color:#64748B;margin-top:3px;">ID #${escapeHtml(wp.id)} · ${wp.lat.toFixed(5)}, ${wp.lng.toFixed(5)}</div>
            </div>`,
          )
          .addTo(layer)
        markerMapRef.current.set(`place:${wp.id}`, marker)
      }
    })

    // Only draw road geometry when it belongs to the exact current routeKey!
    if (activeRouteData?.geometry?.length > 1) {
      L.polyline(activeRouteData.geometry, { color: '#075B36', weight: 4 }).addTo(layer)
    } else if (pts.length > 1) {
      L.polyline(pts, { color: '#D97706', weight: 3, dashArray: '8, 8' }).addTo(layer)
    }

    if (pts.length > 1) {
      map.fitBounds(pts, { padding: [40, 40], maxZoom: 13 })
    } else if (pts.length === 1) {
      map.setView(pts[0], 12)
    } else {
      map.setView([10.45, 76.25], 7)
    }
  }, [waypoints, activeRouteData])

  const focusStopOnMap = (place) => {
    const map = mapRef.current
    const marker = markerMapRef.current.get(`place:${place.id}`)
    if (map && isValidTripCoord(place.latitude, place.longitude)) {
      map.setView([Number(place.latitude), Number(place.longitude)], 14)
      marker?.openPopup()
    }
  }

  const handleSaveGuestTrip = () => {
    if (tripPlaces.length === 0) {
      notify('Add at least one destination before saving a trip.', 'info')
      return
    }
    saveGuestTrip({
      title: tripTitle,
      startPoint,
      placeIds: tripPlaces.map((p) => p.id),
    })
    setTripTitle('')
  }

  const handleReopenTrip = (trip) => {
    loadGuestTrip(trip)
    if (trip.startPoint && isValidTripCoord(trip.startPoint.lat, trip.startPoint.lng)) {
      setStartPoint(trip.startPoint)
    } else {
      setStartPoint(null)
    }
  }

  const displaySegments = activeRouteData?.segments && activeRouteData.segments.length === waypoints.length - 1
    ? activeRouteData.segments.map((seg, i) => ({
        key: `${waypoints[i]?.key}->${waypoints[i + 1]?.key}`,
        from: waypoints[i]?.label || `Stop ${i}`,
        to: waypoints[i + 1]?.label || `Stop ${i + 1}`,
        distance_km: seg.distance_km,
        duration_minutes: seg.duration_minutes,
        isRoad: true,
      }))
    : straightSegments.map((s) => ({ ...s, isRoad: false }))

  return (
    <div className="trip-card card">
      <div className="trip-head">
        <div>
          <span className="section-kicker">
            <Route size={14} /> Kerala-Wide Itinerary Builder
          </span>
          <h3>LOCORA Trip Planner</h3>
        </div>
        <div className="trip-head-btns no-print">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowNavComingSoon(true)}
          >
            <Navigation2 size={15} /> Start Live Navigation
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={clearTrip}>
            <Plus size={15} /> New Plan
          </button>
          <button type="button" className="btn btn-dark btn-sm" onClick={() => window.print()}>
            <Download size={15} /> Print / PDF
          </button>
        </div>
      </div>

      {/* Starting Location Controls across all 14 Kerala districts */}
      <div className="no-print" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14, padding: 12, background: '#F8FAFC', borderRadius: 12 }}>
        <strong style={{ fontSize: '0.84rem', color: '#0F172A' }}>Starting Location:</strong>
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 210, padding: '5px 10px' }}
          value=""
          onChange={(e) => {
            const match = KERALA_ORIGINS.find((o) => o.id === e.target.value)
            if (match) setStartPoint({ label: match.label, lat: match.lat, lng: match.lng, source: 'manual' })
          }}
        >
          <option value="">Choose Kerala district start</option>
          {KERALA_ORIGINS.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
        {startPoint && (
          <span className="badge badge-green">
            Manual: {startPoint.label}
            <button
              type="button"
              onClick={() => setStartPoint(null)}
              style={{ marginLeft: 6, border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', fontWeight: 800 }}
              aria-label="Clear starting location"
            >
              ×
            </button>
          </span>
        )}
      </div>

      {/* Trip Metrics */}
      <div className="trip-metrics">
        <div className="metric-box">
          <small>Destinations</small>
          <strong>{tripPlaces.length} Stops{startPoint ? ' (+ Start)' : ''}</strong>
        </div>
        <div className="metric-box">
          <small>{activeRouteData ? 'Total Road Distance' : 'Straight-Line Approximation'}</small>
          <strong>
            {calculatingRoute
              ? 'Calculating...'
              : waypoints.length < 2
                ? '0 km'
                : activeRouteData
                  ? `${activeRouteData.total_distance_km} km`
                  : `~${straightTotalKm} km`}
          </strong>
        </div>
        <div className="metric-box">
          <small>Estimated Drive Time</small>
          <strong>
            <Clock size={14} />{' '}
            {calculatingRoute
              ? 'Calculating...'
              : activeRouteData
                ? formatDuration(activeRouteData.total_duration_minutes)
                : 'Unavailable'}
          </strong>
        </div>
      </div>

      {routeError && (
        <div style={{ background: '#FEF3C7', color: '#92400E', padding: '8px 12px', borderRadius: 10, fontSize: '0.82rem', marginBottom: 12 }}>
          {routeError}
        </div>
      )}

      {/* Save Guest Trip (No registration required) */}
      <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
        <input
          type="text"
          className="form-input"
          style={{ flex: '1 1 220px', padding: '7px 12px' }}
          placeholder="Name this trip to save locally"
          value={tripTitle}
          onChange={(e) => setTripTitle(e.target.value)}
        />
        <button type="button" className="btn btn-light btn-sm" onClick={handleSaveGuestTrip}>
          <Save size={14} /> Save Trip
        </button>
      </div>

      <div className="trip-grid">
        <div className="trip-stops-col">
          <h4>Visit Order</h4>
          {tripPlaces.length === 0 ? (
            <div className="state-box" style={{ padding: 24 }}>
              <MapPin size={24} />
              <p>Your plan is empty. Search across Kerala and add destinations below.</p>
            </div>
          ) : (
            <div className="trip-stops-list">
              {tripPlaces.map((place, index) => (
                <div
                  key={`stop-${place.id}`}
                  className="trip-stop-item"
                  style={{ cursor: 'pointer' }}
                  onClick={() => focusStopOnMap(place)}
                >
                  <span className="stop-order">{index + 1}</span>
                  {place.images?.[0] || place.previewImage ? (
                    <img src={place.images?.[0] || place.previewImage} alt={place.name} />
                  ) : (
                    <div style={{ width: 48, height: 48, borderRadius: 8, background: '#E2E8F0', display: 'grid', placeItems: 'center', color: '#64748B', flexShrink: 0 }}>
                      <MapPin size={16} />
                    </div>
                  )}
                  <div className="stop-info">
                    <strong>{place.name}</strong>
                    <span>
                      {[place.locality, place.district].filter(Boolean).join(', ')}
                      {isValidTripCoord(place.latitude, place.longitude)
                        ? ` · #${place.id}`
                        : ' · Invalid coordinates'}
                    </span>
                  </div>
                  <div className="stop-controls no-print" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => reorderTripStop(index, -1)} disabled={index === 0} aria-label="Move up">
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" onClick={() => reorderTripStop(index, 1)} disabled={index === tripPlaces.length - 1} aria-label="Move down">
                      <ArrowDown size={14} />
                    </button>
                    <button type="button" className="del" onClick={() => toggleTripPlace(place.id)} aria-label="Remove stop">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Individual Segment Breakdown */}
          {displaySegments.length > 0 && (
            <div style={{ marginTop: 14, padding: 12, border: '1px solid #E2E8F0', borderRadius: 12, background: '#F8FAFC' }}>
              <strong style={{ fontSize: '0.84rem', display: 'block', marginBottom: 6 }}>
                Route Segments ({activeRouteData ? 'Road distance' : 'Straight-line approx.'})
              </strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.8rem', color: '#334155' }}>
                {displaySegments.map((seg) => (
                  <div key={seg.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span>{seg.from} → {seg.to}</span>
                    <strong style={{ whiteSpace: 'nowrap' }}>
                      {seg.isRoad ? `${seg.distance_km} km` : `~${seg.distance_km} km`}
                      {seg.duration_minutes != null ? ` (${formatDuration(seg.duration_minutes)})` : ''}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Kerala-Wide Quick Add Destinations with District Filter & Search */}
          <div className="quick-add-box no-print" style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
              <small style={{ fontWeight: 700, flex: '1 1 160px' }}>
                Add Kerala Destinations ({availableToAdd.length})
              </small>
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 140, padding: '4px 8px', fontSize: '0.8rem' }}
                value={addDistrict}
                onChange={(e) => setAddDistrict(e.target.value)}
                aria-label="Filter destinations by district"
              >
                <option value="">All 14 Districts</option>
                {KERALA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>{d.name}</option>
                ))}
              </select>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: '1px solid #CBD5E1', borderRadius: 8, padding: '3px 8px', background: '#fff' }}>
                <Search size={13} color="#64748B" />
                <input
                  type="text"
                  placeholder="Filter name"
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', fontSize: '0.8rem', width: 110 }}
                />
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => scrollCarousel(-1)}
                  disabled={!canScrollLeft}
                  aria-label="Scroll left"
                  style={{ padding: '4px 8px' }}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => scrollCarousel(1)}
                  disabled={!canScrollRight}
                  aria-label="Scroll right"
                  style={{ padding: '4px 8px' }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
            {availableToAdd.length === 0 ? (
              <small className="text-muted">No matching destinations found in this district.</small>
            ) : (
              <div
                ref={carouselRef}
                onScroll={syncCarouselArrows}
                style={{
                  display: 'flex',
                  gap: 8,
                  overflowX: 'auto',
                  scrollBehavior: 'smooth',
                  paddingBottom: 6,
                  scrollbarWidth: 'thin',
                }}
              >
                {availableToAdd.map((p) => (
                  <button
                    key={`add-${p.id}`}
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => toggleTripPlace(p.id)}
                    style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                    title={`${p.name} — ${[p.locality, p.district].filter(Boolean).join(', ')} (ID #${p.id})`}
                  >
                    <Plus size={13} /> {p.name}
                    {p.locality ? ` · ${p.locality}` : ''}
                    {p.district ? ` (${p.district})` : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Saved Guest Trips (Reopen anytime without registration) */}
          {guestTrips.length > 0 && (
            <div className="no-print" style={{ marginTop: 14, padding: 12, border: '1px solid #E2E8F0', borderRadius: 12, background: '#fff' }}>
              <strong style={{ fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <FolderOpen size={15} color="#075B36" /> Saved Guest Trips ({guestTrips.length})
              </strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {guestTrips.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: '#F8FAFC',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: 'block', fontSize: '0.84rem' }}>{t.title}</strong>
                      <small className="text-muted">
                        {t.placeIds?.length || 0} stops
                        {t.startPoint?.label ? ` · From ${t.startPoint.label}` : ''}
                      </small>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleReopenTrip(t)}>
                        Open
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => deleteGuestTrip(t.id)}
                        aria-label="Delete saved trip"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="trip-map-col">
          <div ref={mapBoxRef} className="trip-leaflet-map" />
        </div>
      </div>

      {/* Live Navigation Coming Soon Modal (No GPS permission or tracking) */}
      {showNavComingSoon && (
        <div className="modal-backdrop" onClick={() => setShowNavComingSoon(false)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="live-nav-coming-soon-title"
            style={{ maxWidth: 460, textAlign: 'center', padding: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -8, marginRight: -8 }}>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setShowNavComingSoon(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: '#ECFDF5',
                color: '#075B36',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 14px',
              }}
            >
              <Navigation2 size={26} />
            </div>
            <h3 id="live-nav-coming-soon-title" style={{ margin: '0 0 10px' }}>
              Live Navigation Coming Soon
            </h3>
            <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.6, margin: '0 0 20px' }}>
              Live navigation is currently under development. You can still view your planned route
              and travel distance. Please check back later for live navigation.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowNavComingSoon(false)}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

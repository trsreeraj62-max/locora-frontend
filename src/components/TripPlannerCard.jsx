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
  LocateFixed,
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
import { KERALA_DISTRICTS, detectCurrentLocation, haversineKm } from '../services/locationService'
import { useAppData } from '../context/AppDataContext'
import './TripPlannerCard.css'

const KERALA_ORIGINS = KERALA_DISTRICTS.map((d) => ({
  id: `dist:${d.name}`,
  label: `${d.name} (manual)`,
  lat: d.lat,
  lng: d.lng,
}))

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

  // Starting location (actual GPS OR explicit manual start across any of 14 Kerala districts)
  const [startPoint, setStartPoint] = useState(null) // { label, lat, lng, source: 'gps' | 'manual' }
  const [locatingStart, setLocatingStart] = useState(false)
  const [routeData, setRouteData] = useState(null)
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

  const tripPlaces = useMemo(
    () => tripPlaceIds.map((id) => places.find((p) => p.id === id)).filter(Boolean),
    [places, tripPlaceIds],
  )

  const availableToAdd = useMemo(() => {
    const q = addSearch.trim().toLowerCase().replace('payyannur', 'payyanur')
    return places
      .filter((p) => !tripPlaceIds.includes(p.id) && p.coordinates)
      .filter((p) => {
        if (addDistrict && (p.district || '').toLowerCase() !== addDistrict.toLowerCase()) return false
        if (q) {
          const hay = `${p.name} ${p.district || ''} ${p.locality || ''} ${p.subcategory || ''}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .slice(0, 40)
  }, [places, tripPlaceIds, addDistrict, addSearch])

  const waypoints = useMemo(() => {
    const list = []
    if (startPoint) {
      list.push({
        label: startPoint.label,
        lat: startPoint.lat,
        lng: startPoint.lng,
        isStart: true,
      })
    }
    tripPlaces.forEach((p) => {
      if (p.coordinates) {
        list.push({
          label: p.name,
          lat: p.coordinates[0],
          lng: p.coordinates[1],
          isStart: false,
        })
      }
    })
    return list
  }, [startPoint, tripPlaces])

  const straightSegments = useMemo(() => {
    const segs = []
    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const km = haversineKm(
        waypoints[i].lat,
        waypoints[i].lng,
        waypoints[i + 1].lat,
        waypoints[i + 1].lng,
      )
      segs.push({
        from: waypoints[i].label,
        to: waypoints[i + 1].label,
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
    const id = setTimeout(async () => {
      if (waypoints.length < 2) {
        if (active) {
          setRouteData(null)
          setRouteError('')
        }
        return
      }
      setCalculatingRoute(true)
      setRouteError('')
      try {
        const res = await locationApi.tripRoute(
          waypoints.map((w) => ({ lat: w.lat, lng: w.lng })),
          controller.signal,
          { steps: false },
        )
        if (active && res?.data) {
          setRouteData(res.data)
        }
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
        if (active) {
          setRouteData(null)
          setRouteError('Road routing is temporarily unavailable — showing straight-line approximation below.')
        }
      } finally {
        if (active) setCalculatingRoute(false)
      }
    }, 150)

    return () => {
      active = false
      clearTimeout(id)
      controller.abort()
    }
  }, [waypoints])

  const handleUseGpsStart = async () => {
    if (locatingStart) return
    setLocatingStart(true)
    try {
      const detected = await detectCurrentLocation()
      setStartPoint({
        label: `My Location (${detected.label})`,
        lat: detected.latitude,
        lng: detected.longitude,
        source: 'gps',
      })
      notify(`Starting point set to your GPS location: ${detected.label}`, 'success')
    } catch (err) {
      notify(err?.message || 'Unable to detect starting location. Please pick one manually.', 'error')
    } finally {
      setLocatingStart(false)
    }
  }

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

  // Render markers and planned route line
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return
    layer.clearLayers()

    const pts = []
    if (startPoint) {
      const sp = [startPoint.lat, startPoint.lng]
      pts.push(sp)
      const startIcon = L.divIcon({
        className: 'custom-locora-marker',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        html: `<div class="trip-num-pin" style="background:#0F172A;">S</div>`,
      })
      L.marker(sp, { icon: startIcon })
        .bindPopup(`<strong>Start:</strong> ${startPoint.label}`)
        .addTo(layer)
    }

    tripPlaces.forEach((p, idx) => {
      if (!p.coordinates) return
      pts.push(p.coordinates)
      const icon = L.divIcon({
        className: 'custom-locora-marker',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        html: `<div class="trip-num-pin">${idx + 1}</div>`,
      })
      L.marker(p.coordinates, { icon })
        .bindPopup(
          `<div style="padding:6px 10px"><strong>${idx + 1}. ${p.name}</strong><br/><small>${[p.locality, p.district].filter(Boolean).join(', ')}</small></div>`,
        )
        .addTo(layer)
    })

    if (routeData?.geometry?.length > 1) {
      L.polyline(routeData.geometry, { color: '#075B36', weight: 4 }).addTo(layer)
    } else if (pts.length > 1) {
      L.polyline(pts, { color: '#D97706', weight: 3, dashArray: '8, 8' }).addTo(layer)
    }

    if (pts.length > 1) {
      map.fitBounds(pts, { padding: [38, 38], maxZoom: 12 })
    } else if (pts.length === 1) {
      map.setView(pts[0], 11)
    }
  }, [startPoint, tripPlaces, routeData])

  const handleSaveGuestTrip = () => {
    if (tripPlaceIds.length === 0) {
      notify('Add at least one destination before saving a trip.', 'info')
      return
    }
    saveGuestTrip({
      title: tripTitle,
      startPoint,
      placeIds: tripPlaceIds,
    })
    setTripTitle('')
  }

  const handleReopenTrip = (trip) => {
    loadGuestTrip(trip)
    if (trip.startPoint) setStartPoint(trip.startPoint)
  }

  const displaySegments = routeData?.segments
    ? routeData.segments.map((seg, i) => ({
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
        <button type="button" className="btn btn-primary btn-sm" onClick={handleUseGpsStart} disabled={locatingStart}>
          <LocateFixed size={14} /> {locatingStart ? 'Detecting...' : 'Use My Location'}
        </button>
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
            {startPoint.source === 'gps' ? 'GPS' : 'Manual'}: {startPoint.label}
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
          <small>{routeData ? 'Total Road Distance' : 'Straight-Line Approximation'}</small>
          <strong>
            {calculatingRoute
              ? 'Calculating...'
              : waypoints.length < 2
                ? '0 km'
                : routeData
                  ? `${routeData.total_distance_km} km`
                  : `~${straightTotalKm} km`}
          </strong>
        </div>
        <div className="metric-box">
          <small>Estimated Drive Time</small>
          <strong>
            <Clock size={14} />{' '}
            {calculatingRoute
              ? 'Calculating...'
              : routeData
                ? formatDuration(routeData.total_duration_minutes)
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
                <div key={place.id} className="trip-stop-item">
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
                    <span>{[place.locality, place.district].filter(Boolean).join(', ')}</span>
                  </div>
                  <div className="stop-controls no-print">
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
                Route Segments ({routeData ? 'Road distance' : 'Straight-line approx.'})
              </strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.8rem', color: '#334155' }}>
                {displaySegments.map((seg, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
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
                    key={p.id}
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => toggleTripPlace(p.id)}
                    style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                  >
                    <Plus size={13} /> {p.name}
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

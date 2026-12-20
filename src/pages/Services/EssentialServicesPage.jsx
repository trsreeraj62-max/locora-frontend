import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Fuel,
  Hospital,
  List,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  ParkingCircle,
  Phone,
  Pill,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react'
import { essentialServicesApi } from '../../services'
import { getApiErrorMessage } from '../../services/api'
import { KERALA_DISTRICTS, detectCurrentLocation } from '../../services/locationService'

const SERVICE_CATEGORIES = [
  { id: 'hospital', label: 'Hospitals', icon: Hospital, color: '#DC2626' },
  { id: 'fuel', label: 'Petrol Stations', icon: Fuel, color: '#D97706' },
  { id: 'parking', label: 'Parking Areas', icon: ParkingCircle, color: '#0369A1' },
  { id: 'restaurant', label: 'Restaurants', icon: UtensilsCrossed, color: '#138A4B' },
  { id: 'pharmacy', label: 'Pharmacies', icon: Pill, color: '#7C3AED' },
]

function createServicePin(color, symbol) {
  return L.divIcon({
    className: 'custom-locora-marker',
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
    html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);display:grid;place-items:center;color:#fff;font-size:12px;font-weight:800;">${symbol}</div>`,
  })
}

export default function EssentialServicesPage() {
  const [searchParams] = useSearchParams()
  const initialCat = searchParams.get('category')
  const validInitialCat = SERVICE_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : 'hospital'

  const [category, setCategory] = useState(validInitialCat)
  const [origin, setOrigin] = useState(null) // { lat, lng, label, source: 'gps' | 'manual' }
  const [radius, setRadius] = useState(5000)
  const [viewMode, setViewMode] = useState('map')
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [attribution, setAttribution] = useState('')
  const [services, setServices] = useState([])
  const [selectedService, setSelectedService] = useState(null)
  const [hasSearched, setHasSearched] = useState(false)

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const markerMapRef = useRef(new Map())
  const abortRef = useRef(null)
  const inFlightKeyRef = useRef('')

  const activeMeta = SERVICE_CATEGORIES.find((c) => c.id === category) || SERVICE_CATEGORIES[0]

  const fetchServices = useCallback(
    async ({ force = false } = {}) => {
      if (!origin) return
      const reqKey = `${origin.lat.toFixed(4)}:${origin.lng.toFixed(4)}:${category}:${radius}`
      if (!force && inFlightKeyRef.current === reqKey) return

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      inFlightKeyRef.current = reqKey

      setLoading(true)
      setErrorMsg('')
      setHasSearched(true)

      try {
        const res = await essentialServicesApi.search({
          lat: origin.lat,
          lng: origin.lng,
          category,
          radius,
          signal: controller.signal,
        })
        const payload = res?.data
        setServices(Array.isArray(payload?.services) ? payload.services : [])
        setAttribution(
          payload?.attribution ||
            'Map data © OpenStreetMap contributors. External results — not community-verified LOCORA listings.',
        )
        setSelectedService(null)
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return
        }
        setServices([])
        setErrorMsg(
          getApiErrorMessage(
            err,
            'We could not load nearby services right now. Please try again in a moment.',
          ),
        )
      } finally {
        if (inFlightKeyRef.current === reqKey) {
          inFlightKeyRef.current = ''
          setLoading(false)
        }
      }
    },
    [origin, category, radius],
  )

  useEffect(() => {
    if (!origin) return
    const id = setTimeout(() => {
      fetchServices()
    }, 0)
    return () => {
      clearTimeout(id)
      abortRef.current?.abort()
    }
  }, [origin, fetchServices])

  const useCurrentLocation = async () => {
    if (locating) return
    setLocating(true)
    setLocationError('')
    try {
      const detected = await detectCurrentLocation()
      setOrigin({
        lat: detected.latitude,
        lng: detected.longitude,
        label: detected.label,
        source: 'gps',
        accuracy: detected.accuracy,
        lowAccuracy: detected.lowAccuracy,
      })
    } catch (err) {
      // Never substitute a wrong/stale district when GPS fails
      setLocationError(err?.message || 'Unable to detect your current location.')
    } finally {
      setLocating(false)
    }
  }

  // Initialize Leaflet Map
  useEffect(() => {
    if (viewMode !== 'map' || !mapContainerRef.current || mapRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: origin ? [origin.lat, origin.lng] : [10.45, 76.25],
      zoom: origin ? 13 : 7,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    map.on('click', (e) => {
      setLocationError('')
      setOrigin({
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
        label: `Manually pinned (${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)})`,
        source: 'manual',
      })
    })

    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    setTimeout(() => map.invalidateSize(), 120)

    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode])

  // Update markers whenever origin, radius, or services change
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()
    markerMapRef.current.clear()

    if (!origin) return

    L.circleMarker([origin.lat, origin.lng], {
      radius: 9,
      fillColor: origin.source === 'gps' ? '#138A4B' : '#0F172A',
      color: '#FFFFFF',
      weight: 3,
      fillOpacity: 1,
    })
      .bindPopup(
        `<strong>${origin.source === 'gps' ? 'Your Current Location (GPS)' : 'Manually Selected Location'}</strong><br/>${origin.label}`,
      )
      .addTo(layer)

    L.circle([origin.lat, origin.lng], {
      radius,
      color: '#138A4B',
      weight: 1.5,
      fillColor: '#138A4B',
      fillOpacity: 0.05,
    }).addTo(layer)

    const symbol = activeMeta.label[0]
    const bounds = [[origin.lat, origin.lng]]
    services.forEach((svc) => {
      const marker = L.marker([svc.latitude, svc.longitude], {
        icon: createServicePin(activeMeta.color, symbol),
      })
      marker.bindPopup(
        `<div style="min-width:180px">
          <div style="font-size:11px;color:#64748B;margin-bottom:2px;">External map listing</div>
          <strong>${svc.name}</strong><br/>
          <span style="font-size:12px;">${svc.distance_km} km away</span>
          ${svc.address ? `<div style="font-size:12px;margin-top:4px;">${svc.address}</div>` : ''}
        </div>`,
      )
      marker.on('click', () => setSelectedService(svc))
      marker.addTo(layer)
      markerMapRef.current.set(svc.id, marker)
      bounds.push([svc.latitude, svc.longitude])
    })

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 })
    } else {
      map.setView([origin.lat, origin.lng], 13)
    }
  }, [origin, radius, services, activeMeta, viewMode])

  const focusServiceOnMap = (svc) => {
    setSelectedService(svc)
    const map = mapRef.current
    const marker = markerMapRef.current.get(svc.id)
    if (map && viewMode === 'map') {
      map.setView([svc.latitude, svc.longitude], 16)
      marker?.openPopup()
    }
  }

  const directionsUrl = (svc) =>
    origin
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${origin.lat}%2C${origin.lng}%3B${svc.latitude}%2C${svc.longitude}`
      : `https://www.openstreetmap.org/?mlat=${svc.latitude}&mlon=${svc.longitude}#map=16/${svc.latitude}/${svc.longitude}`

  return (
    <section className="section" style={{ paddingTop: 28 }}>
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">
              <Navigation size={14} /> Nearby Essential Services
            </span>
            <h1 className="section-title">Find Essential Services Near You</h1>
            <p className="section-subtitle">
              Discover hospitals, petrol stations, parking areas, restaurants, and pharmacies using
              your real GPS location, a manually selected district, or by clicking on the map.
            </p>
          </div>
          <div className="view-toggle">
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'map' ? 'active' : ''}`}
              onClick={() => setViewMode('map')}
            >
              <MapIcon size={16} /> Map View
            </button>
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={16} /> List View
            </button>
          </div>
        </div>

        {/* External data notice */}
        <div
          style={{
            background: '#EFF6FF',
            border: '1px solid #BFDBFE',
            color: '#1E3A8A',
            borderRadius: 12,
            padding: '10px 14px',
            fontSize: '0.84rem',
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertCircle size={16} />
          <span>
            <strong>External Data Notice:</strong> Results below come from OpenStreetMap and are
            separate from community-verified LOCORA listings.
          </span>
        </div>

        {/* Controls */}
        <div className="card" style={{ padding: 16, marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SERVICE_CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={loading}
                  className={`filter-pill ${active ? 'active' : ''}`}
                  onClick={() => setCategory(cat.id)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Icon size={15} /> {cat.label}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={useCurrentLocation}
              disabled={locating}
            >
              <LocateFixed size={15} /> {locating ? 'Detecting location...' : 'Use My Current Location'}
            </button>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 210 }}
              value=""
              onChange={(e) => {
                const preset = KERALA_DISTRICTS.find((d) => d.name === e.target.value)
                if (preset) {
                  setLocationError('')
                  setOrigin({
                    lat: preset.lat,
                    lng: preset.lng,
                    label: `${preset.name} (manually selected)`,
                    source: 'manual',
                  })
                }
              }}
            >
              <option value="">Select district manually...</option>
              {KERALA_DISTRICTS.map((d) => (
                <option key={d.name} value={d.name}>{d.name}</option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={radius}
              disabled={loading}
              onChange={(e) => setRadius(Number(e.target.value))}
            >
              <option value={2000}>Within 2 km</option>
              <option value={5000}>Within 5 km</option>
              <option value={10000}>Within 10 km</option>
              <option value={20000}>Within 20 km</option>
            </select>

            {origin && (
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                <MapPin size={13} style={{ verticalAlign: 'middle' }} />{' '}
                <strong>{origin.source === 'gps' ? 'GPS:' : 'Manual:'}</strong> {origin.label}
                {origin.lowAccuracy ? ' (low accuracy)' : ''} · <strong>{services.length}</strong> results
              </span>
            )}
          </div>

          {locationError && (
            <div style={{ background: '#FEF3C7', color: '#92400E', padding: '10px 12px', borderRadius: 10, fontSize: '0.84rem' }}>
              {locationError}
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            style={{
              background: '#FEE2E2',
              color: '#991B1B',
              borderRadius: 12,
              padding: '12px 16px',
              marginBottom: 18,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={loading || !origin}
              onClick={() => fetchServices({ force: true })}
            >
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'map' ? 'minmax(0, 1.7fr) minmax(280px, 1fr)' : '1fr', gap: 18 }}>
          {viewMode === 'map' && (
            <div className="card" style={{ overflow: 'hidden', minHeight: 460 }}>
              <div ref={mapContainerRef} style={{ width: '100%', height: 480 }} />
              {selectedService && (
                <div style={{ padding: 14, borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div>
                    <span className="badge badge-neutral" style={{ marginBottom: 4 }}>
                      External map listing
                    </span>
                    <strong style={{ display: 'block' }}>{selectedService.name}</strong>
                    <small className="text-muted">
                      {selectedService.distance_km} km away
                      {selectedService.address ? ` · ${selectedService.address}` : ''}
                    </small>
                  </div>
                  <a
                    href={directionsUrl(selectedService)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    <Navigation size={14} /> Directions <ExternalLink size={13} />
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="card" style={{ padding: 16, maxHeight: viewMode === 'map' ? 560 : 'none', overflowY: 'auto' }}>
            <h3 style={{ marginTop: 0, marginBottom: 12 }}>
              {activeMeta.label} {origin && !loading ? `(${services.length})` : ''}
            </h3>

            {!origin ? (
              <div className="state-box" style={{ padding: '24px 12px' }}>
                <LocateFixed size={28} />
                <p>
                  Click <strong>Use My Current Location</strong>, choose a district manually, or tap
                  anywhere on the map to find nearby {activeMeta.label.toLowerCase()}.
                </p>
              </div>
            ) : loading ? (
              <div className="state-box" style={{ padding: '28px 12px' }}>
                <Loader2 size={28} style={{ animation: 'spin 1s linear infinite' }} />
                <p style={{ margin: '10px 0 0', fontWeight: 600 }}>Finding nearby services...</p>
              </div>
            ) : hasSearched && !errorMsg && services.length === 0 ? (
              <div className="state-box" style={{ padding: '24px 12px' }}>
                <MapPin size={28} />
                <p>
                  No {activeMeta.label.toLowerCase()} were found within {radius / 1000} km. Try a
                  larger radius, another category, or retry.
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => fetchServices({ force: true })}
                >
                  <RefreshCw size={13} /> Retry Search
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {services.map((svc) => (
                  <div
                    key={svc.id}
                    onClick={() => focusServiceOnMap(svc)}
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      border: selectedService?.id === svc.id ? '1.5px solid #138A4B' : '1px solid #E2E8F0',
                      cursor: 'pointer',
                      background: selectedService?.id === svc.id ? '#F0FDF4' : '#fff',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                      <strong>{svc.name}</strong>
                      <span className="badge badge-neutral" style={{ flexShrink: 0 }}>
                        {svc.distance_km} km
                      </span>
                    </div>
                    <small style={{ display: 'block', color: '#138A4B', marginTop: 2 }}>
                      {svc.category_label}
                    </small>
                    {svc.address && (
                      <div className="text-muted" style={{ fontSize: '0.82rem', marginTop: 4 }}>
                        <MapPin size={12} style={{ verticalAlign: 'middle' }} /> {svc.address}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6, fontSize: '0.78rem', color: '#475569' }}>
                      {svc.opening_hours && (
                        <span><Clock size={11} style={{ verticalAlign: 'middle' }} /> {svc.opening_hours}</span>
                      )}
                      {svc.phone && (
                        <span><Phone size={11} style={{ verticalAlign: 'middle' }} /> {svc.phone}</span>
                      )}
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <a
                        href={directionsUrl(svc)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline btn-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Navigation size={13} /> Directions
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {attribution && (
              <p className="text-muted" style={{ fontSize: '0.74rem', marginTop: 14, marginBottom: 0 }}>
                {attribution}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

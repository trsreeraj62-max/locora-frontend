import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  AlertCircle,
  BedDouble,
  Building2,
  Bus,
  CheckCircle2,
  Clock,
  Coffee,
  ExternalLink,
  Flame,
  Fuel,
  Gamepad2,
  Hospital,
  Landmark,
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
  Shield,
  ShoppingBag,
  ShoppingCart,
  Stethoscope,
  TestTube2,
  TrainFront,
  UtensilsCrossed,
  Zap,
} from 'lucide-react'
import KeralaLocationSelector from '../../components/KeralaLocationSelector'
import { essentialServicesApi } from '../../services'
import { getApiErrorMessage } from '../../services/api'
import { KERALA_DISTRICTS, detectCurrentLocation } from '../../services/locationService'
import { useAppData } from '../../context/AppDataContext'

const SERVICE_CATEGORIES = [
  { id: 'hospital', label: 'Hospitals', icon: Hospital, color: '#DC2626' },
  { id: 'clinic', label: 'Clinics', icon: Stethoscope, color: '#E11D48' },
  { id: 'pharmacy', label: 'Pharmacies', icon: Pill, color: '#7C3AED' },
  { id: 'lab', label: 'Medical Labs', icon: TestTube2, color: '#9333EA' },
  { id: 'fuel', label: 'Petrol Stations', icon: Fuel, color: '#D97706' },
  { id: 'ev_charging', label: 'EV Charging', icon: Zap, color: '#059669' },
  { id: 'parking', label: 'Parking', icon: ParkingCircle, color: '#0369A1' },
  { id: 'bus_station', label: 'Bus Stations', icon: Bus, color: '#0284C7' },
  { id: 'railway_station', label: 'Railway Stations', icon: TrainFront, color: '#1D4ED8' },
  { id: 'police', label: 'Police Stations', icon: Shield, color: '#1E3A8A' },
  { id: 'fire_station', label: 'Fire & Rescue', icon: Flame, color: '#B91C1C' },
  { id: 'atm', label: 'ATMs', icon: Landmark, color: '#0F766E' },
  { id: 'bank', label: 'Banks', icon: Building2, color: '#115E59' },
  { id: 'restaurant', label: 'Restaurants', icon: UtensilsCrossed, color: '#138A4B' },
  { id: 'cafe', label: 'Cafes', icon: Coffee, color: '#92400E' },
  { id: 'bakery', label: 'Bakeries', icon: UtensilsCrossed, color: '#B45309' },
  { id: 'hotel', label: 'Hotels', icon: BedDouble, color: '#6D28D9' },
  { id: 'resort', label: 'Resorts', icon: BedDouble, color: '#7E22CE' },
  { id: 'homestay', label: 'Homestays', icon: BedDouble, color: '#8B5CF6' },
  { id: 'gaming', label: 'Gaming Centres', icon: Gamepad2, color: '#0F766E' },
  { id: 'entertainment', label: 'Parks & Entertainment', icon: Gamepad2, color: '#15803D' },
  { id: 'supermarket', label: 'Supermarkets', icon: ShoppingCart, color: '#EA580C' },
  { id: 'shopping', label: 'Shopping & Markets', icon: ShoppingBag, color: '#C2410C' },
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
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    selectedDistrict,
    selectedLocality,
    gpsLocation,
    setSelectedDistrict,
    setSelectedLocality,
    setGpsLocation,
  } = useAppData()

  const initialCat = searchParams.get('category')
  const validInitialCat = SERVICE_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : 'hospital'
  const urlDistrict = searchParams.get('district') || ''
  const urlLocality = searchParams.get('locality') || ''

  const [category, setCategory] = useState(validInitialCat)
  const [radius, setRadius] = useState(10000)
  const [viewMode, setViewMode] = useState('map')
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [pinnedOrigin, setPinnedOrigin] = useState(null) // manual map click pin
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [warningMsg, setWarningMsg] = useState('')
  const [attribution, setAttribution] = useState('')
  const [services, setServices] = useState([])
  const [selectedService, setSelectedService] = useState(null)
  const [hasSearched, setHasSearched] = useState(false)

  const effectiveDistrict = urlDistrict || selectedDistrict || ''
  const effectiveLocality = urlLocality || (urlDistrict ? '' : selectedLocality) || ''

  const activeOrigin = useMemo(() => {
    if (pinnedOrigin) return pinnedOrigin
    if (gpsLocation) {
      return {
        lat: gpsLocation.latitude,
        lng: gpsLocation.longitude,
        label: gpsLocation.label,
        source: 'gps',
        lowAccuracy: gpsLocation.lowAccuracy,
      }
    }
    if (effectiveDistrict) {
      const match = KERALA_DISTRICTS.find(
        (d) => d.name.toLowerCase() === effectiveDistrict.toLowerCase(),
      )
      if (match) {
        return {
          lat: match.lat,
          lng: match.lng,
          label: [effectiveLocality, match.name].filter(Boolean).join(', '),
          source: 'manual',
        }
      }
    }
    return null
  }, [pinnedOrigin, gpsLocation, effectiveDistrict, effectiveLocality])

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const markerMapRef = useRef(new Map())
  const abortRef = useRef(null)
  const inFlightKeyRef = useRef('')

  const activeMeta = SERVICE_CATEGORIES.find((c) => c.id === category) || SERVICE_CATEGORIES[0]

  const fetchServices = useCallback(
    async ({ force = false } = {}) => {
      const key = `${activeOrigin ? `${activeOrigin.lat.toFixed(3)}:${activeOrigin.lng.toFixed(3)}` : 'state'}:${effectiveDistrict}:${effectiveLocality}:${category}:${radius}`
      if (!force && inFlightKeyRef.current === key) return

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      inFlightKeyRef.current = key

      setLoading(true)
      setErrorMsg('')
      setWarningMsg('')
      setHasSearched(true)

      try {
        const res = await essentialServicesApi.search({
          lat: activeOrigin?.lat,
          lng: activeOrigin?.lng,
          district: effectiveDistrict,
          locality: effectiveLocality,
          category,
          radius,
          signal: controller.signal,
        })
        const payload = res?.data
        setServices(Array.isArray(payload?.services) ? payload.services : [])
        setWarningMsg(payload?.external_warning || '')
        setAttribution(
          payload?.attribution ||
            'Community-verified LOCORA listings are clearly marked. External results are © OpenStreetMap contributors.',
        )
        setSelectedService(null)
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return
        setServices([])
        setErrorMsg(
          getApiErrorMessage(
            err,
            'We could not load services right now. Please try again in a moment.',
          ),
        )
      } finally {
        if (inFlightKeyRef.current === key) {
          inFlightKeyRef.current = ''
          setLoading(false)
        }
      }
    },
    [activeOrigin, effectiveDistrict, effectiveLocality, category, radius],
  )

  useEffect(() => {
    const id = setTimeout(() => {
      fetchServices()
    }, 60)
    return () => {
      clearTimeout(id)
      abortRef.current?.abort()
    }
  }, [fetchServices])

  const useCurrentLocation = async () => {
    if (locating) return
    setLocating(true)
    setLocationError('')
    try {
      const detected = await detectCurrentLocation()
      setPinnedOrigin(null)
      setGpsLocation(detected)
      if (detected.district) {
        const match = KERALA_DISTRICTS.find(
          (d) => d.name.toLowerCase() === detected.district.toLowerCase(),
        )
        if (match) {
          setSelectedDistrict(match.name)
          setSelectedLocality(detected.locality || '')
        }
      }
    } catch (err) {
      setLocationError(err?.message || 'Unable to detect your current location.')
    } finally {
      setLocating(false)
    }
  }

  const handleDistrictChange = (nextDistrict) => {
    setPinnedOrigin(null)
    setGpsLocation(null)
    setSelectedDistrict(nextDistrict)
    setSelectedLocality('')
    const next = new URLSearchParams(searchParams)
    if (nextDistrict) next.set('district', nextDistrict)
    else next.delete('district')
    next.delete('locality')
    setSearchParams(next)
  }

  const handleLocalityChange = (nextLocality) => {
    setPinnedOrigin(null)
    setSelectedLocality(nextLocality)
    const next = new URLSearchParams(searchParams)
    if (nextLocality) next.set('locality', nextLocality)
    else next.delete('locality')
    setSearchParams(next)
  }

  // Initialize Leaflet Map
  useEffect(() => {
    if (viewMode !== 'map' || !mapContainerRef.current || mapRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: activeOrigin ? [activeOrigin.lat, activeOrigin.lng] : [10.45, 76.25],
      zoom: activeOrigin ? 12 : 7,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    map.on('click', (e) => {
      setLocationError('')
      setPinnedOrigin({
        lat: Number(e.latlng.lat.toFixed(5)),
        lng: Number(e.latlng.lng.toFixed(5)),
        label: `Pinned (${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)})`,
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

  // Render markers
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()
    markerMapRef.current.clear()

    const bounds = []
    if (activeOrigin) {
      L.circleMarker([activeOrigin.lat, activeOrigin.lng], {
        radius: 9,
        fillColor: activeOrigin.source === 'gps' ? '#138A4B' : '#0F172A',
        color: '#FFFFFF',
        weight: 3,
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong>${activeOrigin.source === 'gps' ? 'Your Current Location (GPS)' : 'Selected Area Center'}</strong><br/>${activeOrigin.label}`,
        )
        .addTo(layer)
      bounds.push([activeOrigin.lat, activeOrigin.lng])

      L.circle([activeOrigin.lat, activeOrigin.lng], {
        radius,
        color: '#138A4B',
        weight: 1.5,
        fillColor: '#138A4B',
        fillOpacity: 0.04,
      }).addTo(layer)
    }

    const symbol = activeMeta.label[0]
    services.forEach((svc) => {
      if (!Number.isFinite(Number(svc.latitude)) || !Number.isFinite(Number(svc.longitude))) return
      const pinColor = svc.is_verified_community_listing ? '#075B36' : activeMeta.color
      const marker = L.marker([svc.latitude, svc.longitude], {
        icon: createServicePin(pinColor, symbol),
      })
      marker.bindPopup(
        `<div style="min-width:190px">
          <div style="font-size:11px;color:${svc.is_verified_community_listing ? '#075B36' : '#64748B'};font-weight:700;margin-bottom:2px;">
            ${svc.source_label || 'External map listing'}
          </div>
          <strong>${svc.name}</strong><br/>
          ${svc.distance_km != null ? `<span style="font-size:12px;">${svc.distance_km} km away</span>` : ''}
          ${svc.address ? `<div style="font-size:12px;margin-top:4px;">${svc.address}</div>` : ''}
        </div>`,
      )
      marker.on('click', () => setSelectedService(svc))
      marker.addTo(layer)
      markerMapRef.current.set(svc.id, marker)
      bounds.push([svc.latitude, svc.longitude])
    })

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 })
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 12)
    } else {
      map.setView([10.45, 76.25], 7)
    }
  }, [activeOrigin, radius, services, activeMeta, viewMode])

  const focusServiceOnMap = (svc) => {
    setSelectedService(svc)
    const map = mapRef.current
    const marker = markerMapRef.current.get(svc.id)
    if (map && viewMode === 'map' && svc.latitude != null && svc.longitude != null) {
      map.setView([svc.latitude, svc.longitude], 16)
      marker?.openPopup()
    }
  }

  const directionsUrl = (svc) =>
    activeOrigin
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${activeOrigin.lat}%2C${activeOrigin.lng}%3B${svc.latitude}%2C${svc.longitude}`
      : `https://www.openstreetmap.org/?mlat=${svc.latitude}&mlon=${svc.longitude}#map=16/${svc.latitude}/${svc.longitude}`

  return (
    <section className="section" style={{ paddingTop: 28 }}>
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">
              <Navigation size={14} /> Kerala-Wide Local Services
            </span>
            <h1 className="section-title">Services Across All 14 Kerala Districts</h1>
            <p className="section-subtitle">
              Discover hospitals, clinics, petrol stations, EV charging, parking, banks, ATMs,
              food spots, stays, gaming centres, and emergency services anywhere in Kerala.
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

        {/* Kerala-wide District & Locality Selector */}
        <div style={{ marginBottom: 14 }}>
          <KeralaLocationSelector
            district={effectiveDistrict}
            locality={effectiveLocality}
            onDistrictChange={handleDistrictChange}
            onLocalityChange={handleLocalityChange}
            onUseLocation={useCurrentLocation}
            locating={locating}
            gpsLocation={gpsLocation}
            showGpsButton
            label="Service Area"
            compact
          />
        </div>

        {/* Source notice */}
        <div
          style={{
            background: '#EFF6FF',
            border: '1px solid #BFDBFE',
            color: '#1E3A8A',
            borderRadius: 12,
            padding: '10px 14px',
            fontSize: '0.84rem',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertCircle size={16} />
          <span>
            <strong>Data Sources:</strong> Community-verified LOCORA listings are labeled
            separately from live OpenStreetMap external results.
          </span>
        </div>

        {/* Category Pills + Radius */}
        <div className="card" style={{ padding: 14, marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {SERVICE_CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={loading}
                  className={`filter-pill ${active ? 'active' : ''}`}
                  onClick={() => {
                    setCategory(cat.id)
                    const next = new URLSearchParams(searchParams)
                    next.set('category', cat.id)
                    setSearchParams(next)
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}
                >
                  <Icon size={14} /> {cat.label}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={radius}
              disabled={loading}
              onChange={(e) => setRadius(Number(e.target.value))}
            >
              <option value={2000}>Within 2 km</option>
              <option value={5000}>Within 5 km</option>
              <option value={10000}>Within 10 km</option>
              <option value={20000}>Within 20 km</option>
              <option value={35000}>Within 35 km</option>
            </select>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={loading}
              onClick={() => fetchServices({ force: true })}
            >
              <RefreshCw size={14} /> Refresh
            </button>

            <span className="text-muted" style={{ fontSize: '0.82rem' }}>
              <MapPin size={13} style={{ verticalAlign: 'middle' }} />{' '}
              {activeOrigin ? (
                <>
                  <strong>{activeOrigin.source === 'gps' ? 'GPS:' : 'Selected:'}</strong>{' '}
                  {activeOrigin.label}
                </>
              ) : (
                <strong>All Kerala (14 Districts)</strong>
              )}{' '}
              · <strong>{services.length}</strong> results
            </span>
          </div>

          {locationError && (
            <div style={{ background: '#FEF3C7', color: '#92400E', padding: '10px 12px', borderRadius: 10, fontSize: '0.84rem' }}>
              {locationError}
            </div>
          )}
          {warningMsg && (
            <div style={{ background: '#FEF3C7', color: '#92400E', padding: '10px 12px', borderRadius: 10, fontSize: '0.84rem' }}>
              {warningMsg}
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
              disabled={loading}
              onClick={() => fetchServices({ force: true })}
            >
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'map' ? 'minmax(0, 1.7fr) minmax(290px, 1fr)' : '1fr', gap: 18 }}>
          {viewMode === 'map' && (
            <div className="card" style={{ overflow: 'hidden', minHeight: 460 }}>
              <div ref={mapContainerRef} style={{ width: '100%', height: 500 }} />
              {selectedService && (
                <div style={{ padding: 14, borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div>
                    <span className={`badge ${selectedService.is_verified_community_listing ? 'badge-green' : 'badge-neutral'}`} style={{ marginBottom: 4 }}>
                      {selectedService.source_label || 'External map listing'}
                    </span>
                    <strong style={{ display: 'block' }}>{selectedService.name}</strong>
                    <small className="text-muted">
                      {selectedService.distance_km != null ? `${selectedService.distance_km} km away` : selectedService.district || 'Kerala'}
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

          <div className="card" style={{ padding: 16, maxHeight: viewMode === 'map' ? 580 : 'none', overflowY: 'auto' }}>
            <h3 style={{ marginTop: 0, marginBottom: 12 }}>
              {activeMeta.label} {!loading ? `(${services.length})` : ''}
            </h3>

            {loading ? (
              <div className="state-box" style={{ padding: '28px 12px' }}>
                <Loader2 size={28} style={{ animation: 'spin 1s linear infinite' }} />
                <p style={{ margin: '10px 0 0', fontWeight: 600 }}>Finding nearby services...</p>
              </div>
            ) : hasSearched && !errorMsg && services.length === 0 ? (
              <div className="state-box" style={{ padding: '24px 12px' }}>
                <LocateFixed size={28} />
                <p>
                  No {activeMeta.label.toLowerCase()} found for this selection yet. Try choosing a
                  district, widening the radius, clicking the map, or retrying.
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
                      {svc.distance_km != null ? (
                        <span className="badge badge-neutral" style={{ flexShrink: 0 }}>
                          {svc.distance_km} km
                        </span>
                      ) : (
                        svc.district && (
                          <span className="badge badge-neutral" style={{ flexShrink: 0 }}>
                            {svc.district}
                          </span>
                        )
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <small style={{ color: '#138A4B', fontWeight: 600 }}>{svc.category_label}</small>
                      <span
                        className={`badge ${svc.is_verified_community_listing ? 'badge-green' : 'badge-neutral'}`}
                        style={{ fontSize: '0.68rem', padding: '2px 7px' }}
                      >
                        {svc.is_verified_community_listing ? (
                          <><CheckCircle2 size={10} /> Verified</>
                        ) : (
                          'External OSM'
                        )}
                      </span>
                    </div>
                    {svc.address && (
                      <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: 4 }}>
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

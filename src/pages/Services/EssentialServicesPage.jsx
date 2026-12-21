import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Accessibility,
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
  SlidersHorizontal,
  Stethoscope,
  TestTube2,
  TrainFront,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react'
import KeralaLocationSelector from '../../components/KeralaLocationSelector'
import { essentialServicesApi } from '../../services'
import { getApiErrorMessage } from '../../services/api'
import { KERALA_DISTRICTS } from '../../services/locationService'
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

const RADIUS_OPTIONS = [
  { value: '1000', label: '1 km', scope: 'radius', meters: 1000 },
  { value: '2000', label: '2 km', scope: 'radius', meters: 2000 },
  { value: '5000', label: '5 km', scope: 'radius', meters: 5000 },
  { value: '10000', label: '10 km', scope: 'radius', meters: 10000 },
  { value: '15000', label: '15 km', scope: 'radius', meters: 15000 },
  { value: '25000', label: '25 km', scope: 'radius', meters: 25000 },
  { value: '50000', label: '50 km', scope: 'radius', meters: 50000 },
  { value: '100000', label: '100 km', scope: 'radius', meters: 100000 },
  { value: 'district', label: 'Entire Selected District', scope: 'district', meters: null },
  { value: 'kerala', label: 'Entire Kerala', scope: 'kerala', meters: null },
]

const FACILITY_FILTERS = [
  { id: 'open_now', label: 'Open Now', icon: Clock },
  { id: 'wheelchair', label: 'Wheelchair Accessible', icon: Accessibility },
  { id: 'partial_accessible', label: 'Partially Accessible', icon: Accessibility },
  { id: 'ramp', label: 'Ramp Available', icon: Accessibility },
  { id: 'lift', label: 'Lift Available', icon: Accessibility },
  { id: 'accessible_toilet', label: 'Accessible Toilet', icon: Accessibility },
  { id: 'accessible_parking', label: 'Accessible Parking', icon: ParkingCircle },
  { id: 'free_parking', label: 'Free Parking', icon: ParkingCircle },
]

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function createServicePin(color, symbol) {
  return L.divIcon({
    className: 'custom-locora-marker',
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
    html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);display:grid;place-items:center;color:#fff;font-size:12px;font-weight:800;">${escapeHtml(symbol)}</div>`,
  })
}

export default function EssentialServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    selectedDistrict,
    selectedLocality,
    setSelectedDistrict,
    setSelectedLocality,
  } = useAppData()

  const initialCat = searchParams.get('category')
  const validInitialCat = SERVICE_CATEGORIES.some((c) => c.id === initialCat) ? initialCat : 'hospital'
  const urlDistrict = searchParams.get('district') || ''
  const urlLocality = searchParams.get('locality') || ''

  const [category, setCategory] = useState(validInitialCat)
  const [radiusChoice, setRadiusChoice] = useState('10000')
  const [customKm, setCustomKm] = useState('')
  const [activeFacilities, setActiveFacilities] = useState([])
  const [viewMode, setViewMode] = useState('map')
  const [pinnedOrigin, setPinnedOrigin] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [warningMsg, setWarningMsg] = useState('')
  const [attribution, setAttribution] = useState('')
  const [services, setServices] = useState([])
  const [selectedService, setSelectedService] = useState(null)
  const [hasSearched, setHasSearched] = useState(false)

  const effectiveDistrict = radiusChoice === 'kerala' ? '' : (urlDistrict || selectedDistrict || '')
  const effectiveLocality = radiusChoice === 'kerala' ? '' : (urlLocality || (urlDistrict ? '' : selectedLocality) || '')

  const resolvedRadius = useMemo(() => {
    if (radiusChoice === 'kerala') return { scope: 'kerala', meters: null, label: 'Entire Kerala' }
    if (radiusChoice === 'district') {
      return effectiveDistrict
        ? { scope: 'district', meters: null, label: `Entire ${effectiveDistrict} District` }
        : { scope: 'kerala', meters: null, label: 'Entire Kerala' }
    }
    if (radiusChoice === 'custom') {
      const km = Math.max(0.5, Math.min(200, Number(customKm) || 10))
      return { scope: 'radius', meters: Math.round(km * 1000), label: `Within ${km} km` }
    }
    const found = RADIUS_OPTIONS.find((o) => o.value === radiusChoice) || RADIUS_OPTIONS[3]
    return { scope: found.scope, meters: found.meters, label: `Within ${found.label}` }
  }, [radiusChoice, customKm, effectiveDistrict])

  const activeOrigin = useMemo(() => {
    if (radiusChoice === 'kerala') return null
    if (pinnedOrigin) return pinnedOrigin
    if (effectiveDistrict) {
      const match = KERALA_DISTRICTS.find(
        (d) => d.name.toLowerCase() === effectiveDistrict.toLowerCase(),
      )
      if (match) {
        return {
          lat: match.lat,
          lng: match.lng,
          label: [effectiveLocality, match.name, 'Kerala'].filter(Boolean).join(', '),
          source: 'manual',
        }
      }
    }
    return null
  }, [radiusChoice, pinnedOrigin, effectiveDistrict, effectiveLocality])

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const markerMapRef = useRef(new Map())
  const abortRef = useRef(null)
  const inFlightKeyRef = useRef('')

  const activeMeta = SERVICE_CATEGORIES.find((c) => c.id === category) || SERVICE_CATEGORIES[0]

  const toggleFacility = (id) => {
    setActiveFacilities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const clearAllFilters = () => {
    setActiveFacilities([])
    setPinnedOrigin(null)
    setCustomKm('')
    setRadiusChoice(effectiveDistrict ? 'district' : 'kerala')
  }

  const hasActiveFacilityFilters = activeFacilities.length > 0

  const fetchServices = useCallback(
    async ({ force = false } = {}) => {
      const facKey = [...activeFacilities].sort().join(',')
      const key = `${resolvedRadius.scope}:${resolvedRadius.meters ?? 'all'}:${activeOrigin ? `${activeOrigin.lat.toFixed(3)}:${activeOrigin.lng.toFixed(3)}` : 'state'}:${effectiveDistrict}:${effectiveLocality}:${category}:${facKey}`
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
          radius: resolvedRadius.meters ?? 10000,
          scope: resolvedRadius.scope,
          openNow: activeFacilities.includes('open_now'),
          wheelchair: activeFacilities.includes('wheelchair'),
          partiallyAccessible: activeFacilities.includes('partial_accessible'),
          ramp: activeFacilities.includes('ramp'),
          lift: activeFacilities.includes('lift'),
          accessibleToilet: activeFacilities.includes('accessible_toilet'),
          accessibleParking: activeFacilities.includes('accessible_parking'),
          freeParking: activeFacilities.includes('free_parking'),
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
    [activeOrigin, effectiveDistrict, effectiveLocality, category, resolvedRadius, activeFacilities],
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

  const handleDistrictChange = (nextDistrict) => {
    setPinnedOrigin(null)
    setSelectedDistrict(nextDistrict)
    setSelectedLocality('')
    if (!nextDistrict) {
      setRadiusChoice('kerala')
    } else if (radiusChoice === 'kerala') {
      setRadiusChoice('district')
    }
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
      if (radiusChoice === 'kerala' || radiusChoice === 'district') {
        setRadiusChoice('10000')
      }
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

  // Render markers & radius ring synchronized with filtered services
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
        fillColor: '#0F172A',
        color: '#FFFFFF',
        weight: 3,
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong>Selected Area Center</strong><br/>${escapeHtml(activeOrigin.label)}`,
        )
        .addTo(layer)
      bounds.push([activeOrigin.lat, activeOrigin.lng])

      if (resolvedRadius.scope === 'radius' && resolvedRadius.meters) {
        L.circle([activeOrigin.lat, activeOrigin.lng], {
          radius: resolvedRadius.meters,
          color: '#138A4B',
          weight: 1.5,
          fillColor: '#138A4B',
          fillOpacity: 0.05,
        }).addTo(layer)
      }
    }

    const symbol = activeMeta.label[0]
    services.forEach((svc) => {
      const lat = Number(svc.latitude)
      const lng = Number(svc.longitude)
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return
      const pinColor = svc.is_verified_community_listing ? '#075B36' : activeMeta.color
      const marker = L.marker([lat, lng], {
        icon: createServicePin(pinColor, symbol),
      })
      marker.bindPopup(
        `<div style="min-width:200px">
          <div style="font-size:11px;color:${svc.is_verified_community_listing ? '#075B36' : '#64748B'};font-weight:700;margin-bottom:2px;">
            ${escapeHtml(svc.source_label || 'External map listing')}
          </div>
          <strong>${escapeHtml(svc.name)}</strong><br/>
          ${svc.distance_km != null ? `<span style="font-size:12px;">${svc.distance_km} km away</span>` : ''}
          ${svc.address ? `<div style="font-size:12px;margin-top:4px;">${escapeHtml(svc.address)}</div>` : ''}
        </div>`,
      )
      marker.on('click', () => setSelectedService(svc))
      marker.addTo(layer)
      markerMapRef.current.set(svc.id, marker)
      bounds.push([lat, lng])
    })

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 })
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 12)
    } else {
      map.setView([10.45, 76.25], 7)
    }
  }, [activeOrigin, resolvedRadius, services, activeMeta, viewMode])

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
              Discover hospitals, clinics, petrol stations, EV charging, vehicle parking, banks,
              ATMs, food shops, stays, gaming centres, and emergency services anywhere in Kerala.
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

        {/* Kerala-wide District & Searchable Locality Selector */}
        <div style={{ marginBottom: 14 }}>
          <KeralaLocationSelector
            district={effectiveDistrict}
            locality={effectiveLocality}
            onDistrictChange={handleDistrictChange}
            onLocalityChange={handleLocalityChange}
            showCounts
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
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>
            <strong>Data Sources:</strong> Community-verified LOCORA listings are labeled
            separately from live OpenStreetMap external results. Missing facility or operating-hours
            information is never treated as verified availability.
          </span>
        </div>

        {/* Controls Card: Category Pills + Facilities Filters + Distance / Radius */}
        <div className="card" style={{ padding: 16, marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {SERVICE_CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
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

          {/* Facilities Filters (verified values only) */}
          <div
            style={{
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
              alignItems: 'center',
              paddingTop: 10,
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.84rem', color: '#0F172A' }}>
              <SlidersHorizontal size={14} color="#075B36" /> Facilities:
            </span>
            {FACILITY_FILTERS.map((fac) => {
              const Icon = fac.icon
              const active = activeFacilities.includes(fac.id)
              return (
                <button
                  key={fac.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleFacility(fac.id)}
                  className={`facility-chip ${active ? 'active' : ''}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 14px',
                    borderRadius: 999,
                    border: active ? '1.5px solid #075B36' : '1px solid #CBD5E1',
                    background: active ? '#075B36' : '#fff',
                    color: active ? '#fff' : '#334155',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={14} /> {fac.label}
                </button>
              )
            })}

            {hasActiveFacilityFilters && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={clearAllFilters}
              >
                <X size={13} /> Clear All Filters
              </button>
            )}
          </div>

          {/* Distance & Radius Selector + Status */}
          <div
            style={{
              display: 'flex',
              gap: 12,
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 10,
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <label htmlFor="svc-radius-select" style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0F172A' }}>
                Distance:
              </label>
              <select
                id="svc-radius-select"
                className="form-select"
                style={{ width: 'auto', minWidth: 210 }}
                value={radiusChoice}
                disabled={loading}
                onChange={(e) => {
                  const val = e.target.value
                  setRadiusChoice(val)
                  if (val === 'kerala') {
                    setPinnedOrigin(null)
                    setSelectedDistrict('')
                    setSelectedLocality('')
                    const next = new URLSearchParams(searchParams)
                    next.delete('district')
                    next.delete('locality')
                    setSearchParams(next)
                  }
                }}
              >
                {RADIUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.scope === 'radius' ? `Within ${opt.label}` : opt.label}
                  </option>
                ))}
                <option value="custom">Custom radius (km)...</option>
              </select>

              {radiusChoice === 'custom' && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="number"
                    min="0.5"
                    max="200"
                    step="0.5"
                    className="form-input"
                    style={{ width: 92, padding: '6px 10px' }}
                    placeholder="km"
                    value={customKm}
                    onChange={(e) => setCustomKm(e.target.value)}
                    aria-label="Custom radius in kilometers"
                  />
                  <span className="text-muted" style={{ fontSize: '0.82rem' }}>km</span>
                </div>
              )}

              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={loading}
                onClick={() => fetchServices({ force: true })}
              >
                <RefreshCw size={14} /> Refresh
              </button>
            </div>

            <span className="text-muted" style={{ fontSize: '0.84rem' }}>
              <MapPin size={13} style={{ verticalAlign: 'middle' }} />{' '}
              {activeOrigin ? (
                <>
                  <strong>Selected:</strong> {activeOrigin.label}
                </>
              ) : (
                <strong>All Kerala (14 Districts)</strong>
              )}{' '}
              · {resolvedRadius.label} · <strong>{services.length}</strong> result{services.length === 1 ? '' : 's'}
            </span>
          </div>

          {warningMsg && (
            <div style={{ background: '#FEF3C7', color: '#92400E', padding: '10px 12px', borderRadius: 10, fontSize: '0.84rem' }}>
              {warningMsg}
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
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

        <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'map' ? 'minmax(0, 1.7fr) minmax(300px, 1fr)' : '1fr', gap: 18 }}>
          {viewMode === 'map' && (
            <div className="card" style={{ overflow: 'hidden', minHeight: 460 }}>
              <div ref={mapContainerRef} style={{ width: '100%', height: 520 }} />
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

          <div className="card" style={{ padding: 16, maxHeight: viewMode === 'map' ? 600 : 'none', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
              <h3 style={{ margin: 0 }}>
                {activeMeta.label} {!loading ? `(${services.length})` : ''}
              </h3>
              {hasActiveFacilityFilters && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearAllFilters}>
                  Clear filters
                </button>
              )}
            </div>

            {loading ? (
              <div className="state-box" style={{ padding: '28px 12px' }}>
                <Loader2 size={28} style={{ animation: 'spin 1s linear infinite' }} />
                <p style={{ margin: '10px 0 0', fontWeight: 600 }}>Finding nearby services...</p>
              </div>
            ) : hasSearched && !errorMsg && services.length === 0 ? (
              <div className="state-box" style={{ padding: '24px 12px' }}>
                <LocateFixed size={28} />
                <p style={{ fontWeight: 600, marginBottom: 6 }}>
                  No {activeMeta.label.toLowerCase()} match your current filters.
                </p>
                {hasActiveFacilityFilters && (
                  <p className="text-muted" style={{ fontSize: '0.82rem', marginTop: 0 }}>
                    Only listings with verified operating hours, wheelchair access, or free parking
                    are shown when facility filters are active.
                  </p>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {hasActiveFacilityFilters && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={clearAllFilters}>
                      Clear All Filters
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => fetchServices({ force: true })}
                  >
                    <RefreshCw size={13} /> Retry Search
                  </button>
                </div>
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
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 5 }}>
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
                      {svc.open_status?.is_open === true && (
                        <span className="badge badge-green" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                          {svc.open_status.label || 'Open Now'}
                        </span>
                      )}
                      {svc.wheelchair_accessible === true && (
                        <span className="badge badge-green" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                          Wheelchair Accessible
                        </span>
                      )}
                      {svc.free_parking === true && (
                        <span className="badge badge-green" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                          Free Parking
                        </span>
                      )}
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

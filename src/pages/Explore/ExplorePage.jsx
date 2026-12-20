import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Calendar, MapPin, MapPinPlus, Search } from 'lucide-react'
import KeralaLocationSelector from '../../components/KeralaLocationSelector'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { KERALA_DISTRICTS, detectCurrentLocation, haversineKm } from '../../services/locationService'

export default function ExplorePage() {
  const { isAuthenticated, isContributor } = useAuth()
  const {
    places,
    events,
    selectedPlaceId,
    setSelectedPlaceId,
    selectedDistrict,
    selectedLocality,
    gpsLocation,
    setSelectedDistrict,
    setSelectedLocality,
    setGpsLocation,
    notify,
  } = useAppData()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlQuery = searchParams.get('q') || ''
  const urlDistrict = searchParams.get('district') || ''
  const urlLocality = searchParams.get('locality') || ''
  const urlArea = (searchParams.get('area') || '').toLowerCase().replace('payyannur', 'payyanur')
  const urlCatSlug = searchParams.get('category') || ''
  const eventIdParam = searchParams.get('eventId')

  const [query, setQuery] = useState(urlQuery)
  const [activeCategory, setActiveCategory] = useState('all')
  const [locating, setLocating] = useState(false)

  const effectiveDistrict = urlDistrict || selectedDistrict || ''
  const effectiveLocality = urlLocality || (urlDistrict ? '' : selectedLocality) || ''
  const effectiveQuery = query || urlQuery

  const activeOrigin = useMemo(() => {
    if (gpsLocation?.latitude != null && gpsLocation?.longitude != null) {
      return [gpsLocation.latitude, gpsLocation.longitude]
    }
    if (effectiveDistrict) {
      const match = KERALA_DISTRICTS.find(
        (d) => d.name.toLowerCase() === effectiveDistrict.toLowerCase(),
      )
      if (match) return [match.lat, match.lng]
    }
    return null
  }, [gpsLocation, effectiveDistrict])

  const placesWithDistances = useMemo(() => {
    if (!activeOrigin) return places
    return places.map((p) => {
      if (!p.coordinates) return p
      const km = haversineKm(activeOrigin[0], activeOrigin[1], p.coordinates[0], p.coordinates[1])
      return km !== null ? { ...p, distanceKm: km } : p
    })
  }, [places, activeOrigin])

  const selectedPlace =
    placesWithDistances.find((p) => p.id === selectedPlaceId) || placesWithDistances[0]

  const focusedEvent = eventIdParam
    ? events.find((ev) => String(ev.id) === String(eventIdParam)) || null
    : null

  useEffect(() => {
    if (eventIdParam) {
      const el = document.getElementById('explore-map')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [eventIdParam])

  const handleDistrictChange = (nextDistrict) => {
    setSelectedDistrict(nextDistrict)
    setSelectedLocality('')
    const next = new URLSearchParams(searchParams)
    if (nextDistrict) next.set('district', nextDistrict)
    else next.delete('district')
    next.delete('locality')
    next.delete('area')
    setSearchParams(next)
  }

  const handleLocalityChange = (nextLocality) => {
    setSelectedLocality(nextLocality)
    const next = new URLSearchParams(searchParams)
    if (nextLocality) next.set('locality', nextLocality)
    else next.delete('locality')
    setSearchParams(next)
  }

  const handleUseLocation = async () => {
    if (locating) return
    setLocating(true)
    try {
      const detected = await detectCurrentLocation()
      setGpsLocation(detected)
      if (detected.district) {
        const matched = KERALA_DISTRICTS.find(
          (d) => d.name.toLowerCase() === detected.district.toLowerCase(),
        )
        if (matched) handleDistrictChange(matched.name)
      }
      notify(`GPS detected: ${detected.label}`, 'success')
    } catch (err) {
      notify(err?.message || 'Unable to detect current location.', 'error')
    } finally {
      setLocating(false)
    }
  }

  const clearCategorySlug = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('category')
    setSearchParams(next)
  }

  const handleAddNewPlace = () => {
    navigate('/add-place')
  }

  return (
    <div style={{ paddingTop: 18 }}>
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {focusedEvent && (
          <div
            className="card"
            style={{
              padding: '12px 16px',
              background: '#FDF2F8',
              border: '1px solid #FBCFE8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Calendar size={18} color="#BE123C" />
              <div>
                <strong>{focusedEvent.title}</strong>
                <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                  <MapPin size={12} style={{ verticalAlign: 'middle' }} /> {focusedEvent.location},{' '}
                  {focusedEvent.district} · {focusedEvent.date}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                const next = new URLSearchParams(searchParams)
                next.delete('eventId')
                setSearchParams(next)
              }}
            >
              Clear Event Focus
            </button>
          </div>
        )}

        {/* Kerala-Wide Reusable District & Locality Selector */}
        <KeralaLocationSelector
          district={effectiveDistrict}
          locality={effectiveLocality}
          onDistrictChange={handleDistrictChange}
          onLocalityChange={handleLocalityChange}
          onUseLocation={handleUseLocation}
          locating={locating}
          gpsLocation={gpsLocation}
          showGpsButton
          label="Explore District"
          compact
        />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {urlCatSlug && (
              <button
                type="button"
                className="badge badge-green"
                onClick={clearCategorySlug}
                style={{ border: 'none', cursor: 'pointer' }}
              >
                Category: {urlCatSlug.replace(/-/g, ' ')} ×
              </button>
            )}
          </div>
          {isAuthenticated && isContributor && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleAddNewPlace}>
              <MapPinPlus size={14} /> Add New Place
            </button>
          )}
        </div>

        <div
          className="card"
          style={{
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: -12,
          }}
        >
          <Search size={19} color="#138A4B" />
          <input
            type="text"
            className="form-input"
            style={{ border: 'none', padding: '4px 0', boxShadow: 'none' }}
            placeholder="Search destinations, beaches, waterfalls, districts, or localities across Kerala..."
            value={effectiveQuery}
            onChange={(e) => {
              setQuery(e.target.value)
              const next = new URLSearchParams(searchParams)
              if (e.target.value) next.set('q', e.target.value)
              else next.delete('q')
              setSearchParams(next)
            }}
          />
          {effectiveQuery && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQuery('')
                const next = new URLSearchParams(searchParams)
                next.delete('q')
                setSearchParams(next)
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <ExploreMap
        places={placesWithDistances}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        searchQuery={effectiveQuery}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={setSelectedPlaceId}
        userCoords={gpsLocation ? [gpsLocation.latitude, gpsLocation.longitude] : null}
        userLocationLabel={gpsLocation?.label || null}
        focusedEvent={focusedEvent}
        districtFilter={effectiveDistrict}
        localityFilter={effectiveLocality}
        areaFilter={urlArea}
        categorySlugFilter={urlCatSlug}
      />

      <PlaceDetails place={selectedPlace} />
    </div>
  )
}

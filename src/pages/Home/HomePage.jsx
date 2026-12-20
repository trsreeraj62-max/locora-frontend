import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPinPlus } from 'lucide-react'
import HeroSection from '../../components/HeroSection'
import KeralaLocationSelector from '../../components/KeralaLocationSelector'
import KeralaDiscoverySection from '../../components/KeralaDiscoverySection'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import EventSection from '../../components/EventSection'
import AddPlaceForm from '../../components/AddPlaceForm'
import TripPlannerCard from '../../components/TripPlannerCard'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { KERALA_DISTRICTS, detectCurrentLocation, haversineKm } from '../../services/locationService'

export default function HomePage() {
  const { isAuthenticated, isContributor, updateUserDistrict } = useAuth()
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

  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [locationError, setLocationError] = useState('')
  const [locating, setLocating] = useState(false)
  const locateAbortRef = useRef(null)

  const activeOrigin = useMemo(() => {
    if (gpsLocation?.latitude != null && gpsLocation?.longitude != null) {
      return [gpsLocation.latitude, gpsLocation.longitude]
    }
    if (selectedDistrict) {
      const match = KERALA_DISTRICTS.find(
        (d) => d.name.toLowerCase() === selectedDistrict.toLowerCase(),
      )
      if (match) return [match.lat, match.lng]
    }
    return null
  }, [gpsLocation, selectedDistrict])

  const placesWithDistances = useMemo(() => {
    if (!activeOrigin) return places
    return places.map((p) => {
      const coords = p.coordinates
      if (!coords) return p
      const km = haversineKm(activeOrigin[0], activeOrigin[1], coords[0], coords[1])
      return km !== null ? { ...p, distanceKm: km } : p
    })
  }, [places, activeOrigin])

  const featuredPlace =
    placesWithDistances.find((p) => p.id === selectedPlaceId) || placesWithDistances[0]

  const scrollToExplore = () => {
    const el = document.getElementById('explore-map')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const handleCategorySelect = (catId) => {
    if (catId === 'events') {
      const ev = document.getElementById('events')
      if (ev) ev.scrollIntoView({ behavior: 'smooth' })
      return
    }
    setActiveCategory(catId)
    scrollToExplore()
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    scrollToExplore()
  }

  const handleUseLocation = async () => {
    if (locating) return
    locateAbortRef.current?.abort()
    const controller = new AbortController()
    locateAbortRef.current = controller

    setLocating(true)
    setLocationError('')

    try {
      const detected = await detectCurrentLocation({ signal: controller.signal })
      setGpsLocation(detected)
      if (detected.district) {
        const matched = KERALA_DISTRICTS.find(
          (d) => d.name.toLowerCase() === detected.district.toLowerCase(),
        )
        if (matched) setSelectedDistrict(matched.name)
      }
      if (detected.geocodeError) {
        notify(detected.geocodeError, 'info')
      } else {
        notify(
          `Current location detected: ${detected.label}${detected.lowAccuracy ? ' (low GPS accuracy)' : ''}`,
          'success',
        )
      }
    } catch (err) {
      if (err?.code === 'CANCELLED') return
      setGpsLocation(null)
      setLocationError(err?.message || 'Unable to detect your current location.')
      notify(err?.message || 'Location detection failed.', 'error')
    } finally {
      setLocating(false)
    }
  }

  const handleSelectDistrict = async (districtName) => {
    setSelectedDistrict(districtName)
    setSelectedLocality('')
    setGpsLocation(null)
    setLocationError('')

    if (isAuthenticated) {
      try {
        await updateUserDistrict(districtName)
      } catch {
        // Ignore temporary profile errors
      }
    }
    if (districtName) {
      notify(`Showing discovery across ${districtName} District.`, 'info')
    } else {
      notify('Showing discovery across all 14 districts of Kerala.', 'info')
    }
  }

  const handleAddNewPlaceClick = () => {
    navigate('/add-place')
  }

  const handleSelectCardPlace = (place) => {
    setSelectedPlaceId(place.id)
    const el = document.getElementById('featured-destination')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <HeroSection
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeCategory={activeCategory}
        onSelectCategory={handleCategorySelect}
        onSearchSubmit={handleSearchSubmit}
        onUseLocation={handleUseLocation}
        locating={locating}
        locationInfo={gpsLocation}
        locationError={locationError}
        selectedDistrict={selectedDistrict}
        onSelectDistrict={handleSelectDistrict}
      />

      {/* Kerala-Wide Reusable District & Locality Selector + Add New Place */}
      <section className="section-sm" style={{ paddingBottom: 0 }}>
        <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <KeralaLocationSelector
            district={selectedDistrict}
            locality={selectedLocality}
            onDistrictChange={handleSelectDistrict}
            onLocalityChange={setSelectedLocality}
            onUseLocation={handleUseLocation}
            locating={locating}
            gpsLocation={gpsLocation}
            label="Explore Kerala"
            compact
          />
          {isAuthenticated && isContributor && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleAddNewPlaceClick}>
                <MapPinPlus size={15} /> Add New Place
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Dynamic Kerala-Wide Discovery Sections (Real data only) */}
      <KeralaDiscoverySection
        places={placesWithDistances}
        district={selectedDistrict}
        locality={selectedLocality}
        gpsLocation={gpsLocation}
        onSelectPlace={handleSelectCardPlace}
      />

      <ExploreMap
        places={placesWithDistances}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        searchQuery={searchQuery}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={setSelectedPlaceId}
        userCoords={gpsLocation ? [gpsLocation.latitude, gpsLocation.longitude] : null}
        userLocationLabel={gpsLocation?.label || null}
        districtFilter={selectedDistrict}
        localityFilter={selectedLocality}
      />

      <PlaceDetails place={featuredPlace} />

      <EventSection events={events} />

      {/* Add a New Place Section (Local Contributors & Administrators only) */}
      {isAuthenticated && isContributor && (
        <section className="section-sm" id="add-place">
          <div className="container">
            <AddPlaceForm
              compact
              onSuccess={() => {
                const el = document.getElementById('featured-destination')
                if (el) el.scrollIntoView({ behavior: 'smooth' })
              }}
            />
          </div>
        </section>
      )}

      {/* Trip Planner Showcase */}
      <section className="section-sm" id="trip-planner">
        <div className="container">
          <TripPlannerCard />
        </div>
      </section>

      {/* CTA to Community Features */}
      <section className="section-sm">
        <div className="container">
          <div
            className="card"
            style={{
              padding: '28px 32px',
              background: 'linear-gradient(115deg, #075B36 0%, #138A4B 100%)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h3 style={{ color: '#fff', fontSize: '1.4rem', marginBottom: 4 }}>
                Explore more with LOCORA
              </h3>
              <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.94rem' }}>
                Browse approved community photos, discover live essential services across all 14
                Kerala districts, and plan multi-stop routes.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                style={{ background: '#fff', color: '#075B36' }}
                onClick={() => navigate('/gallery')}
              >
                Photo Gallery
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.35)',
                }}
                onClick={() => navigate(`/services${selectedDistrict ? `?district=${encodeURIComponent(selectedDistrict)}` : ''}`)}
              >
                Essential Services
              </button>
              {isAuthenticated && (
                <button
                  type="button"
                  className="btn"
                  style={{
                    background: 'rgba(255,255,255,0.16)',
                    color: '#fff',
                    borderColor: 'rgba(255,255,255,0.35)',
                  }}
                  onClick={() => navigate('/dashboard')}
                >
                  My Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import HeroSection from '../../components/HeroSection'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import EventSection from '../../components/EventSection'
import AddPlaceForm from '../../components/AddPlaceForm'
import TripPlannerCard from '../../components/TripPlannerCard'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { KERALA_DISTRICTS, detectCurrentLocation, haversineKm } from '../../services/locationService'

export default function HomePage() {
  const { user, isAuthenticated, updateUserDistrict } = useAuth()
  const { places, events, selectedPlaceId, setSelectedPlaceId, notify } = useAppData()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')

  // Distinct state: GPS-detected current location vs manually selected preferred district
  const [gpsLocation, setGpsLocation] = useState(null)
  const [locationError, setLocationError] = useState('')
  const [locating, setLocating] = useState(false)
  const locateAbortRef = useRef(null)

  const [manualDistrict, setManualDistrict] = useState(() => {
    try {
      return user?.district || localStorage.getItem('locora_manual_district') || ''
    } catch {
      return ''
    }
  })

  const activeDistrict = manualDistrict || user?.district || ''

  // Active coordinate origin strictly prefers real GPS coords over manual district center.
  const activeOrigin = useMemo(() => {
    if (gpsLocation?.latitude != null && gpsLocation?.longitude != null) {
      return [gpsLocation.latitude, gpsLocation.longitude]
    }
    if (activeDistrict) {
      const match = KERALA_DISTRICTS.find((d) => d.name.toLowerCase() === activeDistrict.toLowerCase())
      if (match) return [match.lat, match.lng]
    }
    return null
  }, [gpsLocation, activeDistrict])

  // Recalculate true Haversine distances whenever active origin coordinates change.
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
      if (detected.geocodeError) {
        notify(detected.geocodeError, 'info')
      } else {
        notify(
          `Current location detected: ${detected.label}${detected.lowAccuracy ? ' (low GPS accuracy)' : ''}`,
          'success',
        )
      }
      scrollToExplore()
    } catch (err) {
      if (err?.code === 'CANCELLED') return
      // NEVER leave an old GPS location displayed as newly detected after failure
      setGpsLocation(null)
      setLocationError(err?.message || 'Unable to detect your current location.')
      notify(err?.message || 'Location detection failed.', 'error')
    } finally {
      setLocating(false)
    }
  }

  const handleSelectDistrict = async (districtName) => {
    setManualDistrict(districtName)
    // Selecting a district manually does NOT pretend to be GPS-detected location
    setGpsLocation(null)
    setLocationError('')
    try {
      if (districtName) {
        localStorage.setItem('locora_manual_district', districtName)
      } else {
        localStorage.removeItem('locora_manual_district')
      }
    } catch {
      // Ignore storage errors
    }

    if (isAuthenticated) {
      try {
        await updateUserDistrict(districtName)
      } catch {
        // Keep local preference even if profile update temporarily fails
      }
    }
    if (districtName) {
      notify(`District set manually to ${districtName}.`, 'info')
    }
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
        selectedDistrict={activeDistrict}
        onSelectDistrict={handleSelectDistrict}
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
      />

      <PlaceDetails place={featuredPlace} />

      <EventSection events={events} />

      {/* Add a New Place Section */}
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
                Browse approved community photos, find nearby essential services, and manage your
                contributions.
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
                onClick={() => navigate('/services')}
              >
                Essential Services
              </button>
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
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

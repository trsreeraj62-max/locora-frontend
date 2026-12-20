import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, MapPinPlus } from 'lucide-react'
import HeroSection from '../../components/HeroSection'
import AreaDiscoverySection from '../../components/AreaDiscoverySection'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import EventSection from '../../components/EventSection'
import AddPlaceForm from '../../components/AddPlaceForm'
import TripPlannerCard from '../../components/TripPlannerCard'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { KERALA_DISTRICTS, detectCurrentLocation, haversineKm } from '../../services/locationService'

const FOCUS_AREAS = [
  {
    slug: 'kannur',
    title: 'Explore Kannur',
    description: 'Beaches, forts, heritage sites, healthcare, transport, dining, and local services across Kannur.',
  },
  {
    slug: 'payyanur',
    title: 'Explore Payyanur',
    description: 'Destinations, shrines, hospitals, transport hubs, food spots, parks, and services in Payyanur (Payyannur).',
  },
  {
    slug: 'cherupuzha',
    title: 'Explore Cherupuzha',
    description: 'Highland communities, healthcare, fuel stations, eateries, stays, and essential services around Cherupuzha.',
  },
]

export default function HomePage() {
  const { user, isAuthenticated, isContributor, updateUserDistrict } = useAuth()
  const { places, events, selectedPlaceId, setSelectedPlaceId, notify } = useAppData()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [activeArea, setActiveArea] = useState('') // '' = District-wide (All)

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
      setGpsLocation(null)
      setLocationError(err?.message || 'Unable to detect your current location.')
      notify(err?.message || 'Location detection failed.', 'error')
    } finally {
      setLocating(false)
    }
  }

  const handleSelectDistrict = async (districtName) => {
    setManualDistrict(districtName)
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
        // Ignore temporary profile errors
      }
    }
    if (districtName) {
      notify(`District set manually to ${districtName}.`, 'info')
    }
  }

  const handleAddNewPlaceClick = () => {
    if (!isAuthenticated) {
      notify('Please log in or register as a Local Contributor to add a new place.', 'info')
      navigate('/login')
      return
    }
    if (!isContributor) {
      notify('Local Contributor access is required to submit new places, businesses, or events.', 'info')
      return
    }
    navigate('/add-place')
  }

  const handleSelectAreaCardPlace = (place) => {
    setSelectedPlaceId(place.id)
    const el = document.getElementById('featured-destination')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  const visibleAreas = activeArea
    ? FOCUS_AREAS.filter((a) => a.slug === activeArea)
    : FOCUS_AREAS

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

      {/* Equal Area Discovery Bar: Kannur District-wide + Kannur + Payyanur + Cherupuzha */}
      <section className="section-sm" style={{ paddingBottom: 0 }}>
        <div className="container">
          <div
            className="card"
            style={{
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.88rem', color: '#075B36' }}>
                <MapPin size={16} /> Kannur District Focus:
              </span>
              {[
                { id: '', label: 'All Kannur District' },
                { id: 'kannur', label: 'Kannur' },
                { id: 'payyanur', label: 'Payyanur' },
                { id: 'cherupuzha', label: 'Cherupuzha' },
              ].map((tab) => (
                <button
                  key={tab.id || 'all'}
                  type="button"
                  className={`filter-pill ${activeArea === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveArea(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleAddNewPlaceClick}>
              <MapPinPlus size={15} /> + Add New Place
            </button>
          </div>
        </div>
      </section>

      {/* Three Equal-Importance Local Discovery Sections */}
      {visibleAreas.map((area) => (
        <AreaDiscoverySection
          key={area.slug}
          areaSlug={area.slug}
          title={area.title}
          description={area.description}
          places={placesWithDistances}
          onSelectPlace={handleSelectAreaCardPlace}
          onAddNewPlace={handleAddNewPlaceClick}
        />
      ))}

      <ExploreMap
        places={placesWithDistances}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        searchQuery={searchQuery}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={setSelectedPlaceId}
        userCoords={gpsLocation ? [gpsLocation.latitude, gpsLocation.longitude] : null}
        userLocationLabel={gpsLocation?.label || null}
        areaFilter={activeArea}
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
          <TripPlannerCard areaFilter={activeArea} />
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

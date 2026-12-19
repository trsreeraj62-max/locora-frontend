import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import HeroSection from '../../components/HeroSection'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import EventSection from '../../components/EventSection'
import AddPlaceForm from '../../components/AddPlaceForm'
import TripPlannerCard from '../../components/TripPlannerCard'
import { useAppData } from '../../context/AppDataContext'

export default function HomePage() {
  const { places, events, selectedPlaceId, setSelectedPlaceId, notify } = useAppData()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [userCoords, setUserCoords] = useState(null)
  const [locating, setLocating] = useState(false)

  const featuredPlace = places.find((p) => p.id === selectedPlaceId) || places[0]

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

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      notify('Geolocation is not supported on this browser.', 'error')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords([pos.coords.latitude, pos.coords.longitude])
        setLocating(false)
        notify('Location detected! Highlighting nearby Kerala spots.', 'success')
        scrollToExplore()
      },
      () => {
        // Gentle fallback centered on Kerala
        setUserCoords([10.3055, 76.561])
        setLocating(false)
        notify('Using Thrissur / Athirappilly demo location.', 'info')
        scrollToExplore()
      },
      { timeout: 5000 },
    )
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
      />

      <ExploreMap
        places={places}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        searchQuery={searchQuery}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={setSelectedPlaceId}
        userCoords={userCoords}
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

      {/* Gentle CTA to Dashboards */}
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
                Ready to become a Hidden Kerala Local Guide?
              </h3>
              <p style={{ color: 'rgba(255,255,255,0.88)', fontSize: '0.94rem' }}>
                Track your contributions, save secret trails, and explore moderator tools.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                style={{ background: '#fff', color: '#075B36' }}
                onClick={() => navigate('/dashboard')}
              >
                Open User Dashboard
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.35)',
                }}
                onClick={() => navigate('/admin')}
              >
                Open Admin Panel
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

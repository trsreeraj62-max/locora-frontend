import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Calendar, MapPin, MapPinPlus, Search } from 'lucide-react'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'

const AREA_TABS = [
  { id: '', label: 'All Kannur District & Kerala' },
  { id: 'kannur', label: 'Kannur' },
  { id: 'payyanur', label: 'Payyanur' },
  { id: 'cherupuzha', label: 'Cherupuzha' },
]

export default function ExplorePage() {
  const { isAuthenticated, isContributor } = useAuth()
  const { places, events, selectedPlaceId, setSelectedPlaceId, notify } = useAppData()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const urlQuery = searchParams.get('q') || ''
  const urlArea = (searchParams.get('area') || '').toLowerCase().replace('payyannur', 'payyanur')
  const urlCatSlug = searchParams.get('category') || ''
  const eventIdParam = searchParams.get('eventId')

  const [query, setQuery] = useState(urlQuery)
  const [activeCategory, setActiveCategory] = useState('all')

  const effectiveQuery = query || urlQuery
  const selectedPlace = places.find((p) => p.id === selectedPlaceId) || places[0]
  const focusedEvent = eventIdParam
    ? events.find((ev) => String(ev.id) === String(eventIdParam)) || null
    : null

  useEffect(() => {
    if (eventIdParam) {
      const el = document.getElementById('explore-map')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [eventIdParam])

  const setAreaParam = (areaId) => {
    const next = new URLSearchParams(searchParams)
    if (areaId) next.set('area', areaId)
    else next.delete('area')
    setSearchParams(next)
  }

  const clearCategorySlug = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('category')
    setSearchParams(next)
  }

  const handleAddNewPlace = () => {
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

  return (
    <div style={{ paddingTop: 18 }}>
      <div className="container">
        {focusedEvent && (
          <div
            className="card"
            style={{
              padding: '12px 16px',
              marginBottom: 12,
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

        {/* Area Switcher + Add New Place */}
        <div
          className="card"
          style={{
            padding: '12px 16px',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {AREA_TABS.map((t) => (
              <button
                key={t.id || 'all'}
                type="button"
                className={`filter-pill ${urlArea === t.id ? 'active' : ''}`}
                onClick={() => setAreaParam(t.id)}
              >
                {t.label}
              </button>
            ))}
            {urlCatSlug && (
              <button type="button" className="badge badge-green" onClick={clearCategorySlug} style={{ border: 'none', cursor: 'pointer' }}>
                Category: {urlCatSlug.replace(/-/g, ' ')} ×
              </button>
            )}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleAddNewPlace}>
            <MapPinPlus size={14} /> + Add New Place
          </button>
        </div>

        <div
          className="card"
          style={{
            padding: '16px 20px',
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
            placeholder="Search Kannur, Payyanur (Payyannur), Cherupuzha, hospitals, beaches..."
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
        places={places}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        searchQuery={effectiveQuery}
        selectedPlaceId={selectedPlaceId}
        onSelectPlace={setSelectedPlaceId}
        focusedEvent={focusedEvent}
        areaFilter={urlArea}
        categorySlugFilter={urlCatSlug}
      />

      <PlaceDetails place={selectedPlace} />
    </div>
  )
}

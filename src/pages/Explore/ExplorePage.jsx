import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Calendar, MapPin, Search } from 'lucide-react'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import { useAppData } from '../../context/AppDataContext'

export default function ExplorePage() {
  const { places, events, selectedPlaceId, setSelectedPlaceId } = useAppData()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') || ''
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

        {eventIdParam && !focusedEvent && (
          <div
            className="card"
            style={{
              padding: '12px 16px',
              marginBottom: 12,
              background: '#FEF3C7',
              color: '#92400E',
              fontSize: '0.86rem',
            }}
          >
            The requested event location could not be found.
          </div>
        )}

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
            placeholder="Search by place name, waterfall, district, or keyword..."
            value={effectiveQuery}
            onChange={(e) => {
              setQuery(e.target.value)
              if (urlQuery) setSearchParams({})
            }}
          />
          {effectiveQuery && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQuery('')
                setSearchParams({})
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
      />

      <PlaceDetails place={selectedPlace} />
    </div>
  )
}

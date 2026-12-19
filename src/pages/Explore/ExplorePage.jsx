import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import ExploreMap from '../../components/ExploreMap'
import PlaceDetails from '../../components/PlaceDetails'
import { useAppData } from '../../context/AppDataContext'

export default function ExplorePage() {
  const { places, selectedPlaceId, setSelectedPlaceId } = useAppData()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') || ''
  const [query, setQuery] = useState(urlQuery)
  const [activeCategory, setActiveCategory] = useState('all')

  const effectiveQuery = query || urlQuery

  const selectedPlace = places.find((p) => p.id === selectedPlaceId) || places[0]

  return (
    <div style={{ paddingTop: 18 }}>
      <div className="container">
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
      />

      <PlaceDetails place={selectedPlace} />
    </div>
  )
}

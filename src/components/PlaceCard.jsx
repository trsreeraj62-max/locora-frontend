import { Bookmark, Camera, CheckCircle2, MapPin, PlusCircle, Star } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import './PlaceCard.css'

export default function PlaceCard({ place, onSelect }) {
  const { savedPlaceIds, tripPlaceIds, toggleSavePlace, toggleTripPlace } = useAppData()
  const isSaved = savedPlaceIds.includes(place.id)
  const inTrip = tripPlaceIds.includes(place.id)
  const cover = place.images?.[0]

  return (
    <article className="place-card card card-hover">
      <div className="place-card-media" onClick={onSelect}>
        {cover ? (
          <img src={cover} alt={place.name} loading="lazy" />
        ) : (
          <div style={{ width: '100%', height: '100%', minHeight: 160, background: '#E2E8F0', display: 'grid', placeItems: 'center', color: '#64748B' }}>
            <Camera size={28} />
          </div>
        )}
        {place.dataSource === 'external_osm' ? (
          <span className="verified-pill" style={{ background: '#334155', color: '#FFFFFF' }}>
            External Map Data
          </span>
        ) : (
          place.verified && (
            <span className="verified-pill">
              <CheckCircle2 size={13} /> Verified
            </span>
          )
        )}
      </div>

      <div className="place-card-body">
        <div className="pc-top-meta">
          <span className="badge badge-green">{place.subcategory || place.category}</span>
          {place.rating != null && place.reviewCount > 0 ? (
            <span className="pc-rating">
              <Star size={14} fill="#D97706" color="#D97706" />
              <strong>{place.rating}</strong> ({place.reviewCount})
            </span>
          ) : (
            <span className="text-muted" style={{ fontSize: '0.78rem' }}>No reviews</span>
          )}
        </div>

        <h3 className="pc-title" onClick={onSelect}>
          {place.name}
        </h3>
        <p className="pc-loc">
          <MapPin size={13} /> {[place.locality, place.district].filter(Boolean).join(', ') || 'Location unavailable'}
          {place.distanceKm !== null ? ` · ${place.distanceKm} km away` : ''}
        </p>

        <div className="pc-actions">
          <button
            type="button"
            className={`btn btn-sm ${isSaved ? 'btn-dark' : 'btn-outline'}`}
            onClick={() => toggleSavePlace(place.id)}
          >
            <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${inTrip ? 'btn-primary' : 'btn-light'}`}
            onClick={() => toggleTripPlace(place.id)}
          >
            <PlusCircle size={14} />
            {inTrip ? 'In Trip' : 'Add to Trip'}
          </button>
        </div>
      </div>
    </article>
  )
}

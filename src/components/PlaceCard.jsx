import { Bookmark, CheckCircle2, MapPin, PlusCircle, Star } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import './PlaceCard.css'

export default function PlaceCard({ place, onSelect }) {
  const { savedPlaceIds, tripPlaceIds, toggleSavePlace, toggleTripPlace } = useAppData()
  const isSaved = savedPlaceIds.includes(place.id)
  const inTrip = tripPlaceIds.includes(place.id)

  return (
    <article className="place-card card card-hover">
      <div className="place-card-media" onClick={onSelect}>
        <img src={place.images?.[0]} alt={place.name} loading="lazy" />
        <span className="hidden-pill">Hidden {place.hiddenScore}</span>
        {place.verified && (
          <span className="verified-pill">
            <CheckCircle2 size={13} /> Verified
          </span>
        )}
      </div>

      <div className="place-card-body">
        <div className="pc-top-meta">
          <span className="badge badge-green">{place.subcategory || place.category}</span>
          <span className="pc-rating">
            <Star size={14} fill="#D97706" color="#D97706" />
            <strong>{place.rating}</strong> ({place.reviewCount})
          </span>
        </div>

        <h3 className="pc-title" onClick={onSelect}>
          {place.name}
        </h3>
        <p className="pc-loc">
          <MapPin size={13} /> {place.district} · {place.distanceKm} km away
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

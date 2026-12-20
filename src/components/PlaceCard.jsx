import { useState } from 'react'
import { Bookmark, Camera, CheckCircle2, MapPin, PlusCircle, Star } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import './PlaceCard.css'

export default function PlaceCard({ place, onSelect }) {
  const { savedPlaceIds, tripPlaceIds, toggleSavePlace, toggleTripPlace } = useAppData()
  const isSaved = savedPlaceIds.includes(place.id)
  const inTrip = tripPlaceIds.includes(place.id)
  const cover = place.images?.[0] || place.previewImage || null
  const isPreviewImage = !place.hasRealPhotos && Boolean(place.previewImage) && !place.images?.[0]
  const [imgFailed, setImgFailed] = useState(false)

  return (
    <article className="place-card card card-hover">
      <div className="place-card-media" onClick={onSelect}>
        {cover && !imgFailed ? (
          <img
            src={cover}
            alt={isPreviewImage ? `${place.name} (illustrative category preview)` : place.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', minHeight: 160, background: '#E2E8F0', display: 'grid', placeItems: 'center', color: '#64748B' }}>
            <Camera size={28} />
          </div>
        )}
        {isPreviewImage && !imgFailed && (
          <span
            style={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              background: 'rgba(15, 23, 42, 0.72)',
              color: '#F8FAFC',
              padding: '3px 8px',
              borderRadius: 999,
              fontSize: '0.66rem',
              fontWeight: 600,
              letterSpacing: '0.02em',
            }}
            title="Illustrative category preview — no verified site photo uploaded yet"
          >
            Preview Image
          </span>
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

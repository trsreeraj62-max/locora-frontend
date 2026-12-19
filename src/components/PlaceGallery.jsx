import { useState } from 'react'
import './PlaceDetails.css'

export default function PlaceGallery({ images = [], alt }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const safeIndex = activeIndex < images.length ? activeIndex : 0

  if (!images.length) return null

  return (
    <div className="place-gallery">
      <div className="gallery-main">
        <img src={images[safeIndex]} alt={`${alt} view ${safeIndex + 1}`} />
      </div>
      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              className={`gallery-thumb ${idx === safeIndex ? 'active' : ''}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`View photo ${idx + 1}`}
            >
              <img src={img} alt={`${alt} thumbnail ${idx + 1}`} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

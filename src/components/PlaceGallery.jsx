import { useState } from 'react'
import { Camera } from 'lucide-react'
import './PlaceDetails.css'

export default function PlaceGallery({ images = [], alt }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [brokenUrls, setBrokenUrls] = useState({})
  const validImages = images.filter((url) => url && !brokenUrls[url])
  const safeIndex = activeIndex < validImages.length ? activeIndex : 0

  if (!validImages.length) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 280,
          background: '#F1F5F9',
          borderRadius: 16,
          padding: 24,
          color: '#64748B',
          textAlign: 'center',
        }}
      >
        <Camera size={36} />
        <strong style={{ marginTop: 8, color: '#334155' }}>Photograph unavailable</strong>
        <small>The uploaded photo could not be loaded right now.</small>
      </div>
    )
  }

  return (
    <div className="place-gallery">
      <div className="gallery-main">
        <img
          src={validImages[safeIndex]}
          alt={`${alt} view ${safeIndex + 1}`}
          onError={() =>
            setBrokenUrls((prev) => ({ ...prev, [validImages[safeIndex]]: true }))
          }
        />
      </div>
      {validImages.length > 1 && (
        <div className="gallery-thumbs">
          {validImages.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              className={`gallery-thumb ${idx === safeIndex ? 'active' : ''}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`View photo ${idx + 1}`}
            >
              <img
                src={img}
                alt={`${alt} thumbnail ${idx + 1}`}
                loading="lazy"
                onError={() => setBrokenUrls((prev) => ({ ...prev, [img]: true }))}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

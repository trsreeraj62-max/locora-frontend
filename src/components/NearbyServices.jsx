import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Navigation } from 'lucide-react'
import { NEARBY_SERVICE_CARDS } from '../data/mockData'

export default function NearbyServices({ activeCategory, onSelectCategory }) {
  return (
    <div className="nearby-panel card">
      <div className="nearby-panel-head">
        <div>
          <h3>Nearby Services</h3>
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>
            Tap a category to highlight on map
          </span>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onSelectCategory('all')}
        >
          View all
        </button>
      </div>

      <Link
        to="/services"
        className="btn btn-light btn-sm"
        style={{ width: '100%', justifyContent: 'center', marginBottom: 12 }}
      >
        <Navigation size={14} /> Open Essential Services (OSM)
      </Link>

      <div className="nearby-list">
        {NEARBY_SERVICE_CARDS.map((svc) => {
          const isActive = activeCategory === svc.category
          return (
            <button
              key={svc.id}
              type="button"
              className={`nearby-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectCategory(svc.category)}
            >
              <img src={svc.image} alt={svc.title} loading="lazy" />
              <div className="nearby-card-body">
                <strong>{svc.title}</strong>
                <div className="nearby-card-meta">
                  <span className="nearby-count">{svc.count} places</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <MapPin size={11} /> {svc.distance}
                  </span>
                </div>
              </div>
              <ArrowRight size={15} color="#138A4B" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

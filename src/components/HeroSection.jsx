import {
  Award,
  BedDouble,
  Calendar,
  Compass,
  Gamepad2,
  LocateFixed,
  MapPin,
  MoreHorizontal,
  Navigation,
  ParkingCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { CATEGORIES, IMAGE_PATHS } from '../data/mockData'
import { KERALA_DISTRICTS } from '../services/locationService'
import './HeroSection.css'

const CAT_ICONS = {
  all: Compass,
  tourist: MapPin,
  food: UtensilsCrossed,
  parking: ParkingCircle,
  hostels: BedDouble,
  gaming: Gamepad2,
  events: Calendar,
  more: MoreHorizontal,
}

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Verified Places',
    desc: 'Community-checked locations with real photos',
  },
  {
    icon: Award,
    title: 'All 14 Districts',
    desc: 'Kerala-wide discovery from Kasaragod to TVM',
  },
  {
    icon: Navigation,
    title: 'Nearby Services',
    desc: 'Parking, food shops, stays & safe routes',
  },
  {
    icon: Users,
    title: 'Community',
    desc: 'Built by Kerala locals & trusted guides',
  },
]

export default function HeroSection({
  searchQuery,
  setSearchQuery,
  activeCategory,
  onSelectCategory,
  onSearchSubmit,
  onUseLocation,
  locating,
  locationInfo,
  locationError,
  selectedDistrict,
  onSelectDistrict,
}) {
  return (
    <section className="hero">
      <div
        className="hero-bg"
        style={{ backgroundImage: `url(${IMAGE_PATHS.hero})` }}
        aria-hidden="true"
      />
      <div className="hero-overlay" aria-hidden="true" />

      <div className="container hero-inner">
        <div className="hero-content">
          <div className="hero-pill">
            <Sparkles size={14} /> Community-Verified Local Discovery Platform
          </div>

          <h1 className="hero-title">
            Discover Local
            <br />
            <span>LOCORA</span>
          </h1>

          <p className="hero-desc">
            Explore verified places, local businesses, culture events and more, shared by our
            community.
          </p>

          {/* Search Bar */}
          <form className="hero-search" onSubmit={onSearchSubmit}>
            <div className="hero-search-input">
              <Search size={20} className="hs-icon" />
              <input
                type="text"
                placeholder="Search places, food, services and destinations across Kerala..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search destinations in Kerala"
              />
            </div>
            <div className="hero-search-actions">
              <button
                type="button"
                className="btn btn-light hero-locate-btn"
                onClick={onUseLocation}
                disabled={locating}
              >
                <LocateFixed size={17} />
                <span>{locating ? 'Detecting...' : 'Use My Current Location'}</span>
              </button>
              <button type="submit" className="btn btn-primary hero-submit-btn">
                Search
              </button>
            </div>
          </form>

          {/* Optional District Selection & Clear GPS vs Manual Status */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              marginTop: 12,
              fontSize: '0.84rem',
            }}
          >
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(255,255,255,0.16)',
                backdropFilter: 'blur(6px)',
                border: '1px solid rgba(255,255,255,0.32)',
                borderRadius: 999,
                padding: '6px 12px',
                color: '#fff',
              }}
            >
              <MapPin size={14} />
              <span style={{ opacity: 0.9 }}>District (optional):</span>
              <select
                aria-label="Select preferred district"
                value={selectedDistrict || ''}
                onChange={(e) => onSelectDistrict?.(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value="" style={{ color: '#0F172A' }}>All Districts</option>
                {KERALA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name} style={{ color: '#0F172A' }}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>

            {locationInfo?.source === 'gps' && (
              <span
                style={{
                  background: 'rgba(19, 138, 75, 0.9)',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontWeight: 600,
                }}
              >
                GPS Detected: {locationInfo.label}
                {locationInfo.lowAccuracy ? ' (Low accuracy — retry outdoors)' : ''}
              </span>
            )}

            {!locationInfo && selectedDistrict && (
              <span
                style={{
                  background: 'rgba(15, 23, 42, 0.55)',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: 999,
                }}
              >
                Manually selected: {selectedDistrict}
              </span>
            )}

            {locationError && (
              <span
                style={{
                  background: 'rgba(185, 28, 28, 0.9)',
                  color: '#fff',
                  padding: '6px 12px',
                  borderRadius: 999,
                }}
              >
                {locationError}
              </span>
            )}
          </div>

          {/* Category Filter Chips */}
          <div className="hero-categories" role="tablist" aria-label="Filter by category">
            {CATEGORIES.map((cat) => {
              const Icon = CAT_ICONS[cat.id] || Compass
              const active = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`cat-chip ${active ? 'active' : ''}`}
                  onClick={() => onSelectCategory(cat.id)}
                >
                  <Icon size={15} />
                  <span>{cat.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Four Feature Highlights at Hero Bottom */}
        <div className="hero-highlights">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon
            return (
              <div key={item.title} className="highlight-card">
                <span className="highlight-icon">
                  <Icon size={20} />
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.desc}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

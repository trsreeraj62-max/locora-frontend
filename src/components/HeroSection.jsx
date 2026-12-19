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
    title: 'Hidden Score Ranking',
    desc: 'Smart calm-vs-crowd discovery scoring',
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
            <Sparkles size={14} /> Kerala&apos;s Community-Verified Discovery Platform
          </div>

          <h1 className="hero-title">
            Discover the
            <br />
            <span>Hidden Kerala</span>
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
                placeholder="Search waterfalls, tea hills, food shops, hostels..."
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
                <span>{locating ? 'Locating...' : 'Use My Location'}</span>
              </button>
              <button type="submit" className="btn btn-primary hero-submit-btn">
                Search
              </button>
            </div>
          </form>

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

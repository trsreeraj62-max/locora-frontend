import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, MapPin, Navigation } from 'lucide-react'
import { IMAGE_PATHS } from '../data/mockData'
import { isVehicleParkingCategory } from '../utils/normalizeApi'

const SERVICE_DEFS = [
  {
    id: 'waterfalls',
    category: 'waterfalls',
    title: 'Waterfalls',
    image: IMAGE_PATHS.waterfallMain,
    type: 'place',
    match: (p) => (p.categorySlug || '').toLowerCase() === 'waterfalls',
  },
  {
    id: 'food',
    category: 'food',
    title: 'Food Shops',
    image: IMAGE_PATHS.foodKerala,
    type: 'place',
    match: (p) =>
      p.category === 'food' ||
      ['food-shops', 'restaurants', 'cafes', 'bakeries'].includes((p.categorySlug || '').toLowerCase()),
  },
  {
    id: 'parking',
    category: 'parking',
    title: 'Parking',
    image: IMAGE_PATHS.parkingNature,
    type: 'place',
    // Strictly actual vehicle parking facilities — excludes recreational parks, gardens, playgrounds.
    match: (p) =>
      p.category === 'parking' ||
      isVehicleParkingCategory({ slug: p.categorySlug, name: p.subcategory }, p.name),
  },
  {
    id: 'hostels',
    category: 'hostels',
    title: 'Hostels',
    image: IMAGE_PATHS.hostelEco,
    type: 'place',
    match: (p) =>
      p.category === 'hostels' ||
      ['hostels-homestays', 'hotels', 'resorts', 'lodges'].includes((p.categorySlug || '').toLowerCase()),
  },
  {
    id: 'gaming',
    category: 'gaming',
    title: 'Gaming Zones',
    image: IMAGE_PATHS.gamingLounge,
    type: 'place',
    match: (p) =>
      p.category === 'gaming' || (p.categorySlug || '').toLowerCase() === 'gaming-zones',
  },
  {
    id: 'events',
    category: 'events',
    title: 'Events',
    image: IMAGE_PATHS.festivalKerala,
    type: 'event',
  },
]

function nearestDistanceKm(items) {
  let best = null
  for (const item of items) {
    const d = item?.distanceKm
    if (typeof d === 'number' && Number.isFinite(d) && (best === null || d < best)) {
      best = d
    }
  }
  return best
}

export default function NearbyServices({
  places = [],
  events = [],
  activeCategory,
  onSelectCategory,
  onSelectPlace,
  hasUserOrigin = false,
  districtFilter = '',
  localityFilter = '',
}) {
  const scopedPlaces = useMemo(() => {
    const normDist = (districtFilter || '').trim().toLowerCase()
    const normLoc = (localityFilter || '').trim().toLowerCase().replace('payyannur', 'payyanur')
    return places.filter((p) => {
      if (normDist && (p.district || '').trim().toLowerCase() !== normDist) return false
      if (normLoc) {
        const hay = `${p.locality || ''} ${p.area || ''} ${p.address || ''}`.toLowerCase()
        if (!hay.includes(normLoc)) return false
      }
      return true
    })
  }, [places, districtFilter, localityFilter])

  const scopedEvents = useMemo(() => {
    const normDist = (districtFilter || '').trim().toLowerCase()
    const normLoc = (localityFilter || '').trim().toLowerCase().replace('payyannur', 'payyanur')
    return events.filter((ev) => {
      if (normDist && (ev.district || '').trim().toLowerCase() !== normDist) return false
      if (normLoc) {
        const hay = `${ev.location || ''} ${ev.title || ''}`.toLowerCase()
        if (!hay.includes(normLoc)) return false
      }
      return true
    })
  }, [events, districtFilter, localityFilter])

  const cards = useMemo(() => {
    return SERVICE_DEFS.map((def) => {
      if (def.type === 'event') {
        const minDist = hasUserOrigin ? nearestDistanceKm(scopedEvents) : null
        return {
          ...def,
          count: scopedEvents.length,
          unit: scopedEvents.length === 1 ? 'event' : 'events',
          minDist,
          items: scopedEvents,
        }
      }
      const matches = scopedPlaces.filter(def.match)
      const minDist = hasUserOrigin ? nearestDistanceKm(matches) : null
      return {
        ...def,
        count: matches.length,
        unit: matches.length === 1 ? 'place' : 'places',
        minDist,
        items: matches,
      }
    })
  }, [scopedPlaces, scopedEvents, hasUserOrigin])

  const activeCard = cards.find((c) => c.category === activeCategory) || null

  const handleToggle = (catId) => {
    // Support selecting and deselecting categories
    onSelectCategory(activeCategory === catId ? 'all' : catId)
  }

  return (
    <div className="nearby-panel card">
      <div className="nearby-panel-head">
        <div>
          <h3>Nearby Services</h3>
          <span className="text-muted" style={{ fontSize: '0.8rem' }}>
            {districtFilter
              ? `Live database counts in ${[localityFilter, districtFilter].filter(Boolean).join(', ')}`
              : 'Live database counts across Kerala'}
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
        to={`/services${districtFilter ? `?district=${encodeURIComponent(districtFilter)}${localityFilter ? `&locality=${encodeURIComponent(localityFilter)}` : ''}` : ''}`}
        className="btn btn-light btn-sm"
        style={{ width: '100%', justifyContent: 'center', marginBottom: 12 }}
      >
        <Navigation size={14} /> Open Essential Services (OSM)
      </Link>

      <div className="nearby-list">
        {cards.map((svc) => {
          const isActive = activeCategory === svc.category
          const distanceText =
            svc.count === 0
              ? 'No listings'
              : svc.minDist !== null
                ? `${svc.minDist.toFixed(1)} km away`
                : districtFilter
                  ? districtFilter
                  : 'Across Kerala'

          return (
            <button
              key={svc.id}
              type="button"
              className={`nearby-card ${isActive ? 'active' : ''}`}
              aria-pressed={isActive}
              onClick={() => handleToggle(svc.category)}
            >
              <img src={svc.image} alt={svc.title} loading="lazy" />
              <div className="nearby-card-body">
                <strong>{svc.title}</strong>
                <div className="nearby-card-meta">
                  <span className="nearby-count">
                    {svc.count} {svc.unit}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <MapPin size={11} /> {distanceText}
                  </span>
                </div>
              </div>
              <ArrowRight size={15} color="#138A4B" />
            </button>
          )
        })}
      </div>

      {/* Inline synchronized results / empty state for selected Nearby category */}
      {activeCard && activeCard.category === 'events' && (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 12,
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
          }}
        >
          {scopedEvents.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '10px 4px' }}>
              <Calendar size={22} color="#64748B" style={{ marginBottom: 6 }} />
              <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: '#334155', fontWeight: 600 }}>
                No events available in this area right now.
              </p>
              <Link to="/events" className="btn btn-outline btn-sm">
                Explore events in other locations
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ fontSize: '0.84rem' }}>
                Events ({scopedEvents.length})
              </strong>
              {scopedEvents.slice(0, 4).map((ev) => (
                <Link
                  key={ev.id}
                  to={`/events`}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: '#fff',
                    border: '1px solid #E2E8F0',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <strong style={{ fontSize: '0.83rem', display: 'block' }}>{ev.title}</strong>
                  <small className="text-muted">
                    {ev.date} · {ev.district}
                  </small>
                </Link>
              ))}
              <Link to="/events" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }}>
                View all events <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>
      )}

      {activeCard && activeCard.category !== 'events' && (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 12,
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
          }}
        >
          {activeCard.items.length === 0 ? (
            <p className="text-muted" style={{ margin: 0, fontSize: '0.84rem', textAlign: 'center' }}>
              No {activeCard.title.toLowerCase()} found in this area right now.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ fontSize: '0.84rem' }}>
                {activeCard.title} ({activeCard.items.length})
              </strong>
              {activeCard.items.slice(0, 4).map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onSelectPlace?.(pl.id)}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: '#fff',
                    border: '1px solid #E2E8F0',
                    cursor: 'pointer',
                  }}
                >
                  <strong style={{ fontSize: '0.83rem', display: 'block', color: '#0F172A' }}>
                    {pl.name}
                  </strong>
                  <small className="text-muted">
                    {[pl.locality, pl.district].filter(Boolean).join(', ')}
                    {typeof pl.distanceKm === 'number' && hasUserOrigin ? ` · ${pl.distanceKm.toFixed(1)} km` : ''}
                  </small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

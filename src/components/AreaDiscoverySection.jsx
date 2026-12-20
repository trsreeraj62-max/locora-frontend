import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Camera, CheckCircle2, MapPin, MapPinPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const SOURCE_BADGES = {
  admin_verified: { cls: 'badge-green', label: 'Verified' },
  external_osm: { cls: 'badge-neutral', label: 'External Map Data' },
  contributor_submitted: { cls: 'badge-amber', label: 'Community Pending' },
}

export default function AreaDiscoverySection({
  areaSlug,
  title,
  description,
  places = [],
  onSelectPlace,
  onAddNewPlace,
}) {
  const { isAuthenticated, isContributor } = useAuth()
  const [selectedCat, setSelectedCat] = useState('all')

  const areaPlaces = useMemo(
    () => places.filter((p) => (p.area || '').toLowerCase() === areaSlug),
    [places, areaSlug],
  )

  const categoryCounts = useMemo(() => {
    const map = new Map()
    areaPlaces.forEach((p) => {
      const slug = p.categorySlug || p.category || 'other'
      const label = p.subcategory || p.category || 'Other'
      const curr = map.get(slug) || { slug, label, count: 0 }
      curr.count += 1
      map.set(slug, curr)
    })
    return Array.from(map.values()).sort((a, b) => b.count - a.count)
  }, [areaPlaces])

  const filtered = useMemo(() => {
    if (selectedCat === 'all') return areaPlaces
    return areaPlaces.filter((p) => (p.categorySlug || p.category || 'other') === selectedCat)
  }, [areaPlaces, selectedCat])

  const visibleCards = filtered.slice(0, 3)

  return (
    <section className="section-sm" id={`explore-${areaSlug}`}>
      <div className="container">
        <div className="section-header" style={{ marginBottom: 16 }}>
          <div>
            <span className="section-kicker">
              <MapPin size={14} /> Kannur District · {title.replace('Explore ', '')}
            </span>
            <h2 className="section-title">{title}</h2>
            <p className="section-subtitle">{description}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link
              to={`/explore?area=${encodeURIComponent(areaSlug)}${selectedCat !== 'all' ? `&category=${encodeURIComponent(selectedCat)}` : ''}`}
              className="btn btn-outline btn-sm"
            >
              View More ({filtered.length}) <ArrowRight size={14} />
            </Link>
            {isAuthenticated && isContributor && onAddNewPlace && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onAddNewPlace}>
                <MapPinPlus size={14} /> Add New Place
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Chips */}
        {categoryCounts.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
            <button
              type="button"
              className={`filter-pill ${selectedCat === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCat('all')}
            >
              All ({areaPlaces.length})
            </button>
            {categoryCounts.slice(0, 10).map((cat) => (
              <button
                key={cat.slug}
                type="button"
                className={`filter-pill ${selectedCat === cat.slug ? 'active' : ''}`}
                onClick={() => setSelectedCat(cat.slug)}
              >
                {cat.label} ({cat.count})
              </button>
            ))}
          </div>
        )}

        {visibleCards.length === 0 ? (
          <div className="state-box" style={{ padding: 24 }}>
            <MapPin size={26} />
            <p>No listings available in this category for {title.replace('Explore ', '')} yet.</p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            {visibleCards.map((place) => {
              const srcBadge = SOURCE_BADGES[place.dataSource] || SOURCE_BADGES.contributor_submitted
              const cover = place.images?.[0]
              return (
                <article
                  key={place.id}
                  className="card card-hover"
                  style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', cursor: 'pointer' }}
                  onClick={() => onSelectPlace?.(place)}
                >
                  {cover ? (
                    <img src={cover} alt={place.name} loading="lazy" style={{ width: '100%', height: 150, objectFit: 'cover' }} />
                  ) : (
                    <div style={{ height: 110, background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: '#64748B', fontSize: '0.8rem' }}>
                      <Camera size={18} /> No photo uploaded
                    </div>
                  )}
                  <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-green">{place.subcategory || place.category}</span>
                      <span className={`badge ${srcBadge.cls}`}>
                        {place.dataSource === 'admin_verified' && <CheckCircle2 size={11} />} {srcBadge.label}
                      </span>
                    </div>
                    <strong style={{ fontSize: '1rem', color: '#0F172A' }}>{place.name}</strong>
                    <div className="text-muted" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={12} /> {[place.locality, 'Kannur District'].filter(Boolean).join(', ')}
                      {place.distanceKm != null ? ` · ${place.distanceKm} km` : ''}
                    </div>
                    {place.shortDescription && (
                      <p className="text-muted" style={{ fontSize: '0.82rem', margin: 0, lineHeight: 1.45 }}>
                        {place.shortDescription}
                      </p>
                    )}
                    <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                      <span style={{ color: '#075B36', fontWeight: 700, fontSize: '0.82rem' }}>
                        View Details →
                      </span>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}

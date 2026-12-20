import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import PlaceCard from './PlaceCard'

const DISCOVERY_GROUPS = [
  {
    id: 'tourist',
    title: 'Tourist Destinations & Nature',
    description: 'Beaches, waterfalls, hill stations, viewpoints, forts, and heritage places.',
    slugs: [
      'tourist-destinations', 'beaches', 'hidden-beaches', 'waterfalls', 'hill-stations',
      'viewpoints', 'trekking-hiking', 'backwaters-lakes', 'forts-monuments',
      'heritage-culture', 'religious-places', 'parks',
    ],
  },
  {
    id: 'hidden',
    title: 'Hidden Places',
    description: 'Lesser-known local spots shared by the Kerala community.',
    slugs: ['hidden-places', 'hidden-beaches'],
  },
  {
    id: 'food',
    title: 'Restaurants & Food',
    description: 'Restaurants, cafes, bakeries, and local food spots.',
    slugs: ['restaurants', 'cafes', 'bakeries', 'food-shops'],
  },
  {
    id: 'stays',
    title: 'Hotels & Accommodation',
    description: 'Hotels, resorts, homestays, hostels, and lodges.',
    slugs: ['hotels', 'resorts', 'hostels-homestays', 'lodges'],
  },
  {
    id: 'healthcare',
    title: 'Hospitals & Healthcare',
    description: 'Hospitals, clinics, pharmacies, and medical laboratories.',
    slugs: ['hospitals', 'clinics', 'pharmacies', 'medical-labs'],
  },
  {
    id: 'transport',
    title: 'Petrol Stations, Parking & Transport',
    description: 'Fuel stations, EV charging, parking, bus & railway stations, police & fire rescue.',
    slugs: ['petrol-pumps', 'ev-charging', 'parking-facilities', 'bus-stations', 'railway-stations', 'police-stations', 'fire-rescue', 'taxi-services', 'vehicle-repair'],
  },
  {
    id: 'finance_shopping',
    title: 'ATMs, Banks & Shopping',
    description: 'ATMs, banks, supermarkets, and local markets.',
    slugs: ['atms', 'banks', 'supermarkets', 'shopping-markets'],
  },
  {
    id: 'entertainment',
    title: 'Entertainment & Gaming Centres',
    description: 'Gaming zones, recreation parks, and sports facilities.',
    slugs: ['gaming-zones', 'sports-facilities', 'parks'],
  },
]

export default function KeralaDiscoverySection({
  places,
  district = '',
  locality = '',
  gpsLocation = null,
  onSelectPlace,
}) {
  const navigate = useNavigate()
  const { isAuthenticated, isContributor } = useAuth()

  const scopedPlaces = useMemo(() => {
    const dNorm = (district || '').trim().toLowerCase()
    const lNorm = (locality || '').trim().toLowerCase().replace('payyannur', 'payyanur')

    return places.filter((p) => {
      if (dNorm && (p.district || '').trim().toLowerCase() !== dNorm) return false
      if (lNorm) {
        const hay = `${p.locality || ''} ${p.area || ''} ${p.address || ''}`.toLowerCase()
        if (!hay.includes(lNorm)) return false
      }
      return true
    })
  }, [places, district, locality])

  // Nearby sorted list when GPS or selected district center computed distances
  const nearbyPlaces = useMemo(() => {
    if (!gpsLocation && !district) return []
    return scopedPlaces
      .filter((p) => p.distanceKm !== null && Number.isFinite(p.distanceKm))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6)
  }, [scopedPlaces, gpsLocation, district])

  const groupedSections = useMemo(() => {
    return DISCOVERY_GROUPS.map((group) => {
      const matches = scopedPlaces.filter((p) =>
        group.slugs.includes((p.categorySlug || '').toLowerCase()),
      )
      return { ...group, items: matches }
    }).filter((g) => g.items.length > 0)
  }, [scopedPlaces])

  const scopeLabel = [locality, district || 'All Kerala'].filter(Boolean).join(', ')

  const openMore = (categorySlug = '') => {
    const params = new URLSearchParams()
    if (district) params.set('district', district)
    if (locality) params.set('locality', locality)
    if (categorySlug) params.set('category', categorySlug)
    navigate(`/explore?${params.toString()}`)
  }

  return (
    <section className="section-sm" id="kerala-discovery">
      <div className="container" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <span className="section-kicker">
              <MapPin size={14} /> Kerala-Wide Local Discovery
            </span>
            <h2 className="section-title" style={{ marginBottom: 4 }}>
              Discover {scopeLabel}
            </h2>
            <p className="section-subtitle" style={{ margin: 0 }}>
              Showing {scopedPlaces.length} real listing{scopedPlaces.length === 1 ? '' : 's'}
              {district ? ` in ${scopeLabel}` : ' across all 14 districts of Kerala'}. External map entries are clearly marked.
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => openMore()}>
            View All on Map <ArrowRight size={14} />
          </button>
        </div>

        {/* Empty state when a selected district/locality has no saved DB listings yet */}
        {scopedPlaces.length === 0 && (
          <div className="card state-box" style={{ padding: 28 }}>
            <MapPin size={30} />
            <h3 style={{ margin: '8px 0 4px' }}>No saved listings yet for {scopeLabel}</h3>
            <p style={{ maxWidth: 520, margin: '0 auto 14px' }}>
              LOCORA never invents fake places. You can search live OpenStreetMap essential services
              in {scopeLabel} or switch back to All Kerala.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => navigate(`/services?district=${encodeURIComponent(district || '')}&locality=${encodeURIComponent(locality || '')}`)}
              >
                Find Live Services in {locality || district || 'Kerala'}
              </button>
              {isAuthenticated && isContributor && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => navigate('/add-place')}
                >
                  Add New Place
                </button>
              )}
            </div>
          </div>
        )}

        {/* Nearby Recommendations (only when real distance Origin exists) */}
        {nearbyPlaces.length > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.18rem' }}>
                  {gpsLocation?.source === 'gps' ? 'Nearby Your GPS Location' : `Around ${district}`}
                </h3>
                <small className="text-muted">Sorted by actual Haversine distance from your origin.</small>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => openMore()}>
                See All <ArrowRight size={14} />
              </button>
            </div>
            <div className="places-list-grid">
              {nearbyPlaces.slice(0, 3).map((place) => (
                <PlaceCard key={place.id} place={place} onSelect={() => onSelectPlace(place)} />
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Real-Data Category Sections */}
        {groupedSections.map((group) => (
          <div key={group.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.16rem' }}>
                  {group.title} <span className="text-muted" style={{ fontWeight: 500, fontSize: '0.9rem' }}>({group.items.length})</span>
                </h3>
                <small className="text-muted">{group.description}</small>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  const firstSlug = group.items[0]?.categorySlug || ''
                  openMore(group.items.length > 3 ? '' : firstSlug)
                }}
              >
                View More <ArrowRight size={14} />
              </button>
            </div>
            <div className="places-list-grid">
              {group.items.slice(0, 3).map((place) => (
                <PlaceCard key={place.id} place={place} onSelect={() => onSelectPlace(place)} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

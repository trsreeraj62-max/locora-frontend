import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { List, Map as MapIcon, MapPin, MapPinOff, Navigation, SlidersHorizontal, Star } from 'lucide-react'
import { KERALA_CENTER } from '../data/mockData'
import { isValidCoordinatePair, isVehicleParkingCategory } from '../utils/normalizeApi'
import NearbyServices from './NearbyServices'
import PlaceCard from './PlaceCard'
import ReportLocationModal from './ReportLocationModal'
import './ExploreMap.css'

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Destinations' },
  { id: 'hidden', label: 'Hidden Places' },
  { id: 'tourist', label: 'Tourist Places' },
  { id: 'beaches', label: 'Beaches' },
  { id: 'waterfalls', label: 'Waterfalls' },
  { id: 'hills', label: 'Hill Stations' },
  { id: 'nature', label: 'Nature & Parks' },
  { id: 'historical', label: 'Historical & Forts' },
  { id: 'religious', label: 'Religious & Cultural' },
  { id: 'food', label: 'Food & Cafes' },
  { id: 'hostels', label: 'Hotels & Stays' },
  { id: 'parking', label: 'Parking' },
  { id: 'gaming', label: 'Gaming Zones' },
]

const CATEGORY_COLORS = {
  tourist: { bg: '#075B36', symbol: 'T' },
  food: { bg: '#D97706', symbol: 'F' },
  parking: { bg: '#0369A1', symbol: 'P' },
  hostels: { bg: '#6D28D9', symbol: 'H' },
  gaming: { bg: '#0F766E', symbol: 'G' },
  events: { bg: '#BE123C', symbol: 'E' },
  more: { bg: '#475569', symbol: '•' },
}

const FACILITY_FILTERS = [
  { id: 'open_now', label: 'Open Now' },
  { id: 'wheelchair', label: 'Wheelchair Accessible' },
  { id: 'partial_accessible', label: 'Partially Accessible' },
  { id: 'ramp', label: 'Ramp Available' },
  { id: 'lift', label: 'Lift Available' },
  { id: 'accessible_toilet', label: 'Accessible Toilet' },
  { id: 'accessible_parking', label: 'Accessible Parking' },
  { id: 'free_parking', label: 'Free Parking' },
]

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function createPinIcon(category, active = false) {
  const style = CATEGORY_COLORS[category] || CATEGORY_COLORS.tourist
  const size = active ? 42 : 34
  return L.divIcon({
    className: 'custom-locora-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<div class="locora-pin" style="background:${style.bg};width:${size}px;height:${size}px;${active ? 'transform:rotate(-45deg) scale(1.08);border-color:#9BF2B6;' : ''}"><span>${style.symbol}</span></div>`,
  })
}

export default function ExploreMap({
  places,
  events = [],
  activeCategory,
  onCategoryChange,
  searchQuery,
  selectedPlaceId,
  onSelectPlace,
  focusedEvent,
  areaFilter = '',
  districtFilter = '',
  localityFilter = '',
  categorySlugFilter = '',
}) {
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const markersLayerRef = useRef(null)

  const [viewMode, setViewMode] = useState('map')
  const [radiusKm, setRadiusKm] = useState(1000)
  const [activeFacilities, setActiveFacilities] = useState([])
  const [locationReportPlace, setLocationReportPlace] = useState(null)

  const toggleFacility = (id) => {
    setActiveFacilities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const filteredPlaces = useMemo(() => {
    const normDistrict = (districtFilter || '').trim().toLowerCase()
    const normLocality = (localityFilter || '').trim().toLowerCase().replace('payyannur', 'payyanur')
    const normArea = areaFilter ? areaFilter.toLowerCase().replace('payyannur', 'payyanur') : ''
    return places.filter((p) => {
      if (normDistrict && (p.district || '').trim().toLowerCase() !== normDistrict) {
        return false
      }
      if (normLocality) {
        const locHay = `${p.locality || ''} ${p.area || ''} ${p.address || ''}`.toLowerCase()
        if (!locHay.includes(normLocality)) return false
      }
      if (normArea && !normLocality) {
        const areaHay = `${p.area || ''} ${p.locality || ''}`.toLowerCase()
        if (!areaHay.includes(normArea)) return false
      }
      if (categorySlugFilter && (p.categorySlug || '').toLowerCase() !== categorySlugFilter.toLowerCase()) {
        return false
      }
      if (activeCategory !== 'all') {
        const slug = (p.categorySlug || '').toLowerCase()
        if (activeCategory === 'events') return false
        else if (activeCategory === 'hidden' && !['hidden-places', 'hidden-beaches'].includes(slug)) return false
        else if (activeCategory === 'beaches' && !['beaches', 'hidden-beaches'].includes(slug)) return false
        else if (activeCategory === 'waterfalls' && slug !== 'waterfalls') return false
        else if (activeCategory === 'hills' && !['hill-stations', 'viewpoints', 'trekking-hiking'].includes(slug)) return false
        else if (activeCategory === 'nature' && !['parks', 'backwaters-lakes', 'trekking-hiking', 'viewpoints'].includes(slug)) return false
        else if (activeCategory === 'historical' && !['forts-monuments', 'heritage-culture'].includes(slug)) return false
        else if (activeCategory === 'religious' && slug !== 'religious-places') return false
        else if (activeCategory === 'parking') {
          if (!isVehicleParkingCategory({ slug: p.categorySlug, name: p.subcategory }, p.name)) return false
        } else if (['tourist', 'food', 'hostels', 'gaming'].includes(activeCategory) && p.category !== activeCategory) return false
      }
      if (searchQuery?.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const qNorm = q.replace('payyannur', 'payyanur')
        const hay = `${p.name} ${p.district || ''} ${p.locality || ''} ${p.area || ''} ${p.subcategory || ''} ${p.description || ''} ${p.shortDescription || ''}`.toLowerCase()
        if (!hay.includes(q) && !hay.includes(qNorm)) return false
      }
      if (radiusKm < 1000 && p.distanceKm !== null && p.distanceKm > radiusKm) return false
      const ad = p.accessibilityDetails || {}
      if (activeFacilities.includes('open_now') && p.openNow !== true) return false
      if (activeFacilities.includes('wheelchair') && p.wheelchairAccessible !== true && ad.level !== 'yes') return false
      if (activeFacilities.includes('partial_accessible') && ad.level !== 'partial') return false
      if (activeFacilities.includes('ramp') && ad.ramp !== 'yes') return false
      if (activeFacilities.includes('lift') && ad.lift !== 'yes') return false
      if (activeFacilities.includes('accessible_toilet') && ad.accessible_toilet !== 'yes') return false
      if (activeFacilities.includes('accessible_parking') && ad.accessible_parking !== 'yes') return false
      if (activeFacilities.includes('free_parking') && p.freeParking !== true) return false
      return true
    })
  }, [places, districtFilter, localityFilter, areaFilter, categorySlugFilter, activeCategory, searchQuery, radiusKm, activeFacilities])

  // Initialize Leaflet Map once
  useEffect(() => {
    if (viewMode !== 'map' || !mapContainerRef.current) return
    if (mapRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: KERALA_CENTER,
      zoom: 8,
      zoomControl: true,
      scrollWheelZoom: false,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      className: 'kerala-map-tiles',
      maxZoom: 18,
    }).addTo(map)

    markersLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    const resizeTimer = setTimeout(() => {
      if (mapRef.current === map && mapContainerRef.current) {
        try {
          map.invalidateSize()
        } catch {
          // Ignore if map was already unmounted during rapid route change
        }
      }
    }, 120)

    return () => {
      clearTimeout(resizeTimer)
      map.remove()
      mapRef.current = null
      markersLayerRef.current = null
    }
  }, [viewMode])

  // Update markers whenever filtered places or selectedPlaceId change
  useEffect(() => {
    const map = mapRef.current
    const layer = markersLayerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    // Event marker when navigated from Events section with exact coordinates
    let focusedEventCoords = null
    if (
      focusedEvent &&
      Number.isFinite(Number(focusedEvent.latitude)) &&
      Number.isFinite(Number(focusedEvent.longitude))
    ) {
      focusedEventCoords = [Number(focusedEvent.latitude), Number(focusedEvent.longitude)]
      const evMarker = L.marker(focusedEventCoords, {
        icon: createPinIcon('events', true),
      })
      evMarker.bindPopup(
        `<div class="map-popup-card">
          ${focusedEvent.image ? `<img src="${escapeHtml(focusedEvent.image)}" alt="${escapeHtml(focusedEvent.title)}" />` : ''}
          <div class="map-popup-body">
            <span class="map-popup-cat">Event · ${escapeHtml(focusedEvent.district)}</span>
            <strong>${escapeHtml(focusedEvent.title)}</strong>
            <div class="map-popup-meta">
              <span>${escapeHtml(focusedEvent.date)}</span>
              <span>${escapeHtml(focusedEvent.location)}</span>
            </div>
          </div>
        </div>`,
      )
      evMarker.addTo(layer)
      evMarker.openPopup()
    }

    const bounds = []
    filteredPlaces.forEach((place) => {
      if (!place.coordinates || !isValidCoordinatePair(place.coordinates[0], place.coordinates[1])) return
      const isSelected = String(place.id) === String(selectedPlaceId)
      const marker = L.marker(place.coordinates, {
        icon: createPinIcon(place.category, isSelected),
      })

      const popupHtml = `
        <div class="map-popup-card">
          ${place.images?.[0] ? `<img src="${escapeHtml(place.images[0])}" alt="${escapeHtml(place.name)}" />` : ''}
          <div class="map-popup-body">
            <span class="map-popup-cat">${escapeHtml(place.subcategory || place.category)} · ${escapeHtml(place.district || 'Kerala')}</span>
            <strong>${escapeHtml(place.name)}</strong>
            <div class="map-popup-meta">
              ${place.rating !== null && place.reviewCount > 0 ? `<span>★ ${escapeHtml(place.rating)}</span>` : '<span>No reviews</span>'}
              ${place.distanceKm !== null ? `<span>${escapeHtml(place.distanceKm)} km</span>` : ''}
            </div>
            <div style="font-size:10px;color:#64748B;margin-top:3px;">
              ${place.dataSource === 'external_osm' ? 'External Map Data (OSM)' : escapeHtml(place.verificationLabel || 'Pending')}
            </div>
          </div>
        </div>
      `
      marker.bindPopup(popupHtml)
      marker.on('click', () => {
        onSelectPlace(place.id)
      })
      marker.addTo(layer)
      bounds.push(place.coordinates)
    })

    if (activeCategory === 'events') {
      const normDist = (districtFilter || '').trim().toLowerCase()
      const normLoc = (localityFilter || '').trim().toLowerCase()
      events
        .filter((ev) => {
          if (normDist && (ev.district || '').trim().toLowerCase() !== normDist) return false
          if (normLoc && !`${ev.location || ''} ${ev.title || ''}`.toLowerCase().includes(normLoc)) return false
          return true
        })
        .forEach((ev) => {
          if (!isValidCoordinatePair(ev.latitude, ev.longitude)) return
          const coords = [Number(ev.latitude), Number(ev.longitude)]
          L.marker(coords, { icon: createPinIcon('events', true) })
            .bindPopup(
              `<div class="map-popup-card"><div class="map-popup-body"><span class="map-popup-cat">Event · ${escapeHtml(ev.district || 'Kerala')}</span><strong>${escapeHtml(ev.title)}</strong><div class="map-popup-meta"><span>${escapeHtml(ev.date)}</span></div></div></div>`,
            )
            .addTo(layer)
          bounds.push(coords)
        })
    }

    if (focusedEventCoords) {
      map.setView(focusedEventCoords, 14)
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 12 })
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 13)
    }
  }, [filteredPlaces, events, activeCategory, districtFilter, localityFilter, selectedPlaceId, focusedEvent, onSelectPlace, viewMode])

  const selectedPlace = places.find((p) => String(p.id) === String(selectedPlaceId))

  return (
    <section className="section explore-section" id="explore-map">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">
              <Navigation size={14} /> Interactive Discovery Map
            </span>
            <h2 className="section-title">Explore Kerala Around You</h2>
            <p className="section-subtitle">
              Filter verified hidden destinations, local food shops, parking bays, stays, and
              cultural spots across Kerala using OpenStreetMap.
            </p>
          </div>

          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'map' ? 'active' : ''}`}
              onClick={() => setViewMode('map')}
            >
              <MapIcon size={16} /> Map View
            </button>
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={16} /> List View
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="map-filter-bar card">
          <div className="filter-cats">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`filter-pill ${activeCategory === opt.id ? 'active' : ''}`}
                onClick={() => onCategoryChange(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="filter-row-bottom">
            <div className="facility-checks">
              <span className="filter-label-inline">
                <SlidersHorizontal size={14} /> Facilities:
              </span>
              {FACILITY_FILTERS.map((fac) => (
                <button
                  key={fac.id}
                  type="button"
                  aria-pressed={activeFacilities.includes(fac.id)}
                  className={`facility-chip ${activeFacilities.includes(fac.id) ? 'active' : ''}`}
                  onClick={() => toggleFacility(fac.id)}
                >
                  {fac.label}
                </button>
              ))}
              {(activeFacilities.length > 0 || activeCategory !== 'all' || radiusKm < 1000) && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    onCategoryChange('all')
                    setActiveFacilities([])
                    setRadiusKm(1000)
                  }}
                >
                  Clear All Filters
                </button>
              )}
            </div>

            <div className="radius-control">
              <label htmlFor="radius-select">Radius:</label>
              <select
                id="radius-select"
                className="radius-select"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
              >
                <option value={5}>Within 5 km</option>
                <option value={10}>Within 10 km</option>
                <option value={25}>Within 25 km</option>
                <option value={100}>Within 100 km</option>
                <option value={1000}>All Kerala</option>
              </select>
              <span className="result-count">{filteredPlaces.length} spots</span>
            </div>
          </div>
        </div>

        {/* Main Map + Nearby Services Grid */}
        <div className="explore-grid">
          <div className="explore-main">
            {viewMode === 'map' ? (
              <div className="map-shell card">
                <div ref={mapContainerRef} className="leaflet-map-box" />

                {/* Floating legend */}
                <div className="map-legend">
                  <span><i style={{ background: '#075B36' }} /> Tourist</span>
                  <span><i style={{ background: '#D97706' }} /> Food</span>
                  <span><i style={{ background: '#0369A1' }} /> Parking</span>
                  <span><i style={{ background: '#6D28D9' }} /> Hostels</span>
                  <span><i style={{ background: '#0F766E' }} /> Gaming</span>
                </div>

                {/* Selected Mini Banner */}
                {selectedPlace && (
                  <div className="map-selected-strip">
                    {(selectedPlace.images?.[0] || selectedPlace.previewImage) && (
                      <img src={selectedPlace.images?.[0] || selectedPlace.previewImage} alt={selectedPlace.name} />
                    )}
                    <div className="mss-info">
                      <span className={`badge ${selectedPlace.verified ? 'badge-green' : 'badge-neutral'}`}>
                        {selectedPlace.verificationLabel || 'Pending'}
                      </span>
                      <strong>{selectedPlace.name}</strong>
                      <span className="mss-meta">
                        <MapPin size={13} /> {[selectedPlace.locality, selectedPlace.district].filter(Boolean).join(', ')}
                        {selectedPlace.rating !== null && selectedPlace.reviewCount > 0 && (
                          <> · <Star size={13} fill="#D97706" color="#D97706" /> {selectedPlace.rating}</>
                        )}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setLocationReportPlace(selectedPlace)}
                      >
                        <MapPinOff size={13} /> Wrong Pin?
                      </button>
                      <a href="#featured-destination" className="btn btn-primary btn-sm">
                        View Details
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ) : filteredPlaces.length === 0 ? (
              <div className="state-box">
                <MapPin size={32} />
                <h3>No matching places found</h3>
                <p>Try widening your search radius or clearing facility filters.</p>
                <button
                  type="button"
                  className="btn btn-light btn-sm"
                  onClick={() => {
                    onCategoryChange('all')
                    setActiveFacilities([])
                    setRadiusKm(1000)
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="places-list-grid">
                {filteredPlaces.map((place) => (
                  <PlaceCard
                    key={place.id}
                    place={place}
                    onSelect={() => onSelectPlace(place.id)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right Nearby Services Panel */}
          <aside className="nearby-aside">
            <NearbyServices
              places={places}
              events={events}
              activeCategory={activeCategory}
              onSelectCategory={onCategoryChange}
              onSelectPlace={onSelectPlace}
              hasUserOrigin={Boolean(districtFilter)}
              districtFilter={districtFilter}
              localityFilter={localityFilter}
            />
          </aside>
        </div>
      </div>
      {locationReportPlace && (
        <ReportLocationModal
          place={locationReportPlace}
          onClose={() => setLocationReportPlace(null)}
        />
      )}
    </section>
  )
}

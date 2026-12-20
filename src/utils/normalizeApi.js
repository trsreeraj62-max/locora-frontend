import { IMAGE_PATHS } from '../data/mockData'

/**
 * Normalizes live Laravel backend JSON into the unified shape
 * expected by all LOCORA UI components, with safe local image
 * fallbacks whenever backend records don't have uploaded photos yet.
 */

function mapCategoryBucket(rawCategory, listingType) {
  const slug = typeof rawCategory === 'object' ? rawCategory?.slug || '' : String(rawCategory || '')
  const name = typeof rawCategory === 'object' ? rawCategory?.name || '' : String(rawCategory || '')
  const hay = `${slug} ${name} ${listingType || ''}`.toLowerCase()

  if (hay.includes('food') || hay.includes('cafe') || hay.includes('restaurant') || hay.includes('eater')) {
    return 'food'
  }
  if (hay.includes('park')) return 'parking'
  if (hay.includes('hostel') || hay.includes('hotel') || hay.includes('stay') || hay.includes('homestay')) {
    return 'hostels'
  }
  if (hay.includes('gaming') || hay.includes('esport') || hay.includes('arcade')) {
    return 'gaming'
  }
  if (hay.includes('event') || hay.includes('festival') || hay.includes('culture')) {
    return 'events'
  }
  return 'tourist'
}

function getImagesForPlace(raw, bucket) {
  const apiImages = Array.isArray(raw.images)
    ? raw.images.map((img) => (typeof img === 'string' ? img : img?.url || img?.path)).filter(Boolean)
    : []
  if (apiImages.length > 0) return apiImages

  const nameHay = `${raw.name || ''} ${raw.category?.name || ''} ${raw.category?.slug || ''}`.toLowerCase()
  if (nameHay.includes('waterfall') || nameHay.includes('cascade') || nameHay.includes('pool')) {
    return [IMAGE_PATHS.waterfallMain, IMAGE_PATHS.forestStream, IMAGE_PATHS.hillsMunnar, IMAGE_PATHS.hero]
  }
  if (nameHay.includes('view') || nameHay.includes('ridge') || nameHay.includes('hill') || nameHay.includes('munnar') || nameHay.includes('trek')) {
    return [IMAGE_PATHS.hillsMunnar, IMAGE_PATHS.forestStream, IMAGE_PATHS.hero, IMAGE_PATHS.waterfallMain]
  }
  if (nameHay.includes('backwater') || nameHay.includes('lake') || nameHay.includes('boat') || nameHay.includes('island')) {
    return [IMAGE_PATHS.hero, IMAGE_PATHS.boatRace, IMAGE_PATHS.hillsMunnar, IMAGE_PATHS.forestStream]
  }
  if (bucket === 'food') return [IMAGE_PATHS.foodKerala, IMAGE_PATHS.hostelEco]
  if (bucket === 'parking') return [IMAGE_PATHS.parkingNature, IMAGE_PATHS.hillsMunnar]
  if (bucket === 'hostels') return [IMAGE_PATHS.hostelEco, IMAGE_PATHS.hillsMunnar]
  if (bucket === 'gaming') return [IMAGE_PATHS.gamingLounge, IMAGE_PATHS.foodKerala]
  if (bucket === 'events') return [IMAGE_PATHS.festivalKerala, IMAGE_PATHS.boatRace]

  return [IMAGE_PATHS.forestStream, IMAGE_PATHS.waterfallMain, IMAGE_PATHS.hillsMunnar, IMAGE_PATHS.hero]
}

export function normalizePlace(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null

  const bucket = mapCategoryBucket(raw.category, raw.listing_type)
  const subcategory =
    typeof raw.category === 'object'
      ? raw.category?.name || 'Hidden Gem'
      : raw.subcategory || raw.category || 'Hidden Gem'

  const lat = raw.latitude ?? raw.coordinates?.[0] ?? 10.35
  const lng = raw.longitude ?? raw.coordinates?.[1] ?? 76.35
  const fee =
    typeof raw.entry_fee === 'number'
      ? raw.entry_fee === 0
        ? 'Free entry'
        : `₹${raw.entry_fee} per person`
      : raw.entryFee || raw.entry_fee || 'Free entry'

  const facilities = Array.isArray(raw.facilities) ? raw.facilities : []
  const freeParking =
    typeof raw.freeParking === 'boolean'
      ? raw.freeParking
      : facilities.some((f) => String(f).toLowerCase().includes('parking'))
  const wheelchairAccessible =
    typeof raw.wheelchairAccessible === 'boolean'
      ? raw.wheelchairAccessible
      : facilities.some((f) => String(f).toLowerCase().includes('wheelchair'))

  return {
    id: raw.id ?? index + 1,
    slug: raw.slug || String(raw.name || 'place').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: raw.name || 'Unnamed Destination',
    subtitle: raw.subtitle || `${subcategory} in ${raw.district || 'Kerala'}`,
    category: bucket,
    subcategory,
    district: raw.district || 'Kerala',
    distanceKm:
      typeof raw.distance_km === 'number'
        ? Number(raw.distance_km.toFixed(1))
        : typeof raw.distanceKm === 'number'
          ? raw.distanceKm
          : Number((2.2 + (index % 7) * 2.4).toFixed(1)),
    rating: Number(raw.avg_rating ?? raw.rating ?? 4.7),
    reviewCount: Number(raw.reviews_count ?? raw.reviewCount ?? 0),
    hiddenScore: Number(raw.hidden_score ?? raw.hiddenScore ?? Math.min(98, 84 + ((raw.id || index) * 3) % 14)),
    verified:
      typeof raw.verified === 'boolean'
        ? raw.verified
        : raw.verification_status === 'approved',
    verificationStatus: raw.verification_status || (raw.verified ? 'approved' : 'pending'),
    verificationLabel:
      raw.verification_label ||
      (raw.verification_status === 'approved'
        ? 'Verified'
        : raw.verification_status === 'requires_reverification'
          ? 'Needs Re-check'
          : raw.verification_status === 'outdated'
            ? 'Outdated'
            : raw.verification_status === 'rejected'
              ? 'Rejected'
              : raw.verified
                ? 'Verified'
                : 'Pending'),
    correctionNotes: raw.correction_notes || null,
    contributorResponse: raw.contributor_response || null,
    rejectionReason: raw.rejection_reason || null,
    featured: Boolean(raw.is_featured ?? raw.featured),
    openNow: typeof raw.openNow === 'boolean' ? raw.openNow : true,
    wheelchairAccessible,
    freeParking,
    coordinates: [Number(lat), Number(lng)],
    address: raw.address || `${raw.district || 'Kerala'}, India`,
    openingHours: raw.opening_hours || raw.openingHours || '07:00 AM – 06:00 PM',
    entryFee: fee,
    parking:
      raw.parking ||
      (freeParking ? 'Parking available nearby' : 'Check local roadside parking'),
    crowdLevel: raw.crowdLevel || 'Low — Verified peaceful spot',
    bestTime: raw.best_time_to_visit || raw.bestTime || 'October – March',
    facilities,
    tags: Array.isArray(raw.tags) && raw.tags.length > 0
      ? raw.tags
      : [subcategory, raw.district || 'Kerala', raw.verification_status === 'approved' ? 'Verified' : 'Community'],
    description: raw.description || 'Discover this community-shared location in Kerala.',
    images: getImagesForPlace(raw, bucket),
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
  }
}

export function normalizeEvent(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null

  const status = String(raw.timeline_status || raw.status || 'upcoming').toLowerCase()
  const titleHay = `${raw.title || ''} ${raw.category?.name || ''}`.toLowerCase()
  let fallbackImg = IMAGE_PATHS.festivalKerala
  if (titleHay.includes('boat') || titleHay.includes('race')) fallbackImg = IMAGE_PATHS.boatRace
  else if (titleHay.includes('sunrise') || titleHay.includes('ridge') || titleHay.includes('munnar') || titleHay.includes('photo')) fallbackImg = IMAGE_PATHS.hillsMunnar
  else if (titleHay.includes('food') || titleHay.includes('sadya') || titleHay.includes('spice')) fallbackImg = IMAGE_PATHS.foodKerala
  else if (titleHay.includes('esport') || titleHay.includes('gaming')) fallbackImg = IMAGE_PATHS.gamingLounge
  else if (titleHay.includes('waterfall') || titleHay.includes('forest')) fallbackImg = IMAGE_PATHS.waterfallMain

  const formatTime = (t) => (typeof t === 'string' && t.length >= 5 ? t.slice(0, 5) : t)

  const dateText = raw.date
    ? raw.date
    : raw.start_date
      ? raw.end_date && raw.end_date !== raw.start_date
        ? `${raw.start_date} – ${raw.end_date}`
        : raw.start_date
      : 'Date TBA'

  const timeText = raw.time
    ? raw.time
    : raw.start_time
      ? `${formatTime(raw.start_time)}${raw.end_time ? ` – ${formatTime(raw.end_time)}` : ''}`
      : 'All day'

  const lat = raw.latitude !== null && raw.latitude !== undefined && raw.latitude !== '' ? Number(raw.latitude) : null
  const lng = raw.longitude !== null && raw.longitude !== undefined && raw.longitude !== '' ? Number(raw.longitude) : null
  const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lng)

  return {
    id: raw.id ?? index + 1,
    title: raw.title || 'Community Event',
    status: status === 'ongoing' || status === 'past' ? status : 'upcoming',
    date: dateText,
    time: timeText,
    location: raw.location || raw.location_name || raw.district || 'Kerala',
    district: raw.district || 'Kerala',
    latitude: hasValidCoords ? lat : null,
    longitude: hasValidCoords ? lng : null,
    coordinates: hasValidCoords ? [lat, lng] : null,
    description: raw.description || 'Community cultural event in Kerala.',
    image: raw.image_url || raw.image || fallbackImg,
    highlights: Array.isArray(raw.highlights) && raw.highlights.length > 0
      ? raw.highlights
      : [
          raw.entry_fee === 0 ? 'Free community entry' : raw.entry_fee ? `Entry ₹${raw.entry_fee}` : 'Community event',
          raw.district || 'Kerala',
          raw.is_recommended ? 'LOCORA Recommended' : 'Verified Listing',
        ],
  }
}

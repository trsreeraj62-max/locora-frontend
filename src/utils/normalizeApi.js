import { IMAGE_PATHS } from '../data/mockData'

/**
 * Normalizes live Laravel backend JSON into the UI shape WITHOUT fabricating,
 * guessing, or injecting fake opening hours, entry fees, facilities, ratings,
 * addresses, contact numbers, or descriptions. Missing fields stay null/empty.
 */

const NEGATED_WHEELCHAIR_RE = /\b(no|not|without|non[- ]?|unavailable|none)\b[\w\s]{0,20}\bwheelchair\b|\bwheelchair\b[\w\s]{0,20}\b(not available|unavailable|no|none|inaccessible)\b/i
const NEGATED_FREE_PARKING_RE = /\b(no|not|without)\b[\w\s]{0,16}\bfree\s+parking\b|\bpaid\s+parking\s+only\b|\bparking\s+fee\b/i
const POSITIVE_FREE_PARKING_RE = /\bfree\s+(car|bike|two[- ]?wheeler|vehicle|public|private|on[- ]?site)?\s*parking\b|\bparking\s*[:\-–]?\s*free\b/i
const RECREATIONAL_PARK_SLUGS = new Set(['parks', 'national-parks', 'theme-parks', 'water-parks', 'gardens', 'playgrounds'])

export function isValidCoordinatePair(lat, lng) {
  const nLat = Number(lat)
  const nLng = Number(lng)
  return (
    lat !== null &&
    lat !== undefined &&
    lat !== '' &&
    lng !== null &&
    lng !== undefined &&
    lng !== '' &&
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    !(nLat === 0 && nLng === 0) &&
    Math.abs(nLat) <= 90 &&
    Math.abs(nLng) <= 180
  )
}

export function isVehicleParkingCategory(rawCategory, placeName = '') {
  const slug = (typeof rawCategory === 'object' ? rawCategory?.slug || '' : String(rawCategory || '')).toLowerCase().trim()
  const name = (typeof rawCategory === 'object' ? rawCategory?.name || '' : String(rawCategory || '')).toLowerCase().trim()

  if (RECREATIONAL_PARK_SLUGS.has(slug)) return false
  if (slug === 'parking-facilities' || slug === 'parking' || slug.includes('parking')) return true
  if (/\bparking\b/.test(name) && !/\b(park view|children'?s park|gandhi park|green park|national park|theme park|water park|playground|garden)\b/i.test(name)) {
    return true
  }
  const pName = String(placeName || '').toLowerCase()
  if (/\b(car|bike|two[- ]?wheeler|vehicle|paid|free|public|designated|multi[- ]?level)\s+parking\b|\bparking\s+(lot|hub|bay|area|garage|deck|stand|facility|zone)\b/i.test(pName) && !slug.startsWith('food') && slug !== 'parks' && slug !== 'restaurants' && slug !== 'cafes') {
    return true
  }
  return false
}

export function hasVerifiedFreeParking(facilities = [], parkingInfo = '') {
  const items = Array.isArray(facilities) ? facilities.map((f) => String(f || '').trim()).filter(Boolean) : []
  const info = String(parkingInfo || '').trim()

  const facilityMatch = items.some(
    (f) => POSITIVE_FREE_PARKING_RE.test(f) && !NEGATED_FREE_PARKING_RE.test(f),
  )
  const infoMatch = Boolean(info) && POSITIVE_FREE_PARKING_RE.test(info) && !NEGATED_FREE_PARKING_RE.test(info)

  return facilityMatch || infoMatch
}

export function hasVerifiedWheelchairAccess(facilities = [], accessibility = '') {
  const items = Array.isArray(facilities) ? facilities.map((f) => String(f || '').trim()).filter(Boolean) : []
  const acc = String(accessibility || '').trim()

  const facilityMatch = items.some(
    (f) => /\bwheelchair\b/i.test(f) && !NEGATED_WHEELCHAIR_RE.test(f),
  )
  const accMatch = Boolean(acc) && /\bwheelchair\b/i.test(acc) && !NEGATED_WHEELCHAIR_RE.test(acc)

  return facilityMatch || accMatch
}

function mapCategoryBucket(rawCategory, listingType, placeName = '') {
  const slug = (typeof rawCategory === 'object' ? rawCategory?.slug || '' : String(rawCategory || '')).toLowerCase().trim()
  const name = (typeof rawCategory === 'object' ? rawCategory?.name || '' : String(rawCategory || '')).toLowerCase().trim()
  const hay = `${slug} ${name} ${listingType || ''}`.toLowerCase()

  if (isVehicleParkingCategory(rawCategory, placeName)) return 'parking'
  if (RECREATIONAL_PARK_SLUGS.has(slug)) return 'tourist'
  if (hay.includes('food') || hay.includes('cafe') || hay.includes('restaurant') || hay.includes('bakery') || hay.includes('bakeries') || hay.includes('eater')) {
    return 'food'
  }
  if (hay.includes('hostel') || hay.includes('hotel') || hay.includes('resort') || hay.includes('lodge') || hay.includes('stay') || hay.includes('homestay')) {
    return 'hostels'
  }
  if (hay.includes('gaming') || hay.includes('esport') || hay.includes('arcade')) {
    return 'gaming'
  }
  if (hay.includes('event') || hay.includes('festival')) {
    return 'events'
  }
  return 'tourist'
}

export function getCategoryPreviewImage(categorySlug = '', bucket = '') {
  const s = String(categorySlug || '').toLowerCase()
  const b = String(bucket || '').toLowerCase()

  // Nature & Tourism
  if (s.includes('waterfall')) return IMAGE_PATHS.waterfallMain
  if (s.includes('beach')) return IMAGE_PATHS.beachKerala
  if (s.includes('backwater') || s.includes('lake')) return IMAGE_PATHS.boatRace
  if (s.includes('hill') || s.includes('viewpoint') || s.includes('trek')) return IMAGE_PATHS.hillsMunnar
  if (s.includes('hidden') || s.includes('park')) return IMAGE_PATHS.forestStream
  if (s.includes('temple') || s.includes('religious') || s.includes('heritage') || s.includes('fort')) {
    return IMAGE_PATHS.templeHeritage
  }

  // Healthcare
  if (s.includes('pharmacy') || s.includes('medical-lab')) return IMAGE_PATHS.pharmacyKerala
  if (s.includes('hospital') || s.includes('clinic')) return IMAGE_PATHS.hospitalKerala

  // Transport & Fuel
  if (s.includes('petrol') || s.includes('ev-charg') || s.includes('repair')) return IMAGE_PATHS.petrolStation
  if (s.includes('bus') || s.includes('railway') || s.includes('taxi')) return IMAGE_PATHS.busRailway
  if (s.includes('parking') || b === 'parking') return IMAGE_PATHS.parkingNature

  // Food & Cafe
  if (s.includes('cafe') || s.includes('bak')) return IMAGE_PATHS.cafeBakery
  if (s.includes('food') || s.includes('restaurant') || b === 'food') return IMAGE_PATHS.foodKerala

  // Stays
  if (s.includes('resort') || s.includes('hotel')) return IMAGE_PATHS.resortKerala
  if (s.includes('hostel') || s.includes('lodge') || s.includes('homestay') || b === 'hostels') {
    return IMAGE_PATHS.hostelEco
  }

  // Finance & Shopping
  if (s.includes('bank') || s.includes('atm')) return IMAGE_PATHS.bankAtm
  if (s.includes('supermarket') || s.includes('shopping') || s.includes('market')) {
    return IMAGE_PATHS.shoppingMarket
  }

  // Entertainment & Events
  if (s.includes('gaming') || s.includes('sport') || b === 'gaming') return IMAGE_PATHS.gamingLounge
  if (s.includes('festival') || s.includes('event') || b === 'events') return IMAGE_PATHS.festivalKerala

  return IMAGE_PATHS.hero
}

export function formatEntryFeeLabel(entryFeeType, entryFee) {
  if (entryFeeType === 'free') return 'Free entry'
  if (entryFeeType === 'paid' && entryFee !== null && entryFee !== undefined && Number(entryFee) > 0) {
    return `₹${Number(entryFee)}`
  }
  if (typeof entryFee === 'number' && entryFee > 0 && entryFeeType !== 'unknown') {
    return `₹${entryFee}`
  }
  return null
}

export function normalizePlace(raw, index = 0) {
  if (!raw || typeof raw !== 'object') return null

  const bucket = mapCategoryBucket(raw.category, raw.listing_type, raw.name)
  const subcategory =
    typeof raw.category === 'object'
      ? raw.category?.name || null
      : raw.subcategory || raw.category || null

  const hasCoords = isValidCoordinatePair(raw.latitude, raw.longitude)
  const lat = hasCoords ? Number(raw.latitude) : null
  const lng = hasCoords ? Number(raw.longitude) : null

  const apiImages = Array.isArray(raw.images)
    ? raw.images
        .filter((img) => {
          if (typeof img === 'string') return Boolean(img)
          return Boolean(img?.url) && (!img.status || img.status === 'approved')
        })
        .map((img) => (typeof img === 'string' ? img : img.url))
    : []

  const facilities = Array.isArray(raw.facilities) ? raw.facilities.filter(Boolean) : []
  const suitableActivities = Array.isArray(raw.suitable_activities)
    ? raw.suitable_activities.filter(Boolean)
    : []

  const entryFeeType = raw.entry_fee_type || (raw.entry_fee > 0 ? 'paid' : 'unknown')
  const numericFee =
    raw.entry_fee !== null && raw.entry_fee !== undefined && raw.entry_fee !== ''
      ? Number(raw.entry_fee)
      : null

  const reviewCount = Number(raw.reviews_count ?? raw.reviewCount ?? 0)
  const avgRating = Number(raw.avg_rating ?? raw.rating ?? 0)

  const verificationStatus = raw.verification_status || (raw.verified ? 'approved' : 'pending')
  const verificationLabel =
    raw.verification_label ||
    {
      approved: 'Verified',
      requires_reverification: 'Needs Re-check',
      outdated: 'Outdated',
      rejected: 'Rejected',
      pending: 'Pending',
    }[verificationStatus] ||
    'Pending'

  const openStatus = raw.open_status || {
    is_open: null,
    status: 'unknown',
    label: 'Hours not available',
    timezone: 'Asia/Kolkata',
  }

  return {
    id: raw.id ?? index + 1,
    slug: raw.slug || String(raw.name || 'place').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    categoryId: typeof raw.category === 'object' ? raw.category?.id : raw.category_id ?? null,
    listingType: raw.listing_type || 'place',
    name: raw.name || 'Unnamed Place',
    subtitle: subcategory ? `${subcategory}${raw.district ? ` · ${raw.district}` : ''}` : raw.district || '',
    category: bucket,
    categorySlug: typeof raw.category === 'object' ? raw.category?.slug || '' : '',
    subcategory,
    district: raw.district || null,
    state: raw.state || 'Kerala',
    locationId: raw.location_id ?? null,
    localBodyType: raw.local_body_type || null,
    area: raw.area || null,
    locality: raw.locality || null,
    postalCode: raw.postal_code || null,
    address: raw.address || null,
    distanceKm:
      typeof raw.distance_km === 'number'
        ? Number(raw.distance_km.toFixed(1))
        : typeof raw.distanceKm === 'number'
          ? raw.distanceKm
          : null,
    rating: reviewCount > 0 ? Number(avgRating.toFixed(1)) : null,
    reviewCount,
    verified: verificationStatus === 'approved',
    verificationStatus,
    verificationLabel,
    dataSource:
      raw.data_source ||
      (raw.external_source
        ? 'external_osm'
        : verificationStatus === 'approved'
          ? 'admin_verified'
          : 'contributor_submitted'),
    externalSource: raw.external_source || null,
    externalId: raw.external_id || null,
    correctionNotes: raw.correction_notes || null,
    contributorResponse: raw.contributor_response || null,
    rejectionReason: raw.rejection_reason || null,
    openNow: openStatus.is_open,
    openStatus,
    hoursStatus: raw.hours_status || 'unknown',
    weeklyHours: raw.weekly_hours || null,
    openingHours: raw.opening_hours || null,
    entryFeeType,
    entryFeeValue: numericFee,
    entryFee: formatEntryFeeLabel(entryFeeType, numericFee),
    parkingInfo: raw.parking_info || null,
    freeParking: hasVerifiedFreeParking(facilities, raw.parking_info),
    wheelchairAccessible:
      raw.accessibility_details?.level === 'yes' ||
      hasVerifiedWheelchairAccess(facilities, raw.accessibility),
    accessibility: raw.accessibility || null,
    accessibilityDetails: raw.accessibility_details || {
      level: 'not_sure',
      ramp: 'not_sure',
      lift: 'not_sure',
      accessible_toilet: 'not_sure',
      accessible_parking: 'not_sure',
      step_free_entrance: 'not_sure',
      accessible_seating: 'not_sure',
      notes: null,
      verification_status: 'unverified',
      verification_notes: null,
    },
    bestTime: raw.best_time_to_visit || null,
    visitDuration: raw.visit_duration || null,
    facilities,
    suitableActivities,
    visitorInstructions: raw.visitor_instructions || null,
    additionalInfo: raw.additional_info || null,
    categoryDetails: raw.category_details || {},
    contactPhone: raw.contact_phone || null,
    contactEmail: raw.contact_email || null,
    website: raw.website || null,
    priceRange: raw.price_range || null,
    coordinates: hasCoords ? [lat, lng] : null,
    latitude: hasCoords ? lat : null,
    longitude: hasCoords ? lng : null,
    shortDescription: raw.short_description || null,
    description: raw.description || null,
    // Real approved uploaded photographs ONLY in `images`
    images: apiImages,
    hasRealPhotos: apiImages.length > 0,
    // Tasteful category-matched fallback strictly labeled as "Illustrative Preview" in UI
    previewImage: getCategoryPreviewImage(
      typeof raw.category === 'object' ? raw.category?.slug || '' : '',
      bucket,
    ),
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
    contributor: raw.contributor || null,
    verifiedAt: raw.verified_at || null,
    raw,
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

  const formatTime = (t) => {
    if (typeof t !== 'string' || !t.trim()) return ''
    const match = t.trim().match(/^(\d{1,2}):(\d{2})/)
    if (!match) return t.trim()
    let hour = Number(match[1])
    const min = match[2]
    const ampm = hour >= 12 ? 'PM' : 'AM'
    hour = hour % 12 || 12
    return `${hour}:${min} ${ampm}`
  }

  const formatDate = (d) => {
    if (!d || typeof d !== 'string') return ''
    const parsed = new Date(`${d.slice(0, 10)}T00:00:00`)
    if (Number.isNaN(parsed.getTime())) return d
    return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  const dateText = raw.date
    ? raw.date
    : raw.start_date
      ? raw.end_date && raw.end_date !== raw.start_date
        ? `${formatDate(raw.start_date)} – ${formatDate(raw.end_date)}`
        : formatDate(raw.start_date)
      : 'Date TBA'

  const timeText = raw.time
    ? raw.time
    : raw.start_time
      ? `${formatTime(raw.start_time)}${raw.end_time ? ` – ${formatTime(raw.end_time)}` : ''}`
      : 'Time not specified'

  const numericFee = raw.entry_fee !== null && raw.entry_fee !== undefined && raw.entry_fee !== '' ? Number(raw.entry_fee) : null
  const feeLabel =
    numericFee === 0
      ? 'Free entry'
      : numericFee && Number.isFinite(numericFee) && numericFee > 0
        ? `Entry ₹${numericFee.toLocaleString('en-IN')}`
        : 'Community event'

  const lat = raw.latitude !== null && raw.latitude !== undefined && raw.latitude !== '' ? Number(raw.latitude) : null
  const lng = raw.longitude !== null && raw.longitude !== undefined && raw.longitude !== '' ? Number(raw.longitude) : null
  const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lng)

  return {
    id: raw.id ?? index + 1,
    title: raw.title || 'Community Event',
    status: status === 'ongoing' || status === 'past' ? status : 'upcoming',
    date: dateText,
    time: timeText,
    location: raw.location || raw.location_name || raw.district || '',
    district: raw.district || '',
    latitude: hasValidCoords ? lat : null,
    longitude: hasValidCoords ? lng : null,
    coordinates: hasValidCoords ? [lat, lng] : null,
    accessibilityDetails: raw.accessibility_details || {
      level: 'not_sure',
      ramp: 'not_sure',
      lift: 'not_sure',
      accessible_toilet: 'not_sure',
      accessible_parking: 'not_sure',
      step_free_entrance: 'not_sure',
      accessible_seating: 'not_sure',
      notes: null,
      verification_status: 'unverified',
      verification_notes: null,
    },
    description: raw.description || '',
    image: raw.image_url || raw.image || fallbackImg,
    highlights: Array.isArray(raw.highlights) && raw.highlights.length > 0
      ? raw.highlights
      : [feeLabel, raw.district || 'Kerala'],
  }
}

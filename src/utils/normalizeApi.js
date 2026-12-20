import { IMAGE_PATHS } from '../data/mockData'

/**
 * Normalizes live Laravel backend JSON into the UI shape WITHOUT fabricating,
 * guessing, or injecting fake opening hours, entry fees, facilities, ratings,
 * addresses, contact numbers, or descriptions. Missing fields stay null/empty.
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

  const bucket = mapCategoryBucket(raw.category, raw.listing_type)
  const subcategory =
    typeof raw.category === 'object'
      ? raw.category?.name || null
      : raw.subcategory || raw.category || null

  const lat = raw.latitude !== null && raw.latitude !== undefined ? Number(raw.latitude) : null
  const lng = raw.longitude !== null && raw.longitude !== undefined ? Number(raw.longitude) : null
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng)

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
    freeParking: facilities.some((f) => String(f).toLowerCase().includes('parking')),
    wheelchairAccessible:
      Boolean(raw.accessibility && String(raw.accessibility).toLowerCase().includes('wheelchair')) ||
      facilities.some((f) => String(f).toLowerCase().includes('wheelchair')),
    accessibility: raw.accessibility || null,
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
    // Strictly real approved photographs only — NO unrelated stock photo fallbacks
    images: apiImages,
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
      : 'Time not specified'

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
    description: raw.description || '',
    image: raw.image_url || raw.image || fallbackImg,
    highlights: Array.isArray(raw.highlights) && raw.highlights.length > 0
      ? raw.highlights
      : [
          raw.entry_fee === 0 ? 'Free entry' : raw.entry_fee ? `Entry ₹${raw.entry_fee}` : 'Community event',
          raw.district || 'Kerala',
        ],
  }
}

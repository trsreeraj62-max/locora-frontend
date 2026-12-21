import { useState } from 'react'
import {
  Accessibility,
  AlertCircle,
  Bookmark,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Globe,
  Info,
  MapPin,
  MapPinOff,
  ParkingCircle,
  Phone,
  PlusCircle,
  Share2,
  Star,
  Ticket,
  X,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { placesService } from '../services'
import { getApiErrorMessage } from '../services/api'
import PlaceGallery from './PlaceGallery'
import AccessibilityInfoPanel from './AccessibilityInfoPanel'
import ReportLocationModal from './ReportLocationModal'
import WeeklyHoursSchedule from './WeeklyHoursSchedule'
import './PlaceDetails.css'

export default function PlaceDetails({ place }) {
  const {
    savedPlaceIds,
    tripPlaceIds,
    toggleSavePlace,
    toggleTripPlace,
    notify,
    addReviewToPlace,
  } = useAppData()
  const { user, isAuthenticated } = useAuth()

  const [reportOpen, setReportOpen] = useState(false)
  const [locationReportOpen, setLocationReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(5)

  if (!place) return null

  const isSaved = savedPlaceIds.includes(place.id)
  const inTrip = tripPlaceIds.includes(place.id)
  const hasRealPhotos = Array.isArray(place.images) && place.images.length > 0
  const hasCoords = Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude))
  const categoryDetailsEntries = Object.entries(place.categoryDetails || {}).filter(([, v]) => Boolean(v))

  const handleShare = async () => {
    const shareText = `${place.name}${place.district ? ` (${place.district})` : ''} on LOCORA`
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(shareText)
      notify('Destination details copied to clipboard!', 'success')
    } catch {
      notify('Ready to share: ' + place.name, 'info')
    }
  }

  const submitReport = async (e) => {
    e.preventDefault()
    if (!reportReason.trim()) return
    if (isAuthenticated) {
      try {
        await placesService.reportContent({
          reportable_type: 'place',
          reportable_id: place.id,
          reason: reportReason.trim().slice(0, 120),
          description: reportReason.trim(),
        })
        notify('Report submitted. An Administrator will review this listing.', 'info')
      } catch (err) {
        notify(getApiErrorMessage(err, 'Could not submit report.'), 'error')
      }
    } else {
      notify('Please sign in to submit a report for Administrator review.', 'info')
    }
    setReportOpen(false)
    setReportReason('')
  }

  const submitReview = (e) => {
    e.preventDefault()
    if (!reviewText.trim()) return
    if (!isAuthenticated) {
      notify('Please sign in to post a review.', 'info')
      return
    }
    addReviewToPlace(place.id, {
      author: user?.name || 'Community Member',
      rating: reviewRating,
      comment: reviewText.trim(),
    })
    setReviewText('')
    setReviewRating(5)
  }

  const verificationBadge =
    place.dataSource === 'external_osm'
      ? { cls: 'badge-neutral', text: 'External Map Data (OpenStreetMap)' }
      : place.verificationStatus === 'approved'
        ? { cls: 'badge-solid', text: 'Verified by Administrator' }
        : place.verificationStatus === 'requires_reverification'
          ? { cls: 'badge-amber', text: 'Needs Re-check' }
          : place.verificationStatus === 'outdated'
            ? { cls: 'badge-red', text: 'Outdated — Confirm details' }
            : place.verificationStatus === 'rejected'
              ? { cls: 'badge-red', text: 'Rejected' }
              : { cls: 'badge-neutral', text: 'Pending Verification' }

  return (
    <section className="section" id="featured-destination">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">
              <Info size={14} /> Destination Details
            </span>
            <h2 className="section-title">{place.name}</h2>
          </div>
          <span className={`badge ${verificationBadge.cls}`}>
            <CheckCircle2 size={13} /> {verificationBadge.text}
          </span>
        </div>

        <div className="details-card card">
          <div className="details-grid">
            {/* Left Gallery — Real approved photos first; clearly labeled preview fallback when none uploaded */}
            {hasRealPhotos ? (
              <PlaceGallery key={place.id} images={place.images} alt={place.name} />
            ) : place.previewImage ? (
              <div className="place-gallery">
                <div className="gallery-main" style={{ position: 'relative' }}>
                  <img
                    src={place.previewImage}
                    alt={`${place.name} (illustrative category preview)`}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      left: 12,
                      right: 12,
                      bottom: 12,
                      background: 'rgba(15, 23, 42, 0.78)',
                      color: '#F8FAFC',
                      padding: '8px 12px',
                      borderRadius: 10,
                      fontSize: '0.78rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Camera size={15} style={{ flexShrink: 0 }} />
                    <span>Illustrative category preview — no verified site photo uploaded yet.</span>
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 280,
                  background: '#F1F5F9',
                  borderRadius: 16,
                  padding: 24,
                  color: '#64748B',
                  textAlign: 'center',
                }}
              >
                <Camera size={36} />
                <strong style={{ marginTop: 8, color: '#334155' }}>No verified photographs uploaded yet</strong>
                <small>LOCORA does not display unrelated stock images as actual place photos.</small>
              </div>
            )}

            {/* Right Information — Only actual submitted/verified data */}
            <div className="details-info">
              <div className="details-badges">
                {place.subcategory && <span className="badge badge-neutral">{place.subcategory}</span>}
                <span className={`badge ${place.openStatus?.status === 'open' ? 'badge-green' : place.openStatus?.status === 'closed' ? 'badge-red' : 'badge-neutral'}`}>
                  <Clock size={13} /> {place.openStatus?.label || 'Hours not available'}
                </span>
                <span className="badge badge-neutral">
                  {place.dataSource === 'external_osm'
                    ? 'External map listing (OpenStreetMap)'
                    : place.dataSource === 'admin_verified'
                      ? 'Administrator-verified data'
                      : 'Contributor-submitted'}
                </span>
              </div>

              <h3 className="details-title">{place.name}</h3>

              <div className="details-meta-row">
                {place.rating != null && place.reviewCount > 0 ? (
                  <span className="details-rating">
                    <Star size={16} fill="#D97706" color="#D97706" />
                    <strong>{place.rating}</strong> ({place.reviewCount} reviews)
                  </span>
                ) : (
                  <span className="text-muted">No reviews yet</span>
                )}
                <span>
                  <MapPin size={15} />{' '}
                  {[place.locality, place.district].filter(Boolean).join(', ') || 'Location unavailable'}
                </span>
                {place.distanceKm !== null && <span>{place.distanceKm} km away</span>}
              </div>

              {place.shortDescription && (
                <p style={{ fontWeight: 600, color: '#1E293B', marginBottom: 6 }}>{place.shortDescription}</p>
              )}
              <p className="details-desc">
                {place.description || place.shortDescription || 'Description information not available.'}
              </p>

              {/* Address */}
              <div style={{ fontSize: '0.88rem', color: '#334155', marginBottom: 12 }}>
                <strong>Address:</strong>{' '}
                {place.address
                  ? `${place.address}${place.postalCode ? `, PIN ${place.postalCode}` : ''}`
                  : 'Address information not available'}
                {hasCoords && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}#map=16/${place.latitude}/${place.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ marginLeft: 10, color: '#075B36', fontWeight: 600 }}
                  >
                    Open Map <ExternalLink size={12} style={{ verticalAlign: 'middle' }} />
                  </a>
                )}
              </div>

              {/* Practical Tiles (Explicit unavailable messages instead of guesses) */}
              <div className="info-tiles">
                <div className="info-tile">
                  <Ticket size={17} />
                  <div>
                    <small>Entry Fee</small>
                    <strong>{place.entryFee || 'Entry fee information not available'}</strong>
                  </div>
                </div>
                <div className="info-tile">
                  <Clock size={17} />
                  <div>
                    <small>Visit Duration</small>
                    <strong>{place.visitDuration || 'Not specified'}</strong>
                  </div>
                </div>
                <div className="info-tile">
                  <ParkingCircle size={17} />
                  <div>
                    <small>Parking</small>
                    <strong>{place.parkingInfo || 'Information not provided'}</strong>
                  </div>
                </div>
                <div className="info-tile">
                  <Accessibility size={17} />
                  <div>
                    <small>Accessibility</small>
                    <strong>{place.accessibility || 'Information not provided'}</strong>
                  </div>
                </div>
              </div>

              {place.bestTime && (
                <p style={{ fontSize: '0.86rem', margin: '10px 0 0', color: '#334155' }}>
                  <strong>Best time to visit:</strong> {place.bestTime}
                </p>
              )}

              {/* 7-day Weekly Opening Hours */}
              <div style={{ marginTop: 14 }}>
                <WeeklyHoursSchedule
                  hoursStatus={place.hoursStatus}
                  weeklyHours={place.weeklyHours}
                  legacyOpeningHours={place.openingHours}
                  openStatus={place.openStatus}
                />
              </div>

              <AccessibilityInfoPanel
                details={place.accessibilityDetails}
                legacyText={place.accessibility}
              />

              {/* Contact & Website */}
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 14, fontSize: '0.86rem' }}>
                {place.contactPhone ? (
                  <a href={`tel:${place.contactPhone}`} style={{ color: '#075B36', fontWeight: 600 }}>
                    <Phone size={14} style={{ verticalAlign: 'middle' }} /> {place.contactPhone}
                  </a>
                ) : (
                  <span className="text-muted">Contact information not provided</span>
                )}
                {place.website && (
                  <a href={place.website} target="_blank" rel="noreferrer" style={{ color: '#075B36', fontWeight: 600 }}>
                    <Globe size={14} style={{ verticalAlign: 'middle' }} /> Official Website <ExternalLink size={12} />
                  </a>
                )}
              </div>

              {/* Facilities & Activities */}
              {Array.isArray(place.facilities) && place.facilities.length > 0 && (
                <div className="facilities-block">
                  <small>Available Facilities</small>
                  <div className="facilities-list">
                    {place.facilities.map((fac) => (
                      <span key={fac} className="facility-tag">
                        <CheckCircle2 size={13} /> {fac}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(place.suitableActivities) && place.suitableActivities.length > 0 && (
                <div className="facilities-block" style={{ marginTop: 8 }}>
                  <small>Suitable Activities</small>
                  <div className="details-tags">
                    {place.suitableActivities.map((act) => (
                      <span key={act} className="tag-pill">{act}</span>
                    ))}
                  </div>
                </div>
              )}

              {categoryDetailsEntries.length > 0 && (
                <div style={{ marginTop: 10, fontSize: '0.85rem', color: '#334155' }}>
                  {categoryDetailsEntries.map(([k, v]) => (
                    <p key={k} style={{ margin: '4px 0' }}>
                      <strong style={{ textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}:</strong> {String(v)}
                    </p>
                  ))}
                </div>
              )}

              {place.visitorInstructions && (
                <div style={{ marginTop: 12, background: '#FEF3C7', color: '#92400E', padding: '10px 12px', borderRadius: 10, fontSize: '0.84rem' }}>
                  <AlertCircle size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  <strong>Visitor Instructions:</strong> {place.visitorInstructions}
                </div>
              )}

              {place.additionalInfo && (
                <p style={{ marginTop: 10, fontSize: '0.85rem', color: '#475569' }}>
                  <strong>Additional Information:</strong> {place.additionalInfo}
                </p>
              )}

              {/* Actions */}
              <div className="details-actions">
                <button
                  type="button"
                  className={`btn ${isSaved ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => toggleSavePlace(place.id)}
                >
                  <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  className={`btn ${inTrip ? 'btn-primary' : 'btn-light'}`}
                  onClick={() => toggleTripPlace(place.id)}
                >
                  <PlusCircle size={16} />
                  {inTrip ? 'Added to Trip' : 'Add to Trip'}
                </button>
                <button type="button" className="btn btn-outline" onClick={handleShare}>
                  <Share2 size={16} /> Share
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setLocationReportOpen(true)}>
                  <MapPinOff size={16} /> Report Incorrect Location
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(true)}>
                  <Flag size={16} /> Report Content
                </button>
              </div>
            </div>
          </div>

          {/* Community Reviews */}
          <div className="reviews-strip">
            <div className="reviews-left">
              <h4>Community Reviews ({place.reviews?.length || 0})</h4>
              <div className="reviews-list">
                {(place.reviews || []).length === 0 ? (
                  <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                    No community reviews yet for {place.name}.
                  </p>
                ) : (
                  place.reviews.map((rev) => (
                    <div key={rev.id} className="review-item">
                      <div className="review-head">
                        <strong>{rev.author}</strong>
                        <span className="rev-stars">{'★'.repeat(rev.rating)}</span>
                        <small>{rev.date}</small>
                      </div>
                      <p>{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form className="review-form" onSubmit={submitReview}>
              <h4>Share Your Experience</h4>
              <div className="rating-picker">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`star-btn ${n <= reviewRating ? 'active' : ''}`}
                    onClick={() => setReviewRating(n)}
                    aria-label={`Rate ${n} stars`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                className="form-textarea"
                placeholder="Share helpful factual tips for fellow visitors..."
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={3}
                required
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Post Review
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Report Content Modal */}
      {reportOpen && (
        <div className="modal-backdrop" onClick={() => setReportOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="flex-between" style={{ marginBottom: 14 }}>
              <h3>Report Issue — {place.name}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setReportOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submitReport} className="form-group" style={{ gap: 14 }}>
              <label className="form-label">What needs Administrator attention?</label>
              <textarea
                className="form-textarea"
                placeholder="E.g. Incorrect entry fee, temporary closure, outdated details..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setReportOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger">
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {locationReportOpen && (
        <ReportLocationModal place={place} onClose={() => setLocationReportOpen(false)} />
      )}
    </section>
  )
}

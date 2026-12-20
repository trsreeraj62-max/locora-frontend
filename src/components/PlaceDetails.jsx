import { useState } from 'react'
import {
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  MapPinOff,
  ParkingCircle,
  PlusCircle,
  Share2,
  Star,
  Ticket,
  Users,
  X,
} from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import { placesService } from '../services'
import { getApiErrorMessage } from '../services/api'
import PlaceGallery from './PlaceGallery'
import ReportLocationModal from './ReportLocationModal'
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

  const { isAuthenticated } = useAuth()
  const [reportOpen, setReportOpen] = useState(false)
  const [locationReportOpen, setLocationReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('')
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(5)

  if (!place) return null

  const isSaved = savedPlaceIds.includes(place.id)
  const inTrip = tripPlaceIds.includes(place.id)

  const handleShare = async () => {
    const shareText = `${place.name} (${place.district}) — on LOCORA`
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText)
      }
      notify('Destination link copied to clipboard!', 'success')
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
        notify('Report submitted. An administrator will review this listing.', 'info')
      } catch (err) {
        notify(getApiErrorMessage(err, 'Could not submit report.'), 'error')
      }
    } else {
      notify('Please sign in to submit a report for administrator review.', 'info')
    }
    setReportOpen(false)
    setReportReason('')
  }

  const submitReview = (e) => {
    e.preventDefault()
    if (!reviewText.trim()) return
    addReviewToPlace(place.id, {
      author: 'Arjun Menon',
      rating: reviewRating,
      comment: reviewText.trim(),
    })
    setReviewText('')
    setReviewRating(5)
  }

  return (
    <section className="section" id="featured-destination">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">
              <Award size={14} /> Featured Destination Details
            </span>
            <h2 className="section-title">Spotlit Hidden Gem</h2>
          </div>
          <span className="badge badge-green">
            Updated by Kerala Local Guides
          </span>
        </div>

        <div className="details-card card">
          <div className="details-grid">
            {/* Left Gallery */}
            <PlaceGallery key={place.id} images={place.images} alt={place.name} />

            {/* Right Information */}
            <div className="details-info">
              <div className="details-badges">
                {place.verified && (
                  <span className="badge badge-solid">
                    <CheckCircle2 size={13} /> Verified Place
                  </span>
                )}
                <span className="badge badge-green">
                  <Award size={13} /> Hidden Score: {place.hiddenScore}/100
                </span>
                <span className="badge badge-neutral">{place.subcategory || place.category}</span>
              </div>

              <h3 className="details-title">{place.name}</h3>

              <div className="details-meta-row">
                <span className="details-rating">
                  <Star size={16} fill="#D97706" color="#D97706" />
                  <strong>{place.rating}</strong> ({place.reviewCount} reviews)
                </span>
                <span>
                  <MapPin size={15} /> {place.district}, Kerala
                </span>
                <span>{place.distanceKm} km away</span>
              </div>

              <p className="details-desc">{place.description}</p>

              {/* Category Tags */}
              <div className="details-tags">
                {(place.tags || []).map((tag) => (
                  <span key={tag} className="tag-pill">
                    #{tag}
                  </span>
                ))}
              </div>

              {/* Practical Information Grid */}
              <div className="info-tiles">
                <div className="info-tile">
                  <Clock size={17} />
                  <div>
                    <small>Opening Hours</small>
                    <strong>{place.openingHours}</strong>
                  </div>
                </div>
                <div className="info-tile">
                  <Ticket size={17} />
                  <div>
                    <small>Entry Fee</small>
                    <strong>{place.entryFee}</strong>
                  </div>
                </div>
                <div className="info-tile">
                  <ParkingCircle size={17} />
                  <div>
                    <small>Parking</small>
                    <strong>{place.parking}</strong>
                  </div>
                </div>
                <div className="info-tile">
                  <Users size={17} />
                  <div>
                    <small>Crowd Info</small>
                    <strong>{place.crowdLevel}</strong>
                  </div>
                </div>
              </div>

              {/* Facilities */}
              <div className="facilities-block">
                <small>Available Facilities</small>
                <div className="facilities-list">
                  {(place.facilities || []).map((fac) => (
                    <span key={fac} className="facility-tag">
                      <CheckCircle2 size={13} /> {fac}
                    </span>
                  ))}
                </div>
              </div>

              {/* Primary Action Buttons */}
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
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setLocationReportOpen(true)}
                >
                  <MapPinOff size={16} /> Report Incorrect Location
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setReportOpen(true)}
                >
                  <Flag size={16} /> Report Content
                </button>
              </div>
            </div>
          </div>

          {/* Community Reviews Strip */}
          <div className="reviews-strip">
            <div className="reviews-left">
              <h4>Community Reviews ({place.reviews?.length || 0})</h4>
              <div className="reviews-list">
                {(place.reviews || []).length === 0 ? (
                  <p className="text-muted" style={{ fontSize: '0.88rem' }}>
                    Be the first local explorer to share a tip for {place.name}.
                  </p>
                ) : (
                  place.reviews.map((rev) => (
                    <div key={rev.id} className="review-item">
                      <div className="review-head">
                        <strong>{rev.author}</strong>
                        <span className="badge badge-green">{rev.badge}</span>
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
                placeholder="Share crowd tips, best time to visit, or parking notes..."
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

      {/* Report Modal */}
      {reportOpen && (
        <div className="modal-backdrop" onClick={() => setReportOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="flex-between" style={{ marginBottom: 14 }}>
              <h3>Report Issue — {place.name}</h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setReportOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submitReport} className="form-group" style={{ gap: 14 }}>
              <label className="form-label">What needs administrator attention?</label>
              <textarea
                className="form-textarea"
                placeholder="E.g. Incorrect entry fee, temporary closure, outdated photos..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setReportOpen(false)}
                >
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
      {/* Incorrect Location Report Modal */}
      {locationReportOpen && (
        <ReportLocationModal place={place} onClose={() => setLocationReportOpen(false)} />
      )}
    </section>
  )
}

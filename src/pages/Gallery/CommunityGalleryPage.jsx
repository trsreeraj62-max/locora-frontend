import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, Camera, Flag, MapPin, Search, Trash2, Upload, User, X } from 'lucide-react'
import { galleryService, placesService } from '../../services'
import { getApiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { KERALA_DISTRICTS } from '../../services/locationService'

const CONTRIBUTION_TYPES = [
  { id: 'place', label: 'Place photograph' },
  { id: 'business', label: 'Business photograph' },
  { id: 'event', label: 'Event photograph' },
  { id: 'general', label: 'General destination photograph' },
]

export default function CommunityGalleryPage() {
  const { isAuthenticated, isContributor, isAdmin } = useAuth()
  const { places, events, setSelectedPlaceId, notify } = useAppData()
  const navigate = useNavigate()

  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [search, setSearch] = useState('')
  const [district, setDistrict] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [lightbox, setLightbox] = useState(null)

  // Contribute Photo modal state
  const [uploadOpen, setUploadOpen] = useState(false)
  const [contributionType, setContributionType] = useState('place')
  const [uploadPlaceId, setUploadPlaceId] = useState('')
  const [uploadEventId, setUploadEventId] = useState('')
  const [uploadCaption, setUploadCaption] = useState('')
  const [uploadFile, setUploadFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [uploading, setUploading] = useState(false)

  const fetchGallery = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const params = {}
      if (district) params.district = district
      if (typeFilter) params.contribution_type = typeFilter
      if (search.trim()) params.q = search.trim()
      const res = await galleryService.getApproved(params)
      setPhotos(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      setPhotos([])
      setErrorMsg(getApiErrorMessage(err, 'Unable to load approved community gallery photographs.'))
    } finally {
      setLoading(false)
    }
  }, [district, typeFilter, search])

  useEffect(() => {
    const id = setTimeout(() => {
      fetchGallery()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchGallery])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const openContributeModal = () => {
    if (!isAuthenticated) {
      notify('Please sign in with a Local Contributor account to contribute photos.', 'info')
      navigate('/login')
      return
    }
    if (!isContributor) {
      notify(
        'Local Contributor access is required to submit community photographs. Visitors can browse approved photos.',
        'info',
      )
      return
    }
    setUploadError('')
    setUploadOpen(true)
  }

  const handleFileChange = (e) => {
    setUploadError('')
    const file = e.target.files?.[0]
    if (!file) return
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setUploadError('Please select a JPG, PNG, or WEBP image file.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be 5 MB or smaller.')
      return
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setUploadFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const removeSelectedFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setUploadFile(null)
    setPreviewUrl('')
  }

  const resetUploadModal = () => {
    removeSelectedFile()
    setContributionType('place')
    setUploadPlaceId('')
    setUploadEventId('')
    setUploadCaption('')
    setUploadError('')
    setUploadOpen(false)
  }

  const handleUpload = async (e) => {
    e.preventDefault()
    setUploadError('')

    const isEventType = contributionType === 'event'
    if (isEventType && !uploadEventId) {
      setUploadError('Please select an associated event.')
      return
    }
    if (!isEventType && !uploadPlaceId) {
      setUploadError('Please select an associated destination or business.')
      return
    }
    if (!uploadFile) {
      setUploadError('Please choose a photograph to upload.')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('contribution_type', contributionType)
      if (isEventType) {
        formData.append('event_id', uploadEventId)
      } else {
        formData.append('place_id', uploadPlaceId)
      }
      formData.append('photo', uploadFile)
      if (uploadCaption.trim()) formData.append('caption', uploadCaption.trim())

      const res = await galleryService.upload(formData)
      notify(
        res?.message ||
          (isAdmin
            ? 'Photograph published directly to the community gallery!'
            : 'Photograph submitted and is pending Administrator approval.'),
        'success',
      )
      resetUploadModal()
      fetchGallery()
    } catch (err) {
      setUploadError(getApiErrorMessage(err, 'Failed to submit photograph. Please try again.'))
    } finally {
      setUploading(false)
    }
  }

  const handleReportPhoto = async (photo) => {
    if (!isAuthenticated) {
      notify('Please sign in to report a photograph.', 'info')
      navigate('/login')
      return
    }
    const reason = window.prompt('Why are you reporting this photograph? (e.g., irrelevant, inappropriate, spam)')
    if (!reason || !reason.trim()) return
    try {
      await placesService.reportContent({
        reportable_type: 'photo',
        reportable_id: photo.id,
        reason: reason.trim().slice(0, 120),
      })
      notify('Photograph reported for Administrator review.', 'success')
    } catch (err) {
      notify(getApiErrorMessage(err, 'Could not submit report.'), 'error')
    }
  }

  const openLinkedItem = (photo) => {
    setLightbox(null)
    if (photo.event?.id) {
      navigate(`/explore?eventId=${encodeURIComponent(photo.event.id)}`)
      return
    }
    if (photo.place?.id) {
      setSelectedPlaceId(photo.place.id)
      navigate('/explore')
    }
  }

  return (
    <section className="section" style={{ paddingTop: 28 }}>
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">
              <Camera size={14} /> Community Photo Gallery
            </span>
            <h1 className="section-title">LOCORA Community Photographs</h1>
            <p className="section-subtitle">
              Real photographs contributed by Local Contributors for places, businesses, and events.
              Only Administrator-approved photographs appear here publicly.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openContributeModal}>
            <Upload size={16} /> Contribute Photo
          </button>
        </div>

        {/* Filter bar */}
        <div
          className="card"
          style={{ padding: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 24 }}
        >
          <div style={{ flex: '1 1 240px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={18} color="#138A4B" />
            <input
              type="text"
              className="form-input"
              placeholder="Search by destination, event, or caption..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 190 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All Contribution Types</option>
            {CONTRIBUTION_TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 170 }}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
          >
            <option value="">All Districts</option>
            {KERALA_DISTRICTS.map((d) => (
              <option key={d.name} value={d.name}>{d.name}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="state-box">
            <Camera size={30} />
            <p>Loading approved photographs...</p>
          </div>
        ) : errorMsg ? (
          <div className="state-box">
            <Camera size={30} />
            <h3>Gallery Unavailable</h3>
            <p>{errorMsg}</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={fetchGallery}>
              Retry
            </button>
          </div>
        ) : photos.length === 0 ? (
          <div className="state-box">
            <Camera size={32} />
            <h3>No approved photographs yet</h3>
            <p>Approved community photos matching your filters will appear here.</p>
            {isContributor && (
              <button type="button" className="btn btn-primary btn-sm" onClick={openContributeModal}>
                <Upload size={15} /> Contribute Photo
              </button>
            )}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 18,
            }}
          >
            {photos.map((photo) => {
              const title = photo.place?.name || photo.event?.title || 'LOCORA Contribution'
              const itemDistrict = photo.place?.district || photo.event?.district || 'Kerala'
              return (
                <div
                  key={photo.id}
                  className="card"
                  style={{ overflow: 'hidden', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
                  onClick={() => setLightbox(photo)}
                >
                  <div style={{ aspectRatio: '4 / 3', background: '#E2E8F0', overflow: 'hidden' }}>
                    <img
                      src={photo.url}
                      alt={photo.caption || title}
                      loading="lazy"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ padding: 14 }}>
                    <span className="badge badge-green" style={{ marginBottom: 6 }}>
                      {photo.contribution_type_label || 'Place photograph'}
                    </span>
                    <strong style={{ display: 'block', marginBottom: 4 }}>{title}</strong>
                    {photo.caption && (
                      <p className="text-muted" style={{ fontSize: '0.84rem', marginBottom: 8 }}>
                        {photo.caption}
                      </p>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#64748B' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {photo.event ? <Calendar size={12} /> : <MapPin size={12} />} {itemDistrict}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <User size={12} /> {photo.uploader?.name || 'Community Member'}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div className="modal-backdrop" onClick={() => setLightbox(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: 820, width: '95%', padding: 0, overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ position: 'relative', background: '#0F172A' }}>
              <img
                src={lightbox.url}
                alt={lightbox.caption || lightbox.place?.name || lightbox.event?.title}
                style={{ width: '100%', maxHeight: '65vh', objectFit: 'contain', display: 'block' }}
              />
              <button
                type="button"
                className="btn btn-icon"
                style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(255,255,255,0.9)' }}
                onClick={() => setLightbox(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: 20, display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              <div>
                <span className="badge badge-green" style={{ marginBottom: 6 }}>
                  {lightbox.contribution_type_label || 'Place photograph'}
                </span>
                <h3 style={{ margin: '0 0 4px' }}>
                  {lightbox.place?.name || lightbox.event?.title || 'LOCORA Contribution'}
                </h3>
                {lightbox.caption && <p style={{ margin: '0 0 6px', color: '#334155' }}>{lightbox.caption}</p>}
                <small className="text-muted">
                  Contributed by <strong>{lightbox.uploader?.name || 'Community Member'}</strong> ·{' '}
                  {lightbox.place?.district || lightbox.event?.district || 'Kerala'}
                </small>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(lightbox.place?.id || lightbox.event?.id) && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openLinkedItem(lightbox)}
                  >
                    <MapPin size={14} /> View on Map
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleReportPhoto(lightbox)}
                >
                  <Flag size={14} /> Report Photo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Local Contributor Photo Contribution Modal */}
      {uploadOpen && (
        <div className="modal-backdrop" onClick={resetUploadModal}>
          <div className="modal-card" style={{ maxWidth: 520, width: '95%', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex-between" style={{ marginBottom: 14 }}>
              <h3>Contribute Community Photograph</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={resetUploadModal}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpload} className="form-group" style={{ gap: 14 }}>
              <div>
                <label className="form-label">Contribution Type *</label>
                <select
                  className="form-select"
                  value={contributionType}
                  onChange={(e) => {
                    setContributionType(e.target.value)
                    setUploadPlaceId('')
                    setUploadEventId('')
                  }}
                >
                  {CONTRIBUTION_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>

              {contributionType === 'event' ? (
                <div>
                  <label className="form-label">Associated Event *</label>
                  <select
                    className="form-select"
                    value={uploadEventId}
                    onChange={(e) => setUploadEventId(e.target.value)}
                    required
                  >
                    <option value="">Select an event...</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>{ev.title} ({ev.district})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="form-label">Associated Destination / Business *</label>
                  <select
                    className="form-select"
                    value={uploadPlaceId}
                    onChange={(e) => setUploadPlaceId(e.target.value)}
                    required
                  >
                    <option value="">Select a destination or business...</option>
                    {places.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.district})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="form-label">Photograph (JPG, PNG, WEBP · max 5MB) *</label>
                {previewUrl ? (
                  <div style={{ border: '1px solid #CBD5E1', borderRadius: 12, overflow: 'hidden', padding: 10 }}>
                    <img
                      src={previewUrl}
                      alt="Selected preview"
                      style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 8, display: 'block' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                      <small className="text-muted">{uploadFile?.name}</small>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                          Replace
                          <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFileChange} />
                        </label>
                        <button type="button" className="btn btn-danger btn-sm" onClick={removeSelectedFile}>
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      padding: 20,
                      borderRadius: 12,
                      border: '1.5px dashed #CBD5E1',
                      cursor: 'pointer',
                      color: '#475569',
                      textAlign: 'center',
                    }}
                  >
                    <Upload size={22} color="#138A4B" />
                    <strong>Click to choose photograph</strong>
                    <small>JPG, PNG or WEBP · Up to 5 MB</small>
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFileChange} />
                  </label>
                )}
              </div>

              <div>
                <label className="form-label">Description / Caption (optional)</label>
                <textarea
                  className="form-textarea"
                  rows={2}
                  maxLength={500}
                  placeholder="Add helpful context, lighting, or viewpoint notes..."
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                />
              </div>

              {uploadError && (
                <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 12px', borderRadius: 10, fontSize: '0.84rem' }}>
                  {uploadError}
                </div>
              )}

              <small className="text-muted">
                {isAdmin ? (
                  <>As an Administrator, this photograph will be <strong>published immediately</strong> to the public gallery.</>
                ) : (
                  <>
                    Newly submitted photos start as <strong>Pending</strong> and are visible only to you
                    and Administrators until approved.
                  </>
                )}
              </small>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={resetUploadModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  <Upload size={15} />{' '}
                  {uploading
                    ? isAdmin ? 'Publishing...' : 'Submitting...'
                    : isAdmin ? 'Publish Photo Now' : 'Submit for Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

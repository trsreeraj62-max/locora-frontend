import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  MapPin,
  MapPinPlus,
  Trash2,
  Upload,
} from 'lucide-react'
import { IMAGE_PATHS, KERALA_CENTER } from '../data/mockData'
import { useAppData } from '../context/AppDataContext'
import { useAuth } from '../context/AuthContext'
import './AddPlaceForm.css'

const STEPS = [
  { num: 1, title: 'Basic Info' },
  { num: 2, title: 'Location' },
  { num: 3, title: 'Photos' },
  { num: 4, title: 'Review' },
]

const DISTRICTS = [
  'Alappuzha', 'Ernakulam', 'Idukki', 'Kannur', 'Kasaragod', 'Kollam', 'Kottayam',
  'Kozhikode', 'Malappuram', 'Palakkad', 'Pathanamthitta', 'Thiruvananthapuram',
  'Thrissur', 'Wayanad',
]

export default function AddPlaceForm({ compact = false, onSuccess }) {
  const { isAuthenticated, isContributor } = useAuth()
  const { addSubmittedPlace, notify } = useAppData()
  const [step, setStep] = useState(1)
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState({})

  const [form, setForm] = useState({
    name: '',
    category: 'tourist',
    subcategory: 'Waterfalls',
    district: 'Wayanad',
    description: '',
    address: '',
    openingHours: '07:00 AM – 06:00 PM',
    entryFee: 'Free entry',
    lat: 10.35,
    lng: 76.35,
    photos: [],
  })

  const pickerMapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)

  useEffect(() => {
    if (step !== 2 || !pickerMapRef.current) return
    if (mapInstanceRef.current) return

    const initialCoords = KERALA_CENTER
    const map = L.map(pickerMapRef.current, {
      center: initialCoords,
      zoom: 8,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      className: 'kerala-map-tiles',
    }).addTo(map)

    const marker = L.marker(initialCoords, { draggable: true }).addTo(map)
    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      setForm((prev) => ({
        ...prev,
        lat: Number(pos.lat.toFixed(4)),
        lng: Number(pos.lng.toFixed(4)),
      }))
    })

    map.on('click', (e) => {
      const { lat, lng } = e.latlng
      marker.setLatLng([lat, lng])
      setForm((prev) => ({
        ...prev,
        lat: Number(lat.toFixed(4)),
        lng: Number(lng.toFixed(4)),
      }))
    })

    mapInstanceRef.current = map
    markerRef.current = marker
    setTimeout(() => map.invalidateSize(), 150)

    if (!isAuthenticated || !isContributor) {
    return (
      <div className={`add-place-card card ${compact ? 'compact' : ''}`} style={{ textAlign: 'center', padding: 32 }}>
        <span className="section-kicker" style={{ justifyContent: 'center' }}>
          <MapPinPlus size={14} /> Community Contribution
        </span>
        <h3 style={{ marginBottom: 8 }}>Local Contributor Access Required</h3>
        <p className="text-muted" style={{ maxWidth: 460, margin: '0 auto 14px' }}>
          {isAuthenticated
            ? 'Your account currently has the Visitor role. Local Contributor access is required to submit places, businesses, or events. An Administrator can grant Contributor access.'
            : 'Please sign in with a Local Contributor account to submit places, businesses, or events to LOCORA.'}
        </p>
      </div>
    )
  }

  return () => {
      map.remove()
      mapInstanceRef.current = null
      markerRef.current = null
    }
  }, [step])

  const validateStep = (targetStep) => {
    const nextErrors = {}
    if (targetStep === 1) {
      if (!form.name.trim()) nextErrors.name = 'Please enter the place name.'
      if (form.description.trim().length < 20) {
        nextErrors.description = 'Please write at least 20 characters describing this place.'
      }
    }
    if (targetStep === 2) {
      if (!form.address.trim()) nextErrors.address = 'Please enter a landmark or full address.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const nextStep = () => {
    if (!validateStep(step)) return
    setStep((s) => Math.min(4, s + 1))
  }

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const previews = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }))
    setForm((prev) => {
      const merged = [...prev.photos, ...previews]
      if (merged.length > 3) {
        notify('Maximum of 3 photographs allowed per submission.', 'info')
      }
      return { ...prev, photos: merged.slice(0, 3) }
    })
  }

  const removePhoto = (index) => {
    setForm((prev) => ({ ...prev, photos: prev.photos.filter((_, i) => i !== index) }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validateStep(1) || !validateStep(2)) {
      notify('Please complete required fields before submitting.', 'error')
      return
    }
    const created = addSubmittedPlace({
      name: form.name.trim(),
      category: form.category,
      subcategory: form.subcategory,
      district: form.district,
      description: form.description.trim(),
      address: form.address.trim(),
      openingHours: form.openingHours,
      entryFee: form.entryFee,
      parking: 'Community-reported nearby parking',
      crowdLevel: 'Low — Newly discovered spot',
      facilities: ['Community Submitted', 'Local Tip'],
      tags: [form.district, form.subcategory, 'New Submission'],
      coordinates: [form.lat, form.lng],
      images:
        form.photos.length > 0
          ? form.photos.map((p) => p.url)
          : [IMAGE_PATHS.forestStream, IMAGE_PATHS.hillsMunnar],
    })
    setSubmitted(true)
    if (onSuccess) onSuccess(created)
  }

  const resetForm = () => {
    setSubmitted(false)
    setStep(1)
    setErrors({})
    setForm({
      name: '',
      category: 'tourist',
      subcategory: 'Waterfalls',
      district: 'Wayanad',
      description: '',
      address: '',
      openingHours: '07:00 AM – 06:00 PM',
      entryFee: 'Free entry',
      lat: 10.35,
      lng: 76.35,
      photos: [],
    })
  }

  if (!isAuthenticated || !isContributor) {
    return (
      <div className={`add-place-card card ${compact ? 'compact' : ''}`} style={{ textAlign: 'center', padding: 32 }}>
        <span className="section-kicker" style={{ justifyContent: 'center' }}>
          <MapPinPlus size={14} /> Community Contribution
        </span>
        <h3 style={{ marginBottom: 8 }}>Local Contributor Access Required</h3>
        <p className="text-muted" style={{ maxWidth: 460, margin: '0 auto 14px' }}>
          {isAuthenticated
            ? 'Your account currently has the Visitor role. Local Contributor access is required to submit places, businesses, or events. An Administrator can grant Contributor access.'
            : 'Please sign in with a Local Contributor account to submit places, businesses, or events to LOCORA.'}
        </p>
      </div>
    )
  }

  return (
    <div className={`add-place-card card ${compact ? 'compact' : ''}`}>
      <div className="ap-header">
        <div>
          <span className="section-kicker">
            <MapPinPlus size={14} /> Community Contribution
          </span>
          <h3>Add a New Hidden Place</h3>
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            Share a lesser-known gem, food spot, parking bay, or viewpoint with fellow explorers.
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="ap-stepper" role="list">
        {STEPS.map((s) => (
          <div
            key={s.num}
            className={`ap-step ${step === s.num ? 'active' : ''} ${step > s.num || submitted ? 'done' : ''}`}
          >
            <span className="ap-step-num">
              {step > s.num || submitted ? <CheckCircle2 size={16} /> : s.num}
            </span>
            <span className="ap-step-title">{s.title}</span>
          </div>
        ))}
      </div>

      {submitted ? (
        <div className="ap-success">
          <div className="ap-success-icon">
            <CheckCircle2 size={42} />
          </div>
          <h4>Thank you for contributing to LOCORA!</h4>
          <p>
            Your place has been added to our live preview list and queued for administrator
            verification.
          </p>
          <button type="button" className="btn btn-primary" onClick={resetForm}>
            Add Another Place
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="ap-form">
          {/* Step 1: Basic Information */}
          {step === 1 && (
            <div className="ap-step-panel">
              <div className="ap-grid-2">
                <div className="form-group">
                  <label className="form-label">Place Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Kurumbalakotta Sunrise Ridge"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    <option value="tourist">Tourist Place</option>
                    <option value="food">Food Shop</option>
                    <option value="parking">Parking Area</option>
                    <option value="hostels">Hostel / Stay</option>
                    <option value="gaming">Gaming Zone</option>
                    <option value="events">Culture & Events</option>
                  </select>
                </div>
              </div>

              <div className="ap-grid-2">
                <div className="form-group">
                  <label className="form-label">District</label>
                  <select
                    className="form-select"
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Entry Fee / Avg Cost</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Free entry / ₹50"
                    value={form.entryFee}
                    onChange={(e) => setForm({ ...form, entryFee: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  placeholder="Describe what makes this spot special, best time to visit, road condition, and crowd levels..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
                {errors.description && <span className="form-error">{errors.description}</span>}
              </div>
            </div>
          )}

          {/* Step 2: Location Picker */}
          {step === 2 && (
            <div className="ap-step-panel">
              <div className="form-group">
                <label className="form-label">
                  <MapPin size={15} style={{ verticalAlign: 'middle' }} /> Tap the map or drag the
                  pin to select exact coordinates
                </label>
                <div ref={pickerMapRef} className="ap-picker-map" />
                <div className="coord-readout">
                  <span>Latitude: <strong>{form.lat}</strong></span>
                  <span>Longitude: <strong>{form.lng}</strong></span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Full Address / Landmark *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Near forest checkpost, road name, town..."
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
                {errors.address && <span className="form-error">{errors.address}</span>}
              </div>
            </div>
          )}

          {/* Step 3: Photos */}
          {step === 3 && (
            <div className="ap-step-panel">
              <label className="upload-zone">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  hidden
                />
                <span className="upload-icon">
                  <Upload size={26} />
                </span>
                <strong>Click to upload photos</strong>
                <span>JPG, PNG or WEBP · Maximum 3 photographs per submission</span>
              </label>

              {form.photos.length > 0 ? (
                <div className="photo-preview-grid">
                  {form.photos.map((photo, idx) => (
                    <div key={`${photo.name}-${idx}`} className="photo-preview-item">
                      <img src={photo.url} alt={photo.name} />
                      <button
                        type="button"
                        className="remove-photo-btn"
                        onClick={() => removePhoto(idx)}
                        aria-label="Remove photo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="photo-note">
                  <Camera size={16} /> Optional for preview — if skipped, a sample Kerala forest
                  photo is attached automatically.
                </div>
              )}
            </div>
          )}

          {/* Step 4: Review */}
          {step === 4 && (
            <div className="ap-step-panel">
              <div className="review-summary">
                <h4>Review Your Submission</h4>
                <div className="review-summary-grid">
                  <div><small>Place Name</small><strong>{form.name || '—'}</strong></div>
                  <div><small>Category</small><strong style={{ textTransform: 'capitalize' }}>{form.category}</strong></div>
                  <div><small>District</small><strong>{form.district}</strong></div>
                  <div><small>Entry Fee</small><strong>{form.entryFee}</strong></div>
                  <div><small>Coordinates</small><strong>{form.lat}, {form.lng}</strong></div>
                  <div><small>Photos Added</small><strong>{form.photos.length} uploaded</strong></div>
                </div>
                <div className="review-desc-box">
                  <small>Address</small>
                  <p>{form.address || '—'}</p>
                  <small style={{ marginTop: 10 }}>Description</small>
                  <p>{form.description || '—'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="ap-actions">
            {step > 1 ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStep((s) => s - 1)}
              >
                <ArrowLeft size={16} /> Previous
              </button>
            ) : (
              <span />
            )}

            {step < 4 ? (
              <button type="button" className="btn btn-primary" onClick={nextStep}>
                Next Step <ArrowRight size={16} />
              </button>
            ) : (
              <button type="submit" className="btn btn-dark">
                <CheckCircle2 size={16} /> Submit Place
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}

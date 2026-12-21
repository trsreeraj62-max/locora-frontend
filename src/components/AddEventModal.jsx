import { useEffect, useState } from 'react'
import { Calendar, Image as ImageIcon, Trash2, Upload, X } from 'lucide-react'
import { categoriesService, eventsService, locationApi } from '../services'
import { getApiErrorMessage } from '../services/api'
import { KERALA_DISTRICTS } from '../services/locationService'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import AccessibilityFields from './AccessibilityFields'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function AddEventModal({ onClose, onSuccess }) {
  const { isAdmin } = useAuth()
  const { notify, refreshEvents } = useAppData()

  const [form, setForm] = useState({
    title: '',
    category_id: '',
    description: '',
    district: '',
    locality: '',
    venue: '',
    start_date: '',
    start_time: '',
    end_time: '',
    entry_fee_type: 'free',
    entry_fee: '',
    contact_phone: '',
    accessibility_level: 'not_sure',
    wheelchair_ramp: 'not_sure',
    wheelchair_lift: 'not_sure',
    accessible_toilet: 'not_sure',
    accessible_parking: 'not_sure',
    step_free_entrance: 'not_sure',
    accessible_seating: 'not_sure',
    accessibility_notes: '',
  })
  const [eventCategories, setEventCategories] = useState([])
  const [localityOptions, setLocalityOptions] = useState([])
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    let active = true
    categoriesService
      .getAll()
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res?.data) ? res.data : []
        setEventCategories(list.filter((c) => c.type === 'event'))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!form.district) {
      const id = setTimeout(() => {
        if (active) setLocalityOptions([])
      }, 0)
      return () => {
        active = false
        clearTimeout(id)
      }
    }
    locationApi
      .localities({ district: form.district })
      .then((res) => {
        if (active && Array.isArray(res?.data)) setLocalityOptions(res.data)
      })
      .catch(() => {
        if (active) setLocalityOptions([])
      })
    return () => {
      active = false
    }
  }, [form.district])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg('Please upload a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('Event image must be 5 MB or smaller.')
      return
    }
    setErrorMsg('')
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setImageFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const removeImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setImageFile(null)
    setPreviewUrl('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (form.title.trim().length < 3) {
      setErrorMsg('Please enter an event title.')
      return
    }
    if (form.description.trim().length < 10) {
      setErrorMsg('Please enter a short event description (at least 10 characters).')
      return
    }
    if (!form.district) {
      setErrorMsg('Please select a district.')
      return
    }
    if (!form.venue.trim()) {
      setErrorMsg('Please enter the event venue.')
      return
    }
    if (!form.start_date) {
      setErrorMsg('Please select the event date.')
      return
    }
    const todayStr = new Date().toISOString().slice(0, 10)
    if (form.start_date < todayStr) {
      setErrorMsg('Event date cannot be in the past.')
      return
    }
    if (form.start_time && form.end_time && form.end_time <= form.start_time) {
      setErrorMsg('End time must be after start time.')
      return
    }
    if (form.entry_fee_type === 'paid' && (!form.entry_fee || Number(form.entry_fee) <= 0)) {
      setErrorMsg('Enter an entry fee greater than 0 for paid events.')
      return
    }

    const locationName = [form.venue.trim(), form.locality.trim()].filter(Boolean).join(', ')

    const fd = new FormData()
    fd.append('title', form.title.trim())
    if (form.category_id) fd.append('category_id', String(form.category_id))
    fd.append('description', form.description.trim())
    fd.append('district', form.district)
    fd.append('location_name', locationName)
    fd.append('start_date', form.start_date)
    if (form.start_time) fd.append('start_time', form.start_time)
    if (form.end_time) fd.append('end_time', form.end_time)
    fd.append('entry_fee', form.entry_fee_type === 'paid' ? String(Number(form.entry_fee)) : '0')
    if (form.contact_phone.trim()) fd.append('contact_phone', form.contact_phone.trim())
    fd.append('accessibility_level', form.accessibility_level || 'not_sure')
    fd.append('wheelchair_ramp', form.wheelchair_ramp || 'not_sure')
    fd.append('wheelchair_lift', form.wheelchair_lift || 'not_sure')
    fd.append('accessible_toilet', form.accessible_toilet || 'not_sure')
    fd.append('accessible_parking', form.accessible_parking || 'not_sure')
    fd.append('step_free_entrance', form.step_free_entrance || 'not_sure')
    fd.append('accessible_seating', form.accessible_seating || 'not_sure')
    if (form.accessibility_notes.trim()) fd.append('accessibility_notes', form.accessibility_notes.trim())
    if (imageFile) fd.append('image', imageFile)

    setSubmitting(true)
    try {
      const res = await eventsService.create(fd)
      notify(
        isAdmin
          ? 'Event published directly and is now live on LOCORA!'
          : 'Event submitted! Status: Pending Administrator verification.',
        'success',
      )
      refreshEvents?.()
      onSuccess?.(res?.data)
      onClose?.()
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, 'Could not submit event. Please check your details.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 640, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-between" style={{ marginBottom: 14 }}>
          <div>
            <span className="section-kicker">
              <Calendar size={14} /> {isAdmin ? 'Administrator Direct Publish' : 'Local Contributor Submission'}
            </span>
            <h3 style={{ margin: '4px 0 0' }}>Add Event</h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-muted" style={{ fontSize: '0.84rem', marginTop: 0, marginBottom: 14 }}>
          {isAdmin ? (
            <>As an Administrator, this event will be <strong>published immediately</strong> and visible publicly.</>
          ) : (
            <>
              New events receive <strong>Pending</strong> status and are reviewed by an Administrator
              before appearing publicly on the Events page.
            </>
          )}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="ev-title">Event Title *</label>
            <input
              id="ev-title"
              className="form-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Community Heritage Walk"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ev-category">Event Category</label>
            <select
              id="ev-category"
              className="form-select"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              <option value="">Select event category (optional)</option>
              {eventCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ev-desc">Event Description *</label>
            <textarea
              id="ev-desc"
              className="form-textarea"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Share accurate details about the schedule, highlights, and what to expect."
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="ev-district">District *</label>
              <select
                id="ev-district"
                className="form-select"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value, locality: '' })}
                required
              >
                <option value="">Select district</option>
                {KERALA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>{d.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ev-locality">Town / Locality</label>
              <input
                id="ev-locality"
                className="form-input"
                list="ev-locality-list"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                placeholder="e.g., Suryanelli, Fort Kochi"
              />
              <datalist id="ev-locality-list">
                {localityOptions.map((loc) => (
                  <option key={loc.id} value={loc.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ev-venue">Event Venue *</label>
            <input
              id="ev-venue"
              className="form-input"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="Specific meeting point, ground, or hall"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="ev-date">Event Date *</label>
              <input
                id="ev-date"
                type="date"
                className="form-input"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ev-start-time">Starting Time</label>
              <input
                id="ev-start-time"
                type="time"
                className="form-input"
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="ev-end-time">Ending Time</label>
              <input
                id="ev-end-time"
                type="time"
                className="form-input"
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="ev-fee-type">Entry Fee</label>
              <select
                id="ev-fee-type"
                className="form-select"
                value={form.entry_fee_type}
                onChange={(e) => setForm({ ...form, entry_fee_type: e.target.value, entry_fee: '' })}
              >
                <option value="free">Free Entry</option>
                <option value="paid">Paid Entry (₹)</option>
              </select>
            </div>

            {form.entry_fee_type === 'paid' && (
              <div className="form-group">
                <label className="form-label" htmlFor="ev-fee">Ticket Amount (₹) *</label>
                <input
                  id="ev-fee"
                  type="number"
                  min="1"
                  step="1"
                  className="form-input"
                  value={form.entry_fee}
                  onChange={(e) => setForm({ ...form, entry_fee: e.target.value })}
                  placeholder="150"
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="ev-phone">Contact Phone (optional)</label>
              <input
                id="ev-phone"
                className="form-input"
                value={form.contact_phone}
                onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                placeholder="+91 ..."
              />
            </div>
          </div>

          {/* Wheelchair Accessibility (Expandable) */}
          <AccessibilityFields value={form} onChange={setForm} isAdmin={isAdmin} />

          {/* Image upload with preview */}
          <div className="form-group">
            <label className="form-label">Event Image (JPG/PNG/WebP, max 5 MB)</label>
            {previewUrl ? (
              <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid #E2E8F0' }}>
                <img
                  src={previewUrl}
                  alt="Event preview"
                  style={{ width: '100%', maxHeight: 200, objectFit: 'cover', display: 'block' }}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={removeImage}
                  style={{ position: 'absolute', top: 8, right: 8 }}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            ) : (
              <label
                style={{
                  border: '1.5px dashed #94A3B8',
                  borderRadius: 12,
                  padding: 18,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  color: '#475569',
                  fontSize: '0.88rem',
                }}
              >
                <Upload size={16} />
                <span><ImageIcon size={14} style={{ verticalAlign: 'middle' }} /> Choose event photograph</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              style={{
                background: '#FEE2E2',
                color: '#991B1B',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: '0.84rem',
                border: '1px solid #FCA5A5',
              }}
            >
              {errorMsg}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? isAdmin ? 'Publishing...' : 'Submitting...'
                : isAdmin ? 'Publish Event Now' : 'Submit Event for Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

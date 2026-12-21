import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  MapPinPlus,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { categoriesService, locationApi, placesService } from '../services'
import { getApiErrorMessage } from '../services/api'
import { KERALA_DISTRICTS } from '../services/locationService'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import AccessibilityFields from './AccessibilityFields'
import './AddPlaceForm.css'

const WEEKDAYS = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
]

function createEmptyWeeklyHours() {
  const obj = {}
  WEEKDAYS.forEach(({ key }) => {
    obj[key] = { status: 'unknown', sessions: [] }
  })
  return obj
}

export default function AddPlaceForm({ compact = false, editPlace = null, onSuccess, onCancel }) {
  const { isAuthenticated, isContributor, isAdmin } = useAuth()
  const { notify, refreshPlaces } = useAppData()

  const isEditing = Boolean(editPlace?.id)
  const [categories, setCategories] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState('')
  const [errors, setErrors] = useState({})

  const [form, setForm] = useState(() => ({
    name: editPlace?.name || '',
    category_id: editPlace?.categoryId ? String(editPlace.categoryId) : '',
    listing_type: editPlace?.listingType || 'place',
    short_description: editPlace?.shortDescription || '',
    description: editPlace?.description || '',
    district: editPlace?.district || '',
    locality: editPlace?.locality || '',
    address: editPlace?.address || '',
    postal_code: editPlace?.postalCode || '',
    contact_phone: editPlace?.contactPhone || '',
    website: editPlace?.website || '',
    latitude: editPlace?.latitude ?? 10.5276,
    longitude: editPlace?.longitude ?? 76.2144,
    coordsConfirmed: Boolean(editPlace?.latitude != null && editPlace?.longitude != null),
    entry_fee_type: editPlace?.entryFeeType || 'unknown',
    entry_fee: editPlace?.entryFeeValue != null ? String(editPlace.entryFeeValue) : '',
    hours_status: editPlace?.hoursStatus || 'unknown',
    weekly_hours: editPlace?.weeklyHours || createEmptyWeeklyHours(),
    best_time_to_visit: editPlace?.bestTime || '',
    visit_duration: editPlace?.visitDuration || '',
    accessibility: editPlace?.accessibility || '',
    accessibility_level: editPlace?.accessibilityDetails?.level || 'not_sure',
    wheelchair_ramp: editPlace?.accessibilityDetails?.ramp || 'not_sure',
    wheelchair_lift: editPlace?.accessibilityDetails?.lift || 'not_sure',
    accessible_toilet: editPlace?.accessibilityDetails?.accessible_toilet || 'not_sure',
    accessible_parking: editPlace?.accessibilityDetails?.accessible_parking || 'not_sure',
    step_free_entrance: editPlace?.accessibilityDetails?.step_free_entrance || 'not_sure',
    accessible_seating: editPlace?.accessibilityDetails?.accessible_seating || 'not_sure',
    accessibility_notes: editPlace?.accessibilityDetails?.notes || '',
    parking_info: editPlace?.parkingInfo || '',
    facilities_text: Array.isArray(editPlace?.facilities) ? editPlace.facilities.join(', ') : '',
    activities_text: Array.isArray(editPlace?.suitableActivities) ? editPlace.suitableActivities.join(', ') : '',
    visitor_instructions: editPlace?.visitorInstructions || '',
    additional_info: editPlace?.additionalInfo || '',
    category_details: editPlace?.categoryDetails || {},
  }))

  // Map search & Kerala locality suggestions
  const [mapQuery, setMapQuery] = useState('')
  const [mapResults, setMapResults] = useState([])
  const [searchingMap, setSearchingMap] = useState(false)
  const [localityOptions, setLocalityOptions] = useState([])

  // Real photos only (max 3 per submission)
  const [photoFiles, setPhotoFiles] = useState([])

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)

  useEffect(() => {
    let active = true
    categoriesService
      .getAll()
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res?.data) ? res.data : []
        setCategories(list.filter((c) => c.type !== 'event'))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated || !isContributor || submitted || !mapContainerRef.current || mapRef.current) return

    const initLat = Number(form.latitude) || 10.5276
    const initLng = Number(form.longitude) || 76.2144
    const map = L.map(mapContainerRef.current, { center: [initLat, initLng], zoom: 9 })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    const marker = L.marker([initLat, initLng], { draggable: true }).addTo(map)
    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      setForm((prev) => ({
        ...prev,
        latitude: Number(pos.lat.toFixed(6)),
        longitude: Number(pos.lng.toFixed(6)),
        coordsConfirmed: true,
      }))
    })

    map.on('click', (e) => {
      marker.setLatLng(e.latlng)
      setForm((prev) => ({
        ...prev,
        latitude: Number(e.latlng.lat.toFixed(6)),
        longitude: Number(e.latlng.lng.toFixed(6)),
        coordsConfirmed: true,
      }))
    })

    mapRef.current = map
    markerRef.current = marker
    setTimeout(() => map.invalidateSize(), 150)

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isContributor, submitted])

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

  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.id) === String(form.category_id)),
    [categories, form.category_id],
  )
  const catSlug = (selectedCategory?.slug || '').toLowerCase()

  const handleMapSearch = async () => {
    if (mapQuery.trim().length < 3) return
    setSearchingMap(true)
    try {
      const res = await locationApi.search(mapQuery.trim())
      setMapResults(Array.isArray(res?.data) ? res.data : [])
    } catch {
      notify('Location search is temporarily unavailable. Click the map directly to pin the location.', 'info')
    } finally {
      setSearchingMap(false)
    }
  }

  const pickSearchResult = (item) => {
    setForm((prev) => ({
      ...prev,
      latitude: Number(item.latitude.toFixed(6)),
      longitude: Number(item.longitude.toFixed(6)),
      district: prev.district || item.district || '',
      locality: prev.locality || item.locality || '',
      postal_code: prev.postal_code || item.postal_code || '',
      coordsConfirmed: true,
    }))
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([item.latitude, item.longitude])
      mapRef.current.setView([item.latitude, item.longitude], 15)
    }
    setMapResults([])
  }

  const setDayStatus = (dayKey, status) => {
    setForm((prev) => {
      const prevEntry = prev.weekly_hours[dayKey] || { status: 'unknown', sessions: [] }
      return {
        ...prev,
        weekly_hours: {
          ...prev.weekly_hours,
          [dayKey]: {
            status,
            sessions:
              status === 'open'
                ? prevEntry.sessions?.length > 0
                  ? prevEntry.sessions
                  : [{ open: '', close: '' }]
                : [],
          },
        },
      }
    })
  }

  const updateSession = (dayKey, idx, field, value) => {
    setForm((prev) => {
      const sessions = [...(prev.weekly_hours[dayKey]?.sessions || [])]
      sessions[idx] = { ...sessions[idx], [field]: value }
      return {
        ...prev,
        weekly_hours: {
          ...prev.weekly_hours,
          [dayKey]: { ...prev.weekly_hours[dayKey], status: 'open', sessions },
        },
      }
    })
  }

  const addSession = (dayKey) => {
    setForm((prev) => {
      const sessions = [...(prev.weekly_hours[dayKey]?.sessions || []), { open: '', close: '' }]
      return {
        ...prev,
        weekly_hours: {
          ...prev.weekly_hours,
          [dayKey]: { status: 'open', sessions },
        },
      }
    })
  }

  const removeSession = (dayKey, idx) => {
    setForm((prev) => {
      const sessions = (prev.weekly_hours[dayKey]?.sessions || []).filter((_, i) => i !== idx)
      return {
        ...prev,
        weekly_hours: {
          ...prev.weekly_hours,
          [dayKey]: { status: sessions.length ? 'open' : 'unknown', sessions },
        },
      }
    })
  }

  const copyMondayToAll = () => {
    setForm((prev) => {
      const mon = prev.weekly_hours.monday || { status: 'unknown', sessions: [] }
      const next = {}
      WEEKDAYS.forEach(({ key }) => {
        next[key] = {
          status: mon.status,
          sessions: (mon.sessions || []).map((s) => ({ ...s })),
        }
      })
      return { ...prev, weekly_hours: next }
    })
    notify('Copied Monday hours to all days. You can still edit any day individually.', 'info')
  }

  const handlePhotoSelect = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const valid = files.filter(
      (f) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= 5 * 1024 * 1024,
    )
    if (valid.length < files.length) {
      notify('Only JPG, PNG, or WEBP images up to 5MB are allowed.', 'error')
    }
    const items = valid.map((file) => ({ file, name: file.name, url: URL.createObjectURL(file) }))
    setPhotoFiles((prev) => {
      const merged = [...prev, ...items]
      if (merged.length > 3) notify('Maximum of 3 photographs allowed per submission.', 'info')
      return merged.slice(0, 3)
    })
    e.target.value = ''
  }

  const replacePhotoAt = (idx, file) => {
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      notify('Select a valid JPG, PNG, or WEBP image up to 5MB.', 'error')
      return
    }
    setPhotoFiles((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item
        URL.revokeObjectURL(item.url)
        return { file, name: file.name, url: URL.createObjectURL(file) }
      }),
    )
  }

  const removePhotoAt = (idx) => {
    setPhotoFiles((prev) => {
      const item = prev[idx]
      if (item?.url) URL.revokeObjectURL(item.url)
      return prev.filter((_, i) => i !== idx)
    })
  }

  const setCategoryDetail = (key, value) => {
    setForm((prev) => ({
      ...prev,
      category_details: { ...prev.category_details, [key]: value },
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    const nextErrors = {}

    if (!form.name.trim()) nextErrors.name = 'Place name is required.'
    if (!form.category_id) nextErrors.category_id = 'Please select a category.'
    if (form.short_description.trim().length < 10) {
      nextErrors.short_description = 'Enter a short description (minimum 10 characters).'
    }
    if (!form.district) nextErrors.district = 'District is required.'
    if (!form.locality.trim()) nextErrors.locality = 'Town or locality is required.'
    if (!form.address.trim()) nextErrors.address = 'Full address is required.'
    if (!form.coordsConfirmed) nextErrors.coords = 'Click the map or drag the pin to confirm exact coordinates.'
    if (form.entry_fee_type === 'paid' && (!form.entry_fee || Number(form.entry_fee) <= 0)) {
      nextErrors.entry_fee = 'Enter a valid paid entry fee greater than 0.'
    }
    if (form.hours_status === 'known') {
      const anySet = WEEKDAYS.some(({ key }) => form.weekly_hours[key]?.status !== 'unknown')
      if (!anySet) {
        nextErrors.weekly_hours = 'Configure at least one day or choose "Hours not known".'
      }
      WEEKDAYS.forEach(({ key, label }) => {
        const entry = form.weekly_hours[key]
        if (entry?.status === 'open') {
          (entry.sessions || []).forEach((s) => {
            if (!s.open || !s.close) nextErrors.weekly_hours = `Enter both opening and closing time for ${label}.`
            else if (s.open === s.close) nextErrors.weekly_hours = `Opening and closing time cannot be identical on ${label}.`
          })
        }
      })
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setServerError('Please review the highlighted fields before submitting.')
      return
    }

    const facilities = form.facilities_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const suitableActivities = form.activities_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      listing_type: selectedCategory?.type === 'business' ? 'business' : form.listing_type,
      short_description: form.short_description.trim(),
      description: form.description.trim() || null,
      district: form.district,
      locality: form.locality.trim(),
      address: form.address.trim(),
      postal_code: form.postal_code.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
      website: form.website.trim() || null,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      entry_fee_type: form.entry_fee_type,
      entry_fee: form.entry_fee_type === 'paid' ? Number(form.entry_fee) : form.entry_fee_type === 'free' ? 0 : null,
      hours_status: form.hours_status,
      weekly_hours: form.hours_status === 'known' ? form.weekly_hours : null,
      best_time_to_visit: form.best_time_to_visit.trim() || null,
      visit_duration: form.visit_duration.trim() || null,
      accessibility: form.accessibility.trim() || null,
      accessibility_level: form.accessibility_level || 'not_sure',
      wheelchair_ramp: form.wheelchair_ramp || 'not_sure',
      wheelchair_lift: form.wheelchair_lift || 'not_sure',
      accessible_toilet: form.accessible_toilet || 'not_sure',
      accessible_parking: form.accessible_parking || 'not_sure',
      step_free_entrance: form.step_free_entrance || 'not_sure',
      accessible_seating: form.accessible_seating || 'not_sure',
      accessibility_notes: form.accessibility_notes.trim() || null,
      parking_info: form.parking_info.trim() || null,
      facilities,
      suitable_activities: suitableActivities,
      visitor_instructions: form.visitor_instructions.trim() || null,
      additional_info: form.additional_info.trim() || null,
      category_details: form.category_details,
    }

    setSubmitting(true)
    try {
      if (isEditing) {
        const res = await placesService.update(editPlace.id, payload)
        notify(
          isAdmin
            ? 'Place updated successfully.'
            : 'Place updated and queued for Administrator re-verification if previously verified.',
          'success',
        )
        refreshPlaces?.()
        onSuccess?.(res?.data)
      } else {
        const fd = new FormData()
        Object.entries(payload).forEach(([k, v]) => {
          if (v === null || v === undefined) return
          if (Array.isArray(v)) {
            v.forEach((item, idx) => fd.append(`${k}[${idx}]`, item))
          } else if (typeof v === 'object') {
            fd.append(k, JSON.stringify(v))
          } else {
            fd.append(k, String(v))
          }
        })
        // Note: Laravel expects array form fields for weekly_hours & category_details when multipart.
        fd.delete('weekly_hours')
        fd.delete('category_details')
        if (payload.weekly_hours) {
          Object.entries(payload.weekly_hours).forEach(([day, entry]) => {
            fd.append(`weekly_hours[${day}][status]`, entry.status)
            ;(entry.sessions || []).forEach((s, i) => {
              fd.append(`weekly_hours[${day}][sessions][${i}][open]`, s.open)
              fd.append(`weekly_hours[${day}][sessions][${i}][close]`, s.close)
            })
          })
        }
        if (payload.category_details) {
          Object.entries(payload.category_details).forEach(([ck, cv]) => {
            if (cv) fd.append(`category_details[${ck}]`, String(cv))
          })
        }
        photoFiles.forEach((item) => fd.append('images[]', item.file))

        const res = await placesService.create(fd)
        setSubmitted(true)
        notify(
          isAdmin
            ? 'Place published directly and is now live on LOCORA!'
            : 'Place submitted successfully! Status: Pending Administrator verification.',
          'success',
        )
        refreshPlaces?.()
        onSuccess?.(res?.data)
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to save place. Please check all required fields.')
      setServerError(msg)
      notify(msg, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isAuthenticated || !isContributor) {
    return (
      <div className={`add-place-card card ${compact ? 'compact' : ''}`} style={{ textAlign: 'center', padding: 32 }}>
        <span className="section-kicker" style={{ justifyContent: 'center' }}>
          <MapPinPlus size={14} /> Community Contribution
        </span>
        <h3 style={{ marginBottom: 8 }}>Local Contributor Access Required</h3>
        <p className="text-muted" style={{ maxWidth: 460, margin: '0 auto' }}>
          {isAuthenticated
            ? 'Your account has the Visitor role. Local Contributor access is required to submit places, businesses, or events.'
            : 'Please sign in with a Local Contributor account to submit places, businesses, or events to LOCORA.'}
        </p>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className={`add-place-card card ${compact ? 'compact' : ''}`}>
        <div className="ap-success">
          <div className="ap-success-icon"><CheckCircle2 size={42} /></div>
          <h4>Thank you for contributing to LOCORA!</h4>
          <p>
            {isAdmin ? (
              <>Your place has been <strong>published directly</strong> and is now visible on the public website.</>
            ) : (
              <>
                Your place has been saved with status <strong>Pending</strong> and is awaiting
                Administrator verification before appearing publicly.
              </>
            )}
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setSubmitted(false)}>
            Add Another Place
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`add-place-card card ${compact ? 'compact' : ''}`}>
      <div className="ap-header" style={{ marginBottom: 18 }}>
        <span className="section-kicker">
          <MapPinPlus size={14} /> {isEditing ? 'Edit Submission' : 'Add a New Place'}
        </span>
        <h3>{isEditing ? `Edit: ${editPlace.name}` : 'Submit Verified-Ready Place Information'}</h3>
        <p className="text-muted" style={{ fontSize: '0.86rem' }}>
          Only enter actual confirmed details. Leave optional or unknown fields empty — LOCORA never
          guesses missing opening hours, entry fees, or contact info.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="ap-form" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* A. Basic Place Information */}
        <section style={{ borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
          <h4 style={{ margin: '0 0 12px' }}>A. Basic Place Information</h4>
          <div className="ap-grid-2">
            <div className="form-group">
              <label className="form-label">Place Name *</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Place Category *</label>
              <select className="form-select" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
                <option value="">Select category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                ))}
              </select>
              {errors.category_id && <span className="form-error">{errors.category_id}</span>}
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 12 }}>
            <label className="form-label">Short Description * (10–300 chars)</label>
            <input className="form-input" maxLength={300} value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} placeholder="Concise summary of the destination..." required />
            {errors.short_description && <span className="form-error">{errors.short_description}</span>}
          </div>

          <div className="form-group" style={{ marginTop: 12 }}>
            <label className="form-label">Detailed Description (optional)</label>
            <textarea className="form-textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Share verified facts, surroundings, history, or access details..." />
          </div>

          <div className="ap-grid-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label className="form-label">District *</label>
              <select className="form-select" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} required>
                <option value="">Select district...</option>
                {KERALA_DISTRICTS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
              {errors.district && <span className="form-error">{errors.district}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Town / Locality *</label>
              <input
                className="form-input"
                list="kerala-locality-options"
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                placeholder="e.g., Payyanur, Kochi, Munnar, Vadakara"
                required
              />
              <datalist id="kerala-locality-options">
                {localityOptions.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {loc.local_body_label && loc.local_body_label !== 'Area' ? loc.local_body_label : loc.district}
                  </option>
                ))}
              </datalist>
              {errors.locality && <span className="form-error">{errors.locality}</span>}
            </div>
          </div>

          <div className="ap-grid-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label className="form-label">Full Address *</label>
              <input className="form-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
              {errors.address && <span className="form-error">{errors.address}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">PIN Code (optional, 6 digits)</label>
              <input className="form-input" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} placeholder="670001" />
            </div>
          </div>

          <div className="ap-grid-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label className="form-label">Contact Phone (optional)</label>
              <input className="form-input" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} placeholder="+91 ..." />
            </div>
            <div className="form-group">
              <label className="form-label">Official Website (optional)</label>
              <input type="url" className="form-input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." />
            </div>
          </div>
        </section>

        {/* B. Exact Location */}
        <section style={{ borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
          <h4 style={{ margin: '0 0 8px' }}>B. Exact Location on Map *</h4>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search place or locality to jump map..."
              value={mapQuery}
              onChange={(e) => setMapQuery(e.target.value)}
            />
            <button type="button" className="btn btn-outline btn-sm" onClick={handleMapSearch} disabled={searchingMap}>
              <Search size={15} /> {searchingMap ? 'Searching...' : 'Search'}
            </button>
          </div>
          {mapResults.length > 0 && (
            <div className="card" style={{ marginBottom: 10, padding: 6 }}>
              {mapResults.map((r, i) => (
                <button
                  key={`${r.latitude}-${i}`}
                  type="button"
                  onClick={() => pickSearchResult(r)}
                  style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 10px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.84rem' }}
                >
                  <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} /> {r.display_name}
                </button>
              ))}
            </div>
          )}
          <div ref={mapContainerRef} className="ap-picker-map" />
          <div className="coord-readout">
            <span>Latitude: <strong>{form.latitude}</strong></span>
            <span>Longitude: <strong>{form.longitude}</strong></span>
            <span style={{ color: form.coordsConfirmed ? '#138A4B' : '#B45309', fontWeight: 700 }}>
              {form.coordsConfirmed ? 'Marker confirmed' : 'Click map or drag pin to confirm'}
            </span>
          </div>
          {errors.coords && <span className="form-error">{errors.coords}</span>}
        </section>

        {/* C. Opening & Closing Hours (7 days) */}
        <section style={{ borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
          <div className="flex-between" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
            <h4 style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={16} color="#138A4B" /> C. Opening &amp; Closing Hours
            </h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={form.hours_status}
                onChange={(e) => setForm({ ...form, hours_status: e.target.value })}
              >
                <option value="unknown">Hours not known</option>
                <option value="known">Specify weekly hours</option>
              </select>
              {form.hours_status === 'known' && (
                <button type="button" className="btn btn-outline btn-sm" onClick={copyMondayToAll}>
                  <Copy size={13} /> Copy Monday to All Days
                </button>
              )}
            </div>
          </div>

          {form.hours_status === 'known' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {WEEKDAYS.map(({ key, label }) => {
                const day = form.weekly_hours[key] || { status: 'unknown', sessions: [] }
                return (
                  <div key={key} style={{ border: '1px solid #E2E8F0', borderRadius: 10, padding: 10, background: '#F8FAFC' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <strong style={{ minWidth: 96, fontSize: '0.88rem' }}>{label}</strong>
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '5px 10px' }}
                        value={day.status}
                        onChange={(e) => setDayStatus(key, e.target.value)}
                      >
                        <option value="unknown">Not known</option>
                        <option value="open">Open (set times)</option>
                        <option value="closed">Closed</option>
                        <option value="24_hours">Open 24 hours</option>
                      </select>
                      {day.status === 'open' && (
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => addSession(key)}>
                          <Plus size={13} /> Add Session
                        </button>
                      )}
                    </div>
                    {day.status === 'open' && (day.sessions || []).map((s, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 8 }}>
                        <input type="time" className="form-input" style={{ width: 140 }} value={s.open} onChange={(e) => updateSession(key, idx, 'open', e.target.value)} />
                        <span>to</span>
                        <input type="time" className="form-input" style={{ width: 140 }} value={s.close} onChange={(e) => updateSession(key, idx, 'close', e.target.value)} />
                        {s.open && s.close && s.close < s.open && (
                          <span className="badge badge-amber">Overnight (closes next day)</span>
                        )}
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeSession(key, idx)} aria-label="Remove session">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-muted" style={{ fontSize: '0.84rem', margin: 0 }}>
              Opening hours will be shown as &ldquo;Opening hours not available&rdquo; until confirmed.
            </p>
          )}
          {errors.weekly_hours && <span className="form-error">{errors.weekly_hours}</span>}
        </section>

        {/* D. Additional & Category-Specific Information */}
        <section style={{ borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
          <h4 style={{ margin: '0 0 12px' }}>D. Additional Information (optional)</h4>
          <div className="ap-grid-2">
            <div className="form-group">
              <label className="form-label">Entry Fee Status</label>
              <select className="form-select" value={form.entry_fee_type} onChange={(e) => setForm({ ...form, entry_fee_type: e.target.value })}>
                <option value="unknown">Entry fee not known</option>
                <option value="free">Free entry</option>
                <option value="paid">Paid entry</option>
              </select>
            </div>
            {form.entry_fee_type === 'paid' && (
              <div className="form-group">
                <label className="form-label">Entry Fee Amount (₹) *</label>
                <input type="number" min="1" step="any" className="form-input" value={form.entry_fee} onChange={(e) => setForm({ ...form, entry_fee: e.target.value })} />
                {errors.entry_fee && <span className="form-error">{errors.entry_fee}</span>}
              </div>
            )}
          </div>

          <div className="ap-grid-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label className="form-label">Best Time to Visit</label>
              <input className="form-input" value={form.best_time_to_visit} onChange={(e) => setForm({ ...form, best_time_to_visit: e.target.value })} placeholder="e.g., October – February" />
            </div>
            <div className="form-group">
              <label className="form-label">Approximate Visit Duration</label>
              <input className="form-input" value={form.visit_duration} onChange={(e) => setForm({ ...form, visit_duration: e.target.value })} placeholder="e.g., 1–2 hours" />
            </div>
          </div>

          <div className="ap-grid-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label className="form-label">Parking Availability</label>
              <input className="form-input" value={form.parking_info} onChange={(e) => setForm({ ...form, parking_info: e.target.value })} placeholder="Leave empty if unknown" />
            </div>
            <div className="form-group">
              <label className="form-label">Accessibility Information</label>
              <input className="form-input" value={form.accessibility} onChange={(e) => setForm({ ...form, accessibility: e.target.value })} placeholder="e.g., Wheelchair ramp / steep steps" />
            </div>
          </div>

          <div className="ap-grid-2" style={{ marginTop: 12 }}>
            <div className="form-group">
              <label className="form-label">Facilities Available (comma-separated)</label>
              <input className="form-input" value={form.facilities_text} onChange={(e) => setForm({ ...form, facilities_text: e.target.value })} placeholder="Restrooms, Drinking water, Seating" />
            </div>
            <div className="form-group">
              <label className="form-label">Suitable Activities (comma-separated)</label>
              <input className="form-input" value={form.activities_text} onChange={(e) => setForm({ ...form, activities_text: e.target.value })} placeholder="Photography, Birdwatching, Walking" />
            </div>
          </div>

          {/* Category-specific fields */}
          {(catSlug.includes('waterfall') || catSlug.includes('beach')) && (
            <div className="ap-grid-2" style={{ marginTop: 12 }}>
              <div className="form-group">
                <label className="form-label">Seasonal Availability</label>
                <input className="form-input" value={form.category_details.seasonal_availability || ''} onChange={(e) => setCategoryDetail('seasonal_availability', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Safety Instructions</label>
                <input className="form-input" value={form.category_details.safety_instructions || ''} onChange={(e) => setCategoryDetail('safety_instructions', e.target.value)} />
              </div>
            </div>
          )}

          {catSlug.includes('heritage') && (
            <div className="ap-grid-2" style={{ marginTop: 12 }}>
              <div className="form-group">
                <label className="form-label">Dress Code / Restrictions (if official)</label>
                <input className="form-input" value={form.category_details.dress_code || ''} onChange={(e) => setCategoryDetail('dress_code', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Guide Availability (if confirmed)</label>
                <input className="form-input" value={form.category_details.guide_availability || ''} onChange={(e) => setCategoryDetail('guide_availability', e.target.value)} />
              </div>
            </div>
          )}

          <div className="form-group" style={{ marginTop: 12 }}>
            <label className="form-label">Important Visitor Instructions</label>
            <textarea className="form-textarea" rows={2} value={form.visitor_instructions} onChange={(e) => setForm({ ...form, visitor_instructions: e.target.value })} />
          </div>

          <div className="form-group" style={{ marginTop: 12 }}>
            <label className="form-label">Additional Information</label>
            <textarea className="form-textarea" rows={2} value={form.additional_info} onChange={(e) => setForm({ ...form, additional_info: e.target.value })} />
          </div>

          <div style={{ marginTop: 14 }}>
            <AccessibilityFields
              value={form}
              onChange={setForm}
              isAdmin={isAdmin}
            />
          </div>
        </section>

        {/* E. Photograph Upload (max 3) */}
        {!isEditing && (
          <section style={{ borderTop: '1px solid #E2E8F0', paddingTop: 16 }}>
            <h4 style={{ margin: '0 0 8px' }}>E. Photograph Upload (up to 3 real photos)</h4>
            <label className="upload-zone" style={{ padding: 20 }}>
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePhotoSelect} hidden />
              <Upload size={22} />
              <strong>Click to upload real photographs</strong>
              <span style={{ fontSize: '0.82rem' }}>JPG, PNG or WEBP · Max 3 images · Max 5MB each</span>
            </label>
            {photoFiles.length > 0 ? (
              <div className="photo-preview-grid" style={{ marginTop: 12 }}>
                {photoFiles.map((photo, idx) => (
                  <div key={`${photo.name}-${idx}`} className="photo-preview-item">
                    <img src={photo.url} alt={photo.name} />
                    <div style={{ display: 'flex', gap: 4, position: 'absolute', bottom: 6, right: 6 }}>
                      <label className="btn btn-light btn-sm" style={{ padding: '2px 6px', fontSize: '0.7rem', cursor: 'pointer' }}>
                        Replace
                        <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => replacePhotoAt(idx, e.target.files?.[0])} />
                      </label>
                      <button type="button" className="remove-photo-btn" style={{ position: 'static' }} onClick={() => removePhotoAt(idx)} aria-label="Remove photo">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="photo-note" style={{ marginTop: 8 }}>
                <Camera size={16} /> No stock or placeholder images are substituted if skipped.
              </div>
            )}
          </section>
        )}

        {serverError && (
          <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 14px', borderRadius: 10, fontSize: '0.86rem' }}>
            {serverError}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          {onCancel && (
            <button type="button" className="btn btn-outline" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            <CheckCircle2 size={16} /> {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Submit Place for Verification'}
          </button>
        </div>
      </form>
    </div>
  )
}

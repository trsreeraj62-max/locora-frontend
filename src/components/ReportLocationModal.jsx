import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { AlertTriangle, CheckCircle2, MapPin, Upload, X } from 'lucide-react'
import { placesService } from '../services'
import { getApiErrorMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'

function makePin(color, label) {
  return L.divIcon({
    className: 'custom-locora-marker',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.28);display:grid;place-items:center;"><span style="transform:rotate(45deg);color:#fff;font-size:11px;font-weight:800;">${label}</span></div>`,
  })
}

export default function ReportLocationModal({ place, onClose }) {
  const { isAuthenticated } = useAuth()
  const { notify } = useAppData()

  const initialLat = Number(place?.coordinates?.[0] ?? place?.latitude ?? 10.35)
  const initialLng = Number(place?.coordinates?.[1] ?? place?.longitude ?? 76.35)

  const [suggestedLat, setSuggestedLat] = useState(initialLat)
  const [suggestedLng, setSuggestedLng] = useState(initialLng)
  const [suggestedAddress, setSuggestedAddress] = useState(place?.address || '')
  const [description, setDescription] = useState('')
  const [evidenceFile, setEvidenceFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const mapBoxRef = useRef(null)
  const mapRef = useRef(null)
  const suggestedMarkerRef = useRef(null)

  useEffect(() => {
    if (!mapBoxRef.current || mapRef.current || submitted) return

    const map = L.map(mapBoxRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    // Current recorded marker (red/orange)
    L.marker([initialLat, initialLng], { icon: makePin('#DC2626', 'C') })
      .bindPopup('<strong>Current Displayed Location</strong>')
      .addTo(map)

    // Draggable suggested marker (emerald green)
    const suggestedMarker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: makePin('#138A4B', 'S'),
    })
      .bindPopup('<strong>Suggested Correct Location</strong> (drag me or click map)')
      .addTo(map)

    suggestedMarker.on('dragend', () => {
      const pos = suggestedMarker.getLatLng()
      setSuggestedLat(Number(pos.lat.toFixed(6)))
      setSuggestedLng(Number(pos.lng.toFixed(6)))
    })

    map.on('click', (e) => {
      suggestedMarker.setLatLng(e.latlng)
      setSuggestedLat(Number(e.latlng.lat.toFixed(6)))
      setSuggestedLng(Number(e.latlng.lng.toFixed(6)))
    })

    mapRef.current = map
    suggestedMarkerRef.current = suggestedMarker
    setTimeout(() => map.invalidateSize(), 150)

    return () => {
      map.remove()
      mapRef.current = null
      suggestedMarkerRef.current = null
    }
  }, [initialLat, initialLng, submitted])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')

    if (!isAuthenticated) {
      setErrorMsg('Please sign in to submit an incorrect-location report.')
      return
    }
    if (description.trim().length < 10) {
      setErrorMsg('Please describe the location problem in at least 10 characters.')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('description', description.trim())
      formData.append('suggested_latitude', String(suggestedLat))
      formData.append('suggested_longitude', String(suggestedLng))
      if (suggestedAddress.trim()) {
        formData.append('suggested_address', suggestedAddress.trim())
      }
      if (evidenceFile) {
        formData.append('evidence_photo', evidenceFile)
      }

      await placesService.reportIncorrectLocation(place.id, formData)
      setSubmitted(true)
      notify('Incorrect location report submitted for administrator review.', 'success')
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not submit location report. Please try again.')
      setErrorMsg(msg)
      notify(msg, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 680, width: '95%', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-between" style={{ marginBottom: 14 }}>
          <div>
            <span className="badge badge-amber" style={{ marginBottom: 6 }}>
              <AlertTriangle size={13} /> Report Incorrect Location
            </span>
            <h3 style={{ margin: 0 }}>{place?.name}</h3>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div style={{ textAlign: 'center', padding: '26px 12px' }}>
            <CheckCircle2 size={46} color="#138A4B" style={{ marginBottom: 10 }} />
            <h4>Thank you — Report Received</h4>
            <p className="text-muted" style={{ maxWidth: 440, margin: '8px auto 18px' }}>
              An administrator will compare the original marker against your suggested coordinates.
              Destination coordinates are never changed automatically without verification.
            </p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form-group" style={{ gap: 14 }}>
            <div style={{ fontSize: '0.84rem', color: '#475569', background: '#F8FAFC', padding: '10px 12px', borderRadius: 10 }}>
              <strong style={{ color: '#DC2626' }}>C (Red)</strong> = Current displayed location ({initialLat.toFixed(5)}, {initialLng.toFixed(5)}) ·{' '}
              <strong style={{ color: '#138A4B' }}>S (Green)</strong> = Click map or drag to suggest the correct pin.
            </div>

            <div
              ref={mapBoxRef}
              style={{ width: '100%', height: 260, borderRadius: 12, overflow: 'hidden', border: '1px solid #E2E8F0' }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label className="form-label">Suggested Latitude</label>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  value={suggestedLat}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    setSuggestedLat(v)
                    if (suggestedMarkerRef.current && Number.isFinite(v)) {
                      suggestedMarkerRef.current.setLatLng([v, suggestedLng])
                    }
                  }}
                  required
                />
              </div>
              <div>
                <label className="form-label">Suggested Longitude</label>
                <input
                  type="number"
                  step="any"
                  className="form-input"
                  value={suggestedLng}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    setSuggestedLng(v)
                    if (suggestedMarkerRef.current && Number.isFinite(v)) {
                      suggestedMarkerRef.current.setLatLng([suggestedLat, v])
                    }
                  }}
                  required
                />
              </div>
            </div>

            <div>
              <label className="form-label">Suggested Address / Landmark (optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Trailhead entrance near footbridge, Chalakudy"
                value={suggestedAddress}
                onChange={(e) => setSuggestedAddress(e.target.value)}
              />
            </div>

            <div>
              <label className="form-label">Description of the location problem *</label>
              <textarea
                className="form-textarea"
                rows={3}
                placeholder="Explain how far off the marker is and how to locate the accurate spot..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="form-label">Supporting Photo (optional, JPG/PNG/WEBP max 5MB)</label>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: '1px dashed #CBD5E1',
                  cursor: 'pointer',
                  fontSize: '0.88rem',
                  color: '#334155',
                }}
              >
                <Upload size={16} color="#138A4B" />
                <span>{evidenceFile ? evidenceFile.name : 'Choose supporting evidence photo...'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            {errorMsg && (
              <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 12px', borderRadius: 10, fontSize: '0.86rem' }}>
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <MapPin size={15} /> {submitting ? 'Submitting...' : 'Submit Location Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Accessibility, ChevronDown, ChevronUp } from 'lucide-react'

const OVERALL_OPTIONS = [
  { value: 'yes', label: 'Yes – Wheelchair Accessible' },
  { value: 'partial', label: 'Partially Accessible' },
  { value: 'no', label: 'No – Not Accessible' },
  { value: 'not_sure', label: 'Not Sure' },
]

const FACILITY_ITEMS = [
  { key: 'wheelchair_ramp', label: 'Wheelchair Ramp' },
  { key: 'wheelchair_lift', label: 'Lift / Elevator' },
  { key: 'accessible_toilet', label: 'Accessible Toilet' },
  { key: 'accessible_parking', label: 'Wheelchair-Friendly Parking' },
  { key: 'step_free_entrance', label: 'Step-Free Entrance' },
  { key: 'accessible_seating', label: 'Wheelchair-Friendly Seating' },
]

const TRISTATE_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'not_sure', label: 'Not Sure' },
]

export default function AccessibilityFields({ value, onChange, defaultOpen = false, isAdmin = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const update = (key, nextVal) => onChange({ ...value, [key]: nextVal })

  return (
    <div style={{ border: '1px solid #CBD5E1', borderRadius: 12, overflow: 'hidden', background: '#F8FAFC' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          background: '#F0FDF4',
          border: 'none',
          cursor: 'pointer',
          color: '#075B36',
          fontWeight: 700,
          fontSize: '0.9rem',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Accessibility size={18} /> Wheelchair Accessibility (Optional)
        </span>
        {open ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
      </button>

      {open && (
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <strong style={{ display: 'block', fontSize: '0.86rem', marginBottom: 8, color: '#0F172A' }}>
              Is this location wheelchair accessible?
            </strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8 }}>
              {OVERALL_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: value.accessibility_level === opt.value ? '1.5px solid #075B36' : '1px solid #CBD5E1',
                    background: value.accessibility_level === opt.value ? '#ECFDF5' : '#fff',
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="accessibility_level"
                    value={opt.value}
                    checked={(value.accessibility_level || 'not_sure') === opt.value}
                    onChange={() => update('accessibility_level', opt.value)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <strong style={{ display: 'block', fontSize: '0.86rem', marginBottom: 8, color: '#0F172A' }}>
              Additional Accessibility Facilities
            </strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              {FACILITY_ITEMS.map((item) => (
                <div
                  key={item.key}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: '#fff',
                    border: '1px solid #E2E8F0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>{item.label}</span>
                  <select
                    aria-label={item.label}
                    className="form-select"
                    style={{ width: 'auto', minWidth: 96, padding: '4px 8px', fontSize: '0.8rem' }}
                    value={value[item.key] || 'not_sure'}
                    onChange={(e) => update(item.key, e.target.value)}
                  >
                    {TRISTATE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.84rem' }}>
              Accessibility Description (optional)
            </label>
            <textarea
              className="form-textarea"
              rows={2}
              maxLength={1000}
              placeholder="e.g., Smooth ramp at main gate; slight slope near garden seating."
              value={value.accessibility_notes || ''}
              onChange={(e) => update('accessibility_notes', e.target.value)}
            />
          </div>

          {!isAdmin && (
            <small className="text-muted" style={{ fontSize: '0.78rem' }}>
              Submitted accessibility information starts as <strong>Unverified</strong> until reviewed by an Administrator.
            </small>
          )}
        </div>
      )}
    </div>
  )
}

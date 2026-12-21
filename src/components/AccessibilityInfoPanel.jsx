import { Accessibility, CheckCircle2, HelpCircle, XCircle } from 'lucide-react'

function overallDisplay(level) {
  switch (level) {
    case 'yes':
      return { label: 'Wheelchair Accessible', icon: CheckCircle2, color: '#15803D', bg: '#DCFCE7' }
    case 'partial':
      return { label: 'Partially Accessible', icon: HelpCircle, color: '#B45309', bg: '#FEF3C7' }
    case 'no':
      return { label: 'Not Accessible', icon: XCircle, color: '#B91C1C', bg: '#FEE2E2' }
    default:
      return { label: 'Not Known', icon: HelpCircle, color: '#475569', bg: '#F1F5F9' }
  }
}

function facilityDisplay(val) {
  if (val === 'yes') return { label: 'Available', icon: CheckCircle2, color: '#15803D' }
  if (val === 'no') return { label: 'Not Available', icon: XCircle, color: '#B91C1C' }
  return { label: 'Not Known', icon: HelpCircle, color: '#64748B' }
}

function verificationBadge(status) {
  if (status === 'verified') return { label: 'Verified', className: 'badge-green' }
  if (status === 'needs_recheck') return { label: 'Needs Re-check', className: 'badge-amber' }
  return { label: 'Unverified', className: 'badge-neutral' }
}

export default function AccessibilityInfoPanel({ details, legacyText = '' }) {
  const safe = details || {}
  const overall = overallDisplay(safe.level)
  const OverallIcon = overall.icon
  const vBadge = verificationBadge(safe.verification_status)

  const items = [
    { label: 'Ramp', val: safe.ramp },
    { label: 'Lift / Elevator', val: safe.lift },
    { label: 'Accessible Toilet', val: safe.accessible_toilet },
    { label: 'Parking', val: safe.accessible_parking },
    { label: 'Step-Free Entrance', val: safe.step_free_entrance },
    { label: 'Seating', val: safe.accessible_seating },
  ]

  return (
    <div
      style={{
        border: '1px solid #E2E8F0',
        borderRadius: 12,
        padding: 14,
        background: '#F8FAFC',
        marginTop: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#0F172A', fontSize: '0.92rem' }}>
          <Accessibility size={18} color="#075B36" /> Wheelchair Accessibility
        </strong>
        <span className={`badge ${vBadge.className}`}>{vBadge.label}</span>
      </div>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 999,
          background: overall.bg,
          color: overall.color,
          fontWeight: 700,
          fontSize: '0.84rem',
          marginBottom: 12,
        }}
      >
        <OverallIcon size={15} /> Overall: {overall.label}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 8 }}>
        {items.map((item) => {
          const st = facilityDisplay(item.val)
          const Icon = st.icon
          return (
            <div
              key={item.label}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '7px 10px',
                borderRadius: 8,
                background: '#fff',
                border: '1px solid #E2E8F0',
                fontSize: '0.8rem',
              }}
            >
              <span style={{ color: '#334155', fontWeight: 600 }}>{item.label}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: st.color, fontWeight: 600 }}>
                <Icon size={13} /> {st.label}
              </span>
            </div>
          )
        })}
      </div>

      {(safe.notes || legacyText) && (
        <p style={{ margin: '10px 0 0', fontSize: '0.83rem', color: '#334155' }}>
          <strong>Additional Information:</strong> {safe.notes || legacyText}
        </p>
      )}

      {safe.verification_status !== 'verified' && (
        <p className="text-muted" style={{ margin: '8px 0 0', fontSize: '0.75rem' }}>
          Unknown or unverified details are not confirmed by an Administrator.
        </p>
      )}
    </div>
  )
}

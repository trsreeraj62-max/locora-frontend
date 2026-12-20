import { Clock } from 'lucide-react'

const DAYS = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
]

function formatTime12h(hhmm) {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return hhmm
  const [hStr, mStr] = hhmm.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

function formatDayValue(entry) {
  if (!entry || !entry.status || entry.status === 'unknown') return 'Not available'
  if (entry.status === 'closed') return 'Closed'
  if (entry.status === '24_hours') return 'Open 24 hours'
  const sessions = Array.isArray(entry.sessions) ? entry.sessions : []
  if (sessions.length === 0) return 'Not available'
  return sessions
    .map((s) => {
      const overnight = s.close < s.open ? ' (next day)' : ''
      return `${formatTime12h(s.open)} – ${formatTime12h(s.close)}${overnight}`
    })
    .join(', ')
}

export default function WeeklyHoursSchedule({ hoursStatus, weeklyHours, legacyOpeningHours, openStatus }) {
  const todayKey =
    openStatus?.today ||
    new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' })
      .format(new Date())
      .toLowerCase()

  const statusClass =
    openStatus?.status === 'open'
      ? 'badge-green'
      : openStatus?.status === 'closed'
        ? 'badge-red'
        : 'badge-neutral'

  const statusLabel = openStatus?.label || 'Hours not available'

  return (
    <div style={{ border: '1px solid #E2E8F0', borderRadius: 12, padding: 14, background: '#F8FAFC' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.92rem' }}>
          <Clock size={16} color="#138A4B" /> Opening Hours
        </strong>
        <span className={`badge ${statusClass}`}>{statusLabel}</span>
      </div>

      {hoursStatus === 'known' && weeklyHours ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {DAYS.map(({ key, label }) => {
            const isToday = key === todayKey
            return (
              <div
                key={key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  fontSize: '0.84rem',
                  padding: '5px 8px',
                  borderRadius: 8,
                  background: isToday ? '#ECFDF5' : 'transparent',
                  fontWeight: isToday ? 700 : 400,
                  color: isToday ? '#065F46' : '#334155',
                }}
              >
                <span>{label}{isToday ? ' (Today)' : ''}</span>
                <span style={{ textAlign: 'right' }}>{formatDayValue(weeklyHours[key])}</span>
              </div>
            )
          })}
          <small className="text-muted" style={{ marginTop: 4, fontSize: '0.73rem' }}>
            Local time zone: Asia/Kolkata (IST)
          </small>
        </div>
      ) : legacyOpeningHours ? (
        <div style={{ fontSize: '0.86rem', color: '#334155' }}>
          <p style={{ margin: 0 }}>{legacyOpeningHours}</p>
          <small className="text-muted">Unstructured hours — live open/closed status unavailable.</small>
        </div>
      ) : (
        <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>
          Opening hours not available
        </p>
      )}
    </div>
  )
}

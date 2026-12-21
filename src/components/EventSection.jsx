import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, CheckCircle2, Clock, MapPin, PlusCircle, Sparkles, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import AddEventModal from './AddEventModal'
import AccessibilityInfoPanel from './AccessibilityInfoPanel'
import EventCard from './EventCard'
import './Events.css'

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'past', label: 'Past Events' },
]

export default function EventSection({ events }) {
  const navigate = useNavigate()
  const { isAuthenticated, isContributor } = useAuth()
  const { notify } = useAppData()
  const [activeTab, setActiveTab] = useState('upcoming')
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [addEventOpen, setAddEventOpen] = useState(false)

  const filtered = events.filter((ev) => ev.status === activeTab)

  const handleViewOnMap = (ev) => {
    const lat = Number(ev?.latitude)
    const lng = Number(ev?.longitude)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      notify('Exact map coordinates are not available for this event.', 'info')
      return
    }
    setSelectedEvent(null)
    navigate(`/explore?eventId=${encodeURIComponent(ev.id)}`)
  }

  return (
    <section className="section events-section" id="events">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-kicker">
              <Sparkles size={14} /> Culture, Festivals &amp; Events
            </span>
            <h2 className="section-title">Experience Kerala&apos;s Living Traditions</h2>
            <p className="section-subtitle">
              From temple Theyyam nights to misty ridge walks and snake boat races shared by local
              communities across Kerala.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="event-tabs" role="tablist">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`event-tab ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {isAuthenticated && isContributor && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setAddEventOpen(true)}
              >
                <PlusCircle size={15} /> Add Event
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="state-box">
            <Calendar size={28} />
            <p>No {activeTab} events listed right now.</p>
          </div>
        ) : (
          <div className="events-grid">
            {filtered.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onLearnMore={(ev) => setSelectedEvent(ev)}
                onViewOnMap={handleViewOnMap}
              />
            ))}
          </div>
        )}
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div className="modal-backdrop" onClick={() => setSelectedEvent(null)}>
          <div className="modal-card event-modal" onClick={(e) => e.stopPropagation()}>
            <img src={selectedEvent.image} alt={selectedEvent.title} className="ev-modal-img" />
            <div className="flex-between" style={{ marginTop: 14, marginBottom: 8 }}>
              <span className="badge badge-green">{selectedEvent.district}</span>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
              >
                <X size={18} />
              </button>
            </div>
            <h3>{selectedEvent.title}</h3>
            <div className="event-meta" style={{ margin: '10px 0 12px' }}>
              <span><Calendar size={14} /> {selectedEvent.date}</span>
              <span><Clock size={14} /> {selectedEvent.time}</span>
              <span><MapPin size={14} /> {selectedEvent.location}</span>
            </div>
            <p className="text-muted" style={{ fontSize: '0.93rem', lineHeight: 1.6 }}>
              {selectedEvent.description}
            </p>
            <div className="ev-highlights">
              {(selectedEvent.highlights || []).map((h) => (
                <span key={h}>
                  <CheckCircle2 size={14} /> {h}
                </span>
              ))}
            </div>
            <AccessibilityInfoPanel details={selectedEvent.accessibilityDetails} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => handleViewOnMap(selectedEvent)}
              >
                <MapPin size={15} /> Show on Map
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSelectedEvent(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {addEventOpen && isAuthenticated && isContributor && (
        <AddEventModal onClose={() => setAddEventOpen(false)} />
      )}
    </section>
  )
}

import { Calendar, Clock, MapPin } from 'lucide-react'
import './Events.css'

export default function EventCard({ event, onLearnMore, onViewOnMap }) {
  const statusBadge =
    event.status === 'upcoming'
      ? 'badge-green'
      : event.status === 'ongoing'
        ? 'badge-amber'
        : 'badge-neutral'

  const hasCoords =
    Number.isFinite(Number(event.latitude)) && Number.isFinite(Number(event.longitude))

  return (
    <article className="event-card card card-hover">
      <div className="event-media">
        <img src={event.image} alt={event.title} loading="lazy" />
        <span className={`badge ${statusBadge} event-status-badge`}>
          {event.status === 'upcoming'
            ? 'Upcoming'
            : event.status === 'ongoing'
              ? 'Ongoing Now'
              : 'Past Event'}
        </span>
      </div>

      <div className="event-body">
        <h3>{event.title}</h3>
        <div className="event-meta">
          <span>
            <Calendar size={14} /> {event.date}
          </span>
          <span>
            <Clock size={14} /> {event.time}
          </span>
          <span>
            <MapPin size={14} /> {event.location}
          </span>
        </div>
        <p className="event-desc">{event.description}</p>
        <div className="event-footer" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-light btn-sm"
            onClick={() => onLearnMore(event)}
          >
            Learn More
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onViewOnMap?.(event)}
            title={hasCoords ? 'View event location on map' : 'Coordinates unavailable for this event'}
          >
            <MapPin size={13} /> View on Map
          </button>
        </div>
      </div>
    </article>
  )
}

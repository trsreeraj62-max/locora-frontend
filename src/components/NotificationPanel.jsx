import { CheckCircle2 } from 'lucide-react'

export default function NotificationPanel({ notifications, onMarkAllRead, onClose }) {
  return (
    <div className="notif-panel card" role="region" aria-label="Notifications">
      <div className="notif-head">
        <h4>Notifications</h4>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            onMarkAllRead()
            onClose()
          }}
        >
          <CheckCircle2 size={14} /> Mark all read
        </button>
      </div>
      <div className="notif-list">
        {notifications.length === 0 ? (
          <p className="text-muted" style={{ fontSize: '0.84rem', padding: '12px 0' }}>
            You are all caught up!
          </p>
        ) : (
          notifications.map((item) => (
            <div key={item.id} className={`notif-item ${item.unread ? 'unread' : ''}`}>
              <span className="notif-dot" style={{ opacity: item.unread ? 1 : 0.25 }} />
              <div className="notif-body">
                <strong>{item.title}</strong>
                <p>{item.message}</p>
                <span>{item.time}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

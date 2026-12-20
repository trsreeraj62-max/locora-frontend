import {
  Bell,
  Bookmark,
  Camera,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Settings,
  Star,
} from 'lucide-react'

const ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'places', label: 'My Submissions', icon: MapPin },
  { id: 'gallery', label: 'My Gallery Photos', icon: Camera },
  { id: 'reviews', label: 'My Reviews', icon: Star },
  { id: 'saved', label: 'Saved Places', icon: Bookmark },
  { id: 'trips', label: 'Trip Plans', icon: Compass },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function UserSidebar({ activeTab, onSelectTab, onLogout }) {
  return (
    <aside className="dash-sidebar user-sidebar card">
      <div className="sidebar-label">My Space</div>
      <nav className="sidebar-nav">
        {ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-link ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onSelectTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          )
        })}
        <button type="button" className="sidebar-link logout" onClick={onLogout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </nav>
    </aside>
  )
}

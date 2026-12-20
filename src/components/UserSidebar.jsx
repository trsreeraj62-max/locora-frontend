import {
  Bell,
  Bookmark,
  Calendar,
  Camera,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Settings,
  Star,
} from 'lucide-react'

const ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard, contributorOnly: false },
  { id: 'places', label: 'My Submissions', icon: MapPin, contributorOnly: true },
  { id: 'events', label: 'My Event Submissions', icon: Calendar, contributorOnly: true },
  { id: 'gallery', label: 'My Gallery Photos', icon: Camera, contributorOnly: true },
  { id: 'reviews', label: 'My Reviews', icon: Star, contributorOnly: false },
  { id: 'saved', label: 'Saved Places', icon: Bookmark, contributorOnly: false },
  { id: 'trips', label: 'Trip Plans', icon: Compass, contributorOnly: false },
  { id: 'notifications', label: 'Notifications', icon: Bell, contributorOnly: false },
  { id: 'settings', label: 'Settings', icon: Settings, contributorOnly: false },
]

export default function UserSidebar({ activeTab, onSelectTab, onLogout, isContributor = false }) {
  const visibleItems = ITEMS.filter((item) => !item.contributorOnly || isContributor)

  return (
    <aside className="dash-sidebar user-sidebar card">
      <div className="sidebar-label">My Space</div>
      <nav className="sidebar-nav">
        {visibleItems.map((item) => {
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

import {
  BarChart3,
  Calendar,
  Flag,
  LayoutDashboard,
  Leaf,
  MapPin,
  Settings,
  Users,
} from 'lucide-react'

const ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'users', label: 'Manage Users', icon: Users },
  { id: 'places', label: 'Manage Places', icon: MapPin },
  { id: 'events', label: 'Manage Events', icon: Calendar },
  { id: 'reports', label: 'Reports', icon: Flag },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function AdminSidebar({ activeTab, onSelectTab }) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <span className="admin-brand-mark">
          <Leaf size={20} />
        </span>
        <div>
          <strong>Hidden Kerala</strong>
          <span>Admin Console</span>
        </div>
      </div>

      <nav className="admin-nav">
        {ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={`admin-link ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onSelectTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="admin-sidebar-foot">
        <small>LOCORA Platform v1.0</small>
        <span>Moderator Verified System</span>
      </div>
    </aside>
  )
}

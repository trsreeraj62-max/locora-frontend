import {
  BarChart3,
  Calendar,
  Camera,
  ClipboardCheck,
  Flag,
  History,
  LayoutDashboard,
  Leaf,
  MapPinOff,
  Settings,
  Users,
} from 'lucide-react'

const ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'verification', label: 'Verification Queue', icon: ClipboardCheck },
  { id: 'location-reports', label: 'Location Reports', icon: MapPinOff },
  { id: 'gallery', label: 'Photo Gallery', icon: Camera },
  { id: 'reports', label: 'Content Reports', icon: Flag },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'users', label: 'Manage Users', icon: Users },
  { id: 'audit', label: 'Audit Activity', icon: History },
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
          <strong>LOCORA</strong>
          <span>Administrator Console</span>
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
        <small>LOCORA Platform v2.0</small>
        <span>Administrator-Verified System</span>
      </div>
    </aside>
  )
}

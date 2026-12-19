import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Award,
  Bell,
  Bookmark,
  CheckCircle2,
  MapPin,
  Star,
} from 'lucide-react'
import UserSidebar from '../../components/UserSidebar'
import PlaceCard from '../../components/PlaceCard'
import TripPlannerCard from '../../components/TripPlannerCard'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { MOCK_USER } from '../../data/mockData'
import '../../styles/Dashboard.css'

export default function UserDashboardPage() {
  const { user, logout } = useAuth()
  const { places, savedPlaceIds, notifications, setSelectedPlaceId, notify } = useAppData()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('overview')

  const profile = user || MOCK_USER
  const savedPlaces = places.filter((p) => savedPlaceIds.includes(p.id))
  const mySubmissions = places.filter((p) => !p.verified || p.id <= 2)

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <section className="dash-page">
      <div className="container dash-layout">
        <UserSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onLogout={handleLogout}
        />

        <div className="dash-main">
          {/* Profile Header Banner */}
          <div className="profile-banner card">
            <div className="profile-banner-left">
              <div className="avatar-lg">{profile.avatarInitials || 'HK'}</div>
              <div>
                <h2>{profile.name}</h2>
                <div className="profile-banner-meta">
                  <span className="badge badge-solid">
                    <Award size={13} /> {profile.badge}
                  </span>
                  <span>@{profile.username || 'explorer'}</span>
                  <span>{profile.district || 'Kerala'}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/add-place')}
            >
              + Add Hidden Place
            </button>
          </div>

          {/* 4 KPI Cards */}
          <div className="kpi-grid">
            <div className="kpi-card card">
              <span className="kpi-icon"><MapPin size={22} /></span>
              <div>
                <small>Total Places</small>
                <strong>{profile.stats?.totalPlaces ?? mySubmissions.length}</strong>
              </div>
            </div>
            <div className="kpi-card card">
              <span className="kpi-icon"><Star size={22} /></span>
              <div>
                <small>Total Reviews</small>
                <strong>{profile.stats?.totalReviews ?? 34}</strong>
              </div>
            </div>
            <div className="kpi-card card">
              <span className="kpi-icon"><Bookmark size={22} /></span>
              <div>
                <small>Saved Places</small>
                <strong>{savedPlaces.length}</strong>
              </div>
            </div>
            <div className="kpi-card card">
              <span className="kpi-icon"><Award size={22} /></span>
              <div>
                <small>Contribution Score</small>
                <strong>{profile.stats?.contributionScore ?? 1480}</strong>
              </div>
            </div>
          </div>

          {/* Active Tab Body */}
          {activeTab === 'overview' && (
            <div className="panel-card card">
              <h3>Recent Activity</h3>
              <div className="activity-list">
                {(profile.recentActivity || MOCK_USER.recentActivity).map((act) => (
                  <div key={act.id} className="activity-item">
                    <div>
                      <strong>{act.action} — {act.place}</strong>
                      <small>{act.time}</small>
                    </div>
                    <span className="badge badge-green">{act.points}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="panel-card card">
              <h3>Saved Places ({savedPlaces.length})</h3>
              {savedPlaces.length === 0 ? (
                <div className="state-box">
                  <Bookmark size={28} />
                  <p>You haven&apos;t saved any destinations yet.</p>
                </div>
              ) : (
                <div className="places-list-grid">
                  {savedPlaces.map((p) => (
                    <PlaceCard
                      key={p.id}
                      place={p}
                      onSelect={() => {
                        setSelectedPlaceId(p.id)
                        navigate('/explore')
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'places' && (
            <div className="panel-card card">
              <h3>My Submitted Places</h3>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Place</th>
                      <th>District</th>
                      <th>Hidden Score</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySubmissions.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong></td>
                        <td>{p.district}</td>
                        <td>{p.hiddenScore}/100</td>
                        <td>
                          <span className={`badge ${p.verified ? 'badge-green' : 'badge-amber'}`}>
                            {p.verified ? 'Verified' : 'Pending Review'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="panel-card card">
              <h3>My Reviews</h3>
              <div className="activity-list">
                <div className="activity-item">
                  <div>
                    <strong>Charpa Hidden Waterfalls</strong>
                    <small>&ldquo;Calm viewing deck early morning, clean shaded parking!&rdquo;</small>
                  </div>
                  <span className="badge badge-amber">★ 5.0</span>
                </div>
                <div className="activity-item">
                  <div>
                    <strong>Nalukettu Leaf Kitchen</strong>
                    <small>&ldquo;Authentic appam and stew on fresh banana leaf.&rdquo;</small>
                  </div>
                  <span className="badge badge-amber">★ 4.8</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'trips' && <TripPlannerCard />}

          {activeTab === 'notifications' && (
            <div className="panel-card card">
              <h3>Notifications</h3>
              <div className="activity-list">
                {notifications.map((n) => (
                  <div key={n.id} className="activity-item">
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <Bell size={16} color="#138A4B" />
                      <div>
                        <strong>{n.title}</strong>
                        <small>{n.message} · {n.time}</small>
                      </div>
                    </div>
                    {n.unread && <span className="badge badge-green">New</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="panel-card card">
              <h3>Account Settings</h3>
              <form
                className="ap-step-panel"
                style={{ maxWidth: 480 }}
                onSubmit={(e) => {
                  e.preventDefault()
                  notify('Profile settings saved!', 'success')
                }}
              >
                <div className="form-group">
                  <label className="form-label">Display Name</label>
                  <input className="form-input" defaultValue={profile.name} />
                </div>
                <div className="form-group">
                  <label className="form-label">Home District</label>
                  <input className="form-input" defaultValue={profile.district || 'Thrissur, Kerala'} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                  <CheckCircle2 size={16} /> Save Preferences
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

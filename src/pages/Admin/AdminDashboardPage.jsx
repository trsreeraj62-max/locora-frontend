import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  Flag,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Users,
} from 'lucide-react'
import AdminSidebar from '../../components/AdminSidebar'
import { CategoryDonutChart, PlaceStatsBarChart } from '../../components/AdminCharts'
import { useAppData } from '../../context/AppDataContext'
import { MOCK_ADMIN_DATA } from '../../data/mockData'
import '../../styles/Dashboard.css'

export default function AdminDashboardPage() {
  const { places, events, verifyPlaceById, apiConnected, notify } = useAppData()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [reports, setReports] = useState(MOCK_ADMIN_DATA.reportsList)

  const resolveReport = (id) => {
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'Resolved' } : r)))
    notify('Report marked as resolved.', 'success')
  }

  const vStats = MOCK_ADMIN_DATA.verificationStats
  const vTotal = vStats.verified + vStats.pending + vStats.flagged

  return (
    <div className="admin-shell">
      <AdminSidebar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="admin-content">
        <div className="admin-topbar">
          <div>
            <span className="section-kicker">
              <ShieldCheck size={14} /> Administrator Console
            </span>
            <h1>
              {activeTab === 'dashboard' && 'Platform Overview'}
              {activeTab === 'users' && 'Manage Users'}
              {activeTab === 'places' && 'Manage Places & Verification'}
              {activeTab === 'events' && 'Manage Cultural Events'}
              {activeTab === 'reports' && 'Community Reports'}
              {activeTab === 'analytics' && 'Discovery Analytics'}
              {activeTab === 'settings' && 'Platform Settings'}
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className={`badge ${apiConnected ? 'badge-green' : 'badge-amber'}`}>
              {apiConnected ? 'Live Laravel API' : 'Local Mock Data'}
            </span>
            <Link to="/" className="btn btn-outline btn-sm">
              <ArrowLeft size={15} /> Back to Site
            </Link>
          </div>
        </div>

        {/* Top 4 KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card card">
            <span className="kpi-icon"><MapPin size={22} /></span>
            <div>
              <small>Total Places</small>
              <strong>{MOCK_ADMIN_DATA.stats.totalPlaces.toLocaleString()}</strong>
            </div>
          </div>
          <div className="kpi-card card">
            <span className="kpi-icon"><Users size={22} /></span>
            <div>
              <small>Total Users</small>
              <strong>{MOCK_ADMIN_DATA.stats.totalUsers.toLocaleString()}</strong>
            </div>
          </div>
          <div className="kpi-card card">
            <span className="kpi-icon"><MessageSquare size={22} /></span>
            <div>
              <small>Total Reviews</small>
              <strong>{MOCK_ADMIN_DATA.stats.totalReviews.toLocaleString()}</strong>
            </div>
          </div>
          <div className="kpi-card card">
            <span className="kpi-icon" style={{ background: '#FEE2E2', color: '#DC2626' }}>
              <Flag size={22} />
            </span>
            <div>
              <small>Open Reports</small>
              <strong>{reports.filter((r) => r.status === 'Open').length}</strong>
            </div>
          </div>
        </div>

        {(activeTab === 'dashboard' || activeTab === 'analytics') && (
          <>
            <div className="charts-grid">
              <PlaceStatsBarChart data={MOCK_ADMIN_DATA.monthlyPlaces} />
              <CategoryDonutChart data={MOCK_ADMIN_DATA.categoryDistribution} />
            </div>

            <div className="admin-bottom-grid">
              <div className="panel-card card">
                <h3>Recent Platform Activity</h3>
                <div className="activity-list">
                  {MOCK_ADMIN_DATA.recentActivity.map((item) => (
                    <div key={item.id} className="activity-item">
                      <div>
                        <strong>{item.text}</strong>
                        <small>{item.time}</small>
                      </div>
                      <span className="badge badge-green">{item.type}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel-card card">
                <h3>Verification Statistics</h3>
                <div className="verify-bar-row">
                  <div className="verify-bar-head">
                    <span>Verified Places</span>
                    <span>{vStats.verified}</span>
                  </div>
                  <div className="verify-track">
                    <div
                      className="verify-fill"
                      style={{
                        width: `${(vStats.verified / vTotal) * 100}%`,
                        background: '#138A4B',
                      }}
                    />
                  </div>
                </div>
                <div className="verify-bar-row">
                  <div className="verify-bar-head">
                    <span>Pending Moderator Review</span>
                    <span>{vStats.pending}</span>
                  </div>
                  <div className="verify-track">
                    <div
                      className="verify-fill"
                      style={{
                        width: `${(vStats.pending / vTotal) * 100}%`,
                        background: '#D97706',
                      }}
                    />
                  </div>
                </div>
                <div className="verify-bar-row">
                  <div className="verify-bar-head">
                    <span>Flagged / Needs Update</span>
                    <span>{vStats.flagged}</span>
                  </div>
                  <div className="verify-track">
                    <div
                      className="verify-fill"
                      style={{
                        width: `${(vStats.flagged / vTotal) * 100}%`,
                        background: '#DC2626',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'places' && (
          <div className="panel-card card">
            <h3>Manage Places ({places.length})</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Place Name</th>
                    <th>District</th>
                    <th>Category</th>
                    <th>Hidden Score</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {places.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.district}</td>
                      <td style={{ textTransform: 'capitalize' }}>{p.category}</td>
                      <td>{p.hiddenScore}/100</td>
                      <td>
                        <span className={`badge ${p.verified ? 'badge-green' : 'badge-amber'}`}>
                          {p.verified ? 'Verified' : 'Pending'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${p.verified ? 'btn-outline' : 'btn-primary'}`}
                          onClick={() => verifyPlaceById(p.id, !p.verified)}
                        >
                          <CheckCircle2 size={14} /> {p.verified ? 'Unverify' : 'Verify'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="panel-card card">
            <h3>Community Members</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Places Added</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_ADMIN_DATA.recentUsers.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td><span className="badge badge-green">{u.role}</span></td>
                      <td>{u.places}</td>
                      <td>
                        <span className={`badge ${u.status === 'Active' ? 'badge-solid' : 'badge-amber'}`}>
                          {u.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'events' && (
          <div className="panel-card card">
            <h3>Events Directory ({events.length})</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event Name</th>
                    <th>District</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id}>
                      <td><strong>{ev.title}</strong></td>
                      <td>{ev.district}</td>
                      <td>{ev.date}</td>
                      <td>
                        <span className="badge badge-green" style={{ textTransform: 'capitalize' }}>
                          {ev.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="panel-card card">
            <h3>Flagged Reports</h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Place</th>
                    <th>Reason</th>
                    <th>Reporter</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.place}</strong></td>
                      <td>{r.reason}</td>
                      <td>{r.reporter}</td>
                      <td>
                        <span className={`badge ${r.status === 'Open' ? 'badge-red' : 'badge-green'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td>
                        {r.status === 'Open' && (
                          <button
                            type="button"
                            className="btn btn-light btn-sm"
                            onClick={() => resolveReport(r.id)}
                          >
                            Resolve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="panel-card card">
            <h3>Platform Configuration</h3>
            <form
              className="ap-step-panel"
              style={{ maxWidth: 480 }}
              onSubmit={(e) => {
                e.preventDefault()
                notify('Admin configuration saved!', 'success')
              }}
            >
              <div className="form-group">
                <label className="form-label">Platform Brand Name</label>
                <input className="form-input" defaultValue="LOCORA — Hidden Kerala" />
              </div>
              <div className="form-group">
                <label className="form-label">Laravel API Endpoint</label>
                <input
                  className="form-input"
                  defaultValue={import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                Save Settings
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}

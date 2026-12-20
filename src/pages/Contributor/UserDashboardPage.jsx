import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Award,
  Bell,
  Bookmark,
  Camera,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Star,
} from 'lucide-react'
import UserSidebar from '../../components/UserSidebar'
import PlaceCard from '../../components/PlaceCard'
import TripPlannerCard from '../../components/TripPlannerCard'
import AddPlaceForm from '../../components/AddPlaceForm'
import { normalizeEvent, normalizePlace } from '../../utils/normalizeApi'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { contributionsService, galleryService } from '../../services'
import { getApiErrorMessage } from '../../services/api'
import AddEventModal from '../../components/AddEventModal'
import '../../styles/Dashboard.css'

function badgeForStatus(status) {
  if (status === 'approved') return 'badge-green'
  if (status === 'pending' || status === 'requires_reverification') return 'badge-amber'
  if (status === 'rejected' || status === 'outdated') return 'badge-red'
  return 'badge-neutral'
}

function labelForStatus(status) {
  return (
    {
      pending: 'Pending',
      approved: 'Verified',
      requires_reverification: 'Needs Re-check',
      outdated: 'Outdated',
      rejected: 'Rejected',
    }[status] || status
  )
}

export default function UserDashboardPage() {
  const { user, isAuthenticated, isContributor, logout } = useAuth()
  const { places, savedPlaceIds, notifications, setSelectedPlaceId, notify } = useAppData()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('overview')
  const [mySubmissions, setMySubmissions] = useState([])
  const [myEvents, setMyEvents] = useState([])
  const [myPhotos, setMyPhotos] = useState([])
  const [addEventOpen, setAddEventOpen] = useState(false)
  const [respondingId, setRespondingId] = useState(null)
  const [responseText, setResponseText] = useState('')
  const [editingPlace, setEditingPlace] = useState(null)

  const savedPlaces = places.filter((p) => savedPlaceIds.includes(p.id))

  const loadContributorData = useCallback(async () => {
    if (!isAuthenticated || !isContributor) return
    try {
      const subRes = await contributionsService.getMine({ type: 'places', per_page: 30 })
      if (Array.isArray(subRes?.data)) setMySubmissions(subRes.data)
    } catch {
      // Keep empty when backend offline
    }
    try {
      const evRes = await contributionsService.getMine({ type: 'events', per_page: 30 })
      if (Array.isArray(evRes?.data)) setMyEvents(evRes.data)
    } catch {
      // Keep empty when backend offline
    }
    try {
      const photoRes = await galleryService.getMine({ per_page: 30 })
      if (Array.isArray(photoRes?.data)) setMyPhotos(photoRes.data)
    } catch {
      // Keep empty when backend offline
    }
  }, [isAuthenticated, isContributor])

  useEffect(() => {
    const id = setTimeout(() => {
      loadContributorData()
    }, 0)
    return () => clearTimeout(id)
  }, [loadContributorData])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const handleCorrectionResponse = async (placeId) => {
    if (responseText.trim().length < 5) {
      notify('Please enter at least 5 characters in your response.', 'error')
      return
    }
    try {
      await contributionsService.respondToCorrection(placeId, responseText.trim())
      notify('Response sent for administrator review!', 'success')
      setRespondingId(null)
      setResponseText('')
      loadContributorData()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to send response.'), 'error')
    }
  }

  if (!isAuthenticated || !user) {
    return (
      <section className="dash-page">
        <div className="container">
          <div className="card" style={{ padding: 32, maxWidth: 480, margin: '40px auto', textAlign: 'center' }}>
            <h2>Sign in to view your dashboard</h2>
            <p className="text-muted">
              Track your saved places, trip plans, submissions, gallery photographs, and
              notifications.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/login')}>
              Sign In
            </button>
          </div>
        </div>
        {addEventOpen && isContributor && (
        <AddEventModal
          onClose={() => setAddEventOpen(false)}
          onSuccess={() => loadContributorData()}
        />
      )}
    </section>
    )
  }

  return (
    <section className="dash-page">
      <div className="container dash-layout">
        <UserSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onLogout={handleLogout}
          isContributor={isContributor}
        />

        <div className="dash-main">
          {/* Profile Header Banner */}
          <div className="profile-banner card">
            <div className="profile-banner-left">
              <div className="avatar-lg">{user.avatarInitials || 'LC'}</div>
              <div>
                <h2>{user.name}</h2>
                <div className="profile-banner-meta">
                  <span className="badge badge-solid">
                    <Award size={13} /> {user.roleLabel}
                  </span>
                  <span>{user.email}</span>
                  {user.district && <span>{user.district}</span>}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {isContributor && (
                <>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => navigate('/gallery')}
                  >
                    <Camera size={15} /> Upload Photo
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate('/add-place')}
                  >
                    Add New Place
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setAddEventOpen(true)}
                  >
                    Add Event
                  </button>
                </>
              )}
              {user.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  onClick={() => navigate('/admin')}
                >
                  Admin Console
                </button>
              )}
            </div>
          </div>

          {/* KPI Cards (Hide contributor-only metrics for Visitors) */}
          <div className="kpi-grid">
            {isContributor && (
              <>
                <div className="kpi-card card">
                  <span className="kpi-icon"><MapPin size={22} /></span>
                  <div>
                    <small>My Submissions</small>
                    <strong>{mySubmissions.length}</strong>
                  </div>
                </div>
                <div className="kpi-card card">
                  <span className="kpi-icon"><Camera size={22} /></span>
                  <div>
                    <small>Gallery Photos</small>
                    <strong>{myPhotos.length}</strong>
                  </div>
                </div>
              </>
            )}
            <div className="kpi-card card">
              <span className="kpi-icon"><Bookmark size={22} /></span>
              <div>
                <small>Saved Places</small>
                <strong>{savedPlaces.length}</strong>
              </div>
            </div>
            <div className="kpi-card card">
              <span className="kpi-icon"><Star size={22} /></span>
              <div>
                <small>Role</small>
                <strong style={{ fontSize: '1.05rem' }}>{user.roleLabel}</strong>
              </div>
            </div>
          </div>

          {activeTab === 'overview' && (
            <div className="panel-card card">
              <h3>Account Summary</h3>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                {user.role === 'admin'
                  ? 'You have full Administrator access to verify submissions, manage location reports, approve community gallery photos, manage users, and oversee platform settings.'
                  : user.role === 'contributor'
                    ? 'As a Local Contributor you can submit places, businesses, and events (up to 3 photos per submission), upload gallery photographs, respond to Administrator correction requests, and report incorrect locations.'
                    : 'As a Visitor you can browse verified places, explore the community photo gallery, find nearby essential services, save places, write reviews, plan trips, and report incorrect map locations.'}
              </p>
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
              <h3>My Submitted Places & Businesses</h3>
              {editingPlace ? (
                <AddPlaceForm
                  editPlace={normalizePlace(editingPlace)}
                  onCancel={() => setEditingPlace(null)}
                  onSuccess={() => {
                    setEditingPlace(null)
                    loadContributorData()
                  }}
                />
              ) : !isContributor ? (
                <p className="text-muted">Only Local Contributors and Administrators can submit places.</p>
              ) : mySubmissions.length === 0 ? (
                <p className="text-muted">No place submissions yet. Use &ldquo;Add New Place&rdquo; to contribute.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Place</th>
                        <th>District</th>
                        <th>Status</th>
                        <th>Notes / Correction Request</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mySubmissions.map((p) => (
                        <tr key={p.id}>
                          <td><strong>{p.name}</strong></td>
                          <td>{p.district}</td>
                          <td>
                            <span className={`badge ${badgeForStatus(p.verification_status)}`}>
                              {p.verification_label || labelForStatus(p.verification_status)}
                            </span>
                          </td>
                          <td>
                            {p.correction_notes ? (
                              <div style={{ fontSize: '0.82rem' }}>
                                <div style={{ color: '#B45309', marginBottom: 4 }}>
                                  <strong>Admin requested correction:</strong> {p.correction_notes}
                                </div>
                                {respondingId === p.id ? (
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    <input
                                      type="text"
                                      className="form-input"
                                      style={{ maxWidth: 260, padding: '4px 8px' }}
                                      placeholder="Explain your fix or update..."
                                      value={responseText}
                                      onChange={(e) => setResponseText(e.target.value)}
                                    />
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      onClick={() => handleCorrectionResponse(p.id)}
                                    >
                                      Send
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => {
                                      setRespondingId(p.id)
                                      setResponseText(p.contributor_response || '')
                                    }}
                                  >
                                    <MessageSquare size={13} /> Respond
                                  </button>
                                )}
                              </div>
                            ) : p.rejection_reason ? (
                              <small style={{ color: '#B91C1C' }}>{p.rejection_reason}</small>
                            ) : (
                              <small className="text-muted">—</small>
                            )}
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setEditingPlace(p)}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'events' && isContributor && (
            <div className="panel-card card">
              <div className="flex-between" style={{ marginBottom: 14 }}>
                <h3 style={{ margin: 0 }}>My Event Submissions ({myEvents.length})</h3>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setAddEventOpen(true)}>
                  Add Event
                </button>
              </div>
              {myEvents.length === 0 ? (
                <p className="text-muted">You have not submitted any events yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Event</th>
                        <th>District</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myEvents.map((ev) => {
                        const norm = normalizeEvent(ev)
                        return (
                          <tr key={ev.id}>
                            <td><strong>{ev.title}</strong></td>
                            <td>{ev.district}</td>
                            <td>{norm?.date || ev.start_date}</td>
                            <td>
                              <span className={`badge ${badgeForStatus(ev.verification_status)}`}>
                                {ev.verification_label || labelForStatus(ev.verification_status)}
                              </span>
                            </td>
                            <td>
                              {ev.rejection_reason ? (
                                <small style={{ color: '#B91C1C' }}>{ev.rejection_reason}</small>
                              ) : (
                                <small className="text-muted">—</small>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="panel-card card">
              <div className="flex-between" style={{ marginBottom: 14 }}>
                <h3 style={{ margin: 0 }}>My Gallery Photographs ({myPhotos.length})</h3>
                {isContributor && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('/gallery')}>
                    <Camera size={14} /> Open Gallery to Upload
                  </button>
                )}
              </div>
              {myPhotos.length === 0 ? (
                <p className="text-muted">You haven&apos;t contributed any gallery photographs yet.</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
                  {myPhotos.map((img) => (
                    <div key={img.id} className="card" style={{ overflow: 'hidden', border: '1px solid #E2E8F0' }}>
                      <img src={img.url} alt={img.caption || 'My photo'} style={{ width: '100%', height: 140, objectFit: 'cover' }} />
                      <div style={{ padding: 10 }}>
                        <small style={{ color: '#138A4B', fontWeight: 600, display: 'block' }}>
                          {img.contribution_type_label || 'Place photograph'}
                        </small>
                        <strong style={{ display: 'block', fontSize: '0.86rem' }}>
                          {img.place?.name || img.event?.title || 'LOCORA Contribution'}
                        </strong>
                        <span className={`badge ${badgeForStatus(img.status)}`} style={{ marginTop: 4 }}>
                          {labelForStatus(img.status)}
                        </span>
                        {img.rejection_reason && (
                          <p style={{ color: '#B91C1C', fontSize: '0.78rem', marginTop: 6, marginBottom: 0 }}>
                            Reason: {img.rejection_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="panel-card card">
              <h3>My Reviews</h3>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>
                Visit any verified destination page in Explore to post or edit your review.
              </p>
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
                  notify('Profile preferences saved!', 'success')
                }}
              >
                <div className="form-group">
                  <label className="form-label">Display Name</label>
                  <input className="form-input" defaultValue={user.name} />
                </div>
                <div className="form-group">
                  <label className="form-label">Home District</label>
                  <input className="form-input" defaultValue={user.district || 'Kerala'} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                  <CheckCircle2 size={16} /> Save Preferences
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
      {addEventOpen && isContributor && (
        <AddEventModal
          onClose={() => setAddEventOpen(false)}
          onSuccess={() => loadContributorData()}
        />
      )}
    </section>
  )
}

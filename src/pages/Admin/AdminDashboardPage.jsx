import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Flag,
  MapPin,
  MapPinOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import AdminSidebar from '../../components/AdminSidebar'
import LocationCompareMap from '../../components/LocationCompareMap'
import WeeklyHoursSchedule from '../../components/WeeklyHoursSchedule'
import { CategoryDonutChart, PlaceStatsBarChart } from '../../components/AdminCharts'
import { adminService } from '../../services'
import { getApiErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useAppData } from '../../context/AppDataContext'
import { KERALA_DISTRICTS } from '../../services/locationService'
import { MOCK_ADMIN_DATA } from '../../data/mockData'
import '../../styles/Dashboard.css'

const VERIFICATION_STATUS_FILTERS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Verified' },
  { id: 'requires_reverification', label: 'Needs Re-check' },
  { id: 'outdated', label: 'Outdated' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' },
]

function statusBadgeClass(status) {
  if (status === 'approved' || status === 'resolved') return 'badge-green'
  if (status === 'pending' || status === 'under_review' || status === 'requires_reverification') return 'badge-amber'
  if (status === 'outdated' || status === 'rejected') return 'badge-red'
  return 'badge-neutral'
}

function statusDisplayLabel(status) {
  return (
    {
      pending: 'Pending',
      approved: 'Verified',
      requires_reverification: 'Needs Re-check',
      outdated: 'Outdated',
      rejected: 'Rejected',
      under_review: 'Under Review',
      resolved: 'Resolved',
    }[status] || status
  )
}

export default function AdminDashboardPage() {
  const { user, isAuthenticated, isAdmin } = useAuth()
  const { apiConnected, notify } = useAppData()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('dashboard')
  const [dashboardStats, setDashboardStats] = useState(null)
  const [loading, setLoading] = useState(false)

  // Verification Queue
  const [subType, setSubType] = useState('places')
  const [subStatus, setSubStatus] = useState('pending')
  const [subDistrict, setSubDistrict] = useState('')
  const [submissions, setSubmissions] = useState([])
  const [inspectPlace, setInspectPlace] = useState(null)
  const [actionNotes, setActionNotes] = useState('')

  // Location Reports
  const [locStatus, setLocStatus] = useState('pending')
  const [locationReports, setLocationReports] = useState([])
  const [selectedLocReport, setSelectedLocReport] = useState(null)
  const [locAdminNotes, setLocAdminNotes] = useState('')

  // Gallery
  const [galleryStatus, setGalleryStatus] = useState('pending')
  const [galleryPhotos, setGalleryPhotos] = useState([])
  const [assocPhoto, setAssocPhoto] = useState(null)
  const [assocType, setAssocType] = useState('place')
  const [assocPlaceId, setAssocPlaceId] = useState('')
  const [assocEventId, setAssocEventId] = useState('')
  const [allPlacesForAssoc, setAllPlacesForAssoc] = useState([])
  const [allEventsForAssoc, setAllEventsForAssoc] = useState([])

  // Content Reports
  const [reportStatus, setReportStatus] = useState('all')
  const [contentReports, setContentReports] = useState([])

  // Events
  const [adminEvents, setAdminEvents] = useState([])
  const [eventStatus, setEventStatus] = useState('pending')

  // Users
  const [users, setUsers] = useState([])
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('')

  const loadDashboard = useCallback(async () => {
    if (!isAdmin) return
    try {
      const res = await adminService.getDashboard()
      if (res?.data) setDashboardStats(res.data)
    } catch {
      // Fall back to empty/preview banner gracefully
    }
  }, [isAdmin])

  const loadSubmissions = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const params = { type: subType, status: subStatus, per_page: 30 }
      if (subDistrict) params.district = subDistrict
      const res = await adminService.getSubmissions(params)
      setSubmissions(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load verification submissions.'), 'error')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, subType, subStatus, subDistrict, notify])

  const loadLocationReports = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const res = await adminService.getLocationReports({ status: locStatus, per_page: 30 })
      setLocationReports(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load incorrect-location reports.'), 'error')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, locStatus, notify])

  const loadGallery = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const res = await adminService.getGallery({ status: galleryStatus, per_page: 30 })
      setGalleryPhotos(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load gallery photographs.'), 'error')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, galleryStatus, notify])

  const loadReports = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const res = await adminService.getReports({ status: reportStatus, per_page: 30 })
      setContentReports(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load content reports.'), 'error')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, reportStatus, notify])

  const loadEvents = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const res = await adminService.getSubmissions({ type: 'events', status: eventStatus, per_page: 30 })
      setAdminEvents(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load events.'), 'error')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, eventStatus, notify])

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const params = { per_page: 40 }
      if (userSearch.trim()) params.q = userSearch.trim()
      if (userRoleFilter) params.role = userRoleFilter
      const res = await adminService.getUsers(params)
      setUsers(Array.isArray(res?.data) ? res.data : [])
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load users.'), 'error')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, userSearch, userRoleFilter, notify])

  useEffect(() => {
    const id = setTimeout(() => {
      loadDashboard()
    }, 0)
    return () => clearTimeout(id)
  }, [loadDashboard])

  useEffect(() => {
    const id = setTimeout(() => {
      if (activeTab === 'verification') loadSubmissions()
      if (activeTab === 'location-reports') loadLocationReports()
      if (activeTab === 'gallery') loadGallery()
      if (activeTab === 'reports') loadReports()
      if (activeTab === 'events') loadEvents()
      if (activeTab === 'users') loadUsers()
    }, 150)
    return () => clearTimeout(id)
  }, [activeTab, loadSubmissions, loadLocationReports, loadGallery, loadReports, loadEvents, loadUsers])

  // Enforce Administrator-only access on the frontend (backend also strictly enforces role:admin).
  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="admin-shell" style={{ alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <div className="card" style={{ maxWidth: 460, padding: 32, textAlign: 'center' }}>
          <ShieldAlert size={44} color="#DC2626" style={{ marginBottom: 12 }} />
          <h2 style={{ marginTop: 0 }}>Administrator Access Required</h2>
          <p className="text-muted">
            All verification, moderation, reporting, and platform management responsibilities belong
            exclusively to the <strong>Administrator</strong> role. Please sign in with an
            authorized Administrator account.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/login')}>
              Sign In as Admin
            </button>
            <Link to="/" className="btn btn-outline">
              Back to Site
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const openPlaceInspection = async (place) => {
    setActionNotes('')
    setInspectPlace(place)
    try {
      const res = await adminService.getSubmissionDetail(place.id)
      if (res?.data) setInspectPlace(res.data)
    } catch {
      // Keep summary data
    }
  }

  const runPlaceAction = async (placeId, action) => {
    try {
      if (action === 'approve') {
        await adminService.approveSubmission(placeId, actionNotes || 'Verified by administrator.')
        notify('Destination approved and verified!', 'success')
      } else {
        if (!actionNotes.trim()) {
          notify('Please enter a reason or notes for this action.', 'error')
          return
        }
        if (action === 'reject') {
          await adminService.rejectSubmission(placeId, actionNotes.trim())
          notify('Submission rejected with reason.', 'success')
        } else if (action === 'correction') {
          await adminService.requestCorrection(placeId, actionNotes.trim())
          notify('Correction request sent to contributor.', 'success')
        } else if (action === 'recheck') {
          await adminService.markNeedsRecheck(placeId, actionNotes.trim())
          notify('Marked as Needs Re-check.', 'success')
        } else if (action === 'outdated') {
          await adminService.markOutdated(placeId, actionNotes.trim())
          notify('Marked as Outdated.', 'success')
        }
      }
      setInspectPlace(null)
      setActionNotes('')
      loadSubmissions()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Verification action failed.'), 'error')
    }
  }

  const handleRefreshFreshness = async () => {
    try {
      const res = await adminService.refreshFreshness()
      const d = res?.data || {}
      notify(
        `Freshness rules applied: ${d.marked_needs_recheck ?? 0} Needs Re-check (6m+), ${d.marked_outdated ?? 0} Outdated (12m+).`,
        'success',
      )
      loadDashboard()
      if (activeTab === 'verification') loadSubmissions()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to run freshness check.'), 'error')
    }
  }

  const handleLocationReportDecision = async (report, status, applyCoordinates = false) => {
    if (status === 'rejected' && !locAdminNotes.trim()) {
      notify('Please enter a rejection reason.', 'error')
      return
    }
    try {
      await adminService.updateLocationReport(report.id, {
        status,
        apply_coordinates: applyCoordinates,
        admin_notes: locAdminNotes.trim() || undefined,
      })
      notify(
        applyCoordinates
          ? 'Report resolved and confirmed coordinates updated!'
          : `Location report updated to ${statusDisplayLabel(status)}.`,
        'success',
      )
      setSelectedLocReport(null)
      setLocAdminNotes('')
      loadLocationReports()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update location report.'), 'error')
    }
  }

  const handleApprovePhoto = async (photoId) => {
    try {
      await adminService.approvePhoto(photoId)
      notify('Photograph approved and published to gallery!', 'success')
      loadGallery()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to approve photograph.'), 'error')
    }
  }

  const handleRejectPhoto = async (photoId) => {
    const reason = window.prompt('Enter rejection reason for this photograph:')
    if (!reason || !reason.trim()) return
    try {
      await adminService.rejectPhoto(photoId, reason.trim())
      notify('Photograph rejected.', 'success')
      loadGallery()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to reject photograph.'), 'error')
    }
  }

  const handleDeletePhoto = async (photoId) => {
    if (!window.confirm('Permanently delete this photograph?')) return
    try {
      await adminService.deletePhoto(photoId)
      notify('Photograph deleted.', 'success')
      loadGallery()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to delete photograph.'), 'error')
    }
  }

  const openPhotoAssociationModal = async (img) => {
    setAssocPhoto(img)
    setAssocType(img.contribution_type || (img.event_id ? 'event' : 'place'))
    setAssocPlaceId(img.place_id ? String(img.place_id) : '')
    setAssocEventId(img.event_id ? String(img.event_id) : '')
    try {
      const [pRes, eRes] = await Promise.all([
        adminService.getSubmissions({ type: 'places', status: 'all', per_page: 50 }),
        adminService.getSubmissions({ type: 'events', status: 'all', per_page: 50 }),
      ])
      setAllPlacesForAssoc(Array.isArray(pRes?.data) ? pRes.data : [])
      setAllEventsForAssoc(Array.isArray(eRes?.data) ? eRes.data : [])
    } catch {
      // Keep existing arrays
    }
  }

  const savePhotoAssociation = async (e) => {
    e.preventDefault()
    if (!assocPhoto) return
    try {
      await adminService.updatePhotoAssociation(assocPhoto.id, {
        contribution_type: assocType,
        place_id: assocType === 'event' ? null : (assocPlaceId ? Number(assocPlaceId) : null),
        event_id: assocType === 'event' ? (assocEventId ? Number(assocEventId) : null) : null,
      })
      notify('Photograph association updated.', 'success')
      setAssocPhoto(null)
      loadGallery()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update association.'), 'error')
    }
  }

  const handleEventDecision = async (evId, approve) => {
    try {
      if (approve) {
        await adminService.approveEvent(evId)
        notify('Event approved and published!', 'success')
      } else {
        const reason = window.prompt('Reason for rejecting this event:')
        if (!reason || !reason.trim()) return
        await adminService.rejectEvent(evId, reason.trim())
        notify('Event rejected.', 'success')
      }
      loadEvents()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update event status.'), 'error')
    }
  }

  const handleReportStatus = async (reportId, status) => {
    let notes = ''
    if (status === 'rejected') {
      notes = window.prompt('Reason for rejecting this report:') || ''
      if (!notes.trim()) return
    }
    try {
      await adminService.updateReport(reportId, { status, admin_notes: notes.trim() || undefined })
      notify(`Report marked ${statusDisplayLabel(status)}.`, 'success')
      loadReports()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update report.'), 'error')
    }
  }

  const handleUserRoleChange = async (userId, nextRole) => {
    try {
      await adminService.updateUserRole(userId, nextRole)
      notify('User role updated successfully.', 'success')
      loadUsers()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update user role.'), 'error')
    }
  }

  const handleUserStatusChange = async (userId, nextStatus) => {
    try {
      await adminService.updateUserStatus(userId, nextStatus)
      notify(`User account ${nextStatus}.`, 'success')
      loadUsers()
      loadDashboard()
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update user status.'), 'error')
    }
  }

  const pStats = dashboardStats?.places || { pending: 0, approved: 0, requires_reverification: 0, outdated: 0, rejected: 0, total: 0 }
  const totalPlacesForBars = Math.max(1, pStats.total || 0)

  return (
    <div className="admin-shell">
      <AdminSidebar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="admin-content">
        <div className="admin-topbar">
          <div>
            <span className="section-kicker">
              <ShieldCheck size={14} /> Administrator Console · {user?.name}
            </span>
            <h1>
              {activeTab === 'dashboard' && 'Administrator Verification Dashboard'}
              {activeTab === 'verification' && 'Submission Verification Queue'}
              {activeTab === 'location-reports' && 'Incorrect Location Reports'}
              {activeTab === 'gallery' && 'Community Photo Gallery Review'}
              {activeTab === 'reports' && 'Reported Content & Complaints'}
              {activeTab === 'events' && 'Event Submissions & Verification'}
              {activeTab === 'users' && 'Manage Users & Roles'}
              {activeTab === 'analytics' && 'Platform Analytics'}
              {activeTab === 'settings' && 'Platform Settings'}
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleRefreshFreshness}>
              <RefreshCw size={14} /> Apply 6m / 12m Rules
            </button>
            <span className={`badge ${apiConnected || dashboardStats ? 'badge-green' : 'badge-amber'}`}>
              {apiConnected || dashboardStats ? 'Live Laravel API' : 'API Offline'}
            </span>
            <Link to="/" className="btn btn-outline btn-sm">
              <ArrowLeft size={15} /> Back to Site
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('verification')}>
            <span className="kpi-icon"><ClipboardCheck size={22} /></span>
            <div>
              <small>Pending Submissions</small>
              <strong>{dashboardStats?.places?.pending ?? 0}</strong>
            </div>
          </div>
          <div className="kpi-card card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('location-reports')}>
            <span className="kpi-icon" style={{ background: '#FEF3C7', color: '#B45309' }}>
              <MapPinOff size={22} />
            </span>
            <div>
              <small>Location Reports Open</small>
              <strong>{dashboardStats?.reports?.location_pending ?? 0}</strong>
            </div>
          </div>
          <div className="kpi-card card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('gallery')}>
            <span className="kpi-icon" style={{ background: '#EFF6FF', color: '#1D4ED8' }}>
              <Camera size={22} />
            </span>
            <div>
              <small>Photos Awaiting Approval</small>
              <strong>{dashboardStats?.gallery?.pending ?? 0}</strong>
            </div>
          </div>
          <div className="kpi-card card" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('reports')}>
            <span className="kpi-icon" style={{ background: '#FEE2E2', color: '#DC2626' }}>
              <Flag size={22} />
            </span>
            <div>
              <small>Content Reports Open</small>
              <strong>{dashboardStats?.reports?.content_pending ?? 0}</strong>
            </div>
          </div>
        </div>

        {/* OVERVIEW / ANALYTICS */}
        {(activeTab === 'dashboard' || activeTab === 'analytics') && (
          <>
            <div className="admin-bottom-grid" style={{ marginBottom: 20 }}>
              <div className="panel-card card">
                <h3>Verification Lifecycle Statuses (All 5)</h3>
                {[
                  { label: 'Pending', count: pStats.pending, color: '#D97706' },
                  { label: 'Verified', count: pStats.approved, color: '#138A4B' },
                  { label: 'Needs Re-check (6m+ rule)', count: pStats.requires_reverification, color: '#2563EB' },
                  { label: 'Outdated (12m+ rule)', count: pStats.outdated, color: '#9333EA' },
                  { label: 'Rejected', count: pStats.rejected, color: '#DC2626' },
                ].map((row) => (
                  <div className="verify-bar-row" key={row.label}>
                    <div className="verify-bar-head">
                      <span>{row.label}</span>
                      <span>{row.count}</span>
                    </div>
                    <div className="verify-track">
                      <div
                        className="verify-fill"
                        style={{
                          width: `${Math.min(100, ((row.count || 0) / totalPlacesForBars) * 100)}%`,
                          background: row.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="panel-card card">
                <h3>Role Distribution (3 Roles Only)</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 12 }}>
                  <div className="info-tile" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <small>Visitors</small>
                    <strong style={{ fontSize: '1.5rem' }}>{dashboardStats?.users?.visitors ?? 0}</strong>
                  </div>
                  <div className="info-tile" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <small>Local Contributors</small>
                    <strong style={{ fontSize: '1.5rem' }}>{dashboardStats?.users?.contributors ?? 0}</strong>
                  </div>
                  <div className="info-tile" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                    <small>Administrators</small>
                    <strong style={{ fontSize: '1.5rem' }}>{dashboardStats?.users?.admins ?? 0}</strong>
                  </div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <h4 style={{ marginBottom: 8 }}>Recent Administrator Audit Activity</h4>
                  <div className="activity-list">
                    {(dashboardStats?.recent_activity || []).length === 0 ? (
                      <p className="text-muted" style={{ fontSize: '0.86rem' }}>No verification audit events recorded yet.</p>
                    ) : (
                      dashboardStats.recent_activity.slice(0, 5).map((item) => (
                        <div key={item.id} className="activity-item">
                          <div>
                            <strong>{item.admin_name} · {item.action}</strong>
                            <small>{item.target_type} #{item.target_id}{item.reason ? ` — ${item.reason}` : ''}</small>
                          </div>
                          <span className={`badge ${statusBadgeClass(item.new_status)}`}>
                            {statusDisplayLabel(item.new_status)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="charts-grid">
              <PlaceStatsBarChart data={MOCK_ADMIN_DATA.monthlyPlaces} />
              <CategoryDonutChart data={MOCK_ADMIN_DATA.categoryDistribution} />
            </div>
          </>
        )}

        {/* VERIFICATION QUEUE */}
        {activeTab === 'verification' && (
          <div className="panel-card card">
            <div className="flex-between" style={{ gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {VERIFICATION_STATUS_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`filter-pill ${subStatus === f.id ? 'active' : ''}`}
                    onClick={() => setSubStatus(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 165 }}
                value={subDistrict}
                onChange={(e) => setSubDistrict(e.target.value)}
                aria-label="Filter submissions by Kerala district"
              >
                <option value="">All 14 Districts</option>
                {KERALA_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>{d.name}</option>
                ))}
              </select>
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 160 }}
                value={subType}
                onChange={(e) => setSubType(e.target.value)}
              >
                <option value="places">All Places & Businesses</option>
                <option value="destinations">Destinations Only</option>
                <option value="businesses">Businesses Only</option>
              </select>
            </div>

            {loading ? (
              <p className="text-muted">Loading submissions...</p>
            ) : submissions.length === 0 ? (
              <p className="text-muted">No submissions match this verification status.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>District</th>
                      <th>Contributor</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.name}</strong></td>
                        <td style={{ textTransform: 'capitalize' }}>{p.listing_type || 'place'}</td>
                        <td>{p.district}</td>
                        <td>{p.contributor?.name || '—'}</td>
                        <td>
                          <span className={`badge ${statusBadgeClass(p.verification_status)}`}>
                            {p.verification_label || statusDisplayLabel(p.verification_status)}
                          </span>
                        </td>
                        <td>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => openPlaceInspection(p)}>
                            <Eye size={14} /> Inspect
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

        {/* INCORRECT LOCATION REPORTS */}
        {activeTab === 'location-reports' && (
          <div className="panel-card card">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {['pending', 'under_review', 'resolved', 'rejected', 'all'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`filter-pill ${locStatus === s ? 'active' : ''}`}
                  onClick={() => setLocStatus(s)}
                >
                  {s === 'all' ? 'All' : statusDisplayLabel(s)}
                </button>
              ))}
            </div>

            {loading ? (
              <p className="text-muted">Loading location reports...</p>
            ) : locationReports.length === 0 ? (
              <p className="text-muted">No incorrect-location reports for this filter.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Destination</th>
                      <th>Reporter</th>
                      <th>Original Coords</th>
                      <th>Suggested Coords</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {locationReports.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.target?.name || `Place #${r.reportable_id}`}</strong></td>
                        <td>{r.reporter?.name || '—'}</td>
                        <td style={{ fontSize: '0.8rem' }}>
                          {r.current_latitude != null ? `${r.current_latitude.toFixed(4)}, ${r.current_longitude.toFixed(4)}` : '—'}
                        </td>
                        <td style={{ fontSize: '0.8rem' }}>
                          {r.suggested_latitude != null ? `${r.suggested_latitude.toFixed(4)}, ${r.suggested_longitude.toFixed(4)}` : r.suggested_address || '—'}
                        </td>
                        <td>
                          <span className={`badge ${statusBadgeClass(r.status)}`}>
                            {statusDisplayLabel(r.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setLocAdminNotes(r.admin_notes || '')
                              setSelectedLocReport(r)
                            }}
                          >
                            <MapPin size={14} /> Compare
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

        {/* COMMUNITY PHOTO GALLERY REVIEW */}
        {activeTab === 'gallery' && (
          <div className="panel-card card">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {['pending', 'approved', 'rejected', 'all'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`filter-pill ${galleryStatus === s ? 'active' : ''}`}
                  onClick={() => setGalleryStatus(s)}
                >
                  {s === 'all' ? 'All' : statusDisplayLabel(s)}
                </button>
              ))}
            </div>

            {loading ? (
              <p className="text-muted">Loading gallery photos...</p>
            ) : galleryPhotos.length === 0 ? (
              <p className="text-muted">No photographs found for this status.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
                {galleryPhotos.map((img) => (
                  <div key={img.id} className="card" style={{ overflow: 'hidden', border: '1px solid #E2E8F0' }}>
                    <img src={img.url} alt={img.caption || 'Submission'} style={{ width: '100%', height: 150, objectFit: 'cover' }} />
                    <div style={{ padding: 12 }}>
                      <span className="badge badge-neutral" style={{ marginBottom: 4 }}>
                        {img.contribution_type_label || 'Place photograph'}
                      </span>
                      <div className="flex-between" style={{ marginBottom: 4 }}>
                        <strong style={{ fontSize: '0.88rem' }}>
                          {img.place?.name || img.event?.title || `Item #${img.id}`}
                        </strong>
                        <span className={`badge ${statusBadgeClass(img.status)}`}>{statusDisplayLabel(img.status)}</span>
                      </div>
                      <small className="text-muted" style={{ display: 'block', marginBottom: 6 }}>
                        By {img.uploader?.name || 'Unknown'} · {img.source}
                      </small>
                      {img.caption && <p style={{ fontSize: '0.82rem', margin: '0 0 8px' }}>{img.caption}</p>}
                      {img.rejection_reason && (
                        <p style={{ fontSize: '0.78rem', color: '#B91C1C', margin: '0 0 8px' }}>
                          Reason: {img.rejection_reason}
                        </p>
                      )}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {img.status !== 'approved' && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleApprovePhoto(img.id)}>
                            <CheckCircle2 size={13} /> Approve
                          </button>
                        )}
                        {img.status !== 'rejected' && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleRejectPhoto(img.id)}>
                            <XCircle size={13} /> Reject
                          </button>
                        )}
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openPhotoAssociationModal(img)}>
                          Link
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeletePhoto(img.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTENT REPORTS */}
        {activeTab === 'reports' && (
          <div className="panel-card card">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {['all', 'pending', 'under_review', 'resolved', 'rejected'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`filter-pill ${reportStatus === s ? 'active' : ''}`}
                  onClick={() => setReportStatus(s)}
                >
                  {s === 'all' ? 'All' : statusDisplayLabel(s)}
                </button>
              ))}
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Target</th>
                    <th>Reason</th>
                    <th>Reporter</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contentReports.map((r) => (
                    <tr key={r.id}>
                      <td><span className="badge badge-neutral">{r.report_category}</span></td>
                      <td>{r.reportable_type} #{r.reportable_id}</td>
                      <td>{r.reason}</td>
                      <td>{r.reporter?.name || '—'}</td>
                      <td><span className={`badge ${statusBadgeClass(r.status)}`}>{statusDisplayLabel(r.status)}</span></td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        {r.status !== 'resolved' && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleReportStatus(r.id, 'resolved')}>
                            Resolve
                          </button>
                        )}
                        {r.status !== 'rejected' && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleReportStatus(r.id, 'rejected')}>
                            Reject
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

        {/* EVENTS */}
        {activeTab === 'events' && (
          <div className="panel-card card">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {['pending', 'approved', 'rejected', 'all'].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`filter-pill ${eventStatus === s ? 'active' : ''}`}
                  onClick={() => setEventStatus(s)}
                >
                  {s === 'all' ? 'All' : statusDisplayLabel(s)}
                </button>
              ))}
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>District</th>
                    <th>Start Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td><strong>{ev.title}</strong></td>
                      <td>{ev.district}</td>
                      <td>{ev.start_date}</td>
                      <td><span className={`badge ${statusBadgeClass(ev.verification_status)}`}>{statusDisplayLabel(ev.verification_status)}</span></td>
                      <td style={{ display: 'flex', gap: 6 }}>
                        {ev.verification_status !== 'approved' && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleEventDecision(ev.id, true)}>
                            Approve
                          </button>
                        )}
                        {ev.verification_status !== 'rejected' && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleEventDecision(ev.id, false)}>
                            Reject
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

        {/* USERS (3 ROLES ONLY) */}
        {activeTab === 'users' && (
          <div className="panel-card card">
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
              <input
                type="text"
                className="form-input"
                style={{ maxWidth: 260 }}
                placeholder="Search name, email, district..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="visitor">Visitor</option>
                <option value="contributor">Local Contributor</option>
                <option value="admin">Administrator</option>
              </select>
              <button type="button" className="btn btn-outline btn-sm" onClick={loadUsers}>
                Filter
              </button>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>
                        <select
                          className="form-select"
                          style={{ padding: '4px 8px', width: 'auto' }}
                          value={u.role?.slug || 'visitor'}
                          onChange={(e) => handleUserRoleChange(u.id, e.target.value)}
                        >
                          <option value="visitor">Visitor</option>
                          <option value="contributor">Local Contributor</option>
                          <option value="admin">Administrator</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>
                          {u.status}
                        </span>
                      </td>
                      <td>
                        {u.id !== user?.id && (
                          <button
                            type="button"
                            className={`btn btn-sm ${u.status === 'active' ? 'btn-danger' : 'btn-primary'}`}
                            onClick={() => handleUserStatusChange(u.id, u.status === 'active' ? 'suspended' : 'active')}
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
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

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          <div className="panel-card card">
            <h3>Platform Configuration</h3>
            <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 14 }}>
              Active Role Architecture: <strong>Visitor → Local Contributor → Administrator</strong>.
              Verification freshness rules: <strong>6 months (Needs Re-check)</strong>,{' '}
              <strong>12 months (Outdated)</strong>.
            </p>
            <div className="form-group" style={{ maxWidth: 480 }}>
              <label className="form-label">Laravel API Endpoint</label>
              <input
                className="form-input"
                readOnly
                value={import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'}
              />
            </div>
          </div>
        )}
      </main>

      {/* SUBMISSION INSPECTION MODAL */}
      {inspectPlace && (
        <div className="modal-backdrop" onClick={() => setInspectPlace(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: 760, width: '95%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-between" style={{ marginBottom: 12 }}>
              <div>
                <span className={`badge ${statusBadgeClass(inspectPlace.verification_status)}`}>
                  {inspectPlace.verification_label || statusDisplayLabel(inspectPlace.verification_status)}
                </span>
                <h3 style={{ margin: '6px 0 0' }}>{inspectPlace.name}</h3>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setInspectPlace(null)}>
                <X size={18} />
              </button>
            </div>

            {inspectPlace.short_description && (
              <p style={{ fontWeight: 600, color: '#1E293B', marginBottom: 4 }}>{inspectPlace.short_description}</p>
            )}
            <p style={{ color: '#334155', fontSize: '0.9rem' }}>{inspectPlace.description || 'No detailed description provided.'}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
              <div className="info-tile"><small>Locality / District</small><strong>{[inspectPlace.locality, inspectPlace.district].filter(Boolean).join(', ') || '—'}</strong></div>
              <div className="info-tile"><small>Address</small><strong>{inspectPlace.address ? `${inspectPlace.address}${inspectPlace.postal_code ? ` (${inspectPlace.postal_code})` : ''}` : '—'}</strong></div>
              <div className="info-tile"><small>Coordinates</small><strong>{inspectPlace.latitude}, {inspectPlace.longitude}</strong></div>
              <div className="info-tile"><small>Entry Fee</small><strong>{inspectPlace.entry_fee_type === 'free' ? 'Free entry' : inspectPlace.entry_fee_type === 'paid' && inspectPlace.entry_fee ? `₹${inspectPlace.entry_fee}` : 'Not known'}</strong></div>
              <div className="info-tile"><small>Duration / Parking</small><strong>{inspectPlace.visit_duration || '—'} / {inspectPlace.parking_info || '—'}</strong></div>
              <div className="info-tile"><small>Contact</small><strong>{inspectPlace.contact_phone || 'Not provided'}</strong></div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <WeeklyHoursSchedule
                hoursStatus={inspectPlace.hours_status}
                weeklyHours={inspectPlace.weekly_hours}
                legacyOpeningHours={inspectPlace.opening_hours}
                openStatus={inspectPlace.open_status}
              />
            </div>

            {(inspectPlace.accessibility || inspectPlace.visitor_instructions || inspectPlace.best_time_to_visit) && (
              <div style={{ fontSize: '0.84rem', color: '#334155', marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {inspectPlace.best_time_to_visit && <div><strong>Best time:</strong> {inspectPlace.best_time_to_visit}</div>}
                {inspectPlace.accessibility && <div><strong>Accessibility:</strong> {inspectPlace.accessibility}</div>}
                {inspectPlace.visitor_instructions && <div><strong>Visitor instructions:</strong> {inspectPlace.visitor_instructions}</div>}
              </div>
            )}

            {inspectPlace.contributor_response && (
              <div style={{ background: '#F0FDF4', padding: 10, borderRadius: 10, marginBottom: 12, fontSize: '0.86rem' }}>
                <strong>Contributor Response to Correction Request:</strong> {inspectPlace.contributor_response}
              </div>
            )}

            <LocationCompareMap
              currentLat={inspectPlace.latitude}
              currentLng={inspectPlace.longitude}
            />

            {Array.isArray(inspectPlace.images) && inspectPlace.images.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                {inspectPlace.images.map((img) => (
                  <img
                    key={img.id}
                    src={img.url}
                    alt={img.caption || inspectPlace.name}
                    style={{ width: 120, height: 84, objectFit: 'cover', borderRadius: 8 }}
                  />
                ))}
              </div>
            )}

            {Array.isArray(inspectPlace.evidence) && inspectPlace.evidence.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <strong>Supporting Evidence ({inspectPlace.evidence.length})</strong>
                <ul style={{ fontSize: '0.84rem', marginTop: 6 }}>
                  {inspectPlace.evidence.map((ev) => (
                    <li key={ev.id}>
                      [{ev.type}] {ev.notes || ''} {ev.url && <a href={ev.url} target="_blank" rel="noreferrer">Link</a>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="form-group" style={{ marginTop: 14 }}>
              <label className="form-label">Administrator Notes / Reason (required for Reject, Correction, Re-check, Outdated)</label>
              <textarea
                className="form-textarea"
                rows={2}
                placeholder="Enter verification notes or specific correction instructions..."
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => runPlaceAction(inspectPlace.id, 'approve')}>
                <CheckCircle2 size={14} /> Approve & Verify
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => runPlaceAction(inspectPlace.id, 'correction')}>
                Request Corrections
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => runPlaceAction(inspectPlace.id, 'recheck')}>
                <Clock size={14} /> Needs Re-check
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => runPlaceAction(inspectPlace.id, 'outdated')}>
                Mark Outdated
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => runPlaceAction(inspectPlace.id, 'reject')}>
                <XCircle size={14} /> Reject
              </button>
            </div>

            {Array.isArray(inspectPlace.verification_history) && inspectPlace.verification_history.length > 0 && (
              <div style={{ marginTop: 18, borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
                <strong style={{ fontSize: '0.88rem' }}>Audit Trail</strong>
                <div className="activity-list" style={{ marginTop: 8 }}>
                  {inspectPlace.verification_history.map((rec) => (
                    <div key={rec.id} className="activity-item">
                      <div>
                        <strong>{rec.admin?.name || 'Administrator'} · {rec.action}</strong>
                        <small>{rec.reason || rec.notes || ''}</small>
                      </div>
                      <span className="badge badge-neutral">{statusDisplayLabel(rec.new_status)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LOCATION REPORT COMPARISON MODAL */}
      {selectedLocReport && (
        <div className="modal-backdrop" onClick={() => setSelectedLocReport(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: 720, width: '95%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-between" style={{ marginBottom: 12 }}>
              <div>
                <span className="badge badge-amber">Incorrect Location Report #{selectedLocReport.id}</span>
                <h3 style={{ margin: '6px 0 0' }}>{selectedLocReport.target?.name || `Place #${selectedLocReport.reportable_id}`}</h3>
              </div>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setSelectedLocReport(null)}>
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.9rem', color: '#334155' }}>
              <strong>Problem Description:</strong> {selectedLocReport.description}
            </p>
            <p style={{ fontSize: '0.84rem', color: '#475569' }}>
              <strong style={{ color: '#DC2626' }}>O (Red)</strong> Original: {selectedLocReport.current_latitude}, {selectedLocReport.current_longitude} ·{' '}
              <strong style={{ color: '#138A4B' }}>S (Green)</strong> Suggested: {selectedLocReport.suggested_latitude}, {selectedLocReport.suggested_longitude}
              {selectedLocReport.suggested_address ? ` (${selectedLocReport.suggested_address})` : ''}
            </p>

            <LocationCompareMap
              currentLat={selectedLocReport.current_latitude}
              currentLng={selectedLocReport.current_longitude}
              suggestedLat={selectedLocReport.suggested_latitude}
              suggestedLng={selectedLocReport.suggested_longitude}
            />

            {selectedLocReport.evidence_image_url && (
              <div style={{ marginTop: 12 }}>
                <strong style={{ fontSize: '0.84rem' }}>Supporting Evidence Photo</strong>
                <img
                  src={selectedLocReport.evidence_image_url}
                  alt="Location evidence"
                  style={{ display: 'block', maxHeight: 180, borderRadius: 10, marginTop: 6 }}
                />
              </div>
            )}

            <div className="form-group" style={{ marginTop: 14 }}>
              <label className="form-label">Administrator Review Notes (required if rejecting)</label>
              <textarea
                className="form-textarea"
                rows={2}
                value={locAdminNotes}
                onChange={(e) => setLocAdminNotes(e.target.value)}
                placeholder="Notes on verification against satellite imagery or field check..."
              />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleLocationReportDecision(selectedLocReport, 'resolved', true)}
              >
                <CheckCircle2 size={14} /> Approve & Update Confirmed Coordinates
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleLocationReportDecision(selectedLocReport, 'under_review', false)}
              >
                Mark Under Review
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => handleLocationReportDecision(selectedLocReport, 'rejected', false)}
              >
                <XCircle size={14} /> Reject Report
              </button>
            </div>
          </div>
        </div>
      )}
      {/* PHOTO ASSOCIATION MODAL */}
      {assocPhoto && (
        <div className="modal-backdrop" onClick={() => setAssocPhoto(null)}>
          <div className="modal-card" style={{ maxWidth: 460, width: '95%' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex-between" style={{ marginBottom: 12 }}>
              <h3>Associate Photograph #{assocPhoto.id}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setAssocPhoto(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={savePhotoAssociation} className="form-group" style={{ gap: 12 }}>
              <div>
                <label className="form-label">Contribution Type</label>
                <select className="form-select" value={assocType} onChange={(e) => setAssocType(e.target.value)}>
                  <option value="place">Place photograph</option>
                  <option value="business">Business photograph</option>
                  <option value="event">Event photograph</option>
                  <option value="general">General destination photograph</option>
                </select>
              </div>
              {assocType === 'event' ? (
                <div>
                  <label className="form-label">Linked Event</label>
                  <select className="form-select" value={assocEventId} onChange={(e) => setAssocEventId(e.target.value)}>
                    <option value="">Select an event...</option>
                    {allEventsForAssoc.map((ev) => (
                      <option key={ev.id} value={ev.id}>{ev.title} ({ev.district})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="form-label">Linked Destination / Business</label>
                  <select className="form-select" value={assocPlaceId} onChange={(e) => setAssocPlaceId(e.target.value)}>
                    <option value="">Select a destination...</option>
                    {allPlacesForAssoc.map((pl) => (
                      <option key={pl.id} value={pl.id}>{pl.name} ({pl.district})</option>
                    ))}
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-outline" onClick={() => setAssocPhoto(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Association</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Compass,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  MapPinPlus,
  Menu,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import NotificationPanel from './NotificationPanel'
import './Navbar.css'

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth()
  const { notifications, markAllNotificationsRead, apiConnected } = useAppData()
  const navigate = useNavigate()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [quickQuery, setQuickQuery] = useState('')

  const navRef = useRef(null)
  const unreadCount = notifications.filter((n) => n.unread).length

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMoreOpen(false)
        setNotifOpen(false)
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleQuickSearch = (e) => {
    e.preventDefault()
    if (!quickQuery.trim()) return
    setSearchOpen(false)
    setMobileOpen(false)
    navigate(`/explore?q=${encodeURIComponent(quickQuery.trim())}`)
    setQuickQuery('')
  }

  const closeAll = () => {
    setMobileOpen(false)
    setMoreOpen(false)
    setNotifOpen(false)
    setUserMenuOpen(false)
  }

  return (
    <header className="navbar" ref={navRef}>
      <div className="container navbar-inner">
        {/* Brand Logo */}
        <Link to="/" className="brand" onClick={closeAll}>
          <span className="brand-mark" aria-hidden="true">
            <Leaf size={22} strokeWidth={2.4} />
          </span>
          <span className="brand-text">
            <span className="brand-title">
              LOC<span className="brand-accent">ORA</span>
            </span>
            <span className="brand-tagline">Discover. Explore. Experience.</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="nav-links" aria-label="Primary Navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/explore" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            Explore
          </NavLink>
          <NavLink to="/gallery" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            Gallery
          </NavLink>
          <NavLink to="/services" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            Services
          </NavLink>
          <NavLink to="/events" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            Events
          </NavLink>
          <NavLink to="/trip-planner" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            Trip Planner
          </NavLink>

          <div className="nav-dropdown-wrap">
            <button
              type="button"
              className={`nav-item nav-dropdown-trigger ${moreOpen ? 'open' : ''}`}
              onClick={() => {
                setMoreOpen((v) => !v)
                setNotifOpen(false)
                setUserMenuOpen(false)
              }}
              aria-expanded={moreOpen}
            >
              More <ChevronDown size={15} />
            </button>
            {moreOpen && (
              <div className="nav-dropdown card">
                <Link to="/add-place" className="dropdown-link" onClick={closeAll}>
                  <MapPinPlus size={16} /> Add a New Place
                </Link>
                <Link to="/dashboard" className="dropdown-link" onClick={closeAll}>
                  <LayoutDashboard size={16} /> My Dashboard
                </Link>
                {isAdmin && (
                  <Link to="/admin" className="dropdown-link" onClick={closeAll}>
                    <ShieldCheck size={16} /> Admin Console
                  </Link>
                )}
                <div className="dropdown-divider" />
                <div className="dropdown-status">
                  <span className={`status-dot ${apiConnected ? 'live' : 'mock'}`} />
                  {apiConnected ? 'Laravel API Connected' : 'Local Preview Mode'}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Right Controls */}
        <div className="nav-actions">
          <button
            type="button"
            className="nav-icon-btn"
            aria-label="Search destinations"
            onClick={() => {
              setSearchOpen((v) => !v)
              setNotifOpen(false)
              setUserMenuOpen(false)
            }}
          >
            <Search size={19} />
          </button>

          <div className="nav-dropdown-wrap">
            <button
              type="button"
              className="nav-icon-btn"
              aria-label="Notifications"
              onClick={() => {
                setNotifOpen((v) => !v)
                setUserMenuOpen(false)
                setMoreOpen(false)
              }}
            >
              <Bell size={19} />
              {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
            </button>
            {notifOpen && (
              <NotificationPanel
                notifications={notifications}
                onMarkAllRead={markAllNotificationsRead}
                onClose={() => setNotifOpen(false)}
              />
            )}
          </div>

          <div className="nav-dropdown-wrap">
            <button
              type="button"
              className="profile-trigger"
              onClick={() => {
                setUserMenuOpen((v) => !v)
                setNotifOpen(false)
                setMoreOpen(false)
              }}
              aria-label="User menu"
            >
              <span className="profile-avatar">{user?.avatarInitials || 'HK'}</span>
              <ChevronDown size={14} className="profile-caret" />
            </button>

            {userMenuOpen && (
              <div className="nav-dropdown user-dropdown card">
                {user ? (
                  <>
                    <div className="user-dropdown-head">
                      <strong>{user.name}</strong>
                      <span>{user.badge}</span>
                    </div>
                    <div className="dropdown-divider" />
                    <Link to="/dashboard" className="dropdown-link" onClick={closeAll}>
                      <User size={16} /> My Dashboard
                    </Link>
                    <Link to="/trip-planner" className="dropdown-link" onClick={closeAll}>
                      <Compass size={16} /> My Trip Plans
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" className="dropdown-link" onClick={closeAll}>
                        <ShieldCheck size={16} /> Admin Console
                      </Link>
                    )}
                    <div className="dropdown-divider" />
                    <button
                      type="button"
                      className="dropdown-link danger"
                      onClick={async () => {
                        await logout()
                        closeAll()
                        navigate('/login')
                      }}
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="dropdown-link" onClick={closeAll}>
                      <LogIn size={16} /> Sign In
                    </Link>
                    <Link to="/register" className="dropdown-link" onClick={closeAll}>
                      <User size={16} /> Create Account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Expandable Quick Search Bar */}
      {searchOpen && (
        <div className="quick-search-bar">
          <form className="container quick-search-form" onSubmit={handleQuickSearch}>
            <Search size={18} className="qs-icon" />
            <input
              type="text"
              placeholder="Search waterfalls, tea hills, food shops, districts in Kerala..."
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              autoFocus
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Search
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSearchOpen(false)}
            >
              Close
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="mobile-drawer">
          <form className="mobile-search" onSubmit={handleQuickSearch}>
            <Search size={17} />
            <input
              type="text"
              placeholder="Search LOCORA..."
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
            />
          </form>
          <div className="mobile-links">
            <NavLink to="/" end onClick={closeAll} className="mobile-link">
              Home
            </NavLink>
            <NavLink to="/explore" onClick={closeAll} className="mobile-link">
              Explore Map
            </NavLink>
            <NavLink to="/gallery" onClick={closeAll} className="mobile-link">
              Photo Gallery
            </NavLink>
            <NavLink to="/services" onClick={closeAll} className="mobile-link">
              Nearby Services
            </NavLink>
            <NavLink to="/events" onClick={closeAll} className="mobile-link">
              Events & Festivals
            </NavLink>
            <NavLink to="/trip-planner" onClick={closeAll} className="mobile-link">
              Trip Planner
            </NavLink>
            <NavLink to="/add-place" onClick={closeAll} className="mobile-link">
              Add a New Place
            </NavLink>
            <NavLink to="/dashboard" onClick={closeAll} className="mobile-link">
              My Dashboard
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" onClick={closeAll} className="mobile-link">
                Admin Console
              </NavLink>
            )}
            <NavLink to="/login" onClick={closeAll} className="mobile-link">
              Sign In / Register
            </NavLink>
          </div>
        </div>
      )}
    </header>
  )
}

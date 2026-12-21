import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AppDataProvider } from './context/AppDataContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ToastContainer from './components/ToastContainer'

import HomePage from './pages/Home/HomePage'
import ExplorePage from './pages/Explore/ExplorePage'
import EventsPage from './pages/Events/EventsPage'
import AddPlacePage from './pages/Places/AddPlacePage'
import TripPlannerPage from './pages/Places/TripPlannerPage'
import UserDashboardPage from './pages/Contributor/UserDashboardPage'
import AdminDashboardPage from './pages/Admin/AdminDashboardPage'
import CommunityGalleryPage from './pages/Gallery/CommunityGalleryPage'
import EssentialServicesPage from './pages/Services/EssentialServicesPage'
import LoginPage from './pages/Login/LoginPage'
import RegisterPage from './pages/Register/RegisterPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function SessionExpiryRedirect() {
  const { sessionExpired, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    if (sessionExpired && !isAuthenticated && pathname !== '/login') {
      navigate('/login?expired=1', { replace: true })
    }
  }, [sessionExpired, isAuthenticated, pathname, navigate])

  return null
}

function PublicLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="page-main">{children}</main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <BrowserRouter>
          <ScrollToTop />
          <SessionExpiryRedirect />
          <Routes>
            {/* Separate Admin Console Layout (Dark Green Sidebar) */}
            <Route path="/admin" element={<AdminDashboardPage />} />

            {/* Public & User Routes */}
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/explore"
              element={
                <PublicLayout>
                  <ExplorePage />
                </PublicLayout>
              }
            />
            <Route
              path="/gallery"
              element={
                <PublicLayout>
                  <CommunityGalleryPage />
                </PublicLayout>
              }
            />
            <Route
              path="/services"
              element={
                <PublicLayout>
                  <EssentialServicesPage />
                </PublicLayout>
              }
            />
            <Route
              path="/events"
              element={
                <PublicLayout>
                  <EventsPage />
                </PublicLayout>
              }
            />
            <Route
              path="/trip-planner"
              element={
                <PublicLayout>
                  <TripPlannerPage />
                </PublicLayout>
              }
            />
            <Route
              path="/add-place"
              element={
                <PublicLayout>
                  <AddPlacePage />
                </PublicLayout>
              }
            />
            <Route
              path="/dashboard"
              element={
                <PublicLayout>
                  <UserDashboardPage />
                </PublicLayout>
              }
            />
            <Route
              path="/login"
              element={
                <PublicLayout>
                  <LoginPage />
                </PublicLayout>
              }
            />
            <Route
              path="/register"
              element={
                <PublicLayout>
                  <RegisterPage />
                </PublicLayout>
              }
            />
            <Route
              path="*"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </AppDataProvider>
    </AuthProvider>
  )
}

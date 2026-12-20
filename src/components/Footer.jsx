import { Link } from 'react-router-dom'
import { Leaf, Mail, MapPin, ShieldCheck } from 'lucide-react'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            <span className="brand-mark">
              <Leaf size={20} />
            </span>
            <div>
              <strong>LOCORA</strong>
              <span>Discover. Explore. Experience.</span>
            </div>
          </Link>
          <p>
            A community-verified local discovery platform spotlighting lesser-known waterfalls,
            tea ridges, banana-leaf eateries, festivals, and safe nearby services across God&apos;s
            Own Country.
          </p>
        </div>

        <div>
          <h4>Explore</h4>
          <ul>
            <li><Link to="/explore">Interactive Map</Link></li>
            <li><Link to="/gallery">Community Photo Gallery</Link></li>
            <li><Link to="/services">Nearby Essential Services</Link></li>
            <li><Link to="/events">Culture & Events</Link></li>
            <li><Link to="/trip-planner">Trip Planner</Link></li>
          </ul>
        </div>

        <div>
          <h4>Community</h4>
          <ul>
            <li><Link to="/dashboard">User Dashboard</Link></li>
            <li><Link to="/admin">Admin Dashboard</Link></li>
            <li><Link to="/login">Sign In</Link></li>
            <li><Link to="/register">Become a Local Guide</Link></li>
          </ul>
        </div>

        <div>
          <h4>Platform</h4>
          <ul className="footer-info">
            <li><MapPin size={15} /> All 14 Districts of Kerala</li>
            <li><ShieldCheck size={15} /> Administrator-Verified Data</li>
            <li><Mail size={15} /> hello@locora.in</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© 2026 LOCORA. Built with React &amp; Vite.</span>
          <span>Responsible & Eco-Friendly Travel Community</span>
        </div>
      </div>
    </footer>
  )
}

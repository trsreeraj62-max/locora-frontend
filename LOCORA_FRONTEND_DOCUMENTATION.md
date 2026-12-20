# LOCORA — Frontend Documentation

## 1. Overview
The LOCORA frontend (`locora-frontend`) is a React 19 + Vite + React Router 7 + Leaflet single-page application using **LOCORA** branding consistently across `index.html`, header, footer, auth screens, dashboards, notifications, and public messages.

## 2. Role Architecture (3 Roles Only)
- **Visitor (`visitor`)** — Browse destinations, businesses, events, maps, community photo gallery, and nearby essential services; after login, access personal features (saves, reviews, trips, reports). Restricted contribution options display a clear message explaining that Local Contributor access is required.
- **Local Contributor (`contributor`)** — Submit places, businesses, events (max 3 photos per submission), upload community gallery photographs with contribution type and preview, view submission/photo statuses, and respond to Administrator correction requests.
- **Administrator (`admin`)** — Full verification, moderation, reporting, photo association/approval, user/role management, analytics, and settings authority.

## 3. Authentication UX & Redirects
- **`/register` (`RegisterPage.jsx`)**: Simplified form (Full Name, Email, Password, Confirm Password). No Account Type dropdown (defaults to Visitor) and no forced District field. Both password fields have `type="button"` eye icons (`Eye`/`EyeOff`) to toggle visibility without submitting. Automatically authenticates and redirects to **`/` (Home page)**.
- **`/login` (`LoginPage.jsx`)**: Includes eye icon toggle on Password field (`type="button"`). Redirects to **`/` (Home page)** on login (Dashboards remain accessible via Navbar/profile menu).

## 4. Accurate Location Detection & Optional District Selection
- **`src/services/locationService.js`**: Uses native `navigator.geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 })` for fresh GPS coordinates, then calls backend `GET /api/location/reverse-geocode` (OpenStreetMap Nominatim).
- Never falls back to hardcoded coordinates or districts (e.g., Malappuram/Athirappilly). On GPS failure/denial, clears stale GPS state and lets the user pick a district manually, clearly labeled as `Manually selected` vs `GPS Detected`.
- Warns when GPS accuracy is poor (> 1000m) and allows retry.
- `HomePage.jsx` calculates real Haversine distances from active GPS or manually selected district coordinates and saves manual district preference to the backend (`PUT /api/profile`) when authenticated.

## 5. Key Routes & Features
| Route | Component | Highlights |
|---|---|---|
| `/` | `HomePage` | LOCORA hero, GPS detection, optional district selector, map, featured destination, events, add place, trip planner |
| `/explore` | `ExplorePage` | Leaflet map with search, filters, `Report Incorrect Location`, and `?eventId=` event map focus |
| `/events` | `EventsPage` | Event cards and modal with clickable **View on Map** / **Show on Map** buttons routing to `/explore?eventId=<id>` |
| `/gallery` | `CommunityGalleryPage` | Approved photos only, filters by type/district/search, lightbox, photo reporting, **Contribute Photo** modal (type dropdown, place/event link, live preview, remove/replace, max 5MB JPG/PNG/WEBP) |
| `/services` | `EssentialServicesPage` | Clean loading state (`"Finding nearby services..."`), `AbortController` duplicate-request prevention, retry, empty/error states, GPS or manual district/map-click origin, 5 categories (Hospitals, Petrol Stations, Parking Areas, Restaurants, Pharmacies) |
| `/add-place` | `AddPlacePage` | Multi-step submission (max 3 photos); shows clear Visitor restriction message if not Local Contributor/Administrator |
| `/dashboard` | `UserDashboardPage` | My Submissions (correction responses), My Gallery Photos (contribution type + status + rejection reason), Saved Places, Trips, Notifications, Settings |
| `/admin` | `AdminDashboardPage` | Verification Queue, Location Reports, Photo Gallery (Approve/Reject/Link Association/Delete), Content Reports, Events, Users, Analytics, Settings |

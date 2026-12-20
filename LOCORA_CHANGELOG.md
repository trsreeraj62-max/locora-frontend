# LOCORA — Changelog

## v2.1 — UX, Branding, Real GPS Location, Event Map Focus & Photo Contributions (2026-12-20)

### Changed & Added
- **Auth UX & Redirects**:
  - Removed Account Type dropdown and forced District selection from `RegisterPage.jsx` (defaults to `visitor`).
  - Added eye-icon password visibility toggles (`type="button"`) to Login password, Register password, and Register confirm-password fields.
  - Both Login and Registration now redirect to **`/` (LOCORA Home page)**.
- **Optional District Selection & Real GPS Location Detection**:
  - Added backend `GET /api/location/reverse-geocode` (`LocationController`) using OpenStreetMap Nominatim with caching, rate limiting, and accurate administrative district parsing (verified live: `11.8745, 75.3704` → `Kannur`, `Talap`).
  - Added `src/services/locationService.js` (`enableHighAccuracy: true`, `maximumAge: 0`) removing the old hardcoded Athirappilly/Thrissur fallback and cleanly separating GPS location from manually selected districts.
  - Added optional district selector on the Home hero persisting to `PUT /api/profile` when logged in.
- **Nearby Essential Services**:
  - Replaced `"Querying OpenStreetMap Overpass API..."` with `"Finding nearby services..."` and removed technical Overpass messages from user-facing UI/API errors.
  - Added `AbortController` duplicate-request prevention, retry button, clean empty/error states, and map pan/popup focus on selecting a result.
- **Events Map Focus**:
  - Added **View on Map** / **Show on Map** buttons on `EventCard` and event details modal routing to `/explore?eventId=<id>` with exact event marker, popup, zoom, and clear banner (never uses placeholder coordinates).
- **Community Photo Contributions**:
  - Safe migration `2026_12_20_000005_extend_place_images_for_contribution_type_and_events.php` (nullable `place_id`, `event_id` FK, `contribution_type`).
  - Enhanced **Contribute Photo** workflow with Contribution Type dropdown (`Place photograph`, `Business photograph`, `Event photograph`, `General destination photograph`), live image preview, remove/replace, Visitor restriction message, and Admin **Link Association** modal.
- **Branding**:
  - Replaced all public-facing `"Hidden Kerala"` and `hello@hiddenkerala.in` references across `index.html`, `Navbar`, `Footer`, `HeroSection`, `PlaceDetails`, `AddPlaceForm`, `HomePage`, `mockData`, and `index.css` with **LOCORA** / `hello@locora.in`.

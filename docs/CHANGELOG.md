# LOCORA Changelog

## 2026-12-21 — Security Audit, Dashboard Cleanup, Location Removal, Accessibility & Docs

### Added
- Structured wheelchair accessibility columns on `places` and `events` (safe additive MySQL migration `2026_12_21_000001_add_structured_accessibility_to_places_and_events.php`).
- Reusable `AccessibilityFields` expandable form component and `AccessibilityInfoPanel` visitor display component.
- Accessibility filters on Explore and Services pages (`Wheelchair Accessible`, `Partially Accessible`, `Ramp Available`, `Lift Available`, `Accessible Toilet`, `Accessible Parking`).
- Admin accessibility verification endpoints (`PATCH /api/admin/places/{place}/accessibility`, `PATCH /api/admin/events/{event}/accessibility`) and UI controls in the Place Inspection modal.
- `SecurityHeaders` middleware, tightened auth rate limiting (10/min by email+IP), UUID-based hardened `ImageUploadService`, and structured security logging.
- Complete documentation suite (`README.md`, `docs/*.md`, `.env.example`).

### Changed
- Removed 5 unwanted statistics from the Admin Console dashboard (`Administrators`, `Events Pub/Pend/Total`, `Gallery Pend/Total`, `Open Reports Loc/Content`, `Total Registered Users`) while preserving all underlying management pages.
- Completely removed "Use My Location" / browser geolocation / `/api/location/reverse-geocode` from frontend and backend while preserving manual district/locality selection, maps, and Trip Planner routing.
- Escaped all dynamic HTML inside Leaflet map popups.
- Updated `AddEventModal` with Event Category selector and date/time validation.
- Updated `locora-backend/.env.example` to safe MySQL/MariaDB placeholders.

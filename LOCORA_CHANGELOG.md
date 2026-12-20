# LOCORA — Changelog

## v3.0 — Equal Discovery Coverage for Kannur, Payyanur & Cherupuzha (2026-12-20)
- **Real OpenStreetMap Data**: Imported **123** genuine Nominatim listings (`Kannur`: 53, `Payyanur`: 43 + 1 existing = 44, `Cherupuzha`: 27) under `district = 'Kannur'` with `data_source = 'external_osm'` and unique `(external_source, external_id)`.
- **Categories**: Expanded `CategorySeeder` safely from 11 to **43** categories across tourism, healthcare, emergency, transport, food, accommodation, entertainment, shopping, banking, and public facilities.
- **Equal Homepage Sections**: Added `AreaDiscoverySection.jsx` rendering **Explore Kannur**, **Explore Payyanur**, and **Explore Cherupuzha** identically (3 cards initially + working **View More** preserving `?area=` & `?category=`) plus **All Kannur District** switcher and visible **`+ Add New Place`** button.
- **Spelling Normalization**: Backend & frontend search/area filters normalize `Payyannur` ↔ `Payyanur`.
- **External Source Badge Fix**: Fixed `PlaceCard.jsx` and `PlaceDetails.jsx` so `external_osm` listings always display **`External Map Data`**, never `Verified`.
- **Complete Trip Distance Calculation**: Added `POST /api/location/trip-route` (live **OSRM** driving router) and rebuilt `TripPlannerCard.jsx` with GPS/manual starting location, per-segment distances, total road distance, drive time, road polyline, straight-line fallback labelling, and **Quick Add Destinations** horizontal carousel with left/right arrows.
- **User Safety Declaration**: Created `declaration_acceptances` table, `DeclarationAcceptance` model, `GET /api/declaration`, mandatory unchecked checkbox on `/register`, and server-derived audit storage (`user_id`, `declaration_version`, `accepted`, `accepted_at`, `role_at_acceptance`).
- **Notifications Privacy**: Hidden bell icon/badge/dropdown when logged out; cleared notification state on logout; updated logged-out avatar fallback from `HK` to `LC`.

## v2.2 — Complete Place Info, 7-Day Opening Hours, Accurate Visitor Display, Registration Role Cards & Navbar Fix (2026-12-20)
- Added structured place fields, `OpeningHoursService` (`Asia/Kolkata`), `WeeklyHoursSchedule.jsx`, rebuilt `AddPlaceForm.jsx` (Sections A–E), accurate `PlaceDetails.jsx`, interactive Visitor/Contributor role cards, and removed 3-line hamburger icon.

## v2.1 — UX, Branding, Real GPS Location, Event Map Focus & Photo Contributions (2026-12-20)
- Added Nominatim reverse geocoding, real GPS location service, Event `View on Map`, gallery contribution types/events, friendly Essential Services states, and full LOCORA branding.

## v2.0 — Remove Moderator Role & Transfer Responsibilities to Administrator (2026-12-20)
- Removed Moderator role/controller/routes; added `AdminVerificationController`, incorrect-location reporting, community photo gallery, and essential services proxy.

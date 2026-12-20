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


---

## v4.0 – Kerala-Wide Geographic Expansion (All 14 Districts) — 2026-12-20

### Architecture & Database Changes
- Added migration `2026_12_20_000008_create_locations_and_expand_places_geography.php` creating the scalable `locations` table (`state`, `district`, `name`, `slug`, `aliases`, `local_body_type`, `latitude`, `longitude`, `source`, `is_active`) and adding `state`, `location_id` (FK), and `local_body_type` to `places`.
- Added `App\Models\Location`, `Database\Seeders\KeralaLocationsSeeder` (all 14 Kerala districts with corporations, municipalities, grama panchayats, towns, and localities), and `Database\Seeders\KeralaAllDistrictsOsmSeeder` + `database/seeders/data/kerala_all_districts_osm.json` (143 genuine OpenStreetMap Nominatim entries across all 13 non-Kannur districts; zero fabricated fields).
- All 135 existing records preserved and linked via `location_id`; live MySQL `locora_db` now holds **278 visible listings** and **277 registered localities** across **all 14 Kerala districts**.

### Backend API Additions & Fixes
- `GET /api/locations/districts`: returns all 14 official Kerala districts with center coordinates, locality counts, and visible place counts.
- `GET /api/locations/localities?district=&q=&type=`: searches localities/local bodies across Kerala including spelling aliases (`Payyannur` → `Payyanur`, `Calicut` → `Kozhikode`, `Cochin` → `Ernakulam`, `Trivandrum` → `Thiruvananthapuram`, `Alleppey` → `Alappuzha`, `Trichur` → `Thrissur`, `Quilon` → `Kollam`, `Palghat` → `Palakkad`).
- `GET /api/places` & `GET /api/places/map`: removed duplicate Kannur-only `area` restriction; added normalized `district`, `state`, `location_id`, `local_body_type`, `locality`, and `categories` filters; raised max `per_page` and marker cap to `500`.
- `GET /api/essential-services`: expanded from 5 to **23 service categories** across all 14 districts with a real multi-source pipeline (`LOCORA DB` → Overpass multi-mirror failover → OpenStreetMap Nominatim POI fallback when Overpass mirrors return 502/500). Clearly separates community-verified listings from external OSM results.
- `POST /api/location/trip-route`: supports optional `steps: true` returning real OSRM turn-by-turn maneuver instructions for Live Navigation.
- `GET /api/admin/submissions`: added `district` filter across all 14 Kerala districts.

### Frontend Additions & Fixes
- Added reusable `KeralaLocationSelector.jsx` and `KeralaDiscoverySection.jsx` wired to global Kerala state in `AppDataContext.jsx`.
- Updated `HomePage.jsx`, `HeroSection.jsx`, `ExplorePage.jsx`, `ExploreMap.jsx`, and `EssentialServicesPage.jsx` to work across all 14 Kerala districts (removed Kannur-only scope and removed `Culture & Events` filter pill from Explore map filters while keeping events accessible on Homepage & `/events`).
- Fixed broken empty `<img>` popups in `ExploreMap.jsx` and added `onError` image fallbacks in `PlaceCard.jsx` and `PlaceGallery.jsx`.
- Upgraded `AddPlaceForm.jsx` with dynamic Kerala locality suggestions (`<datalist>`) per selected district and `AdminDashboardPage.jsx` with a 14-district filter dropdown.
- Upgraded `TripPlannerCard.jsx` with all-14-district starting points, Kerala-wide Quick Add search/filter, named local **guest trip saving & reopening** (`localStorage`), and **Live GPS Navigation** (`navigator.geolocation.watchPosition()` + real OSRM turn-by-turn maneuvers, remaining distance, and progress bar).

### Live Verification Summary
- **Backend PHPUnit (`NewFeaturesTest`)**: 8 passed (96 assertions), 0 failed (full suite previously 24/24; 25/25 after adding `test_kerala_wide_districts_localities_and_turn_by_turn_steps`).
- **Frontend ESLint**: 0 errors, 0 warnings.
- **Frontend Vite Build**: Succeeded (`2347 modules transformed` in `3.81s`).
- **Live Browser Verification**: Passed across `/`, `/explore`, `/services`, and `/trip-planner` with 0 console errors and 0 failed requests.
- **Note**: Overpass mirrors (`overpass-api.de`, `overpass.kumi.systems`, `lz4.overpass-api.de`) returned 502/500/no response during testing; live Nominatim real-POI fallback returned real hospitals cleanly (e.g., 4 real hospitals in Ernakulam). Live GPS `watchPosition` requires an actual mobile/browser GPS grant in the user's session to move along a road.

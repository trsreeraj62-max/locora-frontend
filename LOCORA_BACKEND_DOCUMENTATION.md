# LOCORA — Backend Documentation (Updated v3.0)

## 1. Key New / Updated Endpoints
- `GET /api/declaration` — Returns current `LOCORA – User Safety, Responsibility and Participation Declaration` version, title, checkbox label, and points.
- `POST /api/auth/register` — Requires `declaration_accepted: true` (`accepted`); validates `role` in `visitor`/`contributor` only; creates `declaration_acceptances` row with server-derived `user_id`, `role_at_acceptance`, `accepted_at`.
- `GET /api/places` & `GET /api/places/map` — Supports `?area=kannur|payyanur|cherupuzha`, `?locality=`, `?q=` (normalizes `payyannur` ↔ `payyanur`), `?category=`, `?category_id=`, `?per_page=` (up to 200). Exposes `area`, `data_source` (`admin_verified` / `contributor_submitted` / `external_osm`), `external_source`, `external_id`, `open_status` (`Asia/Kolkata`).
- `GET /api/location/reverse-geocode?lat=&lng=` — Nominatim reverse geocoding (60m cache).
- `GET /api/location/search?q=` — Nominatim place/locality search for interactive map pin placement (30m cache).
- `POST /api/location/trip-route` — Live OSRM driving route proxy returning `total_distance_km`, `total_duration_minutes`, consecutive `segments`, and polyline `geometry` (30m cache, honest `503` on upstream failure).
- `GET /api/essential-services` — Overpass API proxy with non-technical friendly `503` errors.
- `GET|POST /api/gallery`, `GET /api/my-gallery`, `DELETE /api/gallery/{image}`, `/api/admin/gallery/*` — Community photo contributions (`place`, `business`, `event`, `general`).
- `/api/admin/submissions/*`, `/api/admin/location-reports/*`, `/api/admin/users/*`, `/api/admin/dashboard` — Strictly `role:admin` (no Moderator role or routes).

## 2. Key Services
- `app/Services/OpeningHoursService.php` — Validates 7-day schedules and computes live `Asia/Kolkata` open/closed/24h/unknown status including overnight sessions.
- `app/Models/DeclarationAcceptance.php` — Stores versioned declaration acceptances.
- `database/seeders/KannurAreasDataSeeder.php` — Idempotent importer for genuine OpenStreetMap records in `database/seeders/data/kannur_osm_listings.json`.

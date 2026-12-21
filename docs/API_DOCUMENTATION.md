# LOCORA API Documentation

Base URL (local): `http://127.0.0.1:8000/api`

All protected endpoints require header: `Authorization: Bearer <token>`.

## Health & Authentication

| Method | Endpoint | Auth | Role | Purpose |
|---|---|---|---|---|
| GET | `/health` | Public | Any | API health & supported roles (`visitor`, `contributor`, `admin`) |
| GET | `/declaration` | Public | Any | Contributor/user declaration text |
| POST | `/auth/register` | Public | Any | Register `visitor` or `contributor` (rate-limited: 10/min) |
| POST | `/auth/login` | Public | Any | Authenticate and receive 72-hour Bearer token (`expires_at`, `session_duration_hours`) |
| GET | `/auth/me` | Required | Any | Current user + `meta.expires_at` (does not extend expiry) |
| POST | `/auth/logout` | Required | Any | Revoke current token (or all with `all=true`) |

## Public Discovery

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/locations/districts` | Public | All 14 Kerala districts with real place & locality counts |
| GET | `/locations/localities` | Public | Searchable localities/panchayats filtered by `district` and `q` |
| GET | `/location/search` | Public | Manual text place search via Nominatim proxy |
| POST | `/location/trip-route` | Public | OSRM driving route & distances between selected waypoints |
| GET | `/categories` | Public | Active place, business, and event categories |
| GET | `/places` | Public | Verified/visible places with filters (`q`, `district`, `locality`, `category`, `wheelchair_accessible`, `partially_accessible`, `ramp_available`, `lift_available`, `accessible_toilet`, `accessible_parking`) |
| GET | `/places/map` | Public | Lightweight map markers payload |
| GET | `/places/{place}` | Public* | Place details including `accessibility_details` (*pending only for owner/admin) |
| GET | `/events` | Public | Approved events (`status=upcoming\|ongoing\|past`) |
| GET | `/events/{event}` | Public* | Event details including `accessibility_details` |
| GET | `/gallery` | Public | Approved community photographs |
| GET | `/essential-services` | Public | Combined DB + OSM services (`category`, `district`, `locality`, `scope=radius\|district\|kerala`, `radius`, `open_now`, `wheelchair`, `partially_accessible`, `ramp`, `lift`, `accessible_toilet`, `accessible_parking`, `free_parking`) |

*Note: `/api/location/reverse-geocode` has been removed.*

## Contributor & Admin Content Endpoints

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| POST | `/places` | Contributor, Admin | Admin publishes directly (`approved`); Contributor starts `pending`. Accessibility always starts `unverified` for contributors. |
| PUT | `/places/{place}` | Owner / Admin | Update place details |
| DELETE | `/places/{place}` | Owner / Admin | Soft-delete place |
| POST | `/events` | Contributor, Admin | Admin publishes directly (`approved`); Contributor starts `pending`. |
| PUT/DELETE | `/events/{event}` | Owner / Admin | Update or delete event |
| POST | `/gallery` | Contributor, Admin | Admin publishes directly (`approved`); Contributor starts `pending`. |

## Administrator Console Endpoints (`role:admin`)

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/dashboard` | Live Places KPIs, 5 verification statuses, Visitors/Contributors distribution, monthly growth chart, category distribution, district counts, recent audit activity |
| GET | `/admin/audit-logs` | Paginated audit history (`type`, `action`) |
| GET | `/admin/submissions` | Paginated verification queue (`type`, `status`, `district`, `q`) |
| POST | `/admin/submissions/{place}/approve\|reject\|request-correction\|reverify\|outdated` | Place verification lifecycle actions |
| POST | `/admin/verification/refresh-freshness` | Apply 6-month / 12-month freshness rules |
| PATCH | `/admin/places/{place}/accessibility` | Verify / update place accessibility (`verified\|unverified\|needs_recheck`) |
| POST | `/admin/events/{event}/approve\|reject\|request-correction` | Event verification actions |
| PATCH | `/admin/events/{event}/accessibility` | Verify / update event accessibility |
| GET/POST/PATCH/DELETE | `/admin/gallery`, `/admin/reports`, `/admin/location-reports`, `/admin/users` | Underlying management endpoints preserved |

# LOCORA — Backend Documentation

## 1. Overview
The LOCORA backend (`locora-backend`) is a Laravel 12 + Sanctum REST API enforcing strict backend RBAC for three roles only: `visitor`, `contributor`, `admin`.

## 2. Location Reverse-Geocoding API
- `GET /api/location/reverse-geocode?lat=&lng=` (`LocationController@reverseGeocode`, `throttle:essential-services`, cached 60 minutes)
  - Queries OpenStreetMap Nominatim (`format=jsonv2`, `zoom=14`, `addressdetails=1`) with proper `User-Agent`.
  - Extracts administrative district accurately (`state_district` stripping trailing `" District"`, fallback `county`, `city_district`, `district`) plus locality (`suburb`/`neighbourhood`/`village`/`town`/`municipality`/`city`) and `display_name`.
  - Returns `503` on upstream failure — never fabricates a default district.

## 3. Nearby Essential Services API
- `GET /api/essential-services?lat=&lng=&category=&radius=` (`EssentialServiceController@index`, `throttle:essential-services`, cached 15 minutes)
  - Categories: `hospital`, `fuel`, `parking`, `restaurant`, `pharmacy`.
  - Returns clean user-friendly error messages on `503` without exposing internal Overpass jargon.
  - External results are marked `source: 'openstreetmap'`, `is_verified_community_listing: false`.

## 4. Community Photo Gallery API (Extended)
- `GET /api/gallery` — Public approved photos only. Supports `?place_id=`, `?event_id=`, `?contribution_type=`, `?district=`, `?q=`.
- `POST /api/gallery` (`role:contributor,admin`) — Accepts `place_id` (nullable) OR `event_id` (nullable), `contribution_type` (`place` | `business` | `event` | `general`), `photo` (`jpg,jpeg,png,webp`, max 5MB), and optional `caption` (max 500). Starts as `pending` for contributors.
- `GET /api/my-gallery` — Contributor's own submissions, statuses, contribution types, and rejection reasons.
- `DELETE /api/gallery/{image}` — Owner or Administrator only.
- `GET /api/admin/gallery`, `POST /api/admin/gallery/{image}/approve`, `POST /api/admin/gallery/{image}/reject`, `PATCH /api/admin/gallery/{image}` (reassign `place_id`, `event_id`, `contribution_type`, `caption`), `DELETE /api/admin/gallery/{image}` (`role:admin`).

## 5. Auth, Verification & Reporting Endpoints
- `POST /api/auth/register` (defaults to `visitor`; rejects `admin` and `moderator` with `422`), `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `PUT /api/profile` (saves optional `district`).
- Admin verification (`/api/admin/submissions/*`, `/api/admin/verification/refresh-freshness`), incorrect-location reports (`/api/places/{place}/report-location`, `/api/admin/location-reports/*`), content/photo reports (`/api/reports`, `/api/admin/reports/*`), users (`/api/admin/users/*`).
- Deprecated `/api/moderator/*` endpoints return `404`.

# LOCORA — Backend Integration Documentation

## 1. Key Service Modules (`src/services/`)
- `api.js` — Axios client pointing at `VITE_API_URL` (`http://127.0.0.1:8000/api`) with Bearer token interceptor.
- `index.js`:
  - `authService` (`login`, `register`, `logout`, `me`)
  - `profileService.update` (`PUT /profile` — saves optional preferred district)
  - `locationApi.reverseGeocode` (`GET /location/reverse-geocode`)
  - `essentialServicesApi.search` (`GET /essential-services` with `AbortController` signal)
  - `galleryService` (`getApproved`, `getMine`, `upload`, `remove`)
  - `placesService`, `eventsService`, `contributionsService`, `tripService`, `adminService`
- `locationService.js`:
  - `KERALA_DISTRICTS` — Reference centroids for **explicit manual** district selection only (never used as GPS fallback).
  - `haversineKm(lat1, lng1, lat2, lng2)` — True great-circle distance calculation.
  - `detectCurrentLocation({ signal })` — Fresh browser GPS (`maximumAge: 0`) + backend reverse-geocoding.

## 2. Duplicate Request & Error Handling
- `EssentialServicesPage` tracks `inFlightKeyRef` and cancels superseded requests with `AbortController`.
- Loading spinners always stop in `finally` blocks across success, timeout, cancellation, and error states.
- Both `EssentialServicesPage` and `CommunityGalleryPage` show clear retry actions and never invent fallback items.

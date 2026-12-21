# LOCORA Architecture

## Overview

LOCORA uses a decoupled SPA + REST API architecture:

- **Frontend (`locora-frontend`):** React 19 + Vite 8 + React Router 7 + Axios + Leaflet/OpenStreetMap.
- **Backend (`locora-backend`):** Laravel REST API + Sanctum Bearer token authentication + Eloquent ORM.
- **Database:** MySQL / MariaDB via XAMPP.

## Frontend Structure

- `src/context/AuthContext.jsx` — Manages authenticated user, role flags (`visitor`, `contributor`, `admin`), and 72-hour non-extending session expiry.
- `src/context/AppDataContext.jsx` — Loads real places/events from the Laravel API, manages saved places, trip planner stop IDs, manual district/locality state, and toasts.
- `src/services/api.js` — Centralized Axios client attaching Bearer tokens and handling `401 session_expired` responses.
- `src/services/index.js` — Typed endpoint modules (`authService`, `placesService`, `eventsService`, `galleryService`, `locationApi`, `essentialServicesApi`, `adminService`).
- `src/components/` — Reusable UI (`Navbar`, `HeroSection`, `KeralaLocationSelector`, `NearbyServices`, `ExploreMap`, `PlaceDetails`, `EventSection`, `TripPlannerCard`, `AddPlaceForm`, `AddEventModal`, `AccessibilityFields`, `AccessibilityInfoPanel`, `AdminCharts`, `AdminSidebar`).
- `src/pages/` — Route views (`Home`, `Explore`, `Gallery`, `Services`, `Events`, `TripPlanner`, `AddPlace`, `UserDashboard`, `AdminDashboard`, `Login`, `Register`).

## Backend Structure

- `routes/api.php` — Public browsing, authenticated user endpoints, `role:contributor,admin` endpoints, and `role:admin` management endpoints.
- `app/Http/Middleware/` — `CheckRole` (RBAC + security logging), `EnsureAccountActive` (blocks suspended accounts), `SecurityHeaders` (nosniff, frame protection, referrer policy, permissions policy, HSTS on HTTPS).
- `app/Http/Controllers/Api/` — Domain controllers (`AuthController`, `PlaceController`, `EventController`, `GalleryController`, `EssentialServiceController`, `LocationController`, `TripController`, `AdminDashboardController`, `AdminVerificationController`, `AdminController`, etc.).
- `app/Services/` — `GeoSearchService`, `OpeningHoursService`, `ImageUploadService` (UUID filenames + strict extension/dir whitelist), `NotificationService`.
- `app/Policies/` — Resource ownership and role authorization (`PlacePolicy`, `EventPolicy`, `ReviewPolicy`, `TripPolicy`).

## Authentication & Authorization Flow

1. User signs in via `POST /api/auth/login`.
2. Backend validates credentials with bcrypt hashing, prunes expired tokens for that user, and issues a Sanctum Bearer token with `expires_at = now() + 72 hours`.
3. `config/sanctum.php` enforces `expiration = 4320` minutes (never silently extended on normal requests).
4. Expired tokens are deleted server-side and rejected with HTTP `401` (`code: session_expired`).
5. Protected routes enforce `auth:sanctum`, `active`, `role:*`, and Laravel Policies using database-loaded user roles (never frontend-supplied roles).

## Map & Location Architecture

- **Removed:** Browser geolocation / "Use My Location" / `/api/location/reverse-geocode`.
- **Preserved:** Manual Kerala district (14 districts) & locality selection, Leaflet/OpenStreetMap rendering, destination coordinates, manual map pin clicking on Services/Forms, Nominatim text search (`/api/location/search`), and OSRM trip routing (`/api/location/trip-route`).

# LOCORA — Test Report

**Date:** 2026-12-20 (v2.1 Complete Verification)  
**Environment:** Windows PowerShell 5.1, PHP 8.2.12, Node.js 26.13.1, npm 11.20.0, MySQL (`locora_db`, XAMPP), SQLite `:memory:` (PHPUnit), Vite 8.4.4, ESLint 10

---

## 1. Backend Automated Test Results (`php artisan test`)
**Result:** **20 passed (181 assertions), 0 failed — Duration: 13.80s**

All previous 18 tests plus 2 new tests passed:
- `Feature\NewFeaturesTest::test_reverse_geocode_resolves_kannur_district_accurately` — PASS (verifies `11.8745, 75.3704` resolves to `district: "Kannur"`, `locality: "Payyambalam"`, `source: "openstreetmap_nominatim"`)
- `Feature\NewFeaturesTest::test_event_photo_contribution_and_admin_association_update` — PASS (verifies `event_id` nullable `place_id`, `contribution_type: "event"`, pending stays hidden publicly, approved becomes visible, Admin reassigns association)

---

## 2. Live MySQL & API Checks
- **Migration `2026_12_20_000005_extend_place_images_for_contribution_type_and_events`:** `289.84ms DONE` on live `locora_db`.
- **Admin account verified:** `admin@locora.test` matches `Admin@123` (`pw_is_Admin123=yes`).
- **Live Reverse Geocode API:** `GET http://127.0.0.1:8000/api/location/reverse-geocode?lat=11.8745&lng=75.3704` returned **HTTP 200** with real OpenStreetMap Nominatim data: `district: "Kannur"`, `locality: "Talap"`, `state: "Kerala"`, `display_name: "Talap, Kannur, Kerala, 670004, India"`.
- **Live Gallery API:** `GET http://127.0.0.1:8000/api/gallery` returned **HTTP 200** with 1 approved photo (`Mist & Pine Backpackers Hostel` by `Sreeraj Tr`).
- **Live Overpass Check:** `https://overpass-api.de/api/status` returned `502 Gateway Timeout` (upstream at capacity); backend returned honest `503` with friendly non-technical message (`"Nearby services are temporarily busy. Please try again in a moment."`). Zero fabricated locations returned.

---

## 3. Frontend Verification Results
- **Branding Audit:** `0` occurrences of `"Hidden Kerala"`, `"hiddenkerala"`, `"Querying OpenStreetMap"`, or `"Overpass API"` in `index.html` and `src/`.
- **ESLint (`npm run lint`):** **0 errors, 1 warning** (pre-existing hook-dep warning in `AddPlaceForm.jsx`).
- **Vite Build (`npm run build`):** **Succeeded** (2,344 modules transformed in `5.33s`).
- **Live Browser Check (`http://127.0.0.1:5173`, 0 console errors):**
  1. Home (`/`): `LOCORA` logo, `<title>`, footer (`hello@locora.in`), optional District selector, and `Use My Current Location` button verified.
  2. Register (`/register`): No Account Type dropdown, no District field; both password eye toggles work without submitting.
  3. Login (`/login`): Password eye toggle works without submitting; signing in with `admin@locora.test` / `Admin@123` redirected to `/` (Home page).
  4. Events (`/events` → `/explore?eventId=1`): Clicking **View on Map** focused Leaflet on `Munnar Sunrise Ridge Photo Walk` with banner and open popup.
  5. Services (`/services`): No technical Overpass loading text; selecting `Kannur` showed `"Manual: Kannur (manually selected)"` and `"Finding nearby services..."`.
  6. Gallery (`/gallery`): **Contribute Photo** modal displayed the 4 Contribution Type options and image upload zone. Fixed brief timeout under single-threaded PHP dev server by increasing Axios timeout from `6000ms` to `15000ms`.

---

## 4. Limitations / Manual Checks
- Upstream `overpass-api.de` capacity (`502` → `503`) prevented live hospital/pharmacy pins from rendering during this test session; retry `/services` when Overpass workers free up.
- Browser subagent runs in an environment without real hardware GPS; live reverse-geocoding was tested directly against real Kannur coordinates (`11.8745, 75.3704` → `Kannur`, `Talap`). Test GPS permission prompts on your desktop/mobile browser directly on `http://127.0.0.1:5173`.

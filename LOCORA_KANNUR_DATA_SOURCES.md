# LOCORA — Kannur Data Sources & Limitations

## 1. Sources Used
| Source | Usage | Attribution & Storage |
|---|---|---|
| **OpenStreetMap Nominatim API** (`https://nominatim.openstreetmap.org/search`) | Genuine place/service discovery for Kannur, Payyanur, and Cherupuzha (`KannurAreasDataSeeder`) + Add Place map search (`GET /api/location/search`) | Stored in `database/seeders/data/kannur_osm_listings.json` and `places` with `data_source = 'external_osm'`, `external_source = 'openstreetmap_nominatim'`, unique `external_id`. |
| **OpenStreetMap Nominatim Reverse Geocoding** (`https://nominatim.openstreetmap.org/reverse`) | Resolves live browser GPS coordinates to accurate district & locality (`GET /api/location/reverse-geocode`) | Cached 60 min; rate-limited; never substitutes a default district. |
| **OSRM Public Driving Router** (`https://router.project-osrm.org/route/v1/driving/`) | Real road-route segment distances, total distance, drive duration, and route geometry (`POST /api/location/trip-route`) | Cached 30 min; falls back to clearly labelled straight-line Haversine approximation if unreachable. |
| **OpenStreetMap Overpass API** (`https://overpass-api.de/api/interpreter`) | Live nearby essential services query (`GET /api/essential-services`) | Cached 15 min; rate-limited; returns honest `503` when upstream is at capacity. |
| **LOCORA Community Submissions** | Existing 12 seeded Kerala community listings + contributor submissions | Stored with `data_source = 'contributor_submitted'` or `'admin_verified'`. |

## 2. Known Data Limitations
- OpenStreetMap Nominatim returned **0** bounded results for categories like `gaming-zones`, `ev-charging`, `clinics`, `medical-labs`, `fire-rescue`, and `vehicle-repair` inside the town viewboxes. No fake entries were created.
- External OSM listings do not include verified phone numbers, opening hours, entry fees, ratings, or photographs — those fields are explicitly shown as unavailable until verified community data is added.
- Public `overpass-api.de` occasionally returns `502 Gateway Timeout` under high global load; the backend responds gracefully with `503` and a Retry option in the UI.
- OSRM public server (`router.project-osrm.org`) is intended for light demo/educational traffic; heavy production usage should self-host OSRM.

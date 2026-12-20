# LOCORA — Kannur District Integration Report

## 1. Geographic Hierarchy
- **District:** `Kannur`
- **Equal Focus Areas (`places.area`):**
  - `kannur` — Kannur town & immediate localities (**53** records)
  - `payyanur` — Payyanur (also searchable as `Payyannur`) & immediate localities (**44** records: 43 external OSM + 1 existing community listing `Madayipara Seasonal Falls & Laterite Plateau`)
  - `cherupuzha` — Cherupuzha & immediate highland localities (**27** records)
- **Other Preserved Kerala Districts:** **11** existing community records retained without deletion.
- **Total Records in `places`:** **135**

## 2. Actual Category × Area Breakdown (Live MySQL `locora_db`)
| Category | Kannur | Payyanur | Cherupuzha |
|---|---:|---:|---:|
| ATMs | 3 | 1 | 0 |
| Bakeries | 3 | 3 | 1 |
| Banks | 3 | 3 | 3 |
| Beaches | 3 | 0 | 0 |
| Bus Stations | 3 | 3 | 1 |
| Cafes | 3 | 3 | 1 |
| Forts & Monuments | 3 | 0 | 0 |
| Hospitals | 2 | 3 | 3 |
| Hotels | 1 | 3 | 3 |
| Parks & Recreation | 1 | 3 | 2 |
| Petrol & Fuel Stations | 3 | 0 | 2 |
| Pharmacies | 3 | 3 | 1 |
| Police Stations | 3 | 1 | 1 |
| Public Facilities | 3 | 3 | 3 |
| Railway Stations | 1 | 1 | 0 |
| Religious & Cultural Places | 3 | 3 | 3 |
| Resorts | 3 | 1 | 0 |
| Restaurants | 3 | 3 | 1 |
| Shopping & Markets | 3 | 3 | 1 |
| Supermarkets | 3 | 3 | 1 |
| Waterfalls | 0 | 1 | 0 |
| **Total** | **53** | **44** | **27** |

Categories with `0` real OpenStreetMap Nominatim matches in the bounded viewboxes (such as `gaming-zones`, `ev-charging`, `medical-labs`, `clinics`, `fire-rescue`, `vehicle-repair`, `taxi-services`) were **intentionally left empty rather than fabricated**. Local Contributors and Administrators can add verified listings through **+ Add New Place**.

## 3. Source Labelling in UI
- **`admin_verified`**: Shown as green **`Verified`** badge.
- **`contributor_submitted`**: Shown as amber **`Community Pending`** / **`Needs Re-check`** / **`Outdated`** badge.
- **`external_osm`**: Shown as neutral **`External Map Data`** badge (never presented as Administrator-verified).

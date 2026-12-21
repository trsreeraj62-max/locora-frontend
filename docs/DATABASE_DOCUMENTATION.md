# LOCORA Database Documentation

- **Database Engine:** MySQL / MariaDB via XAMPP (configured via `.env` `DB_CONNECTION=mysql` and `DB_DATABASE`).
- **Credentials:** Stored strictly in local `.env` (never committed to Git).

## Core Tables

| Table | Purpose |
|---|---|
| `roles` | Three roles: `visitor`, `contributor`, `admin` |
| `users` | User accounts with bcrypt-hashed passwords, `role_id` FK, `status` (`active`/`suspended`) |
| `personal_access_tokens` | Sanctum Bearer tokens with `expires_at` indexed (72-hour maximum) |
| `categories` | Place, business, and event categories (`slug`, `name`, `type`) |
| `locations` | Kerala 14-district geographic hierarchy (corporations, municipalities, grama panchayats, localities) |
| `places` | Destinations & businesses with coordinates, verification lifecycle status, structured weekly hours, and structured accessibility columns |
| `place_images` | Place & community gallery photographs (`status`: `pending`/`approved`/`rejected`) |
| `events` | Local events with dates, times, venue, verification status, and structured accessibility columns |
| `verification_records` | Polymorphic audit trail (`verifiable_type`, `verifiable_id`, `admin_id`, `action`, `previous_status`, `new_status`, `reason`, `notes`) |
| `evidence` | Supporting verification evidence files/links |
| `reviews` | Published/moderated visitor reviews |
| `visit_confirmations` | User visit check-ins |
| `saved_places` | Per-user bookmarked places |
| `trips` / `trip_places` | User trip itineraries & ordered stops |
| `reports` | Content and incorrect-location reports |
| `notifications` | User/contributor notifications |
| `declaration_acceptances` | Audit record of accepted declarations |

## Structured Accessibility Columns (`places` & `events`)

Added via non-destructive migration `2026_12_21_000001_add_structured_accessibility_to_places_and_events.php`:

- `accessibility_level` (`yes`, `partial`, `no`, `not_sure`, indexed, default `not_sure`)
- `wheelchair_ramp`, `wheelchair_lift`, `accessible_toilet`, `accessible_parking`, `step_free_entrance`, `accessible_seating` (`yes`, `no`, `not_sure`, default `not_sure`)
- `accessibility_notes` (nullable text)
- `accessibility_verification_status` (`unverified`, `verified`, `needs_recheck`, indexed, default `unverified`)
- `accessibility_verification_notes` (nullable text)
- `accessibility_verified_by` (nullable FK → `users.id`, `nullOnDelete`)
- `accessibility_verified_at` (nullable timestamp)

## Verification Lifecycle

Places use 5 mutually exclusive statuses: `pending`, `approved`, `requires_reverification` (6m+ rule), `outdated` (12m+ rule), and `rejected`.

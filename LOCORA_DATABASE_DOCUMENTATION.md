# LOCORA — Database Documentation

## 1. Migrations Executed on Live MySQL (`locora_db`)
1. `2026_12_20_000001_remove_moderator_role_and_transfer_to_admin.php` — Adds `admin_id` & `action` to `verification_records`, backfills from legacy `moderator_id`, reassigns `moderator` users to `admin`, removes `moderator` role row.
2. `2026_12_20_000002_add_outdated_and_correction_fields_to_places_and_events.php` — Supports 5 verification statuses + `correction_notes`, `contributor_response`, `last_checked_at`.
3. `2026_12_20_000003_extend_reports_for_incorrect_location.php` — Extends `reports` for incorrect-location reports and statuses `pending`, `under_review`, `resolved`, `rejected`.
4. `2026_12_20_000004_extend_place_images_for_community_gallery.php` — Extends `place_images` with `status`, `source`, `rejection_reason`, `reviewed_by`, `reviewed_at`.
5. `2026_12_20_000005_extend_place_images_for_contribution_type_and_events.php` — Makes `place_id` nullable, adds `event_id` FK, adds `contribution_type`.
6. `2026_12_20_000006_add_detailed_place_fields_and_weekly_hours.php` — Adds `short_description`, `locality`, `postal_code`, `entry_fee_type`, `hours_status`, `weekly_hours`, `visit_duration`, `accessibility`, `parking_info`, `suitable_activities`, `visitor_instructions`, `additional_info`, `category_details`.
7. `2026_12_20_000007_add_declaration_acceptances_and_place_source_area.php` — Creates `declaration_acceptances` (`user_id`, `declaration_version`, `accepted`, `accepted_at`, `role_at_acceptance`); adds `area`, `data_source`, `external_source`, and unique `(external_source, external_id)` to `places`.

## 2. Live Database Counts
- `roles`: **3** (`visitor`, `contributor`, `admin`)
- `categories`: **43** (11 original + 32 added local categories)
- `places`: **135** (`kannur`: 53, `payyanur`: 44, `cherupuzha`: 27, other districts: 11; `external_osm`: 123, `contributor_submitted`: 12)
- `events`: **5**
- `declaration_acceptances`: Tracks every new registration's acceptance securely using server-derived `user_id` and `role_at_acceptance`.

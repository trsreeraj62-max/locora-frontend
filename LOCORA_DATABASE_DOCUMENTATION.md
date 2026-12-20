# LOCORA — Database Documentation

## 1. Migrations Executed on Live MySQL (`locora_db`)
1. `2026_12_20_000001_remove_moderator_role_and_transfer_to_admin.php` — Adds `admin_id`/`action` to `verification_records`, backfills from legacy `moderator_id`, reassigns `moderator` users to `admin`, removes `moderator` role row.
2. `2026_12_20_000002_add_outdated_and_correction_fields_to_places_and_events.php` — Supports 5 verification statuses + correction/response fields.
3. `2026_12_20_000003_extend_reports_for_incorrect_location.php` — Extends `reports` for incorrect-location reports and normalized statuses (`pending`, `under_review`, `resolved`, `rejected`).
4. `2026_12_20_000004_extend_place_images_for_community_gallery.php` — Extends `place_images` with `status`, `source`, `rejection_reason`, `reviewed_by`, `reviewed_at`.
5. `2026_12_20_000005_extend_place_images_for_contribution_type_and_events.php` — Makes `place_id` nullable on `place_images`, adds nullable `event_id` FK (`events.id`, `nullOnDelete`), and adds indexed `contribution_type` (`string(40)`, default `'place'`).

## 2. Active Roles (`roles` table)
- `visitor` — Visitor
- `contributor` — Local Contributor
- `admin` — Administrator

## 3. Seeded Development Admin Account
- `admin@locora.test` / `Admin@123` (verified via `Hash::check` against live MySQL `locora_db`).
*(Note: legacy account `moderator@locora.test` was preserved and renamed to `Karthik Varma (Administrator)` during migration — password is NOT `Admin@123`.)*

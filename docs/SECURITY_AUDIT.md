# LOCORA Security Audit Report

**Audit Date:** 2026-12-21
**Scope:** React/Vite frontend, Laravel backend, API routes, auth/RBAC, file uploads, MySQL configuration, dependencies (`composer audit`, `npm audit`), security headers, and logging.

## Findings & Fixes

| # | Issue | Severity | Affected Area | Fix Implemented | Status |
|---|---|---|---|---|---|
| 1 | Leaflet map popups interpolated dynamic strings without HTML escaping (potential stored XSS) | High | `ExploreMap.jsx`, `EssentialServicesPage.jsx`, `TripPlannerCard.jsx` | Added `escapeHtml()` for all dynamic popup fields | Fixed |
| 2 | Auth rate limiter allowed 25 attempts/min by IP only | Medium | `AppServiceProvider.php` | Tightened to 10/min keyed by normalized email + IP | Fixed |
| 3 | Missing HTTP security headers & permissions policy | Medium | `bootstrap/app.php`, `SecurityHeaders.php` | Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy: geolocation=(), microphone=(), camera=()`, and HSTS when HTTPS | Fixed |
| 4 | File upload service used default naming without strict extension/directory whitelist | Medium | `ImageUploadService.php` | Enforced directory whitelist, extension whitelist, UUID filenames, and path-traversal check on delete | Fixed |
| 5 | Missing structured security logging for auth failures, logins, logouts, and 403 denials | Low | `AuthController.php`, `CheckRole.php` | Added `Log::info`/`Log::warning` events without passwords, tokens, or secrets | Fixed |
| 6 | `.env.example` defaulted to SQLite instead of MySQL/MariaDB and `APP_DEBUG=true` | Low | `locora-backend/.env.example` | Updated to safe MySQL/MariaDB placeholders and `APP_DEBUG=false` | Fixed |
| 7 | Contributors could pass `accessibility_verification_status` field during submission | Medium | `PlaceController.php`, `EventController.php` | Server strictly forces `'unverified'` on submission; only Admin can verify via protected endpoint | Fixed |
| 8 | Development test credentials listed in local README/setup markdown files | Low | `DEV_README.md`, `LOCORA_SETUP_AND_RUN_GUIDE.md` | Documented here; rotate passwords and remove dev seed accounts before any production deployment | Manual Action |

## Dependency Audit Results

- **Composer (`composer audit`):** `No security vulnerability advisories found.`
- **npm (`npm audit`):** `found 0 vulnerabilities`

## Tracked Secrets Check

- `.env` is ignored by `.gitignore` in both repositories and NOT tracked in Git.
- No passwords, API keys, or tokens are printed in this report or in frontend code.

## Production Recommendations (Manual)

1. Set `APP_ENV=production`, `APP_DEBUG=false`, and `SESSION_SECURE_COOKIE=true` in production `.env`.
2. Disable public access to phpMyAdmin in production and use a dedicated least-privilege MySQL user (not `root` with empty password).
3. Rotate any local development passwords before deploying publicly.
4. Configure Apache/Nginx to disable PHP execution inside `public/storage/` uploads.
5. Enable HTTPS so HSTS (`Strict-Transport-Security`) is active.

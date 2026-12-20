# LOCORA — Improvement Roadmap

## High Priority
1. **Expand Cherupuzha & Payyanur Coverage:** Collect Administrator-verified community entries for missing categories (`gaming-zones`, `clinics`, `medical-labs`, `ev-charging`, `fire-rescue`, `vehicle-repair`, `taxi-services`) and rural viewpoints/waterfalls.
2. **Add Real Community Photographs:** Encourage Local Contributors to upload approved photographs for existing Kannur, Payyanur, and Cherupuzha listings.
3. **Self-Hosted or Failover Overpass Mirror:** Configure fallback Overpass mirrors with health checks so `/services` stays available even when `overpass-api.de` returns `502`.

## Medium Priority
4. **Contributor Role Upgrade Application Workflow:** Add a formal DB-backed role upgrade request table allowing Visitors to apply for Local Contributor access and Administrators to approve/reject.
5. **Re-acceptance Prompt for Updated Declarations:** Prompt existing users to re-accept when `DeclarationAcceptance::CURRENT_VERSION` increments.
6. **Code-Splitting Frontend Bundles:** Split Admin Dashboard, Gallery, Essential Services, and Trip Planner via `React.lazy()` to resolve the Vite >500 kB chunk warning.
7. **Post-Registration Contest Form:** Clarify requirements and implement only if the user supplies the actual contest form specification (none exists in repo history).

## Pre-Production Requirements
8. **Qualified Indian Legal Review:** Have the `LOCORA – User Safety, Responsibility and Participation Declaration` reviewed by legal counsel before production launch.
9. **Production Auth Hardening:** Replace seeded local development credentials (`admin@locora.test`, `contributor@locora.test`, `visitor@locora.test`) and enforce HTTPS for native GPS geolocation in production browsers.

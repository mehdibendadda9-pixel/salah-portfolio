# Portfolio Stabilization Tracker

Branch: `portfolio-stabilization`
Base: `main`

## Rule
One controlled change at a time. After every change:
1. Verify the affected section.
2. Verify previously working sections are still intact.
3. Check desktop + mobile behavior.
4. Check EN + FR.
5. Check console/runtime risks.
6. Record the change before moving on.

## Baseline problems

### Critical
- [ ] Work content must remain visible even if dynamic rendering fails.
- [ ] Generated project images need reliable error handling after rendering.
- [ ] Remove conflicting/duplicated visibility overrides.
- [ ] Stabilize the CSS cascade before adding new visual effects.

### High
- [ ] Services and Contact should have resilient rendering.
- [ ] Mobile navigation must remain usable.
- [ ] Sitemap should represent important public pages.
- [ ] Consolidate project data/rendering into one source of truth.

### Medium
- [ ] Reduce competing interaction layers.
- [ ] Rebalance homepage hierarchy around selected work.
- [ ] Consolidate colors/tokens.
- [ ] Audit accessibility and keyboard interaction.
- [ ] Audit performance/WebGL behavior.

## Change log

### Step 0 — Baseline
Status: COMPLETE
- Created isolated stabilization branch.
- No production files changed yet.

### Step 1
Status: COMPLETE
Goal: establish a safe runtime foundation without changing the visual design.
- Work fallback now checks actual rendered dimensions before declaring Work healthy.
- Added delegated image-error handling plus a post-load broken-image check.
- Broken project images are replaced with an accessible visual placeholder instead of leaving an empty/broken media area.
- Verification: branch remains 3 commits ahead of main, 0 behind; only the tracker and index.html are changed.

### Step 2
Status: COMPLETE
Goal: make the Work/project rendering pipeline deterministic and resilient before changing the visual system.
- Added an explicit Work render lifecycle: idle → rendering → ready.
- The primary renderer now marks #projects ready only after all Work/Services/Contact DOM writes complete.
- The fallback no longer competes with the primary renderer at 120ms; it waits for the render lifecycle, then performs a delayed dimensional health check.
- Added a render event so the safety check can run immediately after a successful language switch without racing the renderer.
- Added a one-shot fallback guard so the emergency Work content cannot be injected repeatedly.
- Verification: the main Work renderer remains the single content source; fallback is now a true failure path rather than a parallel renderer.

## Do-not-break list
- Hero WebGL
- EN/FR switch
- Project detail pages
- Existing project assets
- CV link
- Email/WhatsApp contact
- Partner page
- Catalogue page
- Showreel
- Lightbox
- Reduced-motion support

## Verification gate
Do not begin the next step until Step 1 is verified.


### Step 7 — Work visual alignment
Status: COMPLETE
Goal: improve the selected-work presentation without changing project content, links, rendering logic, or existing assets.
- Replaced the Work section's competing feature-grid geometry with one aligned editorial grid.
- Made the first project the clear featured case study and aligned the other two as supporting projects instead of leaving uneven/unused space.
- Standardized project image frames, metadata spacing, titles, descriptions, CTA treatment, borders, radii, and hover behavior.
- Added a restrained featured marker and consistent directional cues while preserving the existing lightbox and project-page links.
- Added a dedicated mobile layout so every project remains readable, tappable, and visually ordered on small screens.
- Preserved reduced-motion behavior and avoided new dependencies or heavy assets.
- Verification: Work CSS contains the new desktop/mobile/reduced-motion rules; the previous conflicting feature-grid declaration is overridden by the new system; branch remains 17 commits ahead of main and 0 behind.
### Audit T3 — SEO, favicon, social metadata and security
Status: COMPLETE
Date: 2026-12-19
- Added favicon coverage to the HTML pages.
- Added the 1200×630 social preview generated from `work/brand-salah.webp` and wired index social metadata to it.
- Added Open Graph dimensions, alt text and locale, plus Twitter image metadata.
- Kept private partner/admin/referral pages noindex/no-referrer and added security/cache headers in `vercel.json`.
- Updated sitemap coverage for the public catalogue, partner entry, and selected project pages.
- Added JSON-LD Person image/email and an owner-only `sameAs` TODO without inventing URLs.
- Hardened the secondary portrait image with intrinsic dimensions and lazy/async decoding.
- Verification gate: repository metadata checks pass before T4.
### Audit T4 — static HTML content without JavaScript
Status: COMPLETE
Date: 2026-12-19
- Added static Work markup to `#projects` using the same project/group data consumed by the renderer, including the web prototypes.
- Added four static service cards to `#serviceList` using the same four service definitions as the JavaScript renderer.
- Added static Email and WhatsApp links to `#contactLinks`.
- Kept the existing JavaScript renderer intact so it still overwrites these containers after initialization and language changes.
- Verification: static containers contain 5 project groups, 4 services, and both contact channels before JavaScript executes.
### Audit T5 — partner backend hardening
Status: COMPLETE (source hardening verified; live Apps Script redeploy requires the owner's Apps Script deployment access)
Date: 2026-12-19
- Moved SHEET_ID, ADMIN_KEY, and HASH_PEPPER to Script Properties; ADMIN_EMAIL is configurable and aligned to the owner email.
- Replaced direct SHA-256 password storage with salted, peppered, iterated v2 hashes; legacy hashes require password reset.
- Added login/recovery throttling so the sixth failed attempt is blocked within the throttle window.
- Added randomDigits_, safeEq_, email/length validation, and formula-injection-safe cell_() handling for Sheets writes.
- Changed registrations to Pending until approval and linked Applications to Partners for approval status changes.
- Changed admin access to POST-body authentication; admin GET/key URLs no longer work.
- Replaced partner URL tokens with short-lived session tokens held in sessionStorage and sent in POST bodies; added logout/session expiry handling.
- Updated partner, dashboard, admin, and referral pages to use the hardened POST flow.
- Live Apps Script redeployment could not be executed with the available repository tooling, so deployment verification is SKIPPED.

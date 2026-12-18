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


## STEP 8 — Work V9 visual rebuild (IN PROGRESS)
- Replaced the V8 asymmetric Work grid with one coherent editorial composition.
- Strengthened project-title hierarchy and spacing; removed pill-style CTAs.
- Standardized image proportions, project metadata rhythm, and hover treatment.
- Removed redundant artificial Work fallback cards/styles and obsolete fallback injector from `index.html`.
- Preserved the real Atlas Noir / Dar Sol / FLOWOS renderer, project URLs, EN/FR behavior, Hero/WebGL, and referral functionality.
- Branch: `work-rebuild-v9`
- Latest commits: CSS `57b4d362a7951e5f8bd1445a5489c8c4f06dcc8a`; HTML `bd4ca9e049707eb13b96a102ab3a1decf99f83e1`.
- Deployment intentionally not changed during this correction pass.

- STEP 8 update: V9.1 changed the Work composition to a full-width lead project followed by a unified two-project pair; project titles now link directly to their case studies. Redundant fallback systems remain removed. Latest CSS commit: `51ca704d10824643d322c21807844d9c17f205a3`; latest HTML commit: `a95725133c9cf0d39455378b1d8de4722bb6486e`.

- STEP 8 continuation: Services/About were brought into the same editorial spacing and palette system; obsolete Work override layers `work-caption-enhancement`, `project-visibility-revision-1`, and `project-visibility-revision-2` were removed from `index.html`. This reduced the HTML from ~86.8k to ~77.6k characters and eliminated major CSS cascade conflicts. Latest cleanup commit: `40d9630014dd6817070a4e6c2f7e5a3e1ec4b7b1`; Services/About CSS commit: `310fd6e01002800ef06dc0c9cbd11431fb363f44`.


## STEP 9 — Public-page color harmonization + client catalogue (COMPLETE)
- Reworked `catalogue.html` into a direct-client service catalogue; removed partner-facing wording and partner-program CTA language.
- Kept starting prices inside the catalogue, while removing service pricing from the main portfolio page.
- Changed the main navigation label from “Partners” to “Catalogue”.
- Replaced the main-page pricing wall with a clean direct-client catalogue entry point.
- Removed the 5,000 DH / 10,000 DH partner example prices from the main page; the partner commission explanation remains.
- Added a shared main-page palette treatment for the catalogue and public-facing case-study / partner-program shells without replacing project-specific artwork.
- Preserved partner portal/dashboard functionality separately.
- Verification: no DH service prices remain in `index.html`; catalogue contains no partner/commission wording; catalogue links lead to direct client contact; public pages use the shared palette shell.
- Branch: `work-rebuild-v9`

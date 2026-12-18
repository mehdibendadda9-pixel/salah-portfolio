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
Status: IN PROGRESS
Goal: establish a safe runtime foundation without changing the visual design.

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

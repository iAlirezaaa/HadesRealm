# HadesRealm project instructions

## Purpose and ownership

This is the canonical independent source repository for HadesRealm. The public game/link atlas remains at https://ialirezaaa.github.io/HadesRealm/. The portfolio repository publishes a reviewed Git submodule commit from here. User authorization and current task instructions take precedence over this file.

## Read before changing the world

Read `docs/WORLD-BIBLE.fa.md`, `docs/WORLD-SCALE.fa.md`, `docs/ROADMAP.fa.md`, `docs/RESEARCH-METHOD.fa.md` and the relevant entries in `src/mythology/knowledge.json`. Use the detailed `docs/research/` guides for provenance and variant traditions.

Never present the navigable world as a single canonical ancient map. Keep Greek, philosophical, initiatory and Roman accounts distinct. Add passage-level primary or museum references for new mythological claims. Mark the project's visual and gameplay interpretations explicitly. Do not replace source records with uncited summaries.

## Product and design

Use the original Hades mark, Mikhak, and the established vermilion/charcoal/bone palette. Build the world with native Three.js geometry. The 4.3 release scope has ten detailed places: threshold, Acheron/Charon, Cerberus gate, the judgement meadow, the palace, Asphodel, the independent Homeric Persephone grove, Styx, Cocytus and the unburied shore. Charon's dock shares the Acheron environment and is not an additional detailed main place. The 13 independent camera places preserve the original nine anchors and add four local anchors for the grove, Styx, Cocytus and unburied shore. Phase 1 and phase 2 are ready in this release scope; phase 3 is partial with narrative punishment scenes, and phase 4 is planned. The five new phase-two environments provide 15 regional views, distinct from the six existing myth tableaux and their 18 selectable views. Full Tartarus, Elysium, the house of Night and other unfinished regions retain coming-soon descriptions. Runtime QA results belong in `docs/VERIFICATION.md`; this status summary is not a claim that a fresh QA run has passed.

The world should feel immense and inhabited. Preserve the distinction between human-scale souls, monumental architecture, regional geography and distant terrain; enlarging every object by the same factor does not satisfy the scale direction. Keep space for researched future districts and use traversable camera distances, visible approaches, terraced relief and long processions to express extent. Full-world framing and regional close views serve different tasks.

Population counts describe actual deterministic visual placements in this scene. They are design choices, not historical estimates, unique story characters or independent AI simulations. Keep population rendering batched, animation bounded and the WebGL/SVG differences documented. Do not replace human silhouettes entirely with decorative particles or claim a performance level without measurement.

`REGION_GROUPS` controls camera navigation only. `REGION_PHASES` controls implementation status separately. A shared camera anchor never proves ancient adjacency. Preserve both the researched scope and clear coming-soon descriptions.

The product remains useful as a link hub: all destinations and research remain accessible immediately. No payment, coin collection, moral scoring or arbitrary gameplay gate should be introduced to access links. Place visits, chosen external links and saved destinations are separate events.

Preserve RTL/LTR, mobile operation, keyboard navigation, pause/reduced-motion preferences, hidden-tab pausing and a readable scene-error fallback. SVG fallback must animate meaningfully on browsers without WebGL 2. Keep first-arrival motion and drawing costs bounded.

## Data and generated artifacts

`src/mythology/knowledge.json` is the runtime/sourcebook data. `docs/research/` preserves the full research narrative. Update both when an interpretation changes. Run `npm run codex` to regenerate `public/codex/`; do not hand-edit generated codex outputs. Run meaningful data/state tests and build checks before release.

Do not modify the original Village v2 ZIP. See `docs/PROVENANCE.md` for its hash and source branch. Do not alter original brand assets. Do not introduce analytics or credentials into this static site.

## Verification and publication

Use the project runtime and the approved managed preview when available. Run `npm test` and `npm run build`; inspect actual UI, the ten detailed places, 15 regional views and the six myth tableaux with 18 views at desktop and mobile widths. Verify the independent grove and local water/shore anchors, the optional phase-two chapter route, source access, planned-region notices and existing collection/journey behavior when related code changes. Preserve the 4,800 environmental population placements and 12 existing close river shades; new close-region shades and named figures are separate from those counts. Check all 13 atlas destinations while retaining the original 1–9 keyboard mapping. The research catalogue now contains 28 regions, 36 characters/groups, 10 stories and 50 source records. Record observed QA outcomes without inferring a successful runtime check from data counts or build completion.

Publish the independent repo, then update the exact `realm` gitlink in the portfolio for a release. Preserve concurrent work and use expected-head/lease-aware ref updates. The portfolio's existing build and validation requirements still apply. Verify the live URL and archive after deployment; distinguish a successful commit from a successful deployment.

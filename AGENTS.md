# HadesRealm project instructions

## Purpose and ownership

This is the canonical independent source repository for HadesRealm. The public game/link atlas remains at https://ialirezaaa.github.io/HadesRealm/. The portfolio repository publishes a reviewed Git submodule commit from here. User authorization and current task instructions take precedence over this file.

## Read before changing the world

Read `docs/WORLD-BIBLE.fa.md`, `docs/WORLD-SCALE.fa.md`, `docs/ROADMAP.fa.md`, `docs/RESEARCH-METHOD.fa.md` and the relevant entries in `src/mythology/knowledge.json`. Use the detailed `docs/research/` guides for provenance and variant traditions.

Never present the navigable world as a single canonical ancient map. Keep Greek, philosophical, initiatory and Roman accounts distinct. Add passage-level primary or museum references for new mythological claims. Mark the project's visual and gameplay interpretations explicitly. Do not replace source records with uncited summaries.

## Product and design

Use the original Hades mark, Mikhak, and the established vermilion/charcoal/bone palette. Build the world with native Three.js geometry. The 4.4 release scope has eighteen detailed places: the ten phase-one/two environments plus Tartarus, the Titan prison, Phlegethon, the punishment precinct, Sisyphus's slope, Tantalus's pool, Elysium and the Islands of the Blessed. Charon's dock shares the Acheron environment and is not an additional detailed main place. The nineteen independent camera anchors preserve the original thirteen and add six local anchors; the original 1–9 shortcut mapping remains unchanged. Phases 1, 2 and 3 are ready within this defined release scope; phase 4's nine researched entries remain planned. There are 39 regional views: 15 retained from phase two and 24 for phase three. The six existing myth tableaux and their eighteen views remain a separate set, reusing their existing actors and animation. The islands are independent landforms, not another Elysium card; their water does not complete the separately researched Oceanus entry. Runtime QA results belong in `docs/VERIFICATION.md`; this status summary is not a claim that a fresh QA run has passed.

The world should feel immense and inhabited. Preserve the distinction between human-scale souls, monumental architecture, regional geography and distant terrain; enlarging every object by the same factor does not satisfy the scale direction. Keep space for researched future districts and use traversable camera distances, visible approaches, terraced relief and long processions to express extent. Full-world framing and regional close views serve different tasks.

Population counts describe actual deterministic visual placements in this scene. They are design choices, not historical estimates, unique story characters or independent AI simulations. Keep population rendering batched, animation bounded and the WebGL/SVG differences documented. Do not replace human silhouettes entirely with decorative particles or claim a performance level without measurement.

`REGION_GROUPS` controls camera navigation only. `REGION_PHASES` controls implementation status separately. A shared camera anchor never proves ancient adjacency. Preserve both the researched scope and clear coming-soon descriptions.

Preserve named regional views, previous/next destinations and the collapsible optional chapter itinerary. Each chapter has its own validated local place/view bookmark; this is camera continuity, not a visit, reading claim or chosen link. Blocked storage must leave exploration usable with an in-memory bookmark. Exiting the Sisyphus, Tantalus and Ixion stories returns to `sisyphus-slope`, `tantalus-pool` and `punishments` respectively.

Long camera journeys rise above the inhabited landscape before approaching the destination; travel into or out of the pit has a vertical approach. These are authored paths, not a general collision simulation. Keep atlas island shorelines and native landforms on the same `ISLAND_LANDFORMS` data. The continuous Tartarus stair meets the prison court at -62.8; this is distinct from the 72-unit depth to the pit floor.

The product remains useful as a link hub: all destinations and research remain accessible immediately. No payment, coin collection, moral scoring or arbitrary gameplay gate should be introduced to access links. Place visits, chosen external links and saved destinations are separate events.

Preserve RTL/LTR, mobile operation, keyboard navigation, pause/reduced-motion preferences, hidden-tab pausing and a readable scene-error fallback. SVG fallback must animate meaningfully on browsers without WebGL 2. Keep first-arrival motion and drawing costs bounded.

## Data and generated artifacts

`src/mythology/knowledge.json` is the runtime/sourcebook data. `docs/research/` preserves the full research narrative. Update both when an interpretation changes. Run `npm run codex` to regenerate `public/codex/`; do not hand-edit generated codex outputs. Run meaningful data/state tests and build checks before release.

Do not modify the original Village v2 ZIP. See `docs/PROVENANCE.md` for its hash and source branch. Do not alter original brand assets. Do not introduce analytics or credentials into this static site.

## Verification and publication

Use the project runtime and the approved managed preview when available. Run `npm test` and `npm run build`; inspect the new and affected environments, all 24 phase-three regional views and their mobile framing, and regress the retained phase-two environments and six myth tableaux. Check the eighteen detailed places and nineteen atlas destinations, keeping the original 1–9 keyboard mapping. Verify the independent Titan prison, Phlegethon, punishment sites and offshore islands; source access; optional chapter routes; remaining planned-region notices; and existing collection/journey behavior when related code changes. Preserve the 4,800 environmental population placements and twelve existing close river shades; new residents, Titans, Hundred-Handers and other named figures are separate counts. The shared knowledge catalogue contains 28 regions, 36 characters/groups, ten stories and 51 source records across 47 URLs. Record observed QA outcomes without inferring a successful runtime check from data counts or build completion.

Review chapter previous/next and direct itinerary travel, per-chapter view restoration after reload, blocked-storage behavior, the three punishment story exits, and long-distance/vertical camera travel when those features change. Keep bookmark events separate from the existing visit, destination and collection state.

Publish the independent repo, then update the exact `realm` gitlink in the portfolio for a release. Preserve concurrent work and use expected-head/lease-aware ref updates. The portfolio's existing build and validation requirements still apply. Verify the live URL and archive after deployment; distinguish a successful commit from a successful deployment.

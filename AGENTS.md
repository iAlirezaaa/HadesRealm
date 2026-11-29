# HadesRealm project instructions

## Purpose and ownership

This is the canonical independent source repository for HadesRealm. The public game/link atlas remains at https://ialirezaaa.github.io/HadesRealm/. The portfolio repository publishes a reviewed Git submodule commit from here. User authorization and current task instructions take precedence over this file.

## Read before changing the world

Read `docs/WORLD-BIBLE.fa.md`, `docs/WORLD-SCALE.fa.md`, `docs/ROADMAP.fa.md`, `docs/RESEARCH-METHOD.fa.md` and the relevant entries in `src/mythology/knowledge.json`. Use the detailed `docs/research/` guides for provenance and variant traditions.

Never present the navigable world as a single canonical ancient map. Keep Greek, philosophical, initiatory and Roman accounts distinct. Add passage-level primary or museum references for new mythological claims. Mark the project's visual and gameplay interpretations explicitly. Do not replace source records with uncited summaries.

## Product and design

Use the original Hades mark, Mikhak, and the established vermilion/charcoal/bone palette. Build the world with native Three.js geometry. The 4.5 implementation scope has 27 detailed places: four from phase one, six from phase two, eight from phase three and nine from phase four. Charon's dock shares the Acheron environment, bringing the research catalogue to 28 entries without adding a main environment. There are 27 independent camera anchors. Preserve all nineteen earlier centers and the original 1–9 shortcuts; phase four replaces the Night placeholder at its existing center and adds eight outer anchors. The horizontal navigation bounds are 845 by 605 scene units. There are 66 regional views: 15 retained from phase two, 24 from phase three and 27 from phase four. The six existing myth tableaux and their eighteen views remain a separate set, reusing their existing actors and animation. Oceanus now has an independent environment; keep it distinct from the water around the Islands of the Blessed. Completion refers to this defined implementation scope, not all ancient underworld traditions. Runtime QA and deployment results belong in `docs/VERIFICATION.md`; these counts are not evidence that a fresh QA run or deployment has passed.

The world should feel immense and inhabited. Preserve the distinction between human-scale souls, monumental architecture, regional geography and distant terrain; enlarging every object by the same factor does not satisfy the scale direction. Keep space for researched future districts and use traversable camera distances, visible approaches, terraced relief and long processions to express extent. Full-world framing and regional close views serve different tasks.

Population counts describe actual deterministic visual placements in this scene. They are design choices, not historical estimates, unique story characters or independent AI simulations. Keep population rendering batched, animation bounded and the WebGL/SVG differences documented. Do not replace human silhouettes entirely with decorative particles or claim a performance level without measurement.

`REGION_GROUPS` controls camera navigation only. `REGION_PHASES` controls implementation status separately. A shared camera anchor never proves ancient adjacency. Keep implementation status accurate when adding future regions; a catalogue entry alone does not make an environment complete. Phase four deliberately juxtaposes Hesiodic, Homeric, philosophical, initiatory and Roman witnesses. Preserve the visible tradition labels and passage-specific distinctions documented in `docs/research/memory-and-boundaries.fa.md`. In particular, Odyssey 24's Gates of the Sun are distinct from Odyssey 19's horn and ivory gates; gold-tablet directions vary; Plato's naming at Republic 621a must not become an absolute claim about every passage; Avernus and the Mourning Fields remain Roman settings.

Preserve named regional views, previous/next destinations and the collapsible optional chapter itinerary, including the nine-stop Memory and Boundaries route. Each chapter has its own validated local place/view bookmark; this is camera continuity, not a visit, reading claim or chosen link. Blocked storage must leave exploration usable with an in-memory bookmark. Exiting the Sisyphus, Tantalus and Ixion stories returns to `sisyphus-slope`, `tantalus-pool` and `punishments` respectively.

Long camera journeys rise above the inhabited landscape before approaching the destination; travel into or out of the pit has a vertical approach. These are authored paths, not a general collision simulation. Keep atlas island shorelines and native landforms on the same `ISLAND_LANDFORMS` data. The continuous Tartarus stair meets the prison court at -62.8; this is distinct from the 72-unit depth to the pit floor.

The product remains useful as a link hub: all destinations and research remain accessible immediately. No payment, coin collection, moral scoring or arbitrary gameplay gate should be introduced to access links. Memory-water scenes never erase bookmarks or collections; the gold tablet requires no password, Acherousia imposes no wait, and the golden bough creates no entry requirement. Place visits, chosen external links and saved destinations are separate events.

Preserve RTL/LTR, mobile operation, keyboard navigation, pause/reduced-motion preferences, hidden-tab pausing and a readable scene-error fallback. SVG fallback must animate meaningfully on browsers without WebGL 2. Keep first-arrival motion and drawing costs bounded.

## Data and generated artifacts

`src/mythology/knowledge.json` is the runtime/sourcebook data. `docs/research/` preserves the full research narrative. Update both when an interpretation changes. Run `npm run codex` to regenerate `public/codex/`; do not hand-edit generated codex outputs. Run meaningful data/state tests and build checks before release.

Do not modify the original Village v2 ZIP. See `docs/PROVENANCE.md` for its hash and source branch. Do not alter original brand assets. Do not introduce analytics or credentials into this static site.

## Verification and publication

Use the project runtime and the approved managed preview when available. Run `npm test` and `npm run build`; inspect the new and affected environments, all 27 phase-four regional views and their mobile framing, and regress the retained phase-two/three environments and six myth tableaux. Check the 27 detailed places and 27 atlas destinations, keeping the original 1–9 keyboard mapping. Verify each phase-four environment's independent identity, tradition labels, source access and optional chapter route; also preserve the Titan prison, Phlegethon, punishment story exits, offshore islands and existing collection/journey behavior. Preserve the 4,800 environmental population placements and twelve existing close river shades; new residents and named figures are separate counts. The shared knowledge catalogue contains 28 regions, 39 characters/groups, ten stories and 54 source records across 50 URLs. Record observed QA outcomes without inferring a successful runtime check from data counts or build completion.

Review chapter previous/next and direct itinerary travel, per-chapter view restoration after reload, blocked-storage behavior, the three punishment story exits, and long-distance/vertical camera travel when those features change. Keep bookmark events separate from the existing visit, destination and collection state.

Publish the independent repo, then update the exact `realm` gitlink in the portfolio for a release. Preserve concurrent work and use expected-head/lease-aware ref updates. The portfolio's existing build and validation requirements still apply. Verify the live URL and archive after deployment; distinguish a successful commit from a successful deployment.

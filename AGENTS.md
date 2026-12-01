# HadesRealm project instructions

## Purpose and ownership

This is the canonical independent source repository for HadesRealm. The public game/link atlas remains at https://ialirezaaa.github.io/HadesRealm/. The portfolio repository publishes a reviewed Git submodule commit from here. User authorization and current task instructions take precedence over this file.

## Current candidate scope (4.9)

The combined candidate has 42 places and 111 regional views, 14 staged myths with 42 camera views and 60 bilingual moments, 41 character/group records, ten fully translated story accounts, 29 contextual story/place links, five passages and nine research guides. Ten researched story entries and fourteen performances are different counts. `src/story-atlas.js` owns the contextual links; `knowledge.json` owns the complete accounts and interpretation text. Do not duplicate abbreviated English accounts in navigation data. The original six performances, 36 moments and 18 camera views remain preserved.

`ST-01`–`ST-08`, `NAV-01`, `BK-01`, `CAM-01` and `GEO-01`–`GEO-03` are implemented pending final combined QA. Retain the active geometry/framing corrections and verify the final source before closing them. `BK-02`/`BK-03`, `GEO-04`, ongoing quality review and release verification remain open. The complete region/character codex is not bilingual yet; geometry budgets do not prove FPS or device performance, and a local build does not prove deployment. Audio/Gemini work is paused for this map upgrade.

## Read before changing the world

Read `docs/WORLD-BIBLE.fa.md`, `docs/WORLD-SCALE.fa.md`, `docs/ROADMAP.fa.md`, `docs/RESEARCH-METHOD.fa.md` and the relevant entries in `src/mythology/knowledge.json`. Use the detailed `docs/research/` guides for provenance and variant traditions.

Never present the navigable world as a single canonical ancient map. Keep Greek, philosophical, initiatory and Roman accounts distinct. Add passage-level primary or museum references for new mythological claims. Mark the project's visual and gameplay interpretations explicitly. Do not replace source records with uncited summaries.

## Product and design

Use the original Hades mark, Mikhak, and the established vermilion/charcoal/bone palette. Build the world with native Three.js geometry. The 4.9 implementation scope has 42 detailed places: four from phase one, six from phase two, eight from phase three, nine from phase four and all fifteen entries in the remaining-location programme. Charon’s harbour reuses the existing charon-dock catalogue ID and now has its own anchor; the original Acheron ferry stays unchanged. There are 42 catalogue entries and 42 independent anchors. Preserve all 42 centers and the original 1–9 shortcuts. Navigation bounds are 1060 by 870 scene units. There are 111 regional views (66 earlier plus 45 from phase five); fourteen myth tableaux and their forty-two views remain a separate set, preserving the original six tableaux and eighteen views. Keep the shared phase-five footprint data as the authority for stage floors, terrain aprons, roads and atlas outlines. Completion describes this defined implementation scope, not all ancient traditions. Runtime QA and deployment results belong in docs/VERIFICATION.md.

The world should feel immense and inhabited. Preserve the distinction between human-scale souls, monumental architecture, regional geography and distant terrain; enlarging every object by the same factor does not satisfy the scale direction. Keep space for researched future districts and use traversable camera distances, visible approaches, terraced relief and long processions to express extent. Keep the outer cavern walls, vault and terrace silhouettes outside the current world envelope; verify new camera sightlines against retained architecture as well as their isolated regional modules. Full-world framing and regional close views serve different tasks.

Population counts describe actual deterministic visual placements in this scene. They are design choices, not historical estimates, unique story characters or independent AI simulations. Keep population rendering batched, animation bounded and the WebGL/SVG differences documented. Do not replace human silhouettes entirely with decorative particles or claim a performance level without measurement.

`REGION_GROUPS` controls camera navigation only. `REGION_PHASES` controls implementation status separately. A shared camera anchor never proves ancient adjacency. Keep implementation status accurate when adding future regions; a catalogue entry alone does not make an environment complete. Phase four deliberately juxtaposes Hesiodic, Homeric, philosophical, initiatory and Roman witnesses. Preserve the visible tradition labels and passage-specific distinctions documented in `docs/research/memory-and-boundaries.fa.md`. In particular, Odyssey 24's Gates of the Sun are distinct from Odyssey 19's horn and ivory gates; gold-tablet directions vary; Plato's naming at Republic 621a must not become an absolute claim about every passage; Avernus and the Mourning Fields remain Roman settings.

Preserve named regional views, previous/next destinations and the collapsible optional chapter itinerary, including the nine-stop Memory and Boundaries route and fifteen-stop Places and Paths of Return route. Each chapter has its own validated local place/view bookmark; this is camera continuity, not a visit, reading claim or chosen link. Blocked storage must leave exploration usable with an in-memory bookmark. Exiting the Sisyphus, Tantalus and Ixion stories returns to `sisyphus-slope`, `tantalus-pool` and `punishments` respectively.

Long camera journeys rise above the inhabited landscape before approaching the destination; travel into or out of the pit has a vertical approach. These are authored paths, not a general collision simulation. Keep atlas island shorelines and native landforms on the same `ISLAND_LANDFORMS` data. The continuous Tartarus stair meets the prison court at -62.8; this is distinct from the 72-unit depth to the pit floor.

The expanded atlas opens from the compact map, its always-visible button or G. Its pan, zoom, filters, route lines and place previews are independent of the world camera, bookmarks and visits. Explicit Travel changes the camera bookmark; explicit Story & sources records the source-card visit. Keep those actions distinct, retain native modal focus containment and return focus only on dismissal. Map keyboard input must not reach world shortcuts. Both map sizes share terrain and water outlines. Overlapping markers must offer every nearby place without moving authoritative coordinates; preserve 44px controls and usable short-screen scrolling. Category names are authored navigation groups, and chapter lines indicate visiting order rather than ground roads. Approach clearance must be checked across each road's full width against the actual regional floors, including SVG painter ordering.

The product remains useful as a link hub: all destinations and research remain accessible immediately. No payment, coin collection, moral scoring or arbitrary gameplay gate should be introduced to access links. Memory-water scenes never erase bookmarks or collections; the gold tablet requires no password, Acherousia imposes no wait, and the golden bough creates no entry requirement. Place visits, chosen external links and saved destinations are separate events.

Preserve RTL/LTR, mobile operation, keyboard navigation, pause/reduced-motion preferences, hidden-tab pausing and a readable scene-error fallback. SVG fallback must animate meaningfully on browsers without WebGL 2. Keep first-arrival motion and drawing costs bounded.

## Data and generated artifacts

`src/mythology/knowledge.json` is the runtime/sourcebook data. `docs/research/` preserves the full research narrative. Update both when an interpretation changes. Run `npm run codex` to regenerate `public/codex/`; do not hand-edit generated codex outputs. Run meaningful data/state tests and build checks before release.

Do not modify the original Village v2 ZIP. See `docs/PROVENANCE.md` for its hash and source branch. Do not alter original brand assets. Do not introduce analytics or credentials into this static site.

## Verification and publication

Use the project runtime and the approved managed preview when available. Run `npm test` and `npm run build`; inspect the new and affected environments, all 45 new and 27 phase-four regional views and their mobile framing, and regress the retained phase-two/three environments and all fourteen myth tableaux. Check the 42 detailed places and 42 atlas destinations, keeping the original 1–9 keyboard mapping. Verify each phase-four environment's independent identity, tradition labels, source access and optional chapter route; also preserve the Titan prison, Phlegethon, punishment story exits, offshore islands and existing collection/journey behavior. Preserve the 4,800 environmental population placements and twelve existing close river shades; new residents and named figures are separate counts. The shared knowledge catalogue contains 42 regions, 41 characters/groups, ten stories and 56 source records across 52 URLs. Record observed QA outcomes without inferring a successful runtime check from data counts or build completion.

The browser smoke includes `tests/upgrade-browser-integration.mjs`. In both WebGL and SVG, verify all ten complete English accounts and design notes, sourcebook parity, scene entry and correct exit. Verify locked rotation through left drag, right drag and Ctrl+drag while pan/zoom stay usable, then Orbit and locking again after damping. Keep these assertions on real UI and emitted minimap state without introducing production debug hooks. The narrative gate covers all sixty moments independently of the forty-two camera views. Record observed results in `docs/VERIFICATION.md`; do not infer a pass from the presence of a test.

Review chapter previous/next and direct itinerary travel, per-chapter view restoration after reload, blocked-storage behavior, the three punishment story exits, and long-distance/vertical camera travel when those features change. Keep bookmark events separate from the existing visit, destination and collection state.

Publish the independent repo, then update the exact `realm` gitlink in the portfolio for a release. Preserve concurrent work and use expected-head/lease-aware ref updates. The portfolio's existing build and validation requirements still apply. Verify the live URL and archive after deployment; distinguish a successful commit from a successful deployment.


## Levels, passages and narrative moments (4.8 retained in 4.9)

`src/world-passages.js` is the sole coordinate source for the two surface precincts, eight ports and five authored connections. Retain the 42 place IDs and centres. Taenarum is shared by the Psyche and Orpheus interpretations; never invent independent historical entrances for them. Preserve route-specific `notes` and `sourcePassages` in the reading UI. The upper Y=72 is a local design datum, not a universal ancient geography.

Passage sections hide **all** legacy geometry roots, including the boat and river shades that are direct scene children. Surface, section and interior modes share actual floor coordinates; the four cave interiors have a hollow covered shell, while Tartarus uses the retained 130 treads and remains open. Never label an overhead map flight as tunnel travel. Reverse preserves physical position. Progress advances only from the scene clock after explicit play, and holds on motion pause, atlas opening or hidden tabs. Preview/filter changes never write place visits, bookmarks or link choices.

Camera shots and narrative beats are independent. `myth-narrative.js` owns 60 bilingual beats, including the original 36 and three for each of the eight added stories; replay or beat seeking affects only the chosen myth. Refit changed player sizes without resetting narrative time. Native actor contacts, cause before consequence, and a readable held pose matter more than looping motion. Keep the original six stories and 18 cameras intact alongside the added eight stories and 24 cameras.

For maintenance, read `docs/MAINTENANCE.fa.md` and the latest `docs/VERIFICATION.md`. Reproduce a concrete issue, make a bounded correction, run the affected regression plus required tests/build/browser gates, then publish the exact tested source through the existing `realm` pin and verify the generated Pages result. Do not create empty fixes or report an unrun check as passed.

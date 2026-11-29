# Version 4.3 verification

Local review: 29 November 2026. This release completes the defined second phase with five detailed environments and an optional chapter connecting them to the existing palace. Release status describes the roadmap scope, not completion of every researched region.

## Source, research and preserved content

- `npm test`: all 54 tests passed. The suite covers source references, original destination identity, game state and migration, population, myth scenes, regional views, new landscape/water geometry, shared-clock motion and resource disposal.
- `npm run build` passed and regenerated the public codex. The catalogue contains 28 regions, 36 character/group records, 10 stories, 50 source records and 46 distinct source URLs. Four research papers include the new Persian guide to shades, the grove and waters.
- There are 13 independent camera places: the original nine in their original order, plus the Persephone grove, Styx, Cocytus and unburied shore. Ten places have detailed environments; Charon's dock shares Acheron. Phase 1 and phase 2 are ready in this release scope, phase 3 is partial, and phase 4 remains planned.
- The five new environments provide 15 regional views, separate from the six existing myth tableaux and their 18 selectable views. Full Tartarus, Elysium and the house of Night retain their coming-soon status.
- All 35 original destination IDs and URLs remain unchanged. The original 1–9 regional keyboard mapping is retained. The chapter does not gate destinations, sources, journeys or saved collections.
- The 4,800 deterministic environmental figures and 12 detailed river shades remain intact. Named figures and close shades in the new modules are additional authored figures, separate from that environmental count.
- The original Village v2 ZIP, Hades mark and Mikhak font retain the hashes in `PROVENANCE.md`.

## Geometry and motion

The new landscape module has 17,498 triangles, 20 static batches and eight motion roots. The water/shore module has 7,048 triangles, including 4,696 static triangles, with 20 static meshes and five motion roots. These are geometry counts, not a GPU-performance claim.

Both modules use the existing scene clock and dispose their own resources. They introduce no independent animation loop or timers. Pause, reduced-motion preferences and hidden-page pausing retain the existing lifecycle. Browser review confirmed that moving SVG path data changes during playback and remains exactly unchanged while paused.

The memorial road retains all 24 stelae, moved east to open the grove's water/tree sightlines. Five western necropolis façades that occupied the grove/Cocytus corridor were removed; four western and nine eastern façades remain. Geometry raycasts checked eight grove, nine Cocytus and twelve shore subject sightlines against the relevant architecture, landscape and population. All 330 arrival-shore figures remain; 213 centre points are inside the authored shore overview's direct 16:9 frustum.

WebGL retains two instanced environmental crowd meshes. SVG retains all 4,800 environmental placements, with 48 animated silhouettes and 4,752 static placements. These are authored visual placements, not independent autonomous characters.

## Browser review

The available review browser has no WebGL 2 support and displays the scene through the SVG fallback. Native Three.js geometry, lifecycle and both renderer branches are exercised by Node tests. GPU frame rate, memory usage and native WebGL appearance have **not** been measured in this browser.

- Reviewed Asphodel, the independent Homeric grove, Styx, Cocytus and unburied shore on desktop and at 390 × 844. Each offers an overview, character/environment view and detail view, with captions and sources.
- Reviewed the retained threshold, Acheron crossing, Cerberus gate, judgement court and palace on desktop and portrait layouts.
- Reviewed the six existing myth tableaux on desktop and portrait layouts. The new grove initially obscured Orpheus's portrait approach; its camera now approaches from the open meadow. The desktop camera and other myth scenes retain their existing composition.
- Cocytus's portrait approach now looks above the grove, keeping the ravine and shades visible. Hermes's portrait fit uses tighter subject bounds. Relocated legacy stelae no longer cover the grove's willow/water view.
- At 320 × 568 and 390 × 844 there is no horizontal document overflow. The compact atlas title clears the camera controls. On short screens the guide stays below the reserved subject area, its long caption is hidden, and view/source/continue controls retain at least 44px height. Full text remains accessible through sources.
- The atlas collapses after mobile travel and chapter entry. The optional sequence runs from Asphodel through the grove, Cocytus, Styx and unburied shore to the palace, where the guide closes. Direct travel remains available.
- Persian and English labels, layout and selected regional view were checked. Language changes preserve the view and caption. Home selects the first view; regional keyboard controls retain focus without panning the scene.
- The shore source card explains Elpenor and distinguishes the Greek burial episode from the Roman waiting tradition. Its oar memorial is explicitly an authored reminder of a burial on Circe's island, not a claim that the original monument stood in Hades.
- Existing saved destinations and opened-place progress persisted. Camera travel remains distinct from opening a lore card; that event does not pretend to measure learning.
- No active scene-error fallback remained after integration. A temporary missing-region development error was corrected before the final build and review.

Actual review captures: [Styx desktop](media/realm-4.3-styx-desktop.jpg) and [Iris mobile](media/realm-4.3-iris-mobile.jpg). These show the SVG path in the available browser, not simulated WebGL screenshots.

## Publisher checks and release procedure

The prepared publisher passed its full local gates: build, lint, route generation, garden verification, discovery verification, 19 blog/publishing tests, site validation, 466 Hades asset/link checks, four existing brand renderers and 54 library file checks. Lint reports four pre-existing warnings. Incidental changes from renderer checks to unrelated tracked brand files were restored to their original bytes.

After the final camera correction, source tests and build passed again. Both Realm publication directories and the publisher's built Realm contain the same 25 files as the source build and match byte-for-byte. The final publisher build, postbuild, site validation and all 466 Hades checks passed. A before/after comparison confirmed 2,519 unrelated tracked publisher files unchanged, including 1,782 brand files. The temporary responsive review harness is excluded from source and all release outputs.

Publication uses the independent source commit first, followed by an exact `realm` submodule pin and both mirrored build directories in the portfolio. Expected-head ref updates protect concurrent work. Source CI, publisher CI, public release files and the original archive are verified separately after publication; a successful local build or commit alone is not evidence of a complete public deployment.

See [WORLD-SCALE.fa.md](WORLD-SCALE.fa.md) for the Persian design/rendering record, [ROADMAP.fa.md](ROADMAP.fa.md) for remaining work, and [PROVENANCE.md](PROVENANCE.md) for archive and brand hashes.

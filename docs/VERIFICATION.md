# Version 4.4 verification

Local review: 30 November 2026 (Asia/Tehran). This release completes the defined third-phase scope and extends its spatial and chapter navigation. It does not claim that every researched region or story is already staged. The prior 4.3 record is retained below.

## Source, research and preserved content

- `npm test`: all 87 tests passed. Coverage includes source references, destination identity, game state, migration, population, myth scenes, regional views, native/fallback geometry, camera framing, picking, chapter bookmarks, authored flights, shared-clock motion and disposal.
- `npm run build` passed and regenerated the codex: 28 regions, 36 character/group records, ten stories and 51 source records across 47 URLs, plus five research papers.
- Eighteen main places have detailed environments. Charon's dock shares Acheron and is not another detailed main place. Nineteen independent camera anchors retain the original thirteen and the original 1–9 shortcuts.
- The eight phase-three environments are Tartarus, the Titan prison, Phlegethon, the punishment promenade, Sisyphus's slope, Tantalus's pool, Elysium and the Islands of the Blessed. Their 24 regional views join the 15 earlier regional views, for 39 total.
- Six myth tableaux and eighteen myth shots remain a separate set. The ten research stories are not described as ten staged scenes. Phase four's nine researched locations remain planned.
- All 35 original destination IDs and URLs are unchanged. Sources, journeys, links and collections remain accessible without completing a chapter.
- All 4,800 deterministic environmental figures and twelve close river shades remain. Named divine figures and additional blessed residents are separate authored figures.
- The original Village v2 ZIP, Hades mark and Mikhak font retain the hashes in `PROVENANCE.md`.

## Space, geometry and cameras

World bounds span 585 by 393 units, with a vertical range from -70 to 112. These are project coordinates, not historical measurements. Tartarus descends 72 units from the main ground to the pit floor; the prison court is at -62.8. The 130 stair treads now form a continuous descent to that court. Regression checks cover both sides of adjacent treads and the final court join.

The islands are three separate landforms with real water between them. Native island tops and atlas outlines share `ISLAND_LANDFORMS`; geometry checks sample all 48 coastline edges. Their depiction does not complete the independently researched Oceanus entry.

Long journeys rise above the inhabited landscape, cross, and approach the destination. Entering or leaving the pit uses a vertical approach; nearby compositions retain shorter direct moves. These are authored camera paths, not general collision simulation. Tests cover every phase-three transition, finite sampling, exact arrival, immutable inputs and the prison-to-surface path. Flight timing resets after hidden-page pauses. Pause and reduced-motion preferences retain immediate camera changes.

The close Titan composition exposed an SVG painter-order problem: a distant mainland side face obscured the captives despite clear physical rays. The desktop camera is now `[139, -28, 24]`, looking at `[139, -51, -17]`. Portrait fitting uses upper-body bounds and offset `[0, 1.1, 1]`, keeping heads and torsos above the guide and clear of the gate cap. Regression tests include actual gate and distant terrain geometry in Three.js `Projector`, alongside physical raycasts, at 1363 × 936, 16:9, 390 × 844 and 320 × 568. Other prison views are unchanged.

New modules use the existing clock and disposal lifecycle without independent animation loops. Automated geometry and lifecycle checks exercise both WebGL and SVG branches; they do not measure GPU performance.

## Browser review

The available browser has no WebGL 2 support and uses SVG fallback. Native WebGL appearance, GPU frame rate and GPU memory have **not** been measured here.

- Reviewed all 24 phase-three compositions on desktop and at 390 × 844, including the corrected Titan close view. The pit, prison, fiery river, punishment sites, Elysium and offshore islands remain visually distinct.
- Regressed all ten retained environments on desktop and portrait layouts: threshold, Acheron, Cerberus gate, judgement, Asphodel, palace, Persephone's grove, Styx, Cocytus and unburied shore.
- Reviewed the six existing myth tableaux in both layouts. Verified Sisyphus, Tantalus and Ixion exit to the slope, pool and punishment promenade respectively.
- Checked named views, previous-place travel, direct itinerary selection and living-myth entry. At 320 × 568 the itinerary remains operable by scrolling, captions yield space, and document width and scroll width are both 320px.
- The guide occupies the lower portrait area and scrolls internally. Different-place travel resets its scroll to the heading; same-place view and language changes preserve scroll position.
- Switched the third Sisyphus view to English, reloaded, and resumed the chapter. It restored **Almost there**, the exact third view. The opened-place count stayed 4/19 through camera navigation; opening a source card subsequently advanced the visit count as expected.
- Chapters have separate bookmarks. Tests cover invalid IDs, corrupt JSON, cross-tab changes, quota/read failures and memory-only operation. Language redraws do not overwrite another tab's newer bookmark.
- Source cards retain passage locators and variant explanations. Existing saved items persisted and the collection panel opened. Automated tests additionally cover state and journey semantics.
- With motion enabled, the prison-to-Phlegethon journey reached the intended view and cleared its busy state. SVG path data changed during playback and stayed exactly unchanged across observations after pause.
- No active scene error or non-extension browser console error remained in final review. Immediate screenshots can precede composition after SVG DOM updates; final framing checks used rendered follow-up observations.

Reduced-motion handling and hidden-page timing were reviewed in lifecycle code and tests. This is not a separate operating-system preference or real-device performance certification.

## Publisher checks

The prepared publisher passed production build, lint, postbuild/routes, garden verification (115 Persian pages and 5,593 resource/anchor references), discovery, all 19 blog/publishing tests, site/podcast/bilingual metadata/sitemap validation, all 466 Hades checks, four brand renderers and 54 library source/pixel-file checks.

Lint reported eight existing warnings in unrelated blog, podcast and brand files. Eight incidental renderer outputs were restored from original Git blobs. The initial full preflight preserved 2,604 unrelated tracked files. Two later upstream branding commits were then incorporated, including the bilingual exhibition table tent; all 2,606 unrelated tracked files remain byte-identical to that updated base. Build, postbuild, site validation and all 466 Hades checks passed again after the fast-forward.

Both Realm publication mirrors and the publisher's built Realm contain the same 25 files as the source production build, matching byte-for-byte. The temporary responsive review harness is excluded from source control and release output. Publisher changes are limited to Realm mirrors, its source gitlink and the existing README description.

## Publication evidence boundary

The release sequence publishes the independent source first, then pins its exact commit in the portfolio. Normal non-force ref updates protect concurrent work. Source CI, portfolio deployment and live files are separate checks: the local results above do not themselves assert public deployment. Verify the exact release workflows, live entry point and hashed JavaScript, public codex and immutable archive after publication.

At the end of this local preparation, automatic approval review rejected the source push because the current request did not explicitly authorize this public main-branch release. Source and publisher changes are committed locally; publication awaits explicit user authorization. No alternate remote-write path was attempted. No successful source CI, portfolio deployment or live version 4.4 is claimed in this record.

See [ROADMAP.fa.md](ROADMAP.fa.md), [WORLD-SCALE.fa.md](WORLD-SCALE.fa.md) and [PROVENANCE.md](PROVENANCE.md) for scope, spatial design, ownership and archive hashes.

---

# Version 4.3 verification (previous release)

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

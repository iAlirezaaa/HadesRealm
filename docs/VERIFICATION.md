# Version 4.1 verification

Local review: 28 November 2026. The release expands the world and its population while retaining the version 4 mythology, phased scope and link atlas.

## Source and population

- `npm test`: all 35 tests passed, including six population checks and the existing mythology, gameplay, migration, storage and sharing checks.
- Actual population layout: 4,800 human silhouettes; 3,170 waiting in four districts and 1,630 assigned to six procession routes. The 12 detailed river shades remain a separate group.
- Population tests check deterministic counts, world bounds, river/Tartarus avoidance, continuous route motion, fallback distribution, invalid inputs, actual mesh counts, frozen time and cleanup.
- WebGL uses two instanced crowd meshes. The SVG fallback represents all 4,800 placements, with 48 animated silhouettes across the same six routes and the remaining 4,752 in static spatial batches.
- Navigation bounds are 490 × 363 model units; ordinary soul reference height is 1.7. Tartarus extends 72 units below the mainland surface. These are design units, not historical dimensions.
- All 28 regions, 35 character/group records, 10 stories, 48 source entries and 44 distinct source URLs remain intact. Only the four phase-one environments are detailed; the five future main regions retain their coming-soon status.
- All 35 original destination IDs/URLs remain unchanged. No link is gated by camera movement or progress.
- `npm run build` passed and regenerated the codex from the unchanged research data. The original village ZIP, Hades mark and Mikhak font match `PROVENANCE.md`.

## Browser review

The available review browser has no WebGL 2 support and displays the native scene through its SVG fallback. GPU frame rate and WebGL performance have not been measured in that browser; the native instancing counts and transforms are covered by the population tests.

- The initial arrival vista looks across the monumental gate, court and crowds toward the distant acropolis. It intentionally extends beyond the viewport; Reset/World opens a separate complete-world view.
- Entrance, river crossing, Cerberus gate and judgement court retain distinct close views. Human silhouettes provide the scale reference for the enlarged architecture and long processions.
- The complete-world tablet view displays all nine region markers. The atlas selector also reaches all nine, including planned areas, from any view.
- 360px and 390px phone views and a 768px tablet view have no horizontal document overflow. Portrait region travel lands closer to the monument. The atlas collapses after phone travel and restores keyboard focus to its toggle.
- Landmark labels are measured against the actual overlays and viewport edges, so names are hidden as a whole when covered rather than partly clipped. The atlas remains available for those regions.
- The icon-only mobile story control has an explicit localized accessible name.
- Language switching preserves the chosen camera view. Existing saved destinations and opened-place progress survive the update.
- Free translational travel clears stale region focus; zoom and orbit retain it. The navigator distinguishes arrival, overview, regional and free views.
- Pause freezes the moving SVG path data; resume restores motion. The crowd uses the scene clock, without a separate animation loop.
- The river retains its ferry, human ferryman and wandering shades. Tartarus has a real cutout and underground geometry, with its opening fully inside the mainland; the fallback uses deliberate depth ordering for its underground walls, fissures and floor.
- Detailed lore, planned-region notices, journey choices, destination search and saved collections remain reachable through the persistent dock.

## Lifecycle and motion

Population resources are disposed with the scene. ResizeObserver-based label layout is disconnected and its pending frame cancelled on page teardown. Hidden-page pause and reduced-motion behavior remain on the shared scene clock; no thousands-of-timers crowd simulation is introduced.

## Publication

The final mirrored build passed all eight local portfolio gates: build, lint, route generation, garden verification, discovery verification, 19 blog/publishing tests, site validation and 466 Hades asset/link checks. The lint command reports four pre-existing warnings. The generated `site/dist/HadesRealm/` matches all 25 files from the independent source build by SHA-256. No unrelated tracked files changed during these gates.

The independent source commit is published first, followed by an exact `realm` submodule pin in the portfolio repository. The final `dist/` output is mirrored into the two existing publication locations. Deployment completion and the public realm/archive bytes are verified separately after the publisher ref is updated; a successful source commit alone is not a deployment result.

See [WORLD-SCALE.fa.md](WORLD-SCALE.fa.md) for the complete Persian design and rendering record, and [PROVENANCE.md](PROVENANCE.md) for immutable archive and brand hashes.

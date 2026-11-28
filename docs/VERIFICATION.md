# Version 4 verification

Verified 28 November 2026 before publication.

## Source and data

- `npm test`: 29 tests passed, including 11 mythology/migration checks.
- All 28 regions, 35 character/group records, 10 stories and 48 source entries resolve; 44 distinct source URLs.
- Every region has an explicit phase and a valid map anchor. Only four main environments plus the shared Charon dock are marked detailed.
- All 35 original destination IDs/URLs survive unchanged and open from a fresh state.
- `npm run build`: successful; codex generated from the same knowledge data used by the app.
- Original village ZIP, Hades mark and Mikhak font match the hashes in `PROVENANCE.md`.

## Browser review

The available browser renders the native Three.js geometry through the SVG fallback because WebGL 2 is unavailable in that browser. GPU/WebGL performance is therefore not claimed as measured.

- Desktop overview: all nine map labels visible; four detailed environments and five coming-soon areas distinguishable.
- Cerberus close view: three heads, shared body and serpent tail visible; source entry and return to overview work.
- Acheron close view: ferry, human ferryman, docks and shades visible; animation paths change across frames.
- Pause: moving SVG path data stays stable after pausing; resume control remains available.
- Court: the three real journey choices open their existing three-destination paths.
- 390px and 360px mobile: nine reachable markers, no marker overlaps or horizontal document overflow; focus survives closing the bottom sheet.
- 768px tablet: full-width map, nine markers without overlaps. Intermediate-width markers use compact icons to avoid collisions.
- Persian/English interface switching, existing saved items and destination search remain functional.
- Future-region cards disclose the phase and shared camera proxy, and show research/source links immediately.
- Codex: readable desktop/mobile layout, Persian search, direct Markdown/JSON downloads and no-JavaScript text. The local preview serves directory indexes consistently with the final static host.

## Scene lifecycle checks

The scene implementation was also checked for nine visible overview projections, focused-view preservation during resize, changing vector animation, zero queued animation frames while paused and removal of generated SVG layers/listeners at teardown. Geometry inventory is approximately 9,970 triangles, including 1,890 moving triangles; per-frame rendered faces vary with visibility.

## Portfolio integration

The portfolio source build, lint, route generation, Persian garden/discovery validation, 19 blog/publishing tests, site validation and 466 Hades asset/link checks passed. Four existing portfolio lint warnings remain unrelated to the realm changes. The public release is additionally verified against the final built artifacts after the submodule pin is published.

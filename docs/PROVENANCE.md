# Provenance, archive and publication

## Canonical source

This independent repository, `iAlirezaaa/HadesRealm`, owns the realm source, research, structured mythology data and future design decisions. The initial project source was imported from `realm/` in `iAlirezaaa/ialirezaaa.github.io` at portfolio commit `676ce2649fc8d5f8cf7f0dbde31bdba4288f517e`. Earlier realm work remains available in that repository's history, including the v3.1 scene commit `5f640e9f894522bd7c530d93427a749f7fc87b48`.

The v4 entry point is `src/underworld-scene.js`. Earlier `scene.js`, `greek-architecture.js` and `styx-river.js` remain as prior implementation material, but are not imported by the v4 application. `vector-motion.js` is shared by the current scene.

## Original village archive

The immutable original backup is `public/archive/HadesRealm-Village-v2-backup.zip`.

- Original source snapshot: `ff5790cd6637cd6b12ecbb955a6bf53a254021a1`
- Frozen branch in the **portfolio repository**: `archive/hadesrealm-village-v2-2026-11-28`
- ZIP bytes: `397745`
- ZIP SHA-256: `dafee541cec07b30029c7a85af74452c3935135e390f4a0f812d82578f0b2dd6`
- [Play the archive](https://ialirezaaa.github.io/HadesRealm/archive/village-v2/)
- [Download the backup](https://ialirezaaa.github.io/HadesRealm/archive/HadesRealm-Village-v2-backup.zip)

The playable public archive includes deployment metadata adjustments documented by its existing `SNAPSHOT.json`. Do not silently regenerate or overwrite the original ZIP.

Original Hades mark SHA-256: `8d3d0e1ac89660f8a1ed7e135d878dc6f223590f91dd7f9a7ad8dba47f00f164`.

Mikhak WOFF2 SHA-256: `18e507e1ae85db40fac1ae651655ebdf5b7ec990835328bdede753ce6654007a`.

## Hosting without moving the public URL

The portfolio repository publishes `/HadesRealm/`. Its `realm` directory is a Git submodule pinned to a reviewed commit in this repository. Both portfolio publishing workflows check out submodules before `npm ci`, tests and build. Their path filters include the gitlink `realm` and `.gitmodules`.

The root `HadesRealm/` and `site/public/HadesRealm/` folders in the portfolio are generated output. They are not alternative source repositories. The static branch-root publisher's stale-build guard includes the submodule pointer, preventing its generated commit from being rebased over a changed realm pin. The separate `portfolio.yml` workflow retains its existing serialized deployment queue; each release must still be verified on the live URL.

## Version 4.4 scope

Phase three adds eight detailed environments and 24 regional views while retaining the earlier scenes and their source records. Chapter itineraries and local place/view bookmarks support optional navigation; bookmark data does not count as reading, a place visit or an external-link choice. The three punishment stories return to their corresponding local environments. Long-distance camera paths, the connected Tartarus stair and shared atlas/island shorelines preserve spatial continuity across the expanded world. These are project design changes, not additions to the ancient-source catalogue.

The catalogue remains 28 regions, 36 characters/groups, ten stories and 51 source records across 47 URLs. Phase four remains planned. This scope records implementation; runtime review and publication evidence belong in `VERIFICATION.md`.

## Release sequence

1. Make and review source/research changes here.
2. Run `npm ci`, `npm test` and `npm run build`; review the desktop/mobile experience, including SVG fallback and reduced motion.
3. Publish this repository's commit. Its CI validates and uploads the static build artifact.
4. In the portfolio checkout, fetch that commit inside the `realm` submodule and pin the gitlink to the exact reviewed SHA.
5. Run the portfolio's required build, content/link validation and publishing checks. Commit the pointer (and generated mirrors when required by the existing publisher).
6. Wait for the exact portfolio commit's publication and verify the live realm, codex, downloadable data and original archive.

Updating this repository's main branch alone does not deploy the public URL. A release requires the portfolio pointer update. Do not replace the pin with an unreviewed floating branch checkout.

## Research provenance

Research is recorded as original Persian synthesis with passage-level citations. The data distinguishes ancient accounts from environment and interaction design. Modern translation text and museum images are not copied wholesale. The code uses native geometric models; museum objects inform descriptions and silhouettes through cited research. The full bibliography is in the research documents and `knowledge.json`.

Existing Three.js and Mikhak notices are retained in `public/`. The Hades mark and project identity remain the owner's assets; this repository does not invent an additional license grant for them.

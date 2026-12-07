# v0.5 Biodiversity verification
- Approved v0.3 unchanged. Three original frame builders retained; new registry uses stable IDs and migration of numeric family and three-entry ancestry arrays. Existing explicit-frame seeds retain their original random-number sequence.
- 12 body plans, 7 numerical cores, 15 morphology traits. Wing, tentacle, branch, cluster, mineral are general inherited organs; no pair-specific recipes. Nine new frames are prototype art, not approved production assets.
- Actual Chromium CPU raster: 12 pure specimens and 12 hybrids rendered; 100 hybrid mesh builds with zero non-finite/empty geometry, maximum 51,040 triangles and 131 mesh objects. 20 consecutive generations: valid geometry, 868-character genome in tested lineage. Batch took ~2.1 seconds in the isolated test environment; not game FPS.
- Interactive lab tested in Chromium via set_content: camera directions, 12 variants, specimen selection, adoption as parent, further recombination, 20 additional generations and 100-mesh validation. No page errors. Direct file URL is blocked by the test environment's browser policy; lab HTML has no network dependencies.
- 319 registry/genome/game integration assertions in JS isolate including all 144 ordered frame combinations and ancestry normalization, migration, selectable new frames, seeded encounters. Existing 20 engine assertions pass.
- Updated game starts with any of 12 frames, selects six distinct normal enemy frames by seed and a recombined guardian, and migrates v0.4 saves. Full real browser game pass, GPU/FPS, IK, mesh intersection and art QA remain open. Finite geometry is not proof of aesthetic or anatomical correctness. The new frames use shared geometry/locomotion approximations; no true underwater physics, flight, or swarm AI yet.
- Next: DW-08 refine attachment seams, body silhouette and motion/IK; then budgeted skill DNA operators (DW-09).

## v0.5.1 follow-up
- Actual Chromium pixel regression: all 16 legacy raster comparisons identical (three original pure body plans and a migrated v0.3 hybrid, four directions each).
- High-detail inspection uses a 720 × 588 source canvas, while gameplay and gallery keep 240 × 196 rasters. High-detail previews are not retained in the sprite LRU. Chromium interaction test passed with no page errors.
- Added executable `node tests/biodiversity.test.cjs`: 419 assertions, including all 144 ordered combinations and 100 geometry builds. Maximum 51040 triangles in the sampled hybrids.

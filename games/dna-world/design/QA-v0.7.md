# v0.7 QA — Living Matter

## Verified in JavaScript test isolate
- 3,860 material/weapon assertions: seeded repeatability, bounds, trait recombination, property-only rules, cooldown, reproducible evidence, sampling and single-use crafting.
- 25 matter/engine integration assertions: focus discharge, memory imprint, fracture, growth healing, swept bow collision, crafting changes skills, old-save migration and persistence, mixed stress bounds.
- Regression: legacy engine 20, skill integration 17, biodiversity 419 (100 mesh builds). Creature rendering and skill compiler code unchanged from v0.6.
- 26 simulated DOM/UI assertions across 108 simulated frames on the final bundle: new life, keyboard and button equip, HUD update, Q/R, empty forge, material prompt, sample, forge confirmation, persistence, existing mutation preview and accept, current and recombined weapon portraits; no reported errors. Exact offline bundle source equality checked. Reproducible via node tests/ui-smoke.test.cjs.
- 24 deterministic weapon portrait checks: four forms × five base materials plus four reforging variants.

## Open / honest limitations
No full real Chromium playthrough of v0.7: local container could not resolve GitHub and direct web/raw download was inaccessible. DOM/canvas smoke testing used mocks; it does not verify pixels, sound, controls on real hardware, frame rate or complete play balance. Weapon portraits are generated SVGs; full 3D weapon attachment to creature rigs is not implemented. Material nodes have fixed positions; only their material genes are seeded. Five rules are playable, not the twelve-rule target, and reaction systems are bounded/local rather than a complete emergent simulation. Audio code is present but real audible output untested. Further real-browser QA and solver validation are required.

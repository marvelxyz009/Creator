# v0.4 verification and known limits
- Archived v0.3 Git blob SHA: 7b29fe15230f113aebd607610f6ba215d195657d (identical to approved file).
- Engine test suite: 20 assertions passed in JS isolate with test genetics.
- Actual v0.3 genome smoke checks: linked damage, shield floor, guardian victory after disabling both relays, generation-1 combination and 20 further sequential combinations, bounded lineage.
- Local Chromium harness extracted the approved renderer and used the same transparent sprite-baking API. 16 direction renders (3 pure frames, 1 hybrid) plus a walk pose succeeded without page errors. This is an isolated renderer test, not an end-to-end test of the game.
- Full browser playthrough, balance, framerate on representative user hardware, save UI integration and touch controls still need verification. Local Chromium could not navigate directly to the committed GitHub files; remote code checked for syntax.
- CPU-generated cached sprite views and 3 approved body plans. 9 additional body plans, full 3D movement/IK, full skill grammar, ecology, NPC and story are planned. One deterministic map layout with seeded terrain decoration and genomes; not full procedural world generation. Boss encounter has one combat solution in v0.4.
- Single player only; desktop keyboard/mouse; local saves. Prototype, not finished game.

- UI integration smoke test: 16 assertions, 85 simulated animation frames, no errors; uses actual game and genetics source with a mocked DOM/canvas. Verified new life, movement, pulse, pause/resume, save/restore, mutation acceptance, victory/restart navigation, and exact equality of standalone inline scripts with modular source. This complements, not replaces, real-browser end-to-end testing.

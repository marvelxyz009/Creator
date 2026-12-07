# v0.6 QA
Scope: Skill DNA compiler, combat integration, skill HUD, movement poses, offline build. Base v0.5.1 and v0.3 archived prototypes preserved.
## Verified
- Skill compiler: 2,048 compiled Q/R definitions from 1,024 deterministic synthetic genomes; 4,098 checks, five target shapes, six operators, 82 shape/operator sequence signatures.
- Combat integration: 17 assertions using actual visual genome API and skill compiler, including geometry-based targeting, energy/cooldown, shielding, delayed echo termination, enemy telegraph/cast, migration and bounded stress.
- Legacy engine: 20/20 assertions. Biodiversity: 419/419 assertions, 100 geometry builds, sampled maximum 51,040 triangles.
- UI smoke: 20 assertions over 90 simulated animation frames, using actual engine/skill/UI modules and a mocked DOM/canvas. 12 frame choices, new life, movement, Q/R, skill book, pause, save/restore, mutation preview and acceptance, end/restart. No reported errors. All four inline scripts in play.html match the modular sources.
- Actual Chromium: locally tested exact Motion Lab and renderer bytes (Git blobs 8b5e7067324af0fad54c1ee26d5385a93d3dd784 and 74644885f68bf843f2adf63cab4505752e92b48d). All 120 body-plan/pose renders nonempty with finite anchors. All 12 tested genomes have six distinct walk-phase rasters. Original four-specimen × four-direction idle images matched v0.5.1 pixel-for-pixel. Interactive lab changed pose and direction without page errors. 120 pose batch took 3.345 seconds in the local test environment, not a runtime FPS measurement.
## Open
- Full game real-browser playthrough not verified this iteration; the integrated UI checks used mocked drawing while real Chromium verified the separate renderer/lab. No GPU/mobile FPS or frame-time claim.
- Motion is six sampled phases with rigid attachment transforms and body motion. No full skeletal IK, continuous multi-joint skinning, physical flight/swim, or mesh-intersection guarantee.
- Some new frame art and animation remain less detailed than the approved original three. More pose refinement, layered VFX and sound, and play balance required.
- One biome and one guardian remain. Weapon delivery, environment material combinations, broader laws, ecology, NPC/story and alternate resolutions are not complete.
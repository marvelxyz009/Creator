# Combat polish v0.12

## Rendering
Real-time WebGL2 retained. Local depth shadow map (768/1024) with 3x3 PCF; cached poses reused across passes. LDR bright-pass bloom, low-resolution separable blur and composite with subtle vignette. Performance bypasses shadows/postprocessing, Balanced uses quarter linear bloom resolution, High uses half. Seeded environment art differentiates forest, crystal and dunes with foliage, roots, mineral geometry and sanctuary pylons; tall structures stay in existing obstacle footprints. These are visual improvements, not new physics.
GPU-ready vertex layout includes two bone indices and a blend weight. Full geometry generation and vertex packing in worker; packed typed arrays transferred to main thread, local fallback if blocked. Three mesh LOD tiers preserved. Adaptive render scale 55–100%, Performance starts at 75% and caps DPR at 1. HUD displays estimated frame interval, draw calls and submitted triangles; not a hardware benchmark.

## Rig and equipment
Existing visual shapes preserved at rest. Two-bone analytic length-constrained solving and weighted elbow/knee deformation for upright/rooted limb meshes (Aural, Lithos, Mycel base frames). Cyclic stepping and approximate ground-height correction, not full world-space foot planting. Right wrist is attached to solved lower limb; pike and bow oriented along the solved hand pair with bounded bow-axis stretching. Non-gripping anatomies use biological harness geometry. No finger animation, universal quadruped IK or proven collision-free contact.

## Combat feedback
Basic attack input queues 0.10–0.17s preparation by weapon; Q/R retains 0.12–0.24s. Locked aim and weapon; release produces hit/projectile; dodge cancels. Immediate strike/cast APIs retained for legacy regression tests. Local 24–36ms hit-stop, 45ms on player hurt, bounded shake and reduced-motion toggle. Charge motes, layered crescent, beam helix, impact flashes/rings/sparks, trails and existing environmental effects. Quality-scaled sparks, optional filtered WebAudio transients and bounded voice count (24). No new external audio/VFX assets or dependency. Prior Three.quarks, Effekseer and Sakuga research informed the implementation; no libraries vendored.

## VFX Lab
Standalone isolated preview with same renderer and engine, 12 body frames, seed, four weapons, current Q/R or a requested shape matched to generated lab genome, region and quality. Replay and seek, phase shortcuts, speed 0.25/0.5/1x; displays actual damage and first hit time. Fixed training targets, no game save writes.

## Open
Full commercial art, environment occlusion, animation continuity, true hand contact and full-body IK, screen distortion/volumetric/HDR effects, layered music/audio mix, actual hardware FPS and end-to-end playtest. Story/Infinity development postponed in favor of presentation quality.

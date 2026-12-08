# 3D combat overhaul v0.11

## Decision
Prioritize presentation and runtime performance before the planned story/Infinity work. Existing procedural morphology, skill, matter, ecology and faction simulation remain the source of truth. Native WebGL2 draws the actual indexed geometry in real time (not billboards of pre-rasterized creature views). The existing Canvas 2D presentation is a compatibility fallback and can be switched manually. Both modes share timed player ability input.

## Rendering and performance
- Merge each creature's material/rig submeshes into one indexed mesh with per-vertex material and bone index. Pose updates submit group transforms; no CPU triangle rasterization in 3D gameplay. Separate shader for batched alpha/additive VFX.
- Three mesh LOD tiers 1.0/.72/.48. Preserve full-resolution player, near guardian; reduced detail on other/far actors. Distance cull, bounded cached model variants (28 normal target), one pending build in worker, old compatible LOD may remain while new model is prepared. Upload transferable typed arrays on main thread; fallback to one local build per frame if worker unavailable.
- World uses real ground, paths, rocks, vegetation, material structures and relays. Directional/fill lighting, material grain, rim lighting, distance fog, cheap contact shadows. No full dynamic shadow map/post-process bloom yet.
- Adaptive render scale 65–100% based on smoothed frame interval; DPR capped at 1.5 before scale. HUD caches stable markup, renders at 180ms intervals; modal portraits generated incrementally while gameplay is paused. GPU game has no sprite baking pump.
- Camera close/action/tactical, right mouse drag orbit, mouse wheel zoom, C cycle. Ground-ray mouse aim and camera-relative WASD. Default Action distance 11 world units, close 7.8, tactical 20.5. No free vertical flight/first-person yet; 2D world simulation drives 3D scene.

## Weapon attachment
Four procedural mesh weapon forms share material traits and color. Weapon geometry is attached to an animated right-arm grip socket for upright/rooted anatomy with arms, otherwise a dorsal biological harness socket. A visible collar joins the mount. This is rigid attachment, not hand-finger IK, hand-swapping or collision-aware full body rig. Weapon trail samples the animated world-space tip. Physical weapon and Q/R visuals share shape/range information with combat.

## Ability presentation
Input Q/R schedules a locked short windup (0.12–0.24s by shape), energy/cooldown charged at initiation, cast aim retained, no movement or weapon switching during windup; dodge cancels and refunds half cast cost, cooldown remains. Existing direct castDNA API remains immediate for isolated legacy engine tests. Actual hit emits impact event at target position. Distinct shape VFX: arc layered crescent ribbons, beam bright core and envelope, radial expanding rings, chain jagged segments, self ward rings. Core styles add rings, pillars or sparks; material reactions, ecological exchange, faction support, projectile trails, heal/slow/echo effects. No per-species effect recipes. Limited vertices and particles per pass, no external effect assets added.

## Research references
- Three.quarks https://github.com/Alchemist0823/three.quarks — batched particles, trails and lifetime behavior.
- EffekseerForWeb https://github.com/effekseer/EffekseerForWeb — web real-time effect playback, candidate for authored complex layered effects.
- Effekseer VFX Skill https://github.com/kanaworksai-hue/effekseer-vfx-skill — effect briefs, layered composition, filmstrip review and iteration.
- KanaWorks Sakuga VFX https://github.com/kanaworksai-hue/kanaworks-sakuga-vfx — possible authored flipbooks; review license/credit prior to integrating any assets.
These repositories were researched, not vendored or installed. Current effects use original procedural geometry, not imported assets or library code. Next step: actual VFX Lab filmstrips with per-shape/weapon timing, art polish, world lighting, full arm/leg IK, scene optimization and real browser/device benchmarks.

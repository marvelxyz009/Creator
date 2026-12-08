# v0.14 Creature Studio — visual refinement and lightweight rendering

## Surface
Keep the approved anatomical rest mesh and inheritance pipeline. A deterministic, mipmapped 128x128 four-channel texture provides scute-like skin, shell pores, brushed metallic grain and ground texture. Both shaders sample it. High/medium GPU mesh export adds limited fitted seam details derived from the organism spine, morphology and genes; CPU Lab and far LOD remain unchanged. For twelve fixed samples, full detail triangles rise 362,210 → 374,754 (+3.46%); medium 228,442 → 236,674; low 123,712 unchanged. This is surface refinement, not a full art asset replacement.

## Rendering
Performance uses a specialized vertex-lit WebGL2 program, one surface texture sample per pixel, inexpensive tone mapping, no FX lights, shadow or bloom. Balanced/High preserve the surface-lit shader, local effect lights and existing shadow/bloom pipeline. Static terrain and weapons bypass bone transforms; rigged geometry uploads only the bones used by each model. Normal transform uses normalized cofactor expression instead of inverse/determinant; backface culling on closed creature geometry only; disable for static/FX geometry. Terrain chunks widen 9→14 world units to reduce draw calls, with conservative culling. GPU cache/worker and three LOD levels preserved. No library dependency or runtime asset downloads.

## Animation
Ten phase-continuous curves keyed by actual weapon or compiled skill: blade, pike, bow, focus, arc, beam, radial, chain, self, natural. Windup progression comes from queued ability duration, release and recovery from the existing cast timer. Distinct body recoil/lunge, lift, yaw, hand reach, weapon orientation and appendage flare. Leg IK compensates for visual body shift, but this is not terrain foot-lock or collision-aware full-body IK. Bowstring generated from current limb endpoints and hand nock; arrow displayed in windup, dynamic projectile shaft and fletching, no slash trail for bow. Pike uses narrow thrust trail. Damage, range and cooldown calculations unchanged. Transient presentation fields excluded from saves.

## Studio
The previous VFX Lab adds isolated rest and locomotion modes on a plinth, with or without weapon, twelve body plans, seed, close camera and scrub/replay controls. Actual GPU mesh and pose pipeline, no external assets or saved-game writes. Combat mode still uses actual weapon/skill engine and seven Core effects. User can rotate/zoom. Lab does not prove all hybrid contact quality.

## QA plan
Node deterministic suites plus actual Chromium/SwiftShader; verify offline launch, both shader profiles, all twelve specimens, locomotion, four weapon preparations/releases and seven Core renders. Compare v0.13 and v0.14 on identical runner at fixed render scales (100% Balanced, 75% Performance); only benchmark copies disable automatic adaptation, game smoke tests use exact standalone. Frame time on software rendering is not hardware FPS. Pending commercial art polish and real device testing.

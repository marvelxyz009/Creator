# Biological Movement v0.29 — development slices A, B and C

## A — inherited surface traversal

Hold Shift with directional movement. A cached morphology score selects wing-assisted bound, axial undulation, power stride, root traction, tendril haul, mass drive, or elastic flow. Hybrid scores are continuous and not hard-locked to family. Each profile defines speed, acceleration, braking, anatomical dependency, energy per second, and regional affinity. Ground locomotion stays on the original collision plane.

- Guard, dodge, committed casts, stagger, attack, interaction and depleted/injured supporting organs interrupt traversal. Exhaustion adds a bounded recovery period. Save/restore resets active traversal and validates recovery.
- The existing GPU rig gains drive-specific pitch, gait, body shape and limb motion, plus a bounded entry burst and sound.

## B — bounded wing flight

Hold B to climb and sustain flight; release B to glide down. WASD moves horizontally. The wing morphology threshold is 0.52, appendage integrity must be at least 15%, and mass influences altitude cap, lift speed and energy cost. The player has independent altitude and vertical velocity; no teleportation, free invulnerability or unlimited flight. Altitude is measured in simulation units (28 units per displayed meter). For the tested base wing genome, the ceiling is approximately 5.4 m.

- Conservative cover cylinders use the existing renderer's cover heights. Flying above a low obstacle allows genuine horizontal overflight. Descending over solid cover or a Warden/Guardian volume holds clearance and glides toward a safe edge. Ground behavior remains unchanged.
- Ground melee and local ground hazards have limited vertical reach. Beam and chain skills can threaten airborne targets. Existing ground attacks, defense, dodge and close interactions require landing; timed damage already inflicted is not erased by flight.
- Warden Airward locks an aim position and height, warns before release, and can be evaded by leaving the horizontal beam or changing altitude sufficiently. Normal Warden movement remains grounded.
- Model, attached sockets, camera, labels, projected shadow, wing pose, takeoff/landing sound and airward effects track the altitude. 2D fallback shows a projected elevation line and raised sprite.
- Save preserves valid altitude, clears transient lift and vertical velocity, and restores a safe glide. Legacy saves initialize at ground level; invalid airborne geometry/altitude is rejected.
- The simulation remains a constrained vertical extension, not a general rigid-body 3D physics engine.

## Verification (development branch)

- 224/224 movement checks; all seven profiles and 132 directed hybrid combinations.
- 179/179 vertical-flight checks; all 12 pure frames, 132 directed hybrid combinations, actual cover crossing, safe landing, save validation and Warden Airward hit/miss.
- 112/112 UI checks using Canvas/WebGL mocks, including B and Shift controls and landing.
- Regression: engine (20), biological combat (2,307), creature identity (217), GPU scene (87), anatomy (455), presentation (656), VFX review (64 cases) passed in an isolated JS harness using the repository sources.
- Standalone play.html regenerated from the same modules. A real Chromium rendering/visual performance run has not been completed for this branch.

## C — Aquatic Evolution

- New deterministic optional basins: Living Tidal Pool (Lumen, 112 world units / 4 m deep), Mnemonic Deep (Glasswater, 148 units / 5.29 m). Placement avoids mandatory objectives, routes and cover. Legacy-layout regions and Still Dunes stay dry. Existing envoys in newly flooded areas move to dry sites on migration.
- The actor altitude coordinate is signed; negative altitude is genuine depth. Circular basins have a flat deep bed and sloped shore. The rendered bed uses the same radial depth profile as simulation. No flat terrain covers the interior. Shore movement smoothly follows the rising floor; positions below the bed are rejected on load.
- WASD swims in water; hold Z to dive, B to surface. B still controls flight on land. DNA fin/tail/flexibility/tendril scores determine water speed, depth limit, oxygen efficiency and vertical acceleration. Dense bodies are less adapted. Aquatic specialists can reach the full depth; less adapted creatures can dive up to 42 units (1.5 m) before integrity scaling. Specialists retain depth when idle; others slowly surface. Drag, energy cost and finite vertical acceleration prevent instant directional changes.
- Oxygen decreases at depth; low reserves or serious injury force ascent. Oxygen recovers near the surface. Submerged ground interactions are blocked. Melee, core skills, guards and weapon attacks work at depth; vertical reach, sloping-bed ray occlusion and underwater projectile drag are authoritative. The bow is a fixed-depth projectile, not fully aimed in 3D.
- Two existing wildlife slots per new basin become resident aquatic hunter and grazer when matching genomes are available. They seek food, flee, hunt and track a target's depth; contact is depth-limited. Basin nutrient reserves regenerate and deplete. Companion and world progression systems are retained.
- WebGL: actual lowered basin mesh, translucent water surface, shoreline stones, submerged plants, wake/bubble VFX, depth-following camera, water fog, swim rig and positional audio. Canvas fallback shows a depth-offset sprite and basin contours. Minimap marks the basin. HUD shows depth, oxygen and controls.
- Limitations: finite circular basins, simplified lift/buoyancy and drag, no general fluid solver, no refraction or caustics simulation, no free vertical aiming for player ranged weapons, and no airborne player combat yet.

## C — verified QA

- 1,502/1,502 aquatic assertions in the isolated JavaScript harness: 300 generated basins, 12 pure morphologies, 132 directed hybrids, oxygen, emergency ascent, shoreline collision, depth-sensitive melee/projectile and aquatic hunter pursuit.
- 224/224 ground traversal; 179/179 flight; 120/120 UI mock checks.
- Ground fixture moved to a dry route, since the former test route now crosses a real basin. Mechanics tests cover the new wet route separately.
- Existing world generation, integration, ecology (including 180 simulated seconds), memory, combat, identity, GPU preparation, anatomy, presentation, VFX, skill, matter, weapon art, biodiversity and rig tests passed in the isolated harness. Skill assertions use equivalent strict checks in the harness; Node's standard assert module is not available there.
- Offline play.html rebuilt from all eleven synchronized modules. Real Chromium visuals, performance and device compatibility remain unverified. Do not mark this development branch production-ready.

## D — next

Expand flight and aquatic combat: pitch/elevation targeting, attacks while airborne, distinct aquatic and aerial skills, AI flying pursuers, vertical hit volumes and a dedicated interactive environment comparison studio. Follow with real-browser visual and performance QA before main release.

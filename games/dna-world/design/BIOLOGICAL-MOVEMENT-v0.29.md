# Biological Movement v0.29 — development slices A and B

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

## C — remaining aquatic and aerial work

Glasswater is still crystalline ground, not a water volume. Next: seeded water basins with depth geometry, water surface and underwater presentation, buoyancy/drag, swimming and aquatic AI, depth-aware targeting and collision, and appropriate airborne attacks/flight AI. Do not advertise full aerial combat or true swimming yet.

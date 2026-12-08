# Biological Movement v0.29 — development slice A

Hold Shift with directional movement. A cached morphology score selects wing-assisted bound, axial undulation, power stride, root traction, tendril haul, mass drive, or elastic flow. Hybrid scores are continuous and not hard-locked to family. Each profile defines speed, acceleration, braking, anatomical dependency, energy per second, and a regional affinity. Current Glasswater is crystalline ground, not a water volume.

- The existing collision solver and combat plane are authoritative. No free flight, vertical hitbox avoidance, collision bypass, invulnerability, damage or additional attack.
- Guard, dodge, committed casts, stagger, attack, interaction and depleted/injured supporting organs interrupt traversal. Exhaustion adds a bounded recovery period. Save/restore resets active traversal and validates recovery.
- The existing GPU rig gains a drive-specific pitch, gait, body shape or limb motion. HUD names the inherited profile, cost, readiness and integrity. A bounded burst effect and sound mark entry.
- Still required for slice B: altitude/depth simulation, explicit water volumes and buoyancy, collision heights, aerial and aquatic AI, targeting/hitboxes and landing tests. Do not advertise flight or swimming yet.

## Verification
224 movement checks passed, including 12 pure frames and 132 directed hybrid combinations. All seven modes appeared among pure frames and hybrid samples. Existing UI mock: 96 checks, 251 simulated frames, zero errors. Real browser rendering and GPU frame-rate are not verified by this test.

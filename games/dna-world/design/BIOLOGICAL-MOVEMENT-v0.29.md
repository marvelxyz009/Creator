# Biological Movement v0.29 — development slices A, B, C, D and E

## A — inherited surface traversal

Hold Shift with directional movement. A cached morphology score selects wing-assisted bound, axial undulation, power stride, root traction, tendril haul, mass drive, or elastic flow. Hybrid scores are continuous and not hard-locked to family. Each profile defines speed, acceleration, braking, anatomical dependency, energy per second, and regional affinity. Ground locomotion stays on the original collision plane.

- Guard, dodge, committed casts, stagger, attack, interaction and depleted/injured supporting organs interrupt traversal. Exhaustion adds a bounded recovery period. Save/restore resets active traversal and validates recovery.
- The existing GPU rig gains drive-specific pitch, gait, body shape and limb motion, plus a bounded entry burst and sound.

## B — bounded wing flight

Hold B to climb and sustain flight; release B to glide down. WASD moves horizontally. The wing morphology threshold is 0.52, appendage integrity must be at least 15%, and mass influences altitude cap, lift speed and energy cost. The player has independent altitude and vertical velocity; no teleportation, free invulnerability or unlimited flight. Altitude is measured in simulation units (28 units per displayed meter). For the tested base wing genome, the ceiling is approximately 5.4 m.

- Conservative cover cylinders use the existing renderer's cover heights. Flying above a low obstacle allows genuine horizontal overflight. Descending over solid cover or a Warden/Guardian volume holds clearance and glides toward a safe edge. Ground behavior remains unchanged.
- Ground melee and local ground hazards have limited vertical reach. Beam and chain skills can threaten airborne targets. At slice B, ground attacks, defense, dodge and close interactions required landing; slice D enables airborne attacks, while defense, dodge and interactions still require landing. timed damage already inflicted is not erased by flight.
- Warden Airward locks an aim position and height, warns before release, and can be evaded by leaving the horizontal beam or changing altitude sufficiently. At slice B, normal Warden movement remained grounded; slice D introduces winged Warden flight.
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
- Oxygen decreases at depth; low reserves or serious injury force ascent. Oxygen recovers near the surface. Submerged ground interactions are blocked. Melee, core skills, guards and weapon attacks work at depth; vertical reach, sloping-bed ray occlusion and underwater projectile drag are authoritative. At slice C, the bow was fixed-depth; slice D adds explicit elevation aiming.
- Two existing wildlife slots per new basin become resident aquatic hunter and grazer when matching genomes are available. They seek food, flee, hunt and track a target's depth; contact is depth-limited. Basin nutrient reserves regenerate and deplete. Companion and world progression systems are retained.
- WebGL: actual lowered basin mesh, translucent water surface, shoreline stones, submerged plants, wake/bubble VFX, depth-following camera, water fog, swim rig and positional audio. Canvas fallback shows a depth-offset sprite and basin contours. Minimap marks the basin. HUD shows depth, oxygen and controls.
- Limitations: finite circular basins, simplified lift/buoyancy and drag, no general fluid solver, no refraction or caustics simulation, no free vertical aiming for player ranged weapons, and no airborne player combat in slice C.

## C — verified QA

- 1,502/1,502 aquatic assertions in the isolated JavaScript harness: 300 generated basins, 12 pure morphologies, 132 directed hybrids, oxygen, emergency ascent, shoreline collision, depth-sensitive melee/projectile and aquatic hunter pursuit.
- 224/224 ground traversal; 179/179 flight; 120/120 UI mock checks.
- Ground fixture moved to a dry route, since the former test route now crosses a real basin. Mechanics tests cover the new wet route separately.
- Existing world generation, integration, ecology (including 180 simulated seconds), memory, combat, identity, GPU preparation, anatomy, presentation, VFX, skill, matter, weapon art, biodiversity and rig tests passed in the isolated harness. Skill assertions use equivalent strict checks in the harness; Node's standard assert module is not available there.
- Offline play.html rebuilt from all eleven synchronized modules. Real Chromium visuals, performance and device compatibility remain unverified. Do not mark this development branch production-ready.

## D — Spatial Combat

- Targeted elevation input is optional. The renderer selects the visible creature under the cursor and sends its signed altitude; the Canvas fallback uses a projected sprite position. Untargeted planar actions preserve the old behavior. Aerial attacks can be queued and released without landing; sustained lift consumes energy, pauses ascent during a committed attack, and obeys existing cooldowns.
- Explicit spatial attacks use actual 3D distances and angles: spherical radial range, directional cone, finite beam segment and chained jumps. Projectile velocity has three components, with swept sphere contacts, finite cover cylinders and sloped-bed collision. Water drag applies while submerged. Ground material reaction damage and push are vertically limited.
- H triggers Wing Plunge above 36 units with wing DNA, or Tidal Breach below -36 units with aquatic DNA. Both require functional anatomy and 24 energy; 0.26 s committed windup, maximum 142-unit path, 5.2 s recovery. The real actor moves along a swept path, stops at first contact or terrain and damages one target; there is no invulnerability. Movement is interrupted by stagger or critical organ injury. The cooldown persists on save but the transient movement plan does not.
- Winged Wardens pursue airborne players with a separate bounded flight reserve, track height and use existing queued combat. Ground Wardens keep Airward. Warden flight is limited to combat pursuit and uses cover-aware descent. Aquatic residents keep depth-aware pursuit.
- New GPU windup paths, spatial beam/projectile direction, maneuver pose/VFX, sound and HUD. Aiming does not guarantee a hit on a moving target. Airborne defense and dodge remain locked to preserve the earlier balance; ground interactions still require landing/surfacing.
- [Spatial Combat Studio](../prototypes/spatial-lab-v029.html): seven deterministic real-engine trials, playback, timeline seeking, speed controls, camera orbit and comparison between correct and incorrect elevation. The studio does not write a journey save.

### D — QA

- 230/230 spatial-combat assertions passed, 40/40 spatial-studio assertions passed.
- 138/138 UI mock checks, including H in air and water, airborne Q and both renderer modes.
- 224/224 ground traversal, 179/179 vertical flight (updated obsolete airborne-attack prohibition), 1,502/1,502 aquatic assertions.
- Regression suites for engine, biological combat, identity, GPU preparation, anatomy, presentation, VFX review, skill integration, matter integration, world integration, ecology integration, memory integration and world laws passed in the isolated JavaScript harness.
- Seven studio scenarios replay deterministically: ground→air aimed shot 28.101 damage, horizontal control 0, air→air strike 33.372, plunge 38.8, angled underwater shot 28.101, breach 38.8; the live aerial Warden trial inflicted about 7.25 damage on the player.
- Both offline HTML bundles match their embedded modules. Browser pixels, actual GPU performance, camera readability and device compatibility have not been verified in Chromium on this development branch. Do not mark it production-ready or merge solely on mock tests.

## E — Combat & Visual Refinement (development)

- One authoritative clipped spatial ray now controls beam range, cover damage and beam endpoints. The ray terminates at cover, basin slope or world height/bounds rather than rendering an unrestricted streak. Legacy planar attacks retain their existing selection rules.
- Spatial cast windups and arcs use a directional plane; radial effects use three orthogonal rings. Core glyphs and several organ effects follow the signed altitude. Hit metadata records front/back/side and vertical approach; the weapon contact retains an explicit point at release, rather than following a target after contact.
- Model posture and arm IK respond to elevation aim. The fallback renderer projects projectiles, labels, floating damage and directional effect paths at their altitude. The 3D reticle identifies the selected target and signals obstructed line of sight, excludes a bonded companion, and favors nearer targets when projected hit regions overlap.
- Per-frame combat aim is shared by the fixed-step loop; Spatial Studio limits HUD refresh to 10 Hz. These changes reduce repeated work; do not claim a measured FPS improvement without a benchmark.
- Ecology: near-basin residents use aquatic behavior and cannot be recruited into terrestrial pack plans. Displaced residents outside the home zone can participate in land behavior. A wet map retains two dry hunters plus one resident aquatic hunter, one aquatic grazer and the original eight initial wildlife slots. Existing land-pack behavior is covered by the actual society test.
- 124 dedicated refinement assertions, 258 living-society assertions including 12 simulated worlds, 230 spatial-combat, 1,502 aquatic, 179 flight, 138 UI mock and 40 spatial-studio checks passed in the isolated harness. Existing combat, identity, anatomy, presentation, GPU mock, VFX and ecology/memory suites rechecked where relevant.
- Rebuilt play.html, original VFX lab and Spatial Studio with synchronized sources.
- Real browser QA: branch-only workflow .github/workflows/dna-world-spatial.yml and scripts/browser-spatial-check.cjs run the complete Node test directory followed by Chromium/SwiftShader, seven live trial snapshots, frame timings, actual WebGL errors and two real H input trials. The first run exposed a society regression, subsequently repaired. The complete rebuilt commit is under a separate CI run. Use the workflow result/artifact rather than treating mock tests as proof of real rendering.

## Remaining release gates

Complete the real Chromium run and inspect contact screenshots and performance report; fix any remaining browser failures before main integration. Actual hardware/mobile FPS and visual quality require review on target devices. Broader cooperative three-environment AI and additional distinct organ skill animations remain future work. Flight defense/dodge remains restricted as in slice D.

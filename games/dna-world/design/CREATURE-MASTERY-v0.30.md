# Creature Mastery v0.30 — slices A & B: expressed anatomy and adaptive AI

## Design rules

A creature's frame name is descriptive, not a combat switch. The mastery compiler compares 15 continuous expressed morphological traits against 12 functional prototypes, with weighted distance. The closest functional profile supplies one Y technique. A hybrid with two close expressions (affinity difference < 0.12) receives a 2-energy secondary-expression efficiency bonus, not an extra full action. Genes scale bounded damage, cost, range, windup and recovery. The required part must have >=15% integrity both when queuing and when releasing.

Q/R (core DNA), X (innate organ), V (defense), H (spatial thrust), Shift (movement) and weapon chains retain their original roles. Y is a paid, committed technique, not an automatic extra hit. Ground-specific techniques require dry ground; aerial and aquatic attacks use the same signed 3D geometry. No free invulnerability, unrestricted teleport, damage through cover, or stackable reactive V/Y defense.

## Profiles

| Prototype | Mastery | Actual mechanical identity / counterplay |
|---|---|---|
| Vesper | Ravenous Rend | Single bite; 36% bonus against a target <=55% HP or with injured anatomy; heals up to 12 HP only from actual damage to that target. |
| Nacre | Serpent Coil | Initial single beam contact, two timed constriction hits, slow. Link breaks on separation, obstruction or critical axial injury. |
| Aegis | Carapace Retort | 1.5-second stance reduces the first direct hit by 58% (cap 28 HP); a nearby identifiable attacker can receive a delayed capped counter. Slower movement; no concurrent V defense. |
| Aural | Tendon Sever | Accurate short arc directs injury into existing appendages and applies additional bounded anatomical damage when HP damage occurs. No bypass of protected Guardian anatomy. |
| Zephyr | Gale Vector | Three-target wing cone with mass-dependent impulse and brief slow; impulse is stronger in flight. |
| Abyssal | Pressure Lance | Piercing two-target beam; submerged range +12%, damage +18% against waterborne targets, slow and 5 oxygen per actual surviving-target hit. |
| Mycel | Root Sanctuary | Anchored 4.2-second dry-ground field, healing 3 HP/s and repairing 5 integrity/s (scaled by expression); nearby enemies slowed. Leaving field stops recovery. |
| Lithos | Faultline Break | Dry-ground shock; two targets, clipped by cover. Cover takes a strong material-compatible fracture hit. |
| Veil | Refraction Shroud | 1.1-second one-hit membrane: mitigates 72% of direct damage (cap 32 HP), restores a bounded amount of energy. No counterdamage. |
| Cephal | Tendril Anchor | Initial single-chain contact plus three bounded pulls; target mass, obstacles, range and injury determine outcome. |
| Flux | Elastic Rebound | 1.35-second compression stores up to 30 prevented damage while mitigating 38%. Release damages up to three nearby targets only if real contact supplied stored force. Slower movement. |
| Chorus | Harmonic Cascade | Three-target chain with falloff; if at least two targets take damage, surviving targets gain delayed 28%-strength echo. |

All durations and values above are nominal design values; DNA expression and organ condition scale applicable outputs. Current stage does not add more enemy attack slots or unlock Y for every AI actor. Existing Warden tactics can recognize and react to the player's committed mastery. Later slice adds context-sensitive enemy mastery and coordinated mixed-environment encounters.

## Presentation / UX

Each profile gets separate body/organ pose accents, windup, delivery motifs, guard or tether feedback and sound. Beam/line endpoints and target positions are read from the simulation. Y skill book displays technique, required anatomy, affinity, cost, cooldown and any secondary expression. Fusion confirmation previews the new mastery. Save/restore clears temporary cast, guard, field, tether and retort state, preserving the cooldown. Mutation clears old expression effects.

## Verification

- v0.29E prerequisite: actual GitHub Actions Chromium/SwiftShader run 48035246138 succeeded for the 7 spatial trials, full Node tests and real H input. p50 frame durations 33.2–50 ms on that software backend are not target-device performance numbers.
- 3,562 mastery assertions passed in isolated JS: 1,536 pure genomes (128 seeds per frame), 396 directed hybrid/weight combinations, all 12 expressions, 255 secondary-expression cases, real damage and conditional status interactions, anatomy, flight/water, energy, recovery, save/reset.
- 146 UI mock checks passed, including actual Y input, guard and restorative field in both renderer modes.
- New offline Mastery Studio has twelve real simulation cases and three controls (healthy prey, escaped coil, no-contact compression).
- Full branch Chromium workflow extended to run all repository Node tests, spatial QA, mastery QA and screenshot artifacts. Check the actual CI result; no production claims solely from mock renderer or deterministic test results.

## v0.30B — Adaptive Combat AI

### Scope and decisions

Wardens, not neutral wildlife or region Guardians, can use all 12 inherited Y expressions. Existing wildlife hunger, ecology, bonding and the Guardian's regional mechanics remain separate. Enemy Mastery starts with a 3.8–5.05 s per-Warden readiness delay; a dedicated combat reserve starts at 82, regenerates 7.5/s nearby or 14/s when distant, and is distinct from ecological nutrition. Costs and morphology remain compiled by the same mastery grammar. Enemy cooldown adds 1.25 s, direct skill damage uses 48% of the compiled power before target armor; hostile secondary effects and guard/retort budgets are lower than player equivalents. These are provisional PvE balancing choices.

| Expression | AI choice |
|---|---|
| Rend | Weak prey or a very close valid target. Healing requires actual damage to weakened prey. |
| Coil | Isolate a reachable target; two timed constriction pulses. |
| Bastion | Read a committed incoming strike if preparation fits, or anticipate follow-up after a real wound. |
| Sever | Prefer functioning appendages and propulsion organs. |
| Gale | Displace a close target; airborne impulse is stronger. |
| Torpedo | Ranged opportunity; prioritize submerged pressure. |
| Grove | Injured or low-vitality owner creates an anchored dry-ground recovery field that also assists nearby Wardens. |
| Fracture | Ground shock or fracture cover blocking approach. Enemy fracture does not grant player research credit. |
| Veil | Reactive membrane; recovers enemy combat reserve when struck. |
| Snare | Isolate and pull a reachable target; bounded tether. |
| Recoil | Prepare compression after a wound or readable attack; counterburst only from actual stored prevention. |
| Chorus | Resonant strike; one ally within 105 units and line of sight enables echo against the player. This deliberately adapts the player's multi-target condition to the PvE one-player encounter. |

Enemy readiness checks energy, cooldown, injury, habitat, dodge, guard, stagger, queued actions and emergency ascent. All directional mastery aims are locked at commitment. A hit may miss at release. Offensive windup is at least .62s; reactive stance can prepare faster only when a visible player windup has sufficient time left or a recent wound suggests a follow-up. Tethers stop on range, cover, severe organ injury, dodge or death. Dead Wardens clear queued attacks and transient mastery effects. Enemy save state retains bounded energy and cooldown, resets casts, guard, retort, tether, grove and squad timing.

### Squad policy

- Choose a nearby interceptor using morphology, distance, usable organs, fuel, health and commitments. Flankers maintain range or circle while waiting; grounded allies cover airspace; non-swimmers take shoreline positions rather than blindly following deep targets.
- At most two offensive Warden windups, including at most one offensive Mastery windup; at least .30 s between new offensive commitments and 1.55 s between new offensive Mastery commitments. Active damaging tethers prevent a second hostile Mastery. Defensive/support stances do not consume these offensive slots. This is a windup budget, not a promise that all impacts/echoes occur separately.
- Winged flankers may track a lower flight layer. Water-capable Wardens enter basins and track depth; insufficient oxygen cancels combat windup and forces surfacing. No general-purpose formation pathfinder or boss/wildlife Mastery in this slice.

### Presentation and verified tests

Hostile mastery warnings add an orange danger outline, with inherited organ animation and palette retained. Aim inspection reveals the Warden's skill, intent, role, reserve and cooldown. The offline Adaptive Combat Studio uses the actual engine: twelve enemy expressions, three environmental squads, and one coil-escape control. Timeline seeking and playback expose the real decisions.

- 3,723 adaptive assertions passed in the isolated JS harness: 16 scenarios, four 15-second stress trials, 78 offensive starts, four participating attackers, observed maximum 2 offensive windups / 1 Mastery windup, minimum .30 s start spacing. Includes insufficient reserve, critical injury, cancellation, ally healing, counterplay, oxygen emergency, save and death cleanup.
- 150 UI mock checks passed; older player Mastery, flight, aquatic, combat, society and refinement regression suites checked during development.
- Four standalone studio bundles and play.html rebuilt. Browser workflow includes real Chromium adaptive trial screenshots and checks. The previous v0.30A run 48038942718 completed successfully; v0.30B has its own run and must not inherit that result.

## v0.30C — Advanced Biomechanics (in development)

Deepen biomechanics and contact readability: independent organ/joint motion and injury, attack anticipation/impact/recovery transitions, movement-specific fin/wing/tentacle animations, pose-aware sockets, and performance comparisons. Extend AI later to wildlife/Guardian mechanics only if the existing ecological and progression contracts can remain intact. Review actual device performance, visual quality and combat difficulty before merge.


### v0.30C1 — articulated soft appendages

- Added explicit local hinge coordinates for existing generated wings, separate tails, tentacles, Nacre flank fins and hybrid fins. Base geometry is preserved at rest; rigid and weighted GPU groups use the existing two-bone shader. Existing limb IK takes priority over optional distal joints; the 48-bone limit remains unchanged.
- Added time-based distal flex, delayed phase, flight/swim/idle-specific amplitude, injury-dependent axial/appendage range and a resting death fold. The windup-to-release joint transition is continuous. No changes to HP, hit volumes, input, damage, AI or save format.
- Wing/tail/tentacle emitter sockets follow the distal bone when present. Integrated in the actual WebGL renderer and all five offline bundles; not a separate animation mockup.
- Executed source tests in an isolated JavaScript harness: 156 mesh/LOD cases (12 pure lineages in two LODs and 132 directed hybrids), 570 distal joints, 41,849 blended vertices, 960 sampled angle results, 3 release-continuity checks, max 23/48 bones in that sample. Existing rig-packing: 300 IK solves and 48 meshes. GPU mock: 87 assertions. Presentation: 656 assertions. These results do not establish real browser or device frame rates.
- Remaining: separate articulated head/jaw, segmented axial body for tail-included forms, per-side injury only after compatible engine changes, pose-aware 3D contact volumes, motion/foot-lock smoothing, real Chromium screenshot review, device profiling, and regression checks across the full suite. No claim of visually verified final animation or production merge.


### v0.30C2 — Living Skeleton

- GPU mesh generation now emits a weighted, hierarchical axial skeleton on compatible frames: neck and head on forward-facing bodies, head on upright bodies, rear and tail segments on continuous swimmer bodies. Radial, amorphous and colonial bodies retain their own prior deformation model. Mouth-capable forward-facing phenotypes (expressed jaw >= .38) receive a separate lower mandible and small tooth geometry; not a full oral cavity simulation.
- Body vertices blend between at most two neighboring bones, using bounded smooth transition bands. Existing appendage pivots inherit the same blended body transform. Head/core/tail and harness attachment points follow their corresponding blended transform; arm-grip attachments retain their limb IK. The existing 48-bone palette, worker, GPU packing and LOD architecture remain intact.
- Pose sampling derives axial traveling waves, head aiming, bite anticipation, closure and injury-scaled motion from simulation state. Death stops periodic movement. Jaw inspection is exposed through renderer emitter diagnostics. Simulation damage, collision volumes, controls and save state remain unchanged.
- Isolated JS verification: 156 mesh cases (117 with axial skeletons, 45 with jaw, 26 with rear/tail joints; cases include LOD variants), 162,103 blended vertices, 600 pose samples, five windup/release continuity checks, peak 30/48 bones. Existing advanced biomechanics suite: 156 cases, 570 soft appendage joints, 960 angle samples. GPU mock: 92 assertions, including actual engine bite windup and release socket checks. Presentation: 656 assertions; rig packing: 300 IK solves, 48 mesh cases. Source suites executed in isolated JS with Node API shims; full native Node and Chromium verification belongs to CI.
- All five offline bundles synchronized. v0.30C1 Chromium workflow 48210088460 completed successfully (all deterministic and browser stages). v0.30C2 has a separate workflow and must not inherit the earlier result.
- Remaining: visual screenshot review, device profiling, contact-aligned gameplay hit volumes, stable foot plants and turn inertia, independent left/right anatomy injuries (requires compatible simulation changes). The 2D fallback and historical Genesis Lab retain their previous presentation.


### v0.30C3 — weight, stance and movement

- Actual collision-resolved distance is tracked in ephemeral WeakMap telemetry; no save-schema migration. Gait phase follows travel rather than only animation time. Stance occupies 58% of a cycle, followed by a smooth swing/clearance curve.
- Nearby walking creatures use world-space foot planting and inverse affine conversion into the existing leg IK chain. Plants release during swings, aerial/water movement, attacks, dodge, local flinch, excessive reach or discontinuous position/time. This is bounded procedural planting, not rigid-body inverse dynamics or terrain-height foot IK.
- Morphology-derived mass and balance affect acceleration, braking and turning inertia, with established top speed retained. Attack follow-through also reflects body mass without changing committed windup or recovery times.

### v0.30C4 — anatomical contact

- Weapon contacts use signed-elevation ray/surface intersections, with core, head, axial and bilateral appendage volumes derived from expressed anatomy. The broad logical hit sphere remains a compatibility envelope for grazes. Beam/projectile contact uses committed aim or flight direction; arc attacks use radial contact toward the source.
- Contact snapshots carry position, surface normal, part and side. Committed weapon damage uses the resolved anatomical pool; defense direction remains source-relative. Existing cover, relay, mastery, elemental and projectile rules remain in place.
- Hit zones are compact simulation volumes, not mesh triangles or per-bone physical colliders. The aggregate appendage integrity pool remains shared; side-specific response is visual rather than a separate persistent limb-health system.

### v0.30C5 — combat presentation

- Actual damage records ephemeral hit-part telemetry. Head/neck, axial and side-matched appendages now flinch independently; no injury reaction for fully absorbed damage.
- Weapon follow-through is mass-dependent. Impact visuals use authoritative contact position and normal, and injury sparks use the matching anatomical socket when available. Critical warnings and contact effects receive priority within the capped particle budget.
- Existing skill/weapon timing, audio, camera feedback, weapon combos, mastery and spatial attack systems are retained. This improves the current procedural renderer rather than replacing every skill with a bespoke cinematic.

### v0.30C6 — performance and QA

- Cache rig ordering/index lookup and prepared bone matrices; only distant, inactive creatures reuse pose samples at 15/20/30 Hz depending on quality and distance. Player, bosses, moving/casting/defending/hit actors and relevant active flight/swimming poses remain full-rate. Cache invalidates on model/world/position/heading changes; the pose budget can be toggled for QA.
- The fixed 48-bone shader palette and existing LOD, mesh worker, culling and adaptive graphics remain. Both FX buffers retain a 24,000-vertex cap with explicit drop counters. Diagnostics expose pose builds/reuses, CPU pose time, foot plants and FX drops.
- New deterministic integration suite: 2,368 assertions, 864 contact samples, 300 gait samples, measured resolved path 391 logical units, actual committed attack damages the head rather than axial pool. Existing GPU mock 92 assertions, presentation 656, combat refinement 124, 300 IK solves, 48 rig packing cases, both earlier 156-case biomechanics suites pass in isolated JS with Node API shims.
- Rebuilt all five offline HTML bundles. Added `scripts/browser-biomechanics-check.cjs` to the existing Chromium workflow, including foot-plant, real contact, pose-budget A/B reports and screenshots. Actual workflow conclusion and benchmark output must be checked before claiming browser verification or device frame-rate gains.
- Scope complete for the first implementation of C3-C6 on the development branch. Remaining release gates: full native CI result, screenshot/visual review, real target-device profiling, balancing and merge decision. 2D fallback remains as before. No claim of 100x FPS, fully physical skeletal collision, terrain-adaptive IK, or production readiness.

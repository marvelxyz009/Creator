# Creature Mastery v0.30 — slice A: expressed anatomy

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

## v0.30B — next slice

1. Enemy mastery: AI chooses Y based on target distance, anatomy, terrain, energy and the player's windup. Add resource-aware aerial/aquatic/terrestrial coordination without increasing simultaneous attack spam.
2. More biomechanical animation: contact-oriented head/limb trajectories, joint-specific injuries and stronger rig transitions; compare screenshots and motion in the studio. 
3. Evaluate combat budgets and accessibility, visual clarity, actual hardware FPS. Merge release candidates only after browser and visual gates.

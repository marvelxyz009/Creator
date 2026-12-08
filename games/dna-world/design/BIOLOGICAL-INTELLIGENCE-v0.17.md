# Biological Intelligence v0.17 — first integration
## Linked organs
Inherited morphology selects a primary organ. Generation-1+ hybrids can express one secondary physical organ (score >= 0.48 and >= 55% of primary). X triggers both with a single windup: secondary uses its own geometry, 35% damage and scaled displacement, slow, ward or healing. No second field, material reaction or recursive link. Up to 3 extra energy (cap 26), 0.45 s cooldown (cap 7). Pure genomes preserve their previous ability. Existing VFX renders both anatomical emitters; primary motion remains authoritative. HUD and mutation description show the link. No bespoke dual-organ animation.
## Locomotion
Propulsion (wing, fin, tail, bend, legs, tentacle) and load (shell, mineral, branch, cluster) affect player and regular encounter movement. Speed multiplier 0.79–1.24; evade 0.80–1.28. Deterministic continuous traits, unchanged collision, invulnerability and dodge cost. No actual depth swimming, flight, acceleration or IK; wildlife retains its ecology controller.
## Guardians
Relay gates, three HP phases and restoration remain. Lumen keeps the original pattern. Glasswater favors line attacks; Still Dunes favors sweeps and pulses. Same locked warnings, attack families, damage and rupture field. No permanent terrain deformation.
## QA
Run tests/biological-intelligence.test.cjs and existing tests, then Chromium workflow. Offline game and Studio share source.
## Next
Threat-aware positioning, active defense/counterplay, biome-specific attacks, terrain response and spatial audio. Physical visual/device QA remains necessary.

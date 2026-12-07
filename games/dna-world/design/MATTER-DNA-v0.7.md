# Matter DNA & Weapon Delivery v0.7

## Scope
Extend the existing Lumen Root Basin prototype with four weapon delivery frames, independently generated material genomes and property-based environmental reactions. Preserve v0.3/v0.5.1/v0.6 creature-rendering baselines. No per-creature or per-material-pair recipe matrix.

## Weapon layer
Blade = bounded arc, Pike = piercing line, Bow = moving projectile with nearest swept collision against creatures, material nodes and obstacles, Focus = radial energy. Switch with 1–4 or sidebar buttons. Weapon cooldown, damage, range, force, energy, memory echo and elasticity-driven knockback depend on body DNA, weapon form and material DNA. Weapon properties augment Q/R while preserving the skill's operator budget. Weapon portraits are procedural SVGs using material traits for silhouette, tint and ornament, not hand-held 3D geometry.

## Material layer
Six bounded properties: conductivity, cohesion, elasticity, memory, growth, density. A seeded base material generates trait variations. Reforge combines 60% sample + 40% equipped weapon material; one gathered sample is consumed. A sampled node cannot grant a duplicate sample. Inventory capped at 12; weapon forms are four starting tools, not a loot progression. Press E to collect a sample, F for non-mutating preview and confirmation.

## Rule layer
- Conductivity >= .70 and energy >= .55: discharge, nearby damage, cooldown.
- Memory >= .74 and sufficient impact/energy: store then release a later impulse; stored state expires.
- Cohesion <= .36 and impulse >= .53: accumulate strain, fracture when threshold reached, area damage.
- Growth >= .74 and energy >= .52: time-limited healing field.
Rules use property thresholds, not material family IDs. Signals are emitted by player weapons or non-self DNA skills; follow-up reaction damage does not retrigger environmental rules. Two completed reactions confirm each new law in the Codex. Relay/Relation discovery remains the fifth law. The eight fixed node positions are illustrative; node materials are seeded. No claim of procedural map or fully emergent ecosystem yet.

## Feedback and bounds
Procedural crystal/root/shale node art, reaction-specific effects, arrow trails, HUD, inventory and forge comparison. Optional synthesized sound unlocked by user gesture. Projectiles capped at 24, visual effects capped by existing engine, no recursive material reactions. Old v0.4–v0.6 saves acquire starter weapons and a material field on loading; samples/forge/discoveries persist; transient projectiles do not.

## Next gates
Complete 12+ law library with combinations and solver validation, procedural regions, alternate solutions, ecological responses and full real-browser visual/playability/performance QA. Need balance testing (healing fields, projectile collision, repeated forging) and full weapon attachment/rig if required by the final art direction.

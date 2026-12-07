# Skill DNA and living motion — v0.6
## Purpose
Make DNA affect tactical play, not just the appearance of an organism. Keep the approved v0.3 static morphology and v0.5.1 archive; all current changes are built on the same deterministic genome.
## Skill compiler
The compiler consumes seven core values plus phenotype traits. It ranks cast-shape scores using core and morphology weights, then selects bounded effect operators. Q signature has budget 6 and R secondary has budget 7. A non-self cast starts with damage (cost 3), followed by ranked complementary operators; at most 3 operators. Damage, shield, slow, delayed echo, heal, and displacement are registered independently. No per-species or per-pair recipes.
- Arc/Crescent: forward sector with bounded range and angle.
- Beam/Lance: oriented rectangular line, finite width and length.
- Radial/Nova: circle centered on caster.
- Chain/Weave: aimed initial target, up to four targets, decreasing damage by 22% per hop. No repeated targets.
- Self/Aegis: protective or regenerative expression.
Core weights and inherited morphology determine targeting and parameters; top core contributions, energy cost, cooldown, and effects are shown in UI. Values are compiled at runtime and not selected from a preauthored skill list. The compiler's shape + operator sequence is a mechanism signature, not a guarantee of 82 wholly distinct hand-designed abilities.
## Combat integration
Player Q and R consume energy and independently cool down. LMB/J remain basic attack. Enemy Q expressions are telegraphed before execution; lower effect multipliers and separate cooldown keep prototype combat manageable. Shield, slow and echo resolve through the engine and do not recursively cast new skills. Echo queue capped at 16, effect queue at 160. Boss protection still depends on disabling relays. Mutation recalculates Q/R and previews the new expression before acceptance.
Save data remains compatible with existing v0.4/v0.5 fields; missing status and reserve timers initialize safely. Transient cast warnings and echo events are not resumed from a save.
## Living motion
Six walk/flight/swim/hover poses and three strike poses derived from existing rigid mesh groups. Wing hinges flap, arms counter-swing, tails and tentacle roots rotate; body yaw/squash/bob reflect locomotion profile. This is procedural posing, not multi-joint inverse kinematics or fluid/air physics. Runtime uses cached sprite rasters at 240px; high-detail lab previews at 720px. Canvas crop retains projected ground anchor to limit sprite jitter. Cache capped at 160 images, pending bake requests capped at 36.
## Acceptance and next steps
Retain 16/16 original comparison rasters. Render all twelve body plans for ten pose indices. Validate deterministic compiler, operator budgets and spatial targeting; replay old saves and mutation changes. Complete IK, foot planting and more readable attack animations before final art approval. Extend delivery forms to four weapon archetypes with explicit interaction/reaction semantics, not per-weapon skill tables. Add audio and layered VFX, benchmark real browser performance, and add local laws beyond the current Relation basin.
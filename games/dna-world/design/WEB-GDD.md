# DNA World — Web Edition / Game Design v0.4
Status: approved direction (2026-12-07); gameplay implementation is a vertical slice, not the finished game.
Source: April 2026 GDD + the December approved Visual Genesis Lab v0.3.

## 1. Vision
Systemic Action RPG + knowledge-based exploration + expedition roguelite. The player is a living entity generated from DNA, not a creature collector. Explore a world governed by consistent laws; learn by experimentation, overcome environmental and combat challenges, adapt with meaningful trade-offs, and leave a persistent imprint. The game should produce an unexpected outcome that remains explainable. Long-term campaign with short expeditions; single-player PC web first. No online service or runtime generative-AI requirement.

### Success and endings
Local objective: survive and resolve each biome anomaly. Medium term: shape a viable personal build and discover environmental laws. Long term: understand seven universal cores and confront the source of the world's instability. Choose restoration, symbiosis, or transformation (not a morality score). Chronicle records observable changes and relationships; final reflection describes the actual journey. This long-term narrative framing is a new design proposal, not yet implemented.

## 2. Unified DNA model
Seven cores in order: Energy, Form, Time, Stability, Mutation, Relation, Memory. All values bounded 0–100. Seed + schemaVersion + stable genome ID reproduce expression. Use data-driven registries instead of per-entity conditional logic. Core supplies quantitative bias; traits describe functionality; operators describe execution; expression maps gameplay state to morphology, animation, effects and audio. Hierarchy: Core → primitive operators (emit, absorb, bind, transfer, divide, delay, repeat, store, transform, decay, replicate, displace) → composite mechanisms → genome → entity. Keep simulation data independent of presentation.

Entities: player, creature, material, plant, weapon, skill, environment, anomaly, NPC, faction and event. Non-creature material DNA will expose functional and expression traits; it is not required to have an anatomical rig. Do not average unrelated traits blindly. Express trait at compatible anchors with anatomical limits, dependency resolution and resource budget. Record seed, generation, bounded immediate source IDs and compact ancestry; no unbounded full ancestor tree. Recombination is per independent gene, not pre-authored offspring or family pair matrix.

Core effects: Energy = output/cost/heat; Form = shape, reach and structural traits; Time = timing and repetition; Stability = resistance/control; Mutation = adaptation/variance; Relation = propagation/linking; Memory = echo/history. Define reaction priority and deterministic ordering. No infinite chain, repeated trigger or uncontrolled cloning. Game and render must derive from the same genome.

## 3. Player loop
Choose origin, combat tendency, birth environment; generate seed-driven body and signature skill. Explore → observe → experiment → discover → overcome anomaly → choose mutation → witness consequence. Encounter goals are concrete: access routes, stabilize a field, defeat or bypass a guardian, secure resources. A weapon/attack delivery method changes the expression of skills, not the player's class. Combat readable and responsive: movement WASD, attack LMB, DNA pulse Q, dodge Space, interact E; codex accessible. Later game adds weapon stances, multiple skills, aim modes and mobile control.

Mutation rewards express both gameplay and appearance. Every strength has a cost, and the player can reject a proposed change. Repeated actions affect mutation pressure, not a forced irreversible class. World adaptation is local and telegraphed, never an automatic global hard counter.

## 4. First biome: Lumen Root Basin
A connected living forest. Relation law: live conduits carry part of the impact between bonded creatures. Observe pulses after hits; verify the hypothesis by severing a relay and comparing damage. Relays are local and visibly linked. Restore a disrupted network via sufficient interaction/energy or confront its guardian. Initial vertical slice uses one deterministic level, two relays, connected creatures and a guardian; objective completion is defeating the guardian after disabling relays. Later add a genuinely nonviolent restoration route and ecology simulation. Discoveries persist in a Codex. Failed experiments should still teach players; a tooltip must not reveal the complete answer before observation. Examples for later biomes: Glasswater (form imprint), Memory Ruins (delayed echo), Still Dunes (stored motion), Rift (conditional mutation).

## 5. Visual design: keep v0.3
Organic fantasy, dark jade/ivory/obsidian materials with warm or cool coherent accents; controlled lighting, readable silhouettes and composition. v0.3 approved baseline is immutable under prototypes/genesis-v03.html. Visual renderer reuses swept surfaces, fitted carapace leaves, rig pivots and seeded materials. Preserve continuity at joints and artistic quality. No per-combination assets. Runtime meshes generated from compact genome, cached only when expression changes. Gameplay uses cached sprite views from the same mesh initially to support low-end CPU; future 3D renderer uses the same geometry and adds skeletal animation/IK. This is not a new visual style.

Bounded archetype library (3 already implemented, 9 planned):
| Frame | Anatomy | Anchors/locomotion |
|---|---|---|
| Vesper | quadruped predator | spine, neck, shoulder, hip, tail, four legs |
| Nacre | serpentine | segmented spine, crest, fins, optional short limbs |
| Aegis | arthropod | segmented shell, limb pairs, claw |
| Aural | humanoid | pelvis, torso, arms, feet |
| Zephyr | avian | shoulder wing sockets, keel, tail |
| Abyssal | aquatic | dorsal/pectoral fins, propulsion tail |
| Mycel | botanical | root/branch growth anchors |
| Lithos | construct | articulated mineral joints and core |
| Veil | ethereal | floating nucleus, tendrils and orbit |
| Cephal | tentacular | radial arms and mantle |
| Flux | amorphous | continuous deformed volume |
| Chorus | colonial | bounded swarm of linked units |

Each frame uses shared trait registry: limbs, fin, shell, tail, jaw, claw, spread, elongation, crest, bend, then additional wings, tentacles, joints, locomotion, surface, asymmetry and emission. New anatomy must have explicit anchor and size/weight metadata. Shared expression rules, NOT recipes for pairs. For a new frame add a seed template, skeleton/body path, supported anchors and art tests. Generalize the current three-entry ancestry vector to stable keyed frame IDs, retain a v0.3 migration. Reject unsupported expression or choose a safe compatible phenotype; do not delete the functional gene. Keep colors unified in linear color space eventually; avoid visual clutter and floating accidental pieces. Every body must look designed, not randomly assembled. Inspect contact sheets of 100 consecutive seeds, include 20-generation and multi-source lineage, compare all angles and motion. No cherry-picked results.

## 6. Simulation and progression
Fixed-timestep combat, deterministic seeded layout/encounters, data-driven effect handlers, bounded event queue. Resolution: action → target/geometry → base damage → reaction → state/mutation → world events → journal. Reaction depth/trigger budget. Entity-local cooldown and status timers; spatial partition when needed. Relation propagation from origin only (no recursion); effects visually attributable. Stability reduces damage at bounded rate. Time influences cooldown; Mutation affects offered changes; Memory can later store/replay ability history.
NPC/faction remembers witnessed actions; ecosystem uses aggregate resources and populations outside nearby chunks. No need to simulate every individual off-screen. Regional state is independent of camera. Defeated enemies leave recoverable genome material. Genotype and phenotype are separate, but never contradict functional capability.

## 7. Technical decisions
Start dependency-free ES modules/plain browser scripts to preserve portability/offline, use isolated core simulation and renderer APIs. Later TypeScript migration and Vite, WebGL2/Three.js or custom renderer only after measuring. Author data in JSON/TS registries. Save local versioned snapshots (IndexedDB planned; localStorage for small prototype). No secrets or external network. Hash-based visual cache; invalidate on morphology/material change. Target 60 FPS on representative desktop and 30+ on lower tier; benchmark actual hardware, do not claim without evidence. Cap local active entities and effect pools. Large world uses chunks. Provide keyboard, touch later, reduced motion, readable UI, deterministic tests.

## 8. Scope
Vertical slice: one biome, current 3 frames, generated sprites, one attack + DNA pulse, dodge, relays, codex, 1 guardian, 1 mutation path, victory/death/restart, local save. No need for 12 frame implementation before playability. Full production later: 12 curated frames, weapons/skills grammar, three biomes and ecology, NPC/faction, multiple endings, procedural region validation, infinity and lab modes. Do not mistake the vertical slice for completed game.

# Biological Combat v0.16

## Innate anatomy
X casts one organ ability compiled from the inherited morphology and seven Core values. Nine organ expressions: bite (two delayed wound ticks), claw (push), tail (wake), wing (wide gust/wake), root (slow field), tentacle (pull), shell (ward/debris), colony (chain/echo), core (heal/bloom). Organ selection uses scored traits, not species-pair tables; damage/range/cost/cooldown deterministic and bounded. Independent of equipped weapon. Uses existing aimed arc/beam/radial/chain selection and material reaction dispatcher. Shared cast lock and dodge cancel; cooldown consumed on initiation, half energy returned on cancellation. Q/R and weapon forms remain unchanged. HUD, mutation preview and Studio expose X.

## Environment
At most six temporary bio fields; wake/debris/entangle slows organisms within a fixed logical radius, bloom restores player vitality; boss rupture pulses damage only when player remains within its boundary. Matter nodes can receive organ-generated energy or impulse through existing 11-law system. Fields expire, cannot recursively create fields, and are cleared from save. No permanent terrain deformation or new collision geometry.

## Guardian
Protected while either relay active. After both are severed: Exposed (HP >65%), Resonant (30–65%), Unbound (≤30%). Deterministic alternating sweeps, line attacks, radial pulses and targeted rupture in phase III. Warning locks origin/aim for 0.92–1.12 s; movement or dodge can avoid impact. Transition cancels previous plan; no forced immunity or HP floor after relays. Existing knowledge restoration pacifies the guardian and clears its warnings/hazards. Actual world AI, not a Studio-only script. Three controlled Studio trials start at representative HP; ordinary player progression remains unchanged.

## Presentation
Anatomical emitter selection bypasses equipped weapon for X. Nine visual delivery styles, local field markers, phase feedback, morphology-based dodge/hit/collapse transforms. Tail/branch/root sockets derive from mesh and rig. Ordinary defeated bodies kept as bounded temporary render snapshots (8 max, 1.25s), not living actors. Short terminal collapse view on WebGL2. Synthesized organ/guardian/motion sounds use existing voice cap, no recorded assets. Existing locomotion solver and LOD retained; not full bespoke animation assets or physical IK. 2D fallback shows logical warnings/fields.

## QA
Deterministic organ compilation, actual release/damage and all nine expressions across 12 base frames, 132 ordered hybrid genomes, reaction transforms, cancellation, terrain field duration, save migration, guardian phases, locked warnings and pacification. Chromium workflow compares exact previous baseline at fixed resolution, loads standalone HTML and reviews organ/guardian/reaction modes. Full physical device performance, audio listening, hybrid contact and complete campaign balance remain open.

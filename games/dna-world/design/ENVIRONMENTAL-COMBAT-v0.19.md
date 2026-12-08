# Environmental Combat v0.19
Regional Guardian patterns retain first-phase attacks and the initial phase-three rupture for backwards compatibility. Each region introduces one exclusive skill in phase II and repeats it in phase III.
| Region | Skill | Geometry and effects | Counter |
| --- | --- | --- | --- |
| Lumen | Living root cage | Locked radius 76; slows and damages inside for 3.5s | Impact >=65% at field center |
| Glasswater | Prism recall | 180-unit beam plus a marked radius-64 memory field; periodic energy drain/damage, 3.3s | Energy >=65% |
| Still Dunes | Gravity well | Locked radius 84; pulls towards center, slows, pulse damage, 3.8s | Impact >=78% |
All warnings lock aim and last 1.12–1.22s. New hazards share the existing six-field cap. Avoid or counter fields with actual attacks; projectile counters use their traveled segment and never pass through an earlier collision. No automatic counter from a weapon merely being equipped, and no false material law discovery. Restore/conquer clears guardian hazards. Fields remain transient and are not saved.
Morphology and seven Cores determine continuous resilience (8–45%) to the region-specific periodic effects. Initial hit remains unchanged. Root: branch/stability/claw/shell; memory: Memory/Stability/mineral; inertia: shell/mineral/legs/Stability. No categorical immunity.
VFX uses the existing bounded WebGL geometry buffers, with dedicated root branches, prism structures, gravity strands and hazard-break effects. Fallback 2D retains logical shapes. Stereo panning is camera-relative with distance attenuation; each active voice retains its own pan. Audio remains synthesized and optional, 24-voice cap; not HRTF or occlusion. Studio regional trials use actual Guardian simulation.
Known limits: no persistent destruction, elevation or physical terrain mesh deformation. No measured physical-device FPS or human audio review. Next: destructible cover, local material topology, proper stagger/collision and biome-specific ecology.

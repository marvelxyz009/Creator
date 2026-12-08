# Visual Overhaul v0.26
## Renderer and material
The 12 existing procedural body plans remain intact. Genome mineral and Stability alter material roughness/metalness; extra close-LOD dorsal ribs follow the swept torso geometry without adding rig groups. Main WebGL2 shader uses the existing material atlas and bounded derivative-based surface relief, with no extra texture sample or pass. Performance shader stays vertex-lit. Solar direction now changes continuously with the simulation clock, shared by shading and the actual shadow pass; fog density follows regional haze. Emissive material and warnings retain visibility. 
## Camera and motion
A conservative finite-height cylinder represents each live cover object for camera clearance, independently of gameplay collision. Camera raises its elevation when very near an obstacle and otherwise shortens the arm, recovering smoothly when clear. Destroyed cover is excluded. Studio retains its inspection camera. Actual game gait fades in/out with bounded exponential transitions; existing IK/grip logic, action timings and locomotor injury effects remain. No full motion capture or per-foot world contact solver.
## Landscape
16 bounded distant scenic clusters per biome outside the walkable rectangle; forest trees, glass spires or mineral cliffs. Static low relief landmark stonework within the map; no new collider or playable elevation. Distant scenery is frustum culled and omitted from shadow passes. Existing map boundaries, seed positions and save formats stay unchanged.
## Audio
Optional synthesized regional ambient details and footsteps/wing/swim movement sounds. Actual displacement, not movement flags, drives footfalls; ignore teleports, paused clocks and dash movement. At most three actors sampled, 24-voice existing cap, no new external media or looping audio. 
## QA
Unit cases for camera clearance and recovery, changing solar direction, gait, displacement audio, all 12 model geometries, previous GPU mock/presentation/UI tests, and real Chromium day/night captures with previous baseline. No measured physical-device FPS or human visual/listening sign-off yet. Ground remains flat for actual gameplay.

# v0.12 QA

- 86 GPU/data/mock GL checks: LOD, worker-ready buffers, shadow/bloom profile switches, camera and weapon forms, weapon and ability windup/release, dodge cancellation, save cleanup.
- 300 analytic limb target solves preserving both segment lengths; 48 procedural mesh cases across 12 frames and two LOD tiers with finite packed vertices, valid indices and bounded weights. 3,196 fractional-weight vertices in sample. This is data validation, not a guarantee of collision-free hand contact.
- 64 actual engine VFX-review cases: 12 frames × five shapes plus four weapons. Non-self abilities damage training targets, self ability does not damage them, basic damage starts after windup.
- 73 UI checks over 225 mocked animation frames, zero errors. Includes compatibility and mocked 3D rendering, graphics/camera/motion controls, switching renderer, and exact equality of all 11 inline scripts with modular source. VFX Lab shares final modules.
- Memory integration regression: 27 assertions; biodiversity regression 419 assertions, 100 sampled hybrid mesh builds.
- Actual Chromium/Xvfb/SwiftShader isolated shader test: five exact new shader programs linked; 28,942-triangle Aural, nine groups, 36 weighted parts; one 768 shadow framebuffer plus three color framebuffers; additive ribbon fixture, blur and composite; WebGL error zero, nonempty pixels, no page errors. Separate actual Blob Worker generated and transferred GPU-ready typed buffers for 9,354 triangles (472,784 bytes), finite and correctly indexed. Isolated shader fixture screenshot is not a full game screenshot.
- Optional `node scripts/browser-check.cjs` script for local Playwright real-browser screenshots/GL checks. Syntax checked, not executed in this environment.

## Limits
The final private GitHub bundle was not run end-to-end in a real browser here, because the local browser/container could not fetch the private raw source. The actual isolated tests verify shader and worker primitives only; mocked UI/GL tests do not establish physical GPU FPS, animation quality, audio or complete real-game playability. Use Performance if Balanced is too heavy. Shadows and bloom have GPU cost. Additional on-device benchmark and art review are required.

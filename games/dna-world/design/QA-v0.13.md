# v0.13 QA — Core Awakening

Final tested build: 875c5033f0f8d262d9f23a64c1498bcb4c5c3445. GitHub Actions run 47981335792, job 147191095530, completed successfully. All Node test suites passed; 87 GPU/mock GL assertions, 165 Core signature/review assertions, 72 rig samples, 73 UI assertions, previous regression suites. Actual Chromium with SwiftShader passed offline file URL startup, movement, casting, graphics profile, seven Core renders and VFX Lab actual damage; GL error 0, no page errors. Artifact 16133251435 contains the exact committed game and lab HTML, screenshots and report.json. Git blob hashes verified: play 9deed5f46e209e8ea31d514892c324a5269683c3, lab f14ce4e32bc1949535a9754c4f91acd82f301bcd.

## Same-runner paused-scene benchmark
Baseline v0.12 e74fa576059402a31839c00c41e93f88799c76b8, final v0.13, 1440x900 viewport, Chromium/SwiftShader, same starting seed, cached meshes. Samples small (20–30 frames per profile); software rendering, not physical hardware.

| Mode | v0.12 p50/p95 ms | v0.13 p50/p95 ms | median submitted triangles old/new |
|---|---:|---:|---:|
| Balanced | 383.3 / 433.4 | 366.7 / 383.4 | 226100 / 104330 |
| Performance | 250 / 266.7 | 266.6 / 333.3 | 113366 / 64054 |

Balanced median triangles down 53.9%, p50 down 4.3%. Performance triangles down 43.5%, but p50 increased 6.6%, p95 increased 25.0% in this run. Profiles also have adaptive resolution: 75% baseline vs 65% final Performance. Thus no universal FPS improvement claim. First v0.13 run (before final terrain/harness art) also passed, but its timing differed; final table reports only final build. The short comparison is noisy, not a production device benchmark. Need profile physical GPUs and reduce draw-call/fragment overhead further.

Final art pass softened curved routes and extended ground backdrop, moved animal mount from near head to torso; no physics changes. Actual screenshots confirm current render but no guarantee of collision-free weapon contact or commercial-quality art. Story and Infinity unchanged.

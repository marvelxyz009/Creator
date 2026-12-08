# v0.14 QA — Creature Studio

Final tested build 0f1482f408e71d3e71792b4f1daf67db88b2e994; GitHub Actions run 47983934318, job 147199786993, success. Artifact 16132968700 contains final game and lab, screenshots and report.json. Exact Git blob hashes: play.html 2740d362413822eb421587285d40a9fbb44ceda9; studio 8f442e51d6bcb44ec4e51aa4b7bdb7efff816ec1. Both extracted files verified against these hashes.

## Verified
- All repository Node test suites for DNA World passed. 656 presentation assertions (atlas, ten action curves, model bounds, 24 studio mode cases and original attack timing), 87 GPU/mock checks, 73 UI checks and existing regressions.
- Real Chromium via Ubuntu 24.04 / SwiftShader: exact file:// standalone start, move, Q cast, quality switch, lab beam damage, all seven Core displays, all twelve studio body-frame selections, locomotion at frame 39 and four basic weapon preparation/release sequences. Zero reported page errors and WebGL error 0 at test checkpoints. Captured eight specimen screenshots and weapon/ability screenshots. This is smoke coverage, not a complete campaign playthrough or exhaustive pixel/weapon-contact verification.
- Reviewed specimen gallery and bow windup/release images. Surface grain and articulated presentation are visible; light shell highlights remain overly bright and some anatomical forms still look simplified. No universal collision-free weapon placement or commercial art quality claim.

## Fixed-resolution same-runner benchmark
Baseline v0.13 875c5033f0f8d262d9f23a64c1498bcb4c5c3445; final v0.14. 1440x900 viewport, same initial seed and paused scene, cached meshes. Benchmark copies of both versions disable the adaptive resolution branch equally. Actual file URL smoke uses unmodified final HTML.

| Profile | v0.13 p50 / p95 ms | v0.14 p50 / p95 ms | Samples old/new |
|---|---:|---:|---:|
| Balanced, fixed 100% | 599.9 / 716.7 | 433.3 / 600.0 | 13 / 20 |
| Performance, fixed 75% | 333.3 / 450.0 | 283.3 / 316.6 | 23 / 29 |

Median frame interval improved 27.8% Balanced and 15.0% Performance; p95 improved 16.3% and 29.6% respectively in this run. Submitted triangles increased moderately due to extra surface geometry/coarser terrain chunks (Balanced median 104330→110680; Performance 64054→68452). Median draw count reduced 18→17 and 14→13. This is a small noisy software-rendered scene comparison; not a physical GPU FPS claim and not a full-game benchmark. Further actual-device performance testing and art/IK/contact polish remain necessary. No new gameplay or story/Infinity features.

## Reproduce
Run `node tests/presentation-dna.test.cjs`, all remaining tests, and `DNA_COMPARE=1 DNA_SOFTWARE_GPU=1 node scripts/browser-check.cjs` with Playwright installed. For physical GPU testing omit DNA_SOFTWARE_GPU.

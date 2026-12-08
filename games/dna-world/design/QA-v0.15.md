# v0.15 QA — Living Anatomy

Tested exact build a3b9d2966a8cbbbcde6876bacb0681f10dbd6010, GitHub Actions run 47986904291, job 147209615645. Deterministic tests and actual Chromium/SwiftShader browser smoke passed. Artifact 16134767508. Extracted and verified exact Git blob hashes: game a1011c4cc08a5434a19bff8c11cbf5da89ea8e47, studio d86d28a07a7a0b29863ed8e51cf0194dc47f2f5f.

- 411 new assertions, 72 mesh samples, 318 anatomical sockets. 87 GPU mock checks, 73 UI checks, all prior Node suites passed.
- Actual browser: offline game startup/movement/Q, four weapons, seven Core effects, twelve specimens, locomotion, 3-attack replay and world-space emitter diagnostics. Three blade strikes totaled 100.116 damage against fixed training targets. Zero GL errors at checkpoints and no page errors.
- Same-runner comparison with v0.14, paused starting scene, fixed resolution 100%/75%, 13–30 samples max: Balanced p50 433.3→350.0 ms, p95 450→383.3 ms; Performance p50 233.4→233.2 ms, p95 300→250 ms. Balanced median interval improved ~19.2%; Performance median effectively unchanged. Additional geometry raises triangle count. Small noisy software benchmark, not actual GPU FPS. Full campaign not exercised.
- Actual specimen screenshots reviewed: reduced bright clipping, additional joint/torso details; darker lighting on some palettes and simplified proportions remain. No claim of universal precise contact, realistic anatomy or commercial-grade art.
- Local container failed to resolve GitHub raw source; after extracting the CI artifact, local Chromium blocked file URL by administrator policy. CI file URL test passed; no local physical GPU benchmark. No narrative/Infinity changes.

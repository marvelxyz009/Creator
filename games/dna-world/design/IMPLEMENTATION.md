# Implementation roadmap / acceptance
Work in order. Preserve approved v0.3 and add new files; do not rewrite functioning features just for novelty. Review screenshots and runtime behavior after each milestone.

| ID | Task | Dependencies | Acceptance |
|---|---|---|---|
| DW-00 | Archive exact approved prototype + GDD | none | Git blob matches v0.3; lab runs offline |
| DW-01 | Extract visual genome API | 00 | Seed, genes, lineage compile to same morphology; render transparent sprites from approved meshes; no pair recipes |
| DW-02 | Fixed-step gameplay core | 01 | Deterministic combat, bounded timers, movement, aim, dodge, damage and death |
| DW-03 | Lumen Root Basin playable | 02 | Traversable map, linked creatures, relay severing, guardian, restart, clear goal, codex evidence and success |
| DW-04 | Genome mutation | 01–03 | Collect, inspect, accept/reject; gameplay + mesh expression change; bounded ancestry; save/reload |
| DW-05 | Browser QA | 01–04 | Desktop keyboard/mouse, UI readable, no fatal errors, actual screenshots and automated tests, record CPU/GPU limits |
| DW-06 | Frame registry & v0.3 migration | 01 | Stable keyed IDs, generic anchors, preserve old seeded specimens, test 100 generated morphs |
| DW-07 | Curated 9 additional base frames | 06 | All 12 frames individually reviewed; no per-pair fusion; sensible inherited traits in ≥100 samples |
| DW-08 | Improved pose/rig and material system | 07 | IK foot placement, wings/tentacles/hover, smooth surface connections, attack readable, LOD |
| DW-09 | Core operators + skill DNA compiler | 02,06 | Budgeted operators, triggers, deterministic validation, visible provenance |
| DW-10 | Weapon delivery and VFX DNA | 09 | 4 weapon classes, shared operator-based VFX/audio; distinct tactical behaviors |
| DW-11 | Rule grammar and codex | 03,09 | At least 12 local rules; evidence, hypothesis and test; solver validation of generated objectives |
| DW-12 | 3 procedural biomes | 11 | Traversable seeds, no unreachable required node, telegraph local laws, multiple routes |
| DW-13 | Ecology, adaptation | 12 | Local pressure and population reaction, meaningful new opportunities; stable simulation budget |
| DW-14 | NPC/faction & memory | 13 | Witnessed event ledger, attitudes, actual world effects, not random flavor text |
| DW-15 | Story & endings | 14 | Restoration/symbiosis/transformation emerge from state; clear objectives, chronicle |
| DW-16 | Infinity / Lab integration | 11–15 | Replay seed, export genome, generated rule combinations validated |
| DW-17 | Performance/mobile/release | 05,16 | Real-device profiling, LOD, responsive touch, versioned saves, accessibility, release review |

Status: DW-00–04 implemented at prototype scope. DW-05 partial: 20 deterministic engine assertions, actual-genome relation/shield/recombination smoke checks, and isolated Chromium CPU-raster test of 16 views (3 pure frames and 1 hybrid) plus one walk pose; 16 mocked-DOM UI integration assertions (85 frames, no errors), and exact standalone/modular script equality verified; full real-browser gameplay pass and device benchmarks remain open. DW-06 implemented at prototype scope (keyed 12-frame registry, old family and ancestry migration, 100 hybrid meshes checked). DW-07 has all 12 frames implemented and rendered, but remains partial until the nine new models pass art review and full locomotion/connection tests. DW-08 partial: six locomotion phases, three attack phases, separate wing/tentacle/arm/tail motion and ground-anchored cached sprite rasters. Chromium 120 poses verified; full IK, collision-safe skin deformation, locomotion physics and art pass remain open. DW-09 implemented at prototype scope: deterministic budgeted Skill DNA compiler, five cast shapes, six composable operators, Q/R, enemy skill telegraphing, mutation skill preview, bounded echoes and status timers; 2,048 compiled skills tested. DW-10 implemented at prototype scope: four weapon delivery forms including swept projectiles; material trait augments, crafting, procedural portraits, distinct VFX and optional synthesized sound. Full visual polish, weapon rigging and real-browser/audio QA remain open. DW-11 implemented at prototype scope: 12 local laws including Relation, bounded signal propagation between material nodes, repeat-test evidence, two required local phenomena per zone, material solver. DW-12 implemented at prototype scope: three seeded regional templates, jittered terrain/obstacles/encounters, reachability checks over 300 layouts, restoration/conquest routes, progression and persistence across regions. Full real-browser balance/visual QA and broader procedural topology remain open. DW-13 implemented at local prototype scope: seeded wild population, gene-derived roles, finite nutrient reserves, hunting, fleeing, sharing, offspring recombination, bounded exposure adaptation, symbiotic imprint, local persistence and regional carry. Multi-region continuous simulation, extinction/recovery and real-browser balancing remain open. DW-14 implemented at local prototype scope: three factions, nine seeded stationary envoys across three regions, witnessed/private/public/reported event ledger, bounded personal and faction reputation, verified contracts, finite support, regional chronicle and save migration. Autonomous social simulation and faction wars remain open. DW-15–17 remain planned. Next: story and endings tied to actual campaign state, then Infinity and release QA. Continue DW-08 motion/IK polish alongside these gates. New work belongs in this folder until a dedicated repository is created by the owner.


## v0.11 presentation-first decision
Prioritize real 3D, performance, and combat feel per player feedback before DW-15/16. DW-05/08/10/17 are advanced at prototype scope: WebGL2 packed rigged meshes, LOD, worker, camera, weapon socket meshes, trails/shape VFX, timed casts and fallback; real Chromium shader and worker primitive checks completed. Full device and real-browser gameplay QA, IK, advanced environment art and VFX filmstrip review remain open. Story/Infinity remain planned.


## v0.12 combat presentation
DW-05/08/10/17 further advanced at prototype scope: weighted two-bone limb deformation for upright/rooted rigs, wrist/two-hand support and biological mount, local shadows/bloom, richer biome geometry, quality and reduced motion, GPU-ready worker buffers, timed basic attack, impact feedback and synthesized transients, isolated VFX Lab. Local browser script provided. Full game hardware benchmark, actual playthrough, collision-safe universal IK, mature art/audio, story and Infinity remain open.


## v0.13 Core expression and performance
DW-05/08/10/17: articulated quad/arthropod/hybrid legs, model bounds, smoother heading; distinct Core effect grammar, operator markers, local lighting; chunk/frustum culling, half-rate Balanced shadows and adaptive quality, real-browser CI and frame-time benchmark. Narrative/Infinity remain deferred.


## v0.14 creature studio and lightweight rendering
DW-05/08/10/17: deterministic surface atlas and fitted micro-seams, specialized vertex-lit Performance shader, static/rigged paths and reduced uniform payloads, anatomy-aware ten action curves and animated bow, isolated model/locomotion studio, real-browser fixed-resolution comparisons. Need device benchmark, deeper art pass and full IK/collision QA; story/Infinity unchanged.


## v0.15 living anatomy
GPU-only fitted ribs/jaw/joint details, highlight/bloom control, anatomical and weapon emitter sockets, pose-attached charge/beam/chain, visual projectile transition, buffered attacks and sequence review. Existing damage rules unchanged; full contact/IK and device QA open.


## v0.16 biological combat
Nine deterministic organ expressions (X), temporary environmental fields and three-phase Guardian after relay severance. Knowledge pacification retained; anatomy-specific evasion, hit and death posing, bounded corpse snapshots, synthesized organ/guardian audio, controlled Studio trials. Q/R and weapon formulas unchanged. Need real-device balance/audio/IK and campaign validation.


## v0.36A DW-15 narrative closure (development)
Evidence-gated final legacy choice and persistent reflection added after the three existing regional victories. Does not change routes or simulate additional outcomes. Journal displays requirements. Seven-core story/source encounter, full playthrough and browser acceptance remain open; DW-16/17 remain open. See latest checkpoint in LIVING-CIVILIZATION-v0.35.md.


## v0.36B DW-15 seven core principles (development)
Actual confirmed laws map to seven distinct core principles, displayed in journal/HUD/ending and derived from carried discovery evidence. No mandatory extra grind for existing victories. Controlled engine experiments in all three regions verify all seven; source confrontation still pending.


## v0.36C1 DW-15 source feedback chamber (development)
Interactive optional terminal source investigation after seven evidenced cores and full campaign: real material stimuli, finite reserve, timed storage/decay, instability and linked transfer, persistent deterministic replay, failure/retry. Regional victories and final reflection unaffected. Bounded gameplay prototype, not yet a traversable or cinematic source confrontation. Browser controls and physical-device review remain open.


## v0.36C1 QA (development)
State-driven source network display and localized accessible updates; dedicated real-browser journey/core/chamber scenario added. Fixture validated against the full engine; native 2D/WebGL2 execution pending. No claim of final source arena completion.


## v0.36C1 balance and retry (development)
New chamber attempts have reserve 42 and an explicit active restart; original unversioned traces retain reserve 34 until restarted. Completed attempts cannot be rewritten. Controlled 12-frame/seed sweep covers a five-energy wrong action before the standard sequence. Native CI and direct visual/device review pending. Next: world-space source confrontation (DW-15), then DW-16 and DW-17.


## v0.36C2A spatial source field engine (development)
A transient encounter reuses inherited motion, committed basic weapon windup, actual spatial targets and cover. Contact with the active node alone advances the canonical source trace; actual reaction state is displayed from replay. This engine slice is not yet exposed by the player interface. Next: integrate WebGL2/2D field controls and browser tests, then assess DW-15 completion.


## v0.36C2B physical source field UI (development)
Player can choose physical exploration directly from the terminal; shared canonical material state, separate world-space motion and weapon delivery, 2D/WebGL2 render paths, reserve/hint controls and return to journal. First contact browser tests authored for both renderers. Keyboard/mouse prototype; touch, cinematic art/audio and native browser acceptance pending.

## v0.37A1 Infinity engine (development)
Parent: 4f08ff805a646ed07887e576f48b6c8bcc76a3b2. C2B CI 48494063234 passed deterministic and all eight native Chromium groups. Infinity v1 generates independent fresh-body stages from a base seed, stage, family and tendency; deterministic biome and two solver-validated available local laws, no campaign advance/rewards, exact retry and canonical save reconstruction. Engine and five bundles synchronized; source JS isolate [["353 world integration checks passed"]], 12/12 full ecology/memory save roundtrips, embedded scripts syntax checked. Engine API only, not yet exposed in player UI. Next: separate Infinity save slot, start/resume/replay/next controls, UI/browser QA and Lab genome exchange. Native visual/audio/physical FPS remain open. No main merge/release.


## v0.37A2 Infinity player integration (development)
Separate campaign and Infinity save slots, active-mode reload, menu/start/resume/replay/next, return to campaign, explicit terminal screens and stage HUD. Source journey, modular shell and standalone bundle synchronized; Creature Studios unchanged because no engine or studio-specific code changed. Browser regression authored for independent slots and actual navigation in both renderer configurations; native CI pending. Next: confirm CI (including terminal victory/retry and storage isolation), add generated-stage matrix to regression, then Lab genome exchange. No merge or release.


## v0.37A2 generated stage QA (development)
Added the 192-case full ecology/memory regression matrix for four base seeds (including uint32 endpoints), four stages (including maximum), four representative morphologies, three origins. Actual engine step, two solver-validated unique rules, exact stage identity and full save/restore, early-advance rejection. Local JS source isolate: 353 world integration checks passed; {"cases":192,"signatures":14} Infinity matrix passed. Not a substitute for browser or physical-device tests. Next: native A2 UI CI, then genome exchange with Lab.


## v0.37B1 genome exchange and current Lab (development)
Parent: 64918ffbc278212892668388ff66500e9ebcb217. A2 CI 48511506667 completed successfully. Campaign/Infinity export data-only current compact genome JSON; new offline Genome Lab v0.37 (historical v0.5.1 preserved) uses the current visual builder, validates bounded schema v2 JSON, previews imported body and allows adoption as a recombination parent and re-export. No campaign or Infinity save import, no live body replacement. Source-isolate 164 schema/identity/morphology/finite mesh checks passed, embedded syntax checked. Native browser download/import and actual pixel/audio/device QA still pending. Next: separate playable Lab trial for imported specimens, ensure campaign/Infinity save isolation, add browser exchange regression.


## v0.37B2 playable Lab trial (development)
Parent: caa2a043c3312f60d67e5b4d9e9b0ba5ac14553a. B1 CI 48521952209 succeeded. Isolated temporary trial accepts bounded genome JSON/file, exact imported genome without origin stat bonus, selectable seed/region, existing movement/combat/ecology, replay/exit, no writes to campaign/Infinity while trial active; original world is restored in memory. Source, modular shell, standalone and Lab synchronized. Actual source isolate: 79 engine and controlled UI/storage assertions; embedded script syntax checked. Engine and Creature Studios unchanged. Native browser exchange, direct visual/audio/hardware FPS and full playthrough remain pending. Next: persist UI isolation regression and real Chromium exchange QA, then DW-17. No merge/release.


## v0.37B2 QA (development)
Parent: 3a23713d159f5f9d4f2566a05a369427ffb5cb22. Persisted source-level UI/storage regression (including invalid import, mutation guard, no prior expedition and failed save), 84 Lab trial engine and UI isolation checks passed. Added native Chromium test for real download/import/recombination and isolated trial in 2D/WebGL2, movement, autosave, exit/reload and screenshots. CI workflow now triggers on Lab-only changes. Browser script syntax checked, native run not yet verified. Next: review B2 QA CI, then DW-17 input/accessibility and performance gates. No merge/release.


## v0.37B2 CI smoke repair (development)
Parent: 0efa346c8014f7c06822b4bccd309cddf7c034d9. CI 48532571385 failed at ui-smoke standalone/module equality because the new genome-exchange script made the previous hardcoded 11-module expectation obsolete. Updated actual smoke harness to load the exchange module and compare the entire source list, not a fixed count. Re-ran full UI smoke on exact fetched modules and standalone: [{"uiChecks":193,"simulatedFrames":481,"errors":[]}]. Native Chromium still pending. Next: verify replacement CI (all deterministic and nine browser groups), then DW-17. No merge/release.


## v0.38A1 touch input (development)
Parent: 36790a3de5261ed965e271c47c529e3fbd6c80d4. Genome Lab CI 48532916480 passed all nine Chromium groups. Shared fixed-step input with independent touch pointer ownership, analog movement, action/weapon controls, aim-only canvas touch, cancellation and visibility cleanup. Both modes and standalone updated; repaired standalone generator to embed genome exchange. DOM mock regression on actual modules: [[{"uiChecks":219,"simulatedFrames":481,"errors":[]}]]. Native touch, device layout, audio and FPS not verified. Next: native touch regression, cooldown feedback and mobile accessibility, then performance/quality gates. No merge/release.


## v0.38A1 touch HUD and native QA (development)
Parent: 4838339526e77a383f5a0979ea1dd5a5856fa06d. Touch health/energy, abbreviated skill feedback and weapon selection state restored to in-game HUD; aim-only regression now checks actual attack input. Full actual-module DOM smoke: [[{"uiChecks":223,"simulatedFrames":481,"errors":[]}]]. New Playwright CDP multi-contact mobile test for 360px/390px portrait, 2D/WebGL2, target size, movement, strike, cancellation, aim, equip and pause/reload state; syntax validated only, native results pending CI. Software GPU does not establish device FPS. Next: check CI and fix native mobile findings, then mobile accessibility/landscape and DW-17 performance. No merge/release.


## v0.38A1 native QA repair (development)
Parent: d347a03befb315a1c36196a52bbbcc5bb7298af9. CI 48553394541 deterministic tests passed; spatial Studio ran all seven controlled combat cases, but first live journey maneuver wait timed out; later native groups including touch skipped. Updated live journey QA to explicitly foreground/focus, sustain flight/dive and verify maneuver readiness before real keyboard input; records diagnostic state on failure. Native browser groups now run independently after successful browser setup, preserving each step's failure and overall CI failure. Script syntax and workflow gate count checked; actual browser result pending. No gameplay changes or claims of device verification. Next: inspect new CI, correct any actual touch findings, then mobile landscape/accessibility, reproducible build and performance. No merge/release.


## v0.38A2 short-landscape layout and touch accessibility (development)
Parent: 12f0581d75446946e337f82020c2627bce8d4d14. Kept a stable touch-layout class while paused, dedicated full-width compact landscape stage and six-column action grid with 44px targets, safe-area control placement and reduced-motion CSS transitions. Weapon selection now exposes aria-pressed and status descriptions preserve full source HUD text. Native touch suite now rotates each existing 2D/WebGL2 session, checks stage/target bounds, pause/resume sizing and screenshots. Actual-module DOM smoke: {"uiChecks":225,"simulatedFrames":481,"errors":[]}; 12 standalone modules exactly match sources; scripts syntax checked. Native geometry and screenshots not yet verified; physical FPS/audio open. Next: examine both A1 repair and A2 CI, fix browser failures, then build reproducibility and performance. No merge/release.


## v0.38A2 touch geometry repair (development)
Parent: 786db9deecb958edb3482319917dfac1e4e1c2cf. CI 48562769137 completed with deterministic tests passing, six of ten Chromium groups passing; touch failed at 360px (minimum target width 32.46875px vs 44px), spatial live maneuver, survey final legacy and genome exchange also timed out. Fixed the intrinsic-width flex squeeze using explicit grid columns, bounded left/right tracks, minimum 44px touch targets and wrapping the short-landscape header. Standalone and modular CSS synchronized; native touch assertions enforce 44px and portrait scroll bounds, include narrow IDs. Local Chromium 144 isolated representative CSS/DOM fixture reproduced 31.45px at 360px before and passed 44px minimum at 320/360/390 portrait and 800/844 landscape after the patch; not a full-game native test. Other three timeouts remain unresolved; inspect exact failure stage and address without weakening checks. Physical device FPS/audio and full playthrough remain open. No merge/release.


## v0.38A2 input lifecycle and disposable trial exit (development)
Parent: 8cb7bea6bf6b7635d2999a11886ad04107fc4ed0. CI 48576092705 passed all deterministic tests and eight of ten Chromium groups; spatial and habitat survey now passed, genome exchange and touch timed out. Stable portrait stage across pause/resume; explicit release of captured touch contacts on mode changes, and touch aiming focuses without scrolling. Disposable Lab trials may be exited even with a pending mutation, leaving the prior expedition untouched. Actual embedded-module UI smoke: {"uiChecks":230,"simulatedFrames":481,"errors":[]}. Native full-game results pending; device FPS/audio and visual acceptance remain open. Next: instrument native suites, verify CI and resolve remaining input failures, then reproducible standalone/Studio build and performance gates. No merge/release.


## v0.38A2 native input and genome diagnostics (development)
Parent: a3f4b303f0d6667cd72cb9d89a5640fc513ea9d4. Native touch now foregrounds the test page, scrolls the stage as a unit, verifies both real CDP hit targets before contact, logs a bounded pointer lifecycle trace and checks stable portrait pause dimensions. Genome movement now sustains the original real keyboard input until the unchanged movement threshold is actually reached (bounded timeout); both native suites report named failure phase, stack, game state and failure screenshot. Both script syntax checks passed; native execution remains pending and tests are not treated as passed. Next: inspect actual CI, then reproducible build and performance. No merge/release.


## v0.38A2 Lab Trial regression consistency (development)
Parent: 6c9a6802fd18a4f79c1a9c8149942342a6e8c115. CI 48588434588 failed deterministic Lab Trial UI because its older assertion expected disposable trial exit to be blocked by a pending mutation. Updated it to require exact prior-world restoration and unchanged storage even when discarding an undecided temporary mutation, while retaining the block on entering a trial from a pending campaign mutation and testing exit after defeat separately. Full Lab Trial test executed against actual embedded modules: [["65 Lab trial engine checks passed"],["86 Lab trial engine and UI isolation checks passed"]]. Native suites were skipped by the failed deterministic gate; not yet verified. Next: confirm new CI, inspect native failures, continue build reproducibility (previous bulk fetch hit connector call limit) and performance. No merge/release.


## v0.38B1 reproducible offline artifacts (development)
Parent: 111c1f4a73bcaf87b1aef1d14e0c03607779cb45. Executed the original generator against pinned source: play.html and 12 embedded modules byte-identical; Spatial, Mastery, Adaptive and Living Combat Studios byte-identical; VFX Lab stale (older engine, generated length 484613 vs tracked 469341 before regeneration). Regenerated VFX Lab from the current source and verified 9 embedded script syntax checks and 12 deterministic actual VFX controller scenarios. Genome Lab visual/exchange sources were already byte-identical; extracted a canonical template without altering its generated HTML. Added non-mutating --check mode and deterministic CI test for all seven offline artifacts. Tested actual play/VFX/Genome generation plus positive and one-byte negative check in an isolated virtual filesystem; remaining four Studios verified against the prior generator and unchanged source. Full Node CI and native pixel/audio/device FPS acceptance remain pending. Next: verify CI, resolve touch/genome native failures, then performance and release gates. No merge/release.


## v0.38B1 touch weapon recovery and native legacy focus (development)
Parent: ade42040c853f7d60eb822e22b13079971dfa437. CI 48589325944 completed: deterministic and eight of ten Chromium groups passed (including Genome Exchange); touch timed out at equip immediately after a real strike, survey timed out at final legacy keyboard interaction. The engine deliberately rejects switching while a weapon/cast/defense/maneuver is committed. Added live readiness diagnostics and accessible touch weapon lock feedback (state-change-only DOM updates every frame) without changing combat rules; browser touch now waits for actual recovery, and legacy QA foregrounds/focuses the canvas, retains the same victory assertion, and records failure state. Actual embedded-module UI smoke: [[{"uiChecks":236,"simulatedFrames":481,"errors":[]}]]; four script syntax checks passed. Native CI results, hardware FPS, visual/audio acceptance still pending. Next: verify both failed groups on new CI, then reduce per-frame layout reads and complete performance/release gates. No main merge/release.


## v0.38B1 canvas layout budget (development)
Parent: 2b41b562a003f66afd730ea83a2d609679a50c04. Recovered prior weapon-readout commit on the development branch using a non-force fast-forward; CI 48611935601 started. Canvas CSS size now invalidates through ResizeObserver, window resize, touch-layout and view changes; DPR change and no-observer fallback retain the original sizing behavior. Actual embedded-module DOM/canvas regression: {"uiChecks":247,"simulatedFrames":481,"errors":[]}; additional checks cover 60 stable frames with zero repeated main-canvas rect reads per renderer, observer portrait resize, window landscape resize, touch-layout invalidation and fallback without observer. Standalone source equality checked. This measures layout-read calls, not real GPU/CPU time or physical device FPS. No engine, geometry, gameplay or Studio source changed. Native CI for recovered weapon lock and survey remains to be confirmed; next: native viewport/aim consistency, GPU resize profiling and HUD/audio/device acceptance. No merge/release.


## v0.38B1 native canvas layout acceptance (development)
Parent: a267a6c8fb3ad89d7c9ef92d250b63b81db5a180. Local actual Chromium isolated CSS/canvas fixture executed the same observer sizing code at DPR 1 and 2: 60 stable frames each, zero repeated rect reads, parent-only resize and 844×360 landscape canvas backing correct, DPR capped at 1.6. Added real-game Chromium acceptance to existing mobile suite for both 2D and WebGL2, portrait and landscape; checks live overlay canvas size, DPR and zero overlay layout reads over 12 stable frames. Browser script syntax verified; full-game native execution not yet verified. GPU canvas resize optimization is intentionally separate (shared renderer and five Studios). Prior native CI still running; preserve it before advancing branch. No merge/release.


## v0.38B1 shared GPU canvas layout budget (development)
Parent: 65656fab9ea97d3a3efebdcf3ffcca6b65d0b052. CI 48611935601 passed deterministic and all ten native Chromium groups (including mobile touch and Living Habitat Survey). Prior two canvas/QA commits fast-forwarded to branch. GPU renderer independently observes CSS size; stable frames no longer query its rectangle, while DPR/quality changes still update pixel backing, view toggles invalidate and observer-less platforms retain reads. Observer disconnected on renderer stop. Source and all six GPU-containing standalone artifacts synchronized. Actual embedded-module UI smoke: [[{"uiChecks":255,"simulatedFrames":481,"errors":[]}]]. Tests include stable GPU 60 frames, observer resize, DPR, quality profile, view toggle, no-observer fallback. Not a native GPU/FPS or visual acceptance result. Next: native GPU viewport regression, HUD state-write and CPU/memory budget, then quality gates. No merge/release.


## v0.38B1 HUD text-write budget and native GPU viewport QA (development)
Parent: 9378dd484703058dbc855aa279803ac9364f9dfd. Avoided redundant textContent assignments on selected high-frequency static/vital/touch labels by comparing live DOM text; retained exact values and update cadence (no stale cache, no changed gameplay). Actual embedded-module UI smoke: [[{"uiChecks":258,"simulatedFrames":481,"errors":[]}]]. Regression verifies stable labels across 60 frames, correction of externally stale text and touch status sync. Extended native touch suite to count GPU layout reads independently and validate backing dimensions under changing quality on portrait/landscape; one pixel rounding tolerance for reported GPU quality. Browser script syntax checked, not executed locally. Native CI and hardware visual/audio/FPS gates remain open. Next: inspect latest CI, then CPU simulation, memory and release QA. No merge/release.


## v0.38B1 fixed-step input and audio sampling budget (development)
Parent: 3b9f8ddbbfc4ded4797126ba60e2e05fcaef1bb8. Replaced per-key touch-array allocations with short-circuit iteration, preserving keyboard and multiple pointer ownership. World audio now samples nearby actors at most once per changed simulation clock for the active world, rather than once per render frame; event effect processing and existing sound formulas remain unchanged. Source and all six audio-containing offline artifacts synchronized. Actual source Web Audio API mock: [["15 audio lifecycle and sampling checks passed"]]; repeated render samples, footstep/ambient/impact, world switches, deduplication, 24 voice limit, cleanup and mute. Actual embedded-module UI smoke: [[{"uiChecks":258,"simulatedFrames":481,"errors":[]}]]. No listening test, physical FPS or final browser acceptance. Next: latest CI, native audio/visual validation, CPU/memory stress and remaining release gates. No merge/release.


## v0.38B1 source field native input regression (development)
Parent: ceb22ab3ca574d8855350b0fd91b6db8428f1676. CI 48623980428 passed deterministic and 9/10 Chromium groups; survey failed at source physical field distance wait (line 141), after all prior survey/legacy stages. Replaced 105 ms wall-clock movement pulses with real keyboard holds until measured approach progress (10 units or within 48), bounded by 48 attempts and 15 s per hold; explicit focus, guaranteed key release, failure snapshot. Existing <60 contact, physical movement >30, action cost, persistence and both renderer checks unchanged. JavaScript syntax checked; native result pending. This is a test reliability repair, not a confirmed gameplay fix or a claim of physical device performance. Next: verify native CI, add long-session resource and save stress tests, then release acceptance. No merge/release.


## v0.38B1 long-session state and save budget (development)
Parent: 8876d87d5e3d637871ed4ddb0b3fe6eb45a60652. Added a deterministic CI regression running real embedded engine modules across all three biomes, including uint32 maximum seed: 20 simulated minutes each, 0.05 s engine steps, periodic full save/restore every minute, explicit invulnerable observer fixture (not a normal playthrough). Source-isolate run of equivalent checks completed 72,000 steps and 60 successful roundtrips; sampled maximum populations 8/8/11, maximum serialized lengths 53,539/53,547/71,186 JS characters, all sampled bounded-state checks passed. Persistent Node test checks UTF-8 byte budget (512 KiB) plus existing entity/history/event/effect caps. Script syntax verified; exact Node CI, heap/GPU resource retention, physical performance, audio listening and final visual quality remain unverified. Prior QA fixtures were confirmed in CI 48623980428 (alarm first distance 49.739, final 70.608; competing reports patch 101 both permutations; 47/47 communication and 313/313 routines). No need to rerun old fixtures independently. Next: confirm source-field native repair CI, execute the long-session Node gate, then renderer resource/visual and release acceptance. No merge/release.


## v0.38B1 long-session harness self-review (development)
Parent: 09232b85918f168bc99a9c0de8c835cecd1fc307. Visual marker also appears inside journey's mesh-worker loader string; exclude journey script from module selection. Executed the exact corrected regression with actual embedded source and compatible JS shims for Node fs/vm/assert/Buffer (not native Node): [["Long session state/save budget","[{\"seed\":73201,\"frame\":0,\"region\":\"lumen\",\"seconds\":1200,\"roundtrips\":20,\"peak\":8,\"maxBytes\":53540,\"pruned\":0},{\"seed\":42,\"frame\":1,\"region\":\"glasswater\",\"seconds\":1200,\"roundtrips\":20,\"peak\":8,\"maxBytes\":53548,\"pruned\":0},{\"seed\":4294967295,\"frame\":4,\"region\":\"stilldunes\",\"seconds\":1200,\"roundtrips\":20,\"peak\":11,\"maxBytes\":71187,\"pruned\":0}]"]]. All three cases completed. Native Node and Chromium CI remain pending; no claim of heap measurement or device performance. No merge/release.


## v0.38B1 discrete touch weapon activation (development)
Parent: 77baa91cb7349c16af664965db4b8a0bc82e552e. CI 48634463444 failed at mobile 2D equip (pointerdown/up/lostcapture observed, equipped stayed 0 despite eventual readiness). Changed touch weapon selection to commit on valid release through existing engine switchWeapon command (same as desktop selection), immediate readout, no queued simulation edge or duplicate pointer-click replay. Cancelled contacts and locked actions do not switch; accessible click remains supported. Actual embedded-source DOM regression: {"uiChecks":270,"simulatedFrames":481,"errors":[]}. Native CDP suite adds cancellation check and pointer type/button diagnostics; syntax checked, native reproduction/acceptance still pending. Cause of original intermittent failure not conclusively isolated. No gameplay balance changes, no main merge/release. Next: confirm CI and long-session Node gate, then GPU lifecycle and release QA.


## v0.38B1 GPU lifecycle cleanup (development)
Parent: 81b79c981016bd4cdde30df487be8b54d3b35453. Made renderer stop idempotent, detached context listeners and mesh worker callbacks, ignored late messages, released pending models/world references and disposed failed timer query. All six current renderer-containing offline artifacts updated by exact embedded-source replacement. Actual renderer mock resource test: {"checks":39,"cases":[{"withWorker":false,"failTimer":false,"created":{"Program":6,"Shader":12,"Texture":9,"VertexArray":84,"Buffer":165,"Framebuffer":8,"Renderbuffer":2,"Query":1},"deleted":{"Shader":12,"Texture":9,"Framebuffer":8,"Renderbuffer":2,"VertexArray":84,"Buffer":165,"Query":1,"Program":6}},{"withWorker":true,"failTimer":false,"created":{"Program":6,"Shader":12,"Texture":5,"VertexArray":40,"Buffer":77,"Framebuffer":4,"Renderbuffer":1,"Query":1},"deleted":{"Shader":12,"VertexArray":40,"Buffer":77,"Query":1,"Texture":5,"Framebuffer":4,"Renderbuffer":1,"Program":6}},{"withWorker":false,"failTimer":true,"created":{"Program":6,"Shader":12,"Texture":9,"VertexArray":84,"Buffer":165,"Framebuffer":8,"Renderbuffer":2,"Query":1},"deleted":{"Shader":12,"Query":1,"Texture":9,"Framebuffer":8,"Renderbuffer":2,"VertexArray":84,"Buffer":165,"Program":6}}]}. Counts create/delete calls; not actual VRAM or native GL. Native Node/Chromium, listening, hardware FPS and visual acceptance remain open. Next: verify CI on the development branch, then full release acceptance. No merge/release.


## v0.38B1 save destination failure recovery (development)
Parent: 81edb6bad3e81cf0311b49257a570376b82ff9d6. Fixed switchWorld so destination persistence succeeds before the active in-memory world changes. On active-key write failure, restore the previous destination slot (or remove the new slot), signal recovery needed if rollback itself fails. Existing campaign replacement now uses the same gate; first-run play remains possible with unavailable storage. Avoid redundant active-mode writes and stale save-label timers. Actual embedded-source UI regression: {"uiChecks":278,"simulatedFrames":481,"errors":[]}; injected destination failure, active pointer failure with and without prior save, retry and campaign replacement. localStorage is not a true multi-key transaction; browser/process crash and rollback failure still need native review. No schema changes or main merge/release. Next: verify CI, full release playthrough and native visual/audio/device profiling.


## v0.38B1 interrupted save-switch recovery (development)
Parent: 7beea040f914e93c30755f7d1c5c01c3fdd32101. CI 48647677472 completed successfully, deterministic and all ten native Chromium groups. Added a small versioned write-ahead marker for cross-slot switches; the active pointer commits the operation. Initial load and future saves resolve interrupted writes before continuing; conflicting bytes or malformed markers fail closed rather than overwrite an unrelated save. Same-slot save format and Lab isolation remain unchanged. Actual embedded-module UI regression: [[{"uiChecks":285,"simulatedFrames":481,"errors":[]}]] (source executed in JS DOM/canvas mock, not native Node or actual browser storage). Tests cover crash before destination write, before active commit, new destination, after commit, conflicting slot and malformed marker. Additional temporary storage may reject a switch when quota is tight; multi-tab concurrent writes are not a supported transaction guarantee. Native CI and physical device visual/audio/FPS remain pending. Next: native crash-reload coverage and end-to-end release acceptance; do not merge or release.


## v0.38B1 native save-recovery acceptance (development)
Parent: 35394cc395478aa6da3c46980947face41a30365. Extended native Genome Exchange suite with six isolated Chromium localStorage startup cases using serialized worlds from the real engine. Covers both sides of commit, absent destination, conflicting destination and malformed journal; asserts active expedition, preserved destination, marker and visible recovery state. Browser script syntax checked only; actual native run pending CI. These staged crash states are not a forced process-kill test. Next: verify native CI and review full campaign/visual/audio performance acceptance. No merge/release.


## v0.38B1 fresh campaign restoration route (development)
Parent: 892d72156868e41e6106b05459084754e8e9cf52. Added a deterministic no-teleport fresh-campaign acceptance driver that uses actual movement, sprint, committed weapon input, material evidence and relay/sanctuary interaction with live enemies and ecology, starting at the default spawn. Verifies all three regions, preserved guardian, save/restore at each victory, real earned final reflection and terminal save. Source-isolate result: [{"seed":42,"family":0,"dt":0.016666666666666666,"steps":2999,"regions":[{"region":"lumen","seconds":17.47,"hp":141.36,"laws":["growth","catalysis"]},{"region":"glasswater","seconds":13.68,"hp":122.84,"laws":["imprint","capacitor"]},{"region":"stilldunes","seconds":18.83,"hp":101.01,"laws":["fracture","inertia"]}],"ending":"restoration","coreCount":5}]. Uses a read-only coordinate path planner and no health/position overrides or injected proof; not native browser, human balance review, optional seven-core Source encounter, or other ending acceptance. No gameplay tuning. Native Node CI pending. Next: verify CI, extend fresh route to optional source, then visual/audio/device acceptance. No merge/release.


## v0.38B1 fresh seven-core and physical Source acceptance (development)
Parent: e29330ea3bb530e8d64f24df1624a32fdb61c48c. Extended the fresh campaign input driver to observe real shared damage while relay active, sever and strike a surviving linked actor to verify Relation; discover Stasis with actual weapon input; preserve all seven cores through three normal victories. Open the physical Source field, walk from spawn and commit seven weapon contacts, resolve and save/reload the canonical trace. Both the basic and extended routes ran against current embedded engine modules at 1/60 step: [{"seed":42,"family":0,"dt":0.016666666666666666,"steps":2999,"regions":[{"region":"lumen","seconds":17.47,"hp":141.36,"laws":["growth","catalysis"]},{"region":"glasswater","seconds":13.68,"hp":122.84,"laws":["imprint","capacitor"]},{"region":"stilldunes","seconds":18.83,"hp":101.01,"laws":["fracture","inertia"]}],"ending":"restoration","coreCount":5,"source":null},{"seed":42,"family":0,"dt":0.016666666666666666,"steps":3411,"regions":[{"region":"lumen","seconds":16.65,"hp":140.45,"laws":["growth","catalysis"]},{"region":"glasswater","seconds":21.37,"hp":90.4,"laws":["imprint","capacitor"]},{"region":"stilldunes","seconds":18.83,"hp":99.52,"laws":["fracture","inertia"]}],"ending":"restoration","coreCount":7,"source":{"status":"resolved","turns":7,"reserve":11}}]. No direct actor position/HP/evidence overrides or forced victories. Tests use an omniscient read-only route planner and engine commands, not a human browser playthrough, visual acceptance or balance validation for other seeds/frames/endings. Next: confirm Node and native CI, broaden acceptance and perform direct visual/audio/device QA. No merge/release.

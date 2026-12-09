# Living World Expansion v0.32
Status: v0.32A–D implementation on development branch; browser and hardware verification tracked separately. Existing canonical geography, region IDs, Guardian, local laws and completion routes are unchanged. No external backend or runtime AI.

## A — Living Habitat Surveys (implemented)
Each region has three deterministic optional field stations derived from real seeded material/nutrient sources:
- Land microhabitat: associated with the first required material family.
- Aerial current: a distant material patch at +80 logical elevation. Wings with adequate integrity and energy can reach it.
- Frontier trace: basin center at up to -72 logical elevation in Lumen/Glasswater; otherwise an additional dry material site. The aquatic case requires actual submergence.
All land and sky positions derive from accessible dry material nodes. The sites do not introduce new collision geometry, alter mandatory content, or demand a specific genome for campaign completion.

### Discovery and intervention
A signal appears on the minimap, becomes mapped near it (145 planar units and clear line of sight), then can be observed within 48 planar units and an elevation tolerance of 18 logical units. The medium must match, and active casts, maneuver, guard, stagger, dodge and forced surfacing prevent interaction. Observation costs 6 energy and records nutrient fraction, disturbance, nearby living wild population and day at the actual simulation time. It is a snapshot, not a made-up reward counter.

After observing, choose once per station:
- Restore: 12 energy, replenish up to 22 real nutrient units, reduce regional disturbance by 5. If both nutrient and disturbance changes are negligible, no action/cost.
- Sample: one seeded material of the associated family; remove 18 real nutrient units and increase disturbance by 3, increment existing ecological harvest count. Requires available nutrients and inventory room. Aquatic collection consumes the basin nutrient pool instead of a dry patch.
A sky survey acts on the associated material patch below as a pollen/dust intervention. These are gameplay field stations, not detailed simulation of atmospheric transport.

Choices are mutually exclusive, persistent and carried across regions. The optional version-1 survey ledger stores at most nine records, including time, observed values, resolution and nutrient delta. Older saves initialize an empty ledger; invalid record IDs, impossible values and duplicated resolution attempts are rejected. Completed-region chronicle records local survey choices. No changes to the main victory requirements. No new recurring material farm.

### Presentation
Field Survey panel in actual game, distance and medium/elevation, current reserve, observation/restore/sample buttons; minimap diamonds, 3D elevation markers, 2D compatibility markers and completion summary. No changes to player controls other than the optional buttons. Existing 3D render budget and source modules reused.

### Verified
- v0.31D CI run 48221291676: completed successfully.
- New isolated JS test: 4,332 assertions, 300 seeded maps, 900 stations, 300 aerial and 200 deep sites, real lift/dive into survey band, ecological resource changes, full-inventory/scarcity controls, one-time resolution, old-save migration, invalid records and cross-region carry.
- Regression checks: world expansion 985 (240 maps), world integration 33, aquatic evolution 1,502, vertical flight 179, ecology integration 19, mastery 3,562, adaptive combat 3,723, living combat review 3,639. UI mock 150 checks, 251 simulated frames, no errors. Standalone play.html exact source/build match.
- Six standalone HTML bundles synchronized. Added `scripts/browser-survey-check.cjs` to native Chromium CI (land restore/sample, actual wing lift and dive, reload persistence and screenshots).
- Real-device profiling and visual review remain open; do not equate isolated JS or SwiftShader with target FPS. CI for A must finish separately. Existing maps are still three 1440 x 920 regions.

## B — Field circuits & environmental changes
One finite optional circuit per region: begin at the shelter, observe/revisit the dry land survey, finish at the vista. Requires actual proximity, clear sight, correct medium, idle control and at least one simulated second between stages. Actual climate, regional nutrient fraction, population and disturbance snapshots; middle also measures local nutrients. One-time reward up to 15 energy. No random enemies or material farming.
## C — Specialization
One choice per circuit, up to three ranks. Habitat steward requires a restored survey and raises actual dry nutrient regeneration 6% per rank; field naturalist lowers real wildlife scan cost by one energy per rank; symbiotic guide requires energy exchange and a trusted nearby companion and lowers actual support cost by two reserves per rank (floor 10). One verified report to the relevant nearby Verdant/Archive envoy through existing faction memory (+6 reputation). No private reputation or additional material rewards. All specializations optional.
## D — Chronicle
Original three-region geography and restoration/conquest endings unchanged. Journal and ending show actual region outcomes, habitat decisions, circuit snapshots, ecological population and disturbance, energy exchanges, companion role, specialization and verification. Final campaign closure classifies three actual victories as all restored, all conquered or mixed. Existing saves migrate to an empty circuit ledger; validate IDs, chronology, evidence and verified report credits (current region) or historical event records. No mandatory grind or map expansion pending playtest.
## QA
Deterministic tests cover routes, specialization, reports, carry, invalid evidence, old saves and closure. Offline game and five existing studios synchronized. Real Chromium and hardware review are separate.

Additional QA: actual nutrient-tick, scan energy and companion reserve effects; mixed and conquest endings using the real victory path.
Circuit UI callback and persistence coverage. Browser survey QA includes a circuit with seeded travel positions and actual controls; this is not a continuous walking playtest.

CI 48232037288: deterministic tests and five native Chromium combat/studio groups passed; survey reload failed at land-restore. QA now serves the exact offline HTML on a stable localhost origin and checks actual stored choice and engine restore before reload. The new run is required before claiming browser verification; file:// storage and target-device playthrough remain unverified.

CI 48241842849 reached the circuit test after all four habitat survey trials passed on localhost. Circuit timed out at surveyObserve following staged navigation. Browser QA now closes the prior page before applying the next fixture once on a new page (prevents prior autosave interference) and captures position, simulation state and screenshot on control timeout. This needs native rerun before declaring circuit fully verified.

# Living World Expansion v0.32
Status: v0.32A implemented on development branch. Existing canonical geography, region IDs, Guardian, local laws and completion routes are unchanged. No external backend or runtime AI.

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

## Proposed next slices (not implemented)
B — expedition routes and environmental events: travel-linked objectives, changing local ecological conditions, bounded rewards and discovery guidance. Build on the survey ledger and real ecology rather than randomly spawning quest enemies.
C — regional consequences and specialization: sustained ecology response, meaningful optional progression, faction and companion reactions, no mandatory grind.
D — campaign closure and chronicle: restoration/conquest and optional symbiosis choices tied to actual evidence; evaluate whether the current three regions need expansion. Preserve existing saves and player-selected route.

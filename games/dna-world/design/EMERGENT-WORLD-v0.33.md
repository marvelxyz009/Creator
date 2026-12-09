# Living Evolution & Emergent World v0.33A–B
Development slice. Existing geography, mandatory progression, combat formulas, faction contracts and genome model remain unchanged.

## A — Population observatory
Every ten ecology ticks (5 simulated seconds), record actual wild population, dry nutrient capacity fraction, basin reserves, disturbance, births/deaths, acclimations/adaptations, migration and per-guild count, highest surviving lineage generation, seven mean gene values and mean acquired resistance. Three guilds (grazer, hunter, symbiont). Retain 24 readings; no fabricated historical samples on old-save migration. UI shows rolling changes, gene means, event status and verified recovery records. This is a local population record, not a full individual genealogical tree or continuous multi-region simulation.

## B — Emergent crises and recovery
Priority: disturbance >=45%, population <=3, dry nutrients <=35%, basin nutrients <=28%. Two consecutive five-second readings confirm a crisis. Single active crisis with hysteresis: two readings at <=30% disturbance, >=5 wild, >=50% dry nutrients, or >=45% basin nutrients respectively resolve it. No random scripted spawns, no repeated rewards. Up to 12 closed episodes and lifetime totals. When active, scarcity weights nutrient-rich patches and disperses earlier; decline reduces hunting urgency; basin shortage lowers aquatic hunter pursuit threshold; severe prolonged disturbance suppresses births earlier. Real feeding, locomotion, injury and resource accounting unchanged.

If decline is active but habitat is rich (dry nutrients >=55%, disturbance <=25%), at most one adult immigrant per 30 simulated seconds, only when population <=4 and a guild is underrepresented. At most two immigrants per guild per region. A safe dry entry near a rich patch is required, consuming 24 actual nutrients to provision 48 reserves. Hunters arrive only when at least four non-hunters exist. Immigration is not birth, has a finite budget, and does not repopulate a depleted habitat for free. No extra mandatory encounters or campaign gates.

## Persistence and QA
Versioned ecology subledger with strict bounds, valid guilds, ordering, counters and episode thresholds; old saves initialize from current real population. Existing regional ecology summary carries crisis and immigration counts into the chronicle. Actual device performance and continuous journey playtest remain open. Next: population pressure feedback refinements, optional verified research reports and deeper long-run balance.

QA follow-up: native Chromium script checks an actual simulated crisis, guild HUD, screenshot and persistence. UI mock covers crisis labels, guilds and reload. Deterministic tests also verify actual reproduction suppression and inherited resistance in a new population reading.

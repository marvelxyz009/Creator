# World Memory v0.10 — Witnesses, factions and reputation

## Purpose
DW-14 local prototype. Convert real player actions into consequences and relationships rather than randomized flavor dialogue. Keep the procedural genome, combat, matter, world and ecology layers intact.

## Three factions / nine envoys
Each of the three regions contains one seeded, accessible envoy for each faction, with a stable regional identity, generated genome and portrait. Envoys are stationary, noncombat actors and not valid weapon targets.
- Verdant Covenant: ecological preservation, energy sharing and peaceful inheritance. Living accord contract: share energy with two distinct wild organisms. Reward replenishes local nutrient patches and player vitality; allied support offers a smaller additional recovery.
- Archive of Echoes: verified knowledge. Proof of principle contract: confirm both required local laws. Reward grants energy and a temporary ward; support provides a smaller ward/energy grant.
- Iron Meridian: material manipulation and conquest. Material survey contract: gather samples from two distinct local nodes. Reward grants one seeded alloy sample and energy; support grants another distinct alloy sample. Inventory capacity is enforced.

## Event memory
Recognized facts: gifts, symbiotic donation, law confirmation, material sampling, wild/warden player kills, growth/fracture, reforging, restoration/conquest, and contract reports. Facts deduplicate by event type and subject within the active region. Natural deaths are not attributed to the player. An envoy must be within 235 world units of the event point, with unobstructed line of sight, to personally witness it. Private events remain in the player's ledger but do not change remote faction reputation. Public regional outcomes affect all factions; contracts report verified evidence to the corresponding faction. Faction weight tables express different priorities. Reputation is bounded ±100, local personal memory ±30, individual personal reactions do not propagate beyond the current envoy. Attitude combines persistent faction reputation and personal standing.

Contract progress uses distinct actual event facts or live local evidence; already-completed evidence can count after acceptance. Claim once per faction per region, only when near its envoy. At receptive attitude >=12, an additional one-use local support action is available. These benefits modify real resources/ward/inventory, not just flavor text. Contract rewards and support are separate finite opportunities.

## Presentation and persistence
T opens nearby envoy dialogue; L opens the World Memory journal. Both pause simulation until closed. Map markers, faction status and current contract progress are visible. Dialogue uses deterministic authored response fragments tied to witness records, attitudes and public outcomes, not an LLM. The ledger keeps the most recent 64 records and each envoy retains six memories. General event credit is capped at 256 per region, with four reserved critical credits for three contract reports and one region resolution. Regional event-source counts are retained independently of ledger eviction. Reputation, the recent cross-region ledger and public outcomes carry forward; local contracts/services reset for the next region. Chronicle stores each region's faction summary. Old v0.9 saves acquire neutral factions and import verified sampled-node and law evidence, without inventing historical witnesses or retroactively assigning reputation.

## Next gates
DW-15: story and endings from actual chronicle, ecology and faction consequences. Then DW-16 replay/Infinity and DW-17 release QA. Stationary envoys, simple evidence contracts, no faction warfare, autonomous social relationships or procedural natural-language conversation yet. Full browser render/input/audio/FPS and gameplay balance remain unverified.
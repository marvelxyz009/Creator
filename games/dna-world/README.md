# DNA World — Web Edition
Single-player systemic Action RPG: discover laws, adapt, and leave a mark on a living world.

- [Approved Visual Genesis Lab v0.3](prototypes/genesis-v03.html): exact baseline, 3 procedural families, independent genome recombination.
- [Biodiversity Lab v0.5.1](prototypes/biodiversity-v051.html): 12 body plans, keyed ancestry, 15 morphology traits, four camera directions and multi-generation experiments.
- [Game design](design/WEB-GDD.md)
- [Implementation roadmap](design/IMPLEMENTATION.md)
- [Play the vertical slice](play.html) — download this one standalone HTML file and open with Chrome/Edge. No installation. The modular development entry point is [index.html](index.html).
- Run `node tests/engine.test.cjs` and `node tests/biodiversity.test.cjs` from this folder for deterministic gameplay and genome checks.

See [v0.5 verification and known limits](design/QA-v0.5.md) and the [v0.4 report](design/QA-v0.4.md).

No runtime AI, external images, or backend required. Preserve the baseline. The gameplay slice uses generated render assets and is not the finished game.

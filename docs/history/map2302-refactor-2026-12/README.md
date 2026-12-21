# MAP 2302 before the rebuild of December 2026

What each rebuilt unit replaced. The design is
`docs/superpowers/specs/2026-12-21-map2302-refactor-design.md`. Nothing here is built or tested.

## Unit 2

| File | What it was |
|---|---|
| `variation.js` | The variation of parameters lab, now part of the machine on a mount (`resonance`) |
| `oscillator.js`, `resonance.js`, `suspension.js`, `rlc.js`, `cauchy-euler.js`, `higher-order.js` | The labs before they became scenes |
| `u2-second-order.html`, `u2-setups.js` | The notes with the 23 old worked examples, and their lab setups. "Third order with sec t" has no replacement |
| `u2-methods.js`, `u2-predictions.js` | The problems and predictions, with the five problems that were replaced |
| `trial-spring/` | The trial that the owner approved |

To bring a lab back, copy it to `courses/map2302/src/labs/`, then add it to `load.js` and `catalog.js`.

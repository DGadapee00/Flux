# MAP 2302 before the rebuild of December 2026

What each rebuilt unit replaced. The design is
`docs/superpowers/specs/2026-12-21-map2302-refactor-design.md`. Nothing here is built or tested.

## Unit 1

| File | What it was |
|---|---|
| `coffee.js` | The coffee server lab. Cooling is now a steel part in `first-order-response` |
| `euler.js` | The Euler lab. Its steps are now in `slope-field` |
| `slope-field.js`, `phase-line.js`, `first-order-response.js`, `exact-substitution.js`, `first-order-models.js` | The labs before they became scenes |
| `u1-first-order.html`, `u1-setups.js` | The notes with the old worked examples, and their lab setups |
| `u1-problems.js`, `u1-methods.js`, `u1-predictions.js` | The problems and predictions before the rewrite |

## Unit 2

| File | What it was |
|---|---|
| `variation.js` | The variation of parameters lab, now part of the machine on a mount (`resonance`) |
| `oscillator.js`, `resonance.js`, `suspension.js`, `rlc.js`, `cauchy-euler.js`, `higher-order.js` | The labs before they became scenes |
| `u2-second-order.html`, `u2-setups.js` | The notes with the 23 old worked examples, and their lab setups. "Third order with sec t" has no replacement |
| `u2-methods.js`, `u2-predictions.js` | The problems and predictions, with the five problems that were replaced |
| `trial-spring/` | The trial that the owner approved |

## Unit 3

| File | What it was |
|---|---|
| `laplace-rules.js` | The transform rules lab. Its delay and repeat rules are now switches in `laplace` |
| `fourier.js`, `laplace.js`, `convolution.js`, `radio-tuner.js` | The labs before they became scenes. The radio tuner had a clock face |
| `u3-fourier-laplace.html`, `u3-setups.js` | The notes with the 15 old worked examples, and their lab setups |
| `u3-problems.js`, `u3-methods.js`, `u3-predictions.js` | The problems and predictions before the rewrite |

## Unit 4

| File | What it was |
|---|---|
| `limit-cycle.js` | The attracting cycles lab. Its cycle is now in `clock-pendulum` |
| `phase-portrait.js`, `normal-modes.js`, `linearize.js`, `clock-pendulum.js` | The labs before they became scenes. The clock had a drawn face |
| `figure.js`, `motion-figure.js`, `widgets.js`, `draw.js` | The drawing helpers that only the old labs used |
| `u4-systems.html`, `u4-setups.js` | The notes with the 13 old worked examples, and their lab setups |
| `u4-problems.js`, `u4-coaching.js`, `u4-predictions.js` | The problems, hints and predictions before the rewrite |

To bring a lab back, copy it to `courses/map2302/src/labs/`, then add it to `load.js` and `catalog.js`.

# EML 3100 before the rebuild of December 2026

What each rebuilt unit replaced. The design is
`docs/superpowers/specs/2026-12-22-eml3100-refactor-design.md`. Nothing here is built or tested.

## Unit 1

| File | What it was |
|---|---|
| `phase.js`, `manometer.js` | The labs before they became scenes |
| `canner.js` | The pressure canner lab. Its boiling point is now the P–T side of `phase`, and its cited example is in the notes |
| `u1-properties.html`, `u1-setups.js` | The notes with the 15 old worked examples, and their lab setups |
| `u1-predictions.js` | The predictions for the three old labs |
| `trial-water/` | The trial that the owner approved |

## Drills

| File | What it was |
|---|---|
| `drills/ui.js`, `drills/styles.css` | A second practice window, opened from its own button. Nothing done there was kept |
| `drills/data.js`, `drills/drills.test.mjs` | Its eight exercises. They are now problems in the bank, most of them in `src/problems/bank/english.js` |

## Notes before the units matched the syllabus

| File | What it was |
|---|---|
| `notes/intro.html`, `notes/energy.html` | The first notes for Units 1 and 2, a page each. Their lessons and lab problems sat in Units 3 and 4 |
| `notes/u1-properties.html`, `notes/u2-first-law.html` | Units 3 and 4 while they still taught pressure, manometers and the first look at the first law |
| `labs/balance.js` | The hot-water tank as two graphs, with no tank |
| `labs/stirling.js`, `labs/stirling-model.js` | The Stirling engine as one flat graph, traced with a slider |
| `labs/quench.js` | A quench as two graphs, with no part and no water |
| `labs/heater.js` | The heat exchangers as one graph, with no equipment |
| `labs/devices.js` | Turbine, compressor, pump and valves as a path over ground, with no machine |
| `labs/equilibrium.js` | Coming to rest as an entropy hill, with no bodies beside it |
| `labs/wall.js` | Heat through a wall as two graphs, with no wall |
| `labs/efficiency.js` | Real machines as a T–s chart, with no machine |
| `labs/diagram.js`, `labs/widgets.js` | The drawing helpers and sliders of the last flat lab |

## Unit 2

| File | What it was |
|---|---|
| `unit-2/piston.js`, `unit-2/balance.js` | The labs before they became scenes. `balance` was a bar chart of heat, work and stored energy |
| `unit-2/kettle.js` | Boiling on a coil. A kettle is now one case of `balance`, and its cited coil figures are only here |
| `unit-2/u2-first-law.html`, `unit-2/u2-setups.js` | The notes with the old worked examples, and their lab setups |
| `unit-2/u2-predictions.js` | The predictions for the three old labs |

## Unit 3

| File | What it was |
|---|---|
| `unit-3/nozzle.js` | The area an air or steam nozzle needs, as a curve against pressure |
| `unit-3/devices.js` | Turbine, compressor, valves, mixer and heat exchanger as two bars of energy. The mixer and the exchanger are now cases of `heater`, beside a radiator and a condenser |
| `unit-3/heater.js` | The tankless water heater alone, as power against flow. It is now one case of the heat exchanger lab |
| `unit-3/u3-control-volumes.html`, `unit-3/u3-setups.js` | The notes with the old worked examples, and their lab setups |
| `unit-3/u3-predictions.js` | The predictions for the three old labs |

## Unit 4

| File | What it was |
|---|---|
| `unit-4/carnot.js` | The Carnot engine and the gas turbine in one plot. The gas turbine is now its own lab, `brayton` |
| `unit-4/claims.js` | A claimed engine as bars against its limit |
| `unit-4/ac.js` | An air conditioner at its rating point, with an assumed EER of 11. It is now one side of the heat pump lab, which uses a published machine |
| `unit-4/u4-second-law.html`, `unit-4/u4-setups.js` | The notes with the old worked examples, and their lab setups |
| `unit-4/u4-predictions.js` | The predictions for the three old labs |

## Unit 5

| File | What it was |
|---|---|
| `unit-5/ts.js`, `unit-5/efficiency.js`, `unit-5/wall.js` | The labs before they became scenes. `wall` took the lost work against the room's temperature. It now uses the outdoor temperature, which is where the heat ends |
| `unit-5/u5-entropy.html`, `unit-5/u5-setups.js` | The notes with the old worked examples, and their lab setups |
| `unit-5/u5-predictions.js` | The predictions for the three old labs |
| `unit-5/ch6entropy.js` | The old problems. `u5.6.exit`, `u5.6.sign` and `u5.6.reversible` described cases that their questions did not use, and were replaced |

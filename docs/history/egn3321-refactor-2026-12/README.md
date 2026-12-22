# EGN 3321 before the rebuild of December 2026

What each rebuilt part replaced. The design is
`docs/superpowers/specs/2026-12-22-egn3321-refactor-design.md`. Nothing here is built or tested.

## The page

| File | What it was |
|---|---|
| `app/main.js`, `app/createScene.js`, `app/frame.js`, `app/pointer.js`, `app/views.js` | The course's own page and 3D stage. The course now uses the shared scene parts in `packages/shells/scene/`, and its flat labs draw as they did |

## Unit 1

| File | What it was |
|---|---|
| `unit-1/rectilinear.js` | Three plots against time and a probe. The lab is now Motion graphs, where the v–t graph is the thing you drag |
| `unit-1/train.js` | A train between stations, as its own lab. It is now the first case of Motion graphs |
| `unit-1/path-nt.js`, `unit-1/polar.js`, `unit-1/relative.js` | The labs before they became scenes |
| `unit-1/u1-particle-kinematics.html`, `unit-1/u1-setups.js` | The notes with the train as a section of its own, and their lab setups |
| `unit-1/u1-predictions.js` | The predictions for the old labs |

## Unit 2

| File | What it was |
|---|---|
| `unit-2/fma.js` | Three flat drawings with sliders: two masses, a block on an incline, a tow. The lab is now Slope, where you lift the ramp. The two masses are the first case of Pulleys |
| `unit-2/pulleys.js`, `unit-2/drag.js` | The labs before they became scenes |
| `unit-2/curve.js` | The bank and the vertical loop in one lab. They are now two: Banked curve and Vertical loop |
| `unit-2/highway.js` | The highway curve as its own lab. It is now a case of Banked curve |
| `unit-2/u2-force-acceleration.html`, `unit-2/u2-setups.js` | The notes with the highway as a section and a part of its own, and their lab setups |
| `unit-2/u2-predictions.js` | All of the course's predictions before the Unit 2 labs changed |

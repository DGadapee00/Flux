# EGN 3331 before the rebuild of December 2026

What each rebuilt part replaced. The design is
`docs/superpowers/specs/2026-12-22-egn3331-refactor-design.md`. Nothing here is built or tested.

## The page

| File | What it was |
|---|---|
| `app/main.js`, `app/router.js`, `app/index.html`, `app/styles.css` | The course's own page for flat labs. The course now uses the shared scene parts in `packages/shells/scene/`, and its flat labs draw as they did |

## Unit 1

| File | What it was |
|---|---|
| `unit-1/cut.js` | A bar and its cut, set with sliders. Now you turn the cut by hand, and the glued joint is a case of it |
| `unit-1/truss-stress.js` | The truss with fixed loads at B and C. One load now hangs from the chord and slides along it |
| `unit-1/pins.js` | The joint in a flat drawing with bars beside it. Now you pull the bar and see the pin cut |
| `unit-1/shackle.js` | The rated shackle as its own lab. It is now a case of Pins |
| `unit-1/u1-stress.html`, `unit-1/u1-setups.js` | The notes for the old labs, and their lab setups |
| `unit-1/u1-predictions.js` | The predictions for the old labs |

## Unit 2

| File | What it was |
|---|---|
| `unit-2/tension-test.js` | The tension curve set with a slider and an on-off unload. Now you pull the bar and let go, and it remembers how far it was pulled |
| `unit-2/poisson.js` | A stretched outline over a chart of volume strain against \(\nu\). Now three strains are laid end to end, and a sheared case shows where \(G\) comes from |
| `unit-2/brace.js` | The brace rod as its own lab. It is now a case of Tension test |
| `unit-2/u2-strain.html`, `unit-2/u2-setups.js` | The notes for the old labs, and their lab setups |
| `unit-2/u2-predictions.js` | The predictions for the old labs |

## Unit 3

| File | What it was |
|---|---|
| `unit-3/axial.js` | The stepped and tapered bars, set with sliders beside a chart. Now you pull the bar, and its slices move where the chart says |
| `unit-3/indeterminate.js` | A bar between two walls under one load. It now takes heat and a gap as well |
| `unit-3/rail.js` | The welded rail as its own lab. It is now a case of Between walls |
| `unit-3/bridle.js` | The rope bridle, with its angle measured from the beam. Now you spread the legs by hand, the angle is measured from the vertical, and a wall bracket is a case of it |
| `unit-3/crack.js` | A hole and a crack beside a chart. The plate now shows the force going round the hole, line by line |
| `unit-3/u3-axial.html`, `unit-3/u3-setups.js` | The notes for the old labs, and their lab setups |
| `unit-3/u3-predictions.js` | The predictions for the old labs |
| `unit-3/ch4.js` | The fourteen problems written for the old labs. All fourteen are still in the course, with ten more |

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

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

## Unit 3

| File | What it was |
|---|---|
| `unit-3/impulse.js` | Two force pulses with sliders and a second graph of speed. The lab is now one push you squash |
| `unit-3/helmet.js` | The bicycle helmet as its own lab. It is now two cases of Impulse. Old links to it open Impulse |
| `unit-3/impact.js`, `unit-3/rocket.js` | The labs before they became scenes. The rocket had one tank |
| `unit-3/u4-impulse-momentum.html`, `unit-3/u4-setups.js` | The notes before the dropped tank, and their lab setups |
| `unit-3/u4-predictions.js` | All of the course's predictions before the Unit 3 labs changed |

## Unit 4

| File | What it was |
|---|---|
| `unit-4/collar.js` | A collar and three bars of work, with sliders. The lab is now Energy line, where the collar moves under its total |
| `unit-4/stopping.js` | Stopping sight distance as its own lab. It is now two cases of Energy line. Old links to it open Energy line |
| `unit-4/paths.js`, `unit-4/pathwork.js` | Three fixed paths in a flat drawing, and their sums. The lab is now a landscape you draw a route over |
| `unit-4/u3-work-energy.html`, `unit-4/u3-setups.js` | The notes before the energy line, and their lab setups |
| `unit-4/u3-predictions.js` | All of the course's predictions before the Unit 4 labs changed |

## Unit 5

| File | What it was |
|---|---|
| `unit-5/ic.js`, `unit-5/slider-crank.js`, `unit-5/rolling.js` | Flat drawings with a slider for the position. They are now scenes that move and that you pull |
| `unit-5/coriolis.js` | The shaper with a curve of its angular acceleration. The lab now shows one motion from the ground and from turning axes. The shaper is its last case |
| `unit-5/gearbox.js` | Gear trains as circles. The lab now has solid gears, belts and a ring gear |
| `unit-5/bike.js` | The road bike as its own lab. It is now a case of Gears. Old links to it open Gears |
| `unit-5/u5-rigid-kinematics.html`, `unit-5/u5-setups.js` | The notes before the new labs, and their lab setups |
| `unit-5/u5-predictions.js` | All of the course's predictions before the Unit 5 labs changed |

## Unit 6

| File | What it was |
|---|---|
| `unit-6/inertia.js` | One axis on a slider and a flat curve. The lab is now a bowl over the body, for an axis put anywhere |
| `unit-6/pendulum.js`, `unit-6/roll-slip.js` | Flat drawings with a slider for the pose. They are now scenes that move and that you pull |
| `unit-6/hoist.js` | The traction elevator as its own lab. It stays in the notes and in practice. Old links to it open Pinned bar |
| `unit-6/u6-rigid-kinetics.html`, `unit-6/u6-setups.js` | The notes before the new labs, and their lab setups |
| `unit-6/u6-predictions.js` | All of the course's predictions before the Unit 6 labs changed |

## Unit 7

| File | What it was |
|---|---|
| `unit-7/race.js` | Three bodies on one flat slope with a table of speeds. Each now has its own lane and a band that splits its energy |
| `unit-7/linkage.js` | A bar or a rod with a slider for the pose. It now falls, and you lift it. The lab is called Falling rod |
| `unit-7/tipover.js` | A machine on two pads beside a chart. You now shove it, and the shove is drawn as a height. The lab is called Tipping |
| `unit-7/wheelchair.js` | The wheelchair as its own lab. It is now a case of Race. Old links to it open Race |
| `unit-7/u7-rigid-energy.html`, `unit-7/u7-setups.js` | The notes before the new labs, and their lab setups |
| `unit-7/u7-predictions.js` | All of the course's predictions before the Unit 7 labs changed |

## Unit 8

| File | What it was |
|---|---|
| `unit-8/spin.js` | Two masses that went in and out on their own beside a chart. You now pull them, and the lab is called Pull in |
| `unit-8/strike.js` | A flat bar and ball with a slider for the place. It is now a scene that plays the blow and the swing |
| `unit-8/bat.js` | The bat as its own lab. It is now a case of Strike. Old links to it open Strike |
| `unit-8/define2d.js`, `unit-8/diagram.js`, `unit-8/motion.js`, `unit-8/widgets.js` | What the flat labs were drawn with. No lab of this course uses them now |
| `unit-8/u8-rigid-momentum.html`, `unit-8/u8-setups.js` | The notes before the new labs, and their lab setups |
| `unit-8/u8-predictions.js` | All of the course's predictions before the Unit 8 labs changed |

# EMA 3010 before the rebuild of December 2026

What each rebuilt part replaced. The design is
`docs/superpowers/specs/2026-12-27-ema3010-refactor-design.md`. Nothing here is built or tested.

## Phase diagrams (`u3`)

| File | What it was |
|---|---|
| `unit-3/lever.js` | The copper–nickel lens with the Gibbs energy curves beside it, set with sliders. Now you drag the alloy, the tie line opens up below, and a section of the metal fills with grains. The energy curves are a figure in the notes |
| `unit-3/jominy.js` | Hardness and a cooling curve as two graphs. Now the bar itself cools under its hardness curve, and you walk along it |
| `unit-3/u3-phase-diagrams.html`, `unit-3/u3-setups.js` | The notes for the old labs, and their lab setups |
| `unit-3/u3-problems.js`, `unit-3/u3-coaching.js` | The five problems and their named mistakes. All five are still in the course, with the same ids |

## Bonding and structure (`u1`)

| File | What it was |
|---|---|
| `unit-1/bond.js` | The energy curve with sliders, and two atoms under it at another scale. Now the atom you drag sits right below its point on the curve |
| `unit-1/crystal.js` | One flat section through a cell. Now the cell is solid, you can turn it, and planes with Miller indices pass through it |
| `unit-1/xrd.js` | Two graphs. Now a beam turns on a stack of atom layers, and the pattern is traced above it |
| `unit-1/u1-bonding.html`, `unit-1/u1-setups.js` | The notes for the old labs, and their lab setups |
| `unit-1/u1-problems.js`, `unit-1/u1-coaching.js` | The ten problems and their named mistakes. All ten are still in the course, with the same ids |

## Defects and strength (`u2`)

The old unit 2 is now two: unit 2, defects and diffusion (`u2`), and unit 3, strength (`u6`).
The units after them moved up by one in the list and kept their ids.

| File | What it was |
|---|---|
| `unit-2/vacancy.js` | One curve of empty sites against temperature. Now a crystal shows its empty sites, under the cost and the gain that set how many there are |
| `unit-2/diffusion.js` | One carbon profile with sliders. Now depth, time and carbon are one surface, and you drag the time or the case along it |
| `unit-2/slip.js` | A flat bar with one plane. Now the crystal is solid and its slabs slide, and a copper crystal finds its own system out of twelve |
| `unit-2/grain.js` | The strength line for one metal, with sliders. Now you drag a grain, and the point moves on its metal's line |
| `unit-2/u2-defects.html`, `unit-2/u2-setups.js` | The notes for the old labs, and their lab setups |
| `unit-2/u2-problems.js`, `unit-2/u2-coaching.js` | The eight problems and their named mistakes. All eight are still in the course, with the same ids. Four moved to unit 3 |

## Failure (`u4`)

Unit 5 now. Its id did not change.

| File | What it was |
|---|---|
| `unit-5/griffith.js` | A graph of breaking stress against crack length. Now you drag the tip of a crack in a plate, and see the pull crowd round it |
| `unit-5/paris.js` | One curve of crack depth. Now the crack opens and shuts in the part, its broken face fills with marks, and a green stretch shows the time to find it |
| `unit-5/creep.js` | One curve of strain. Now a hot blade stretches towards its casing under the curve |
| `unit-5/u4-failure.html`, `unit-5/u4-setups.js` | The notes for the old labs, and their lab setups |
| `unit-5/u4-problems.js`, `unit-5/u4-coaching.js` | The six problems and their named mistakes. All six are still in the course, with the same ids |

## Polymers, glasses and corrosion (`u5`)

Unit 6 now: polymers, composites and corrosion. Its id did not change.

| File | What it was |
|---|---|
| `unit-6/chains.js` | One curve of stiffness against temperature. Now the chains move in a box and a strip of the plastic sags under a weight |
| `unit-6/pane.js` | One curve of the time a window takes to sink. The lab is retired. Its window is in `chains`, and a link to `pane` opens that lab |
| `unit-6/couple.js` | Two current lines that cross. Now steel is eaten away beside copper, and you drag the joint. The crossing lines are a figure in the notes |
| `unit-6/u5-polymers-glasses-corrosion.html`, `unit-6/u5-setups.js` | The notes for the old labs, and their lab setups |
| `unit-6/u5-problems.js`, `unit-6/u5-coaching.js` | The six problems and their named mistakes. All six are still in the course, with the same ids |

## Shared parts

Nothing in the course used these once every lab was a scene.

| File | What it was |
|---|---|
| `shared/views.js`, `shared/pointer.js` | Empty stand-ins for charge views and dragging, copied from the physics shell |
| `shared/draw.js` | Line and arrow helpers for three.js. The labs draw with `packages/shells/scene/` |
| `shared/textbook.js` | The one textbook citation. No page imported it. The notes for unit 1 name the section themselves |

# AST 3113 Planetary Astronomy

How planets move, what they are made of, how they got their faces and their air, and how we find
them round other stars. There is no syllabus yet, so the units follow our own order.

| Unit | Labs | Numbers |
|---|---|---|
| 1 Where the planets go | Finding Mars, Round an ellipse, Trip to a planet | `orbits.js` |
| 2 Gravity pulls things apart | Pulled apart, Whose moon is it?, Meetings with Jupiter | `tides.js` |
| 3 Reading a surface | Craters as a clock, The age of a rock, How high can it stand? | `surface.js` |
| 4 What is inside | Find the core, Big rocks stay hot | `inside.js` |
| 5 Air | A blanket of air, Who keeps their air?, Up through the air | `air.js` |
| 6 Ice, giants and comets | Kneaded by tides, A comet wakes up, A rock falls | `small.js` |
| 7 Making planets | A planet from a disc, Pulling in the rocks | `making.js` |
| 8 Worlds of other stars | Planet across a star, Wobbling star, Air of another world | `others.js` |

- The number files are in `packages/subjects/src/physics/planets/`. Each result is found by two
  routes there. `npm test -w @flux/ast3113` checks every lab on every scenario, every problem, the
  worked examples in the notes, and that no label overlaps or leaves the picture on a phone.
- The labs are flat drawings. Drag the thing itself or the yellow bead, or use the sliders.
- While a problem is open or "Work it first" is on, the labs draw only what the student is told.
- `node scripts/figures.mjs` draws the figures into the notes. Run it after changing one.
- Design: `docs/superpowers/specs/2027-01-01-ast3113-design.md`.

# AST 3303 Galactic Astronomy

Our Galaxy from the inside out, then the other galaxies. There is no syllabus yet, so the units follow our own order.
Students know calculus physics. The cosmos as a whole belongs to AST 3414.

| Unit | Labs | Numbers |
|---|---|---|
| 1 The Milky Way from inside | `reach`, `center`, `motion` | `galaxy-inside.js` |
| 2 Gas and dust | `dust`, `bubble`, `collapse` | `galaxy-gas.js` |
| 3 The turning disc | `spin`, `sightline`, `arms` | `galaxy-disc.js` |
| 4 The center | `s2`, `shadow`, `torn` | `galaxy-center.js` |
| 5 Kinds of galaxies | `light`, `width`, `cepheid` | `galaxy-kinds.js` |
| 6 Galaxies together | `lens`, `strip`, `sink` | `galaxy-groups.js` |
| 7 Active galaxies | `feed`, `jet`, `echo` | `galaxy-active.js` |

The library files are in `packages/subjects/src/physics/`, with shared constants in `galaxy-units.js`.

## Where things are

- `src/labs/`: one file a lab. `make.js` builds a lab from its sliders, its picture and its predictions. `sky.js` holds the drawing helpers.
- `src/notes/content/`: the notes, one page a unit. `src/notes/setups.js` opens a worked example in its lab.
- `src/problems/`: one bank a unit. `twins.js` gives 30 problems a second question, and mixes the order of the answers.
- `test/worked.py`: works each problem's first version by another route. Its output is kept in `test/worked.json`.

## How the numbers are checked

Each lab finds its main number twice, and `npm test -w @flux/ast3303` compares the two on every scenario.
Each problem has a `second` route, and a third by hand in `worked.py`. The tests also check that named mistakes are
marked wrong, that the notes' examples match the labs, and that no label on a picture overlaps another.

After a change to a problem's first version, run `python3 test/worked.py > test/worked.json` and then the tests.

# AST 3204 Stellar Astronomy

Nine units. Each has two or three labs, one set of notes and 18 or more problems. There is no syllabus
yet, so the units follow our own order.

| Unit | Id | Labs | Numbers |
|---|---|---|---|
| 1 Starlight | `u1` | A star’s color, Size from light | `starlight.js` |
| 2 Reading the spectrum | `u2` | Lines and heat, Weigh a star | `spectra.js` |
| 3 Light through a star’s gas | `u5` | How far light gets, A photon’s way out, A line fills up | `stargas.js` |
| 4 Why a star shines | `u3` | Heat against gravity, Age of a cluster | `stellar.js` |
| 5 Inside a star | `u6` | Down into a star, Two ways to make helium, When a layer boils | `starcore.js` |
| 6 Star birth | `u8` | Will this cloud fall in?, Look through the dust, Shrinking to a star | `starbirth.js` |
| 7 After the main sequence | `u9` | How the Sun swells, A star that beats, Why a bubble looks like a ring | `giants.js` |
| 8 How stars end | `u4` | Earth-sized star, Down to a black hole | `remnants.js` |
| 9 Stars in pairs | `u10` | Two stars, one light, A star outgrows its ground, The last turns | `binaries.js` |

- Ids are older than the order, and saved progress uses them. A chapter's first number is its unit's place.
- The number files are in `packages/subjects/src/physics/`. `npm test -w @flux/ast3204` checks every lab
  and every problem by a second method, and one version of each problem against `src/problems/cases.js`,
  which was worked in a separate script.
- The newer labs are made from a list of sliders and scenarios with `src/labs/kit.js`.
- The newer notes are written in `src/notes/source/*.txt`. `node scripts/notes-build.mjs` turns them into
  the pages in `src/notes/content/`, with drawings from `scripts/notes-figures.mjs`. The notes of Starlight,
  Reading the spectrum, Why a star shines and How stars end are edited by hand.
- The labs are flat drawings. Drag the yellow bead or the star, or use the sliders.
- While a problem is open or "Work it first" is on, the labs draw only what the student is told.
- In the cluster lab the giants and white dwarfs are placed by hand. The rest is computed.
- Design: `docs/superpowers/specs/2026-12-31-starlight-unit-design.md`,
  `docs/superpowers/specs/2026-12-31-stellar-units-design.md` and
  `docs/superpowers/specs/2027-01-01-ast3204-design.md`.

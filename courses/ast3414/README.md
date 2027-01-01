# AST 3414 Cosmology

The universe as a whole, for students who know calculus physics and no general relativity. Each unit
has labs, one set of notes and a bank of problems. There is no syllabus yet, so the units follow our
own order.

| Unit | Labs | Numbers |
|---|---|---|
| 1 The expanding universe | No center, Why the night is dark | `cosmos.js` |
| 2 Growing and curved space | Light on growing space, Triangles in curved space | `cosmos.js` |
| 3 What drives it | Ball of galaxies, What fills it, Choose a universe | `cosmos.js` |
| 4 Measuring it | One lamp, far away, Rulers in the sky | `cosmos.js` |
| 5 The oldest light | Glow in all of space, Clearing the fog, Spots on the sky | `cosmos-hot.js` |
| 6 The first minutes | Count the neutrons, Helium in the oven | `cosmos-hot.js` |
| 7 Dark matter and structure | Gravity as a lens, From ripples to galaxies | `cosmos-growth.js` |
| 8 Inflation and open questions | Strangers in the sky, Ironing space flat | `cosmos-growth.js` |

- The number files are in `packages/subjects/src/physics/`. `npm test -w @flux/ast3414` checks every lab
  and every problem by a second method.
- The standard values are in one place, `STANDARD` in `cosmos.js`: 67.7 km/s per Mpc, 31% matter and
  the rest dark energy. The notes say where they come from and what is not settled.
- The labs are flat drawings. Drag the yellow bead, or use the sliders.
- While a problem is open or "Work it first" is on, the labs draw only what the student is told.
- Design: `docs/superpowers/specs/2027-01-01-ast3414-design.md`.

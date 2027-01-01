# Modern Physics

A survey course in eight units. It comes after PHY 2049 and MAC 2311, and before Quantum Physics and Nuclear Physics. The
label MOD is a Flux label and not a university course number.

| Unit | Id | Title | Labs |
|---|---|---|---|
| 1 | `u1` | Space and time | 3 |
| 2 | `u5` | Momentum and energy | 4 |
| 3 | `u2` | Light as particles | 3 |
| 4 | `u3` | Matter as waves | 3 |
| 5 | `u4` | The atom | 3 |
| 6 | `u6` | The Schrödinger equation | 4 |
| 7 | `u7` | Many particles | 4 |
| 8 | `u8` | Nuclei and particles | 3 |

The ids `u1` to `u4` are older than the order of the units. Saved progress uses them, so they stay.

- **Labs** are in `src/labs/`. `kit.js` holds what each lab needs, and `paint.js` the drawing helpers.
- **Models** are in `packages/subjects/src/physics/modern-*.js`. Each finds its numbers by two methods. The tests compare them.
- **Problems** are in `src/problems/`, one file for each unit. `printed.js` holds the constants as the
  problems print them, and the answers use those. Each answer is found a second way, and each has a case worked by hand.
- **Notes** are in `src/notes/content/`. Examples that open in a lab are checked against it.

`npm test -w @flux/modern` runs all the checks. `npm run dev -w @flux/modern` starts the course.

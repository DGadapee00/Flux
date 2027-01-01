# Modern Physics: design note

1 January 2027. The course was a stub: four units, one small lab each, 16 problems and short notes, made in one pass with
Quantum Physics and Nuclear Physics. This rebuild makes it a survey course that stands between PHY 2049 and those two.

## Units and labs

| Shown as | Id | Title | Labs |
|---|---|---|---|
| 1 | `u1` | Space and time | `relativity`, `spacetime`, `twins` |
| 2 | `u5` | Momentum and energy | `add-speeds`, `doppler`, `push`, `collide` |
| 3 | `u2` | Light as particles | `photoelectric`, `blackbody`, `compton` |
| 4 | `u3` | Matter as waves | `matter-wave`, `one-by-one`, `spread` |
| 5 | `u4` | The atom | `hydrogen`, `rutherford`, `franck-hertz` |
| 6 | `u6` | Meeting the Schrödinger equation | `box`, `allowed`, `stm`, `shells` |
| 7 | `u7` | Many particles | `gas-speeds`, `occupancy`, `laser`, `bands` |
| 8 | `u8` | Nuclei and particles | `binding`, `decay-clock`, `quarks` |

## Decisions

- **Old ids stay.** `u1` to `u4` keep their topics, labs and problem ids, so saved progress still lands on its subject. The
  new units take `u5` to `u8`. So the number on the page and the id differ for units 2 to 5.
- **Own modules.** The old labs shared one file of code with Quantum and Nuclear. This course now has its own
  `packages/subjects/src/physics/modern-*.js`, with each number found by two methods.
- **One way to write a lab.** `src/labs/kit.js` holds what every lab needs, and `src/labs/paint.js` the small pictures.
- **Depth belongs elsewhere.** Operators, angular momentum and perturbation are left to Quantum Physics. Shell model,
  reactions and detectors are left to Nuclear Physics. This course says so where it stops.
- **The order of options** in a choice is turned by a fixed step that grows along the bank. The course test checks that the
  right one has no usual place.
- **Earlier files** are in `docs/history/modern-2027-01/`.

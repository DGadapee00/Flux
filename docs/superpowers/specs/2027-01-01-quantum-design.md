# Quantum Physics, rebuilt

## What was there

Four units with one small lab each, 16 problems and about 25 KB of notes. It is kept in
`docs/history/quantum-2027-01/`.

## Units and labs

| Unit | Labs | Ideas |
|---|---|---|
| u1 The wave function | chance, packet, spread | Born rule, averages, momentum operator, uncertainty, packets that spread |
| u2 Bound states | well, finite, oscillator, double | Box, finite well, delta well, ladder operators, sloshing |
| u3 Barriers and scattering | tunnel, hit, stm | Current, steps, barriers, resonance, thick barriers, packets |
| u4 Spin and the formalism | spin, bloch, rabi | Kets, operators, measurement, precession, driving |
| u5 Three dimensions | box, angular, orbital | Degeneracy, angular momentum, hydrogen |
| u6 Many particles | exchange, filling, bell | Exchange, Pauli filling, helium, Bell |
| u7 Approximation | helium, nudge, alpha | Variation, perturbation, WKB, fine structure |

## Decisions

- Units are nanometres, electron volts, femtoseconds and electron masses. Every formula then has numbers near one.
- Gold is the potential, teal a probability, blue the wave function, pink the second thing, and yellow what can be dragged.
- Every library is a new file named `packages/subjects/src/physics/qm-*.js`. `qm-core.js` holds the constants, the
  matrix solver for bound states and the Crank and Nicolson stepper. Each closed form is checked against one of
  them or against a sum or a shot.
- The ids of all four old units, four old labs and sixteen old problems are kept. New problems go on from `uN.5`.
- No lab was retired, so no id needs to be forwarded.
- `scripts/browser-checks.mjs` opens every lab at two widths and checks that labels do not touch, handles answer and equations fit.

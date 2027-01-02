# Quantum Physics

A first course in quantum mechanics, after Modern Physics, calculus and differential equations.
QNT is a Flux label, not a university course number.

| Unit | Labs |
|---|---|
| 1 The wave function | chance, packet, spread |
| 2 Bound states | well, finite, oscillator, double |
| 3 Barriers and scattering | tunnel, hit, stm |
| 4 Spin and the rules | spin, bloch, rabi |
| 5 Three dimensions | box3, angular, orbital |
| 6 Many particles | exchange, filling, bell |
| 7 Approximation | helium, nudge, alpha |

- The models are in `packages/subjects/src/physics/qm-*.js`. Each number is checked by a second method there or in `test/`.
- Each problem has a `second` that finds its answers another way, and hand-worked values.
- `npm run figures` draws the figures of the notes.
- `node scripts/browser-checks.mjs http://127.0.0.1:<port>` opens the labs, notes and problems at two widths. Start the dev server first.
- The version before this one is in `docs/history/quantum-2027-01/`.

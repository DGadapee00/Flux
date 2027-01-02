# EML 3015 Fluids

The fluids course on the engineering shell, built into the Flux hub under Thermal.
It covers 8 units in prerequisite order, 25 interactive labs with direct dragging and blind mode,
152 problems (19 per unit), 56 lab-linked worked examples, and 8 unit note sets.

| Unit | Title | Labs |
|---|---|---|
| `u1` | Fluid properties, viscosity, and surface tension | `viscosity`, `viscometer`, `capillary` |
| `u2` | Hydrostatics, gates, and buoyancy | `manometer`, `gate`, `float`, `rigid-tank` |
| `u3` | Flow kinematics and control volumes | `nozzle`, `continuity`, `transport`, `vane` |
| `u4` | Bernoulli, energy line, and flow measurement | `bend`, `bernoulli`, `flowmeter` |
| `u5` | Dimensional analysis and similitude | `pi-groups`, `model` |
| `u6` | Internal pipe flow and pumps | `pipe`, `headloss`, `network`, `pump` |
| `u7` | Boundary layers, drag, and lift | `layer`, `drag`, `airfoil` |
| `u8` | Open-channel and compressible flow | `channel`, `choked` |

Each lab checks its primary model against a second independent method on every scenario and slider
stop. Run `npm test -w @flux/eml3015` for the full suite (`tex-check`, `problems-check`,
`labs-check`, `notes-check`, `route.test.mjs`, and `course.test.js`).

Math modules live in `packages/subjects/src/mechanics/`, including new modules for this rebuild:
`eml3015-viscometer.js`, `eml3015-manometer.js`, `eml3015-bernoulli.js`, `eml3015-pi.js`,
`eml3015-pump.js`, `eml3015-airfoil.js`, `eml3015-channel.js`, and `eml3015-compressible.js`.

Run the dev server with `npm run dev -w @flux/eml3015` (port 5185).

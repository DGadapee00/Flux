# PHY 2048 before the rebuild of December 2026

What each rebuilt part replaced. The design is
`docs/superpowers/specs/2026-12-30-phy2048-refactor-design.md`. Nothing here is built or tested.

## Labs

Each file in `labs/` is the lab before it became a scene. The new labs keep the same numbers, the same
second check, the same predictions and the same scenario names, so saved progress still counts.

| File | What it was |
|---|---|
| `labs/vectors.js` | A flat grid with toggles. The new one adds a walk along both vectors and a 3D view |
| `labs/kinematics-graphs.js` | Three graphs with sliders. The new one runs a body beside them, and you drag the graph |
| `labs/stopping-distance.js` | A dot on a line above a graph. It is now a car on a road |
| `labs/projectile.js` | A path with a slider for the moment. You now throw by the arrow, and the two motions run on their own axes |
| `labs/circular-motion.js` | A dot on a circle. It is now a car or a jet, with the circle its velocity draws |
| `labs/relative-motion.js` | A triangle of arrows. It is now a boat, a plane or a car on a map, and you can ride in either frame |
| `labs/wind-triangle.js` | A triangle of arrows. It is now a plane that flies its leg beside one that does not correct |
| `labs/incline.js` | A box on a tilted plane. You now lift the slope by its end, and it shows the angle that beats friction |
| `labs/atwood.js` | A wheel and two blocks. You now pull a weight to change a mass, and the rope runs |
| `labs/banked-curve.js` | A block on a tilted line. It is now a road seen along itself, with the safe speeds, and the whole curve in 3D |
| `labs/elevator-scale.js` | A box in a shaft. It is now a trip in a cab beside what the scale reads |
| `labs/drag.js`, `labs/skydiver.js` | Two graphs of the same idea. They are one lab, `drag`. A link to `skydiver` opens it |
| `labs/work-energy.js` | Bars beside a box. The bars now step from the energy at the start to the energy at the end while a person pushes the crate |
| `labs/work-path.js` | One path with a number. Three paths now race to a point you drag, and their work is graphed |
| `labs/track.js` | A dot on a curve. It is now a cart with riders, and its energies are stacked along the track |
| `labs/energy-diagram.js` | A curve with a dot. A body now moves on a wire under its own curve, and you drag the energy line |
| `labs/automotive-power.js` | A graph with sliders. It is now a car on a hill you tilt, with each share of the power stacked |
| `labs/impulse.js` | A graph above two arrows. It is now a ball or a person being stopped, and you drag the pulse |
| `labs/collide.js` | Two boxes and four bars. The carts now run, hit and leave, with their momenta stacked |
| `labs/collide-2d.js` | Two circles with arrows. The discs now glance, and their momenta close a triangle |
| `labs/center-of-mass.js` | Dots. It is now a plank on a pivot, a hoop, and a shell that bursts in flight |
| `labs/rocket.js` | A speed graph with two arrows. The rocket now burns its fuel as it goes |
| `labs/crumple-zone.js` | A box under a graph. It is now a driver who stops over a distance you set |
| `labs/crash-reconstruction.js` | Two boxes. It is now a crash that runs, and a skid you measure |
| `labs/rotor.js` | A circle with arrows. It is now a wheel that turns beside its graphs |
| `labs/inertia.js` | Outlines. It is now a set of solids you hold on an axis you move |
| `labs/massive-pulley.js` | A circle and two boxes. The wheel now has mass you can see, beside the light one |
| `labs/helicopter-rotor.js` | A line drawing. It is now a machine whose rotor spins up |
| `labs/rolling.js` | A circle on a line. You now lift the hill, and three shapes race down it |
| `labs/particle-l.js` | A dot and an arrow. You now drag the origin and watch the area swept |
| `labs/spinner.js` | Bars and a number. It is now a person, a gymnast, two wheels and an arm that turn |
| `labs/gyro.js` | A circle seen from above. The disk now precesses on its post |
| `labs/rover-wheel.js` | A flat ramp and two bars. The wheel now rolls beside a block that slides |
| `labs/beam.js` | Arrows on a line. A person now walks the board until it tips |
| `labs/ladder.js` | A line and arrows. You now drag the person and the foot |
| `labs/car-balance.js` | A box on two dots. The car now brakes, and you drag its center of mass |
| `labs/stress-strain.js` | A bar and a curve. Each specimen now stretches beside its curve |
| `labs/orbit.js` | A path and a dot. You now drag the launch, with its speed and energy beside it |
| `labs/kepler.js` | Two outlined wedges. The body now sweeps equal areas, and you drag the ellipse |
| `labs/iss-orbit.js` | Folded into `orbit` |
| `labs/pressure-depth.js` | Four arrows and a box. A diver now goes down beside the dam. Its pistons stay in `brake-hydraulics` |
| `labs/buoyancy.js` | An outline in an outline. You now push the body under and let go |
| `labs/bernoulli.js` | An outline of a pipe. Drops now speed up in the neck, beside the energy bars |
| `labs/fire-hose.js` | Folded into `bernoulli` |
| `labs/brake-hydraulics.js` | Two rectangles. A pedal now moves two pistons and a disc |
| `labs/spring-mass.js` | An outline of a block. You now pull the block and let go, beside its graph and its energy |
| `labs/pendulum.js` | A dot on a line. The true swing now runs beside a faint small-angle one |
| `labs/resonance.js` | A block and a slider. You now drag a dot along the response curve, or let the block ring down |
| `labs/skyscraper-damper.js` | An outline of a tower. You now drag the end of the beam, and the tower leans |
| `labs/traveling-wave.js` | A line and a dot. A hand now shakes a rope, and you slide the bead |
| `labs/standing-wave.js` | Three modes. Now five, with the two waves each one is made of |
| `labs/guitar-string.js` | An outline of a guitar. You now slide a finger along its neck |
| `labs/intensity.js` | A few arcs and a curve. The sound now thins out as it spreads, and you drag the listener |
| `labs/pipe-modes.js` | An outline of a pipe. The air in it now moves, you drag its end, and two close forks beat |
| `labs/doppler.js` | Crests spaced for the eye. They are now at their true places around a moving train |
| `labs/train-horn.js` | Folded into `doppler`, as the scenarios `approach`, `recede` and `pass` |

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

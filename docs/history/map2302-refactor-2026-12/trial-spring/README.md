# Trial: mass on a spring

A throwaway trial of a new look for the MAP 2302 labs. It is not part of the course, and neither the
course build nor the hub includes it.

The solution is the scene. The mass draws its own curve in time, position and velocity. From the side
that curve is the time graph. Along the time axis it is the phase portrait. RK4 moves the mass, and the
exact solution draws the future.

From the repo root:

- `node node_modules/vite/bin/vite.js courses/map2302/trial/spring --config courses/map2302/trial/spring/vite.config.js`
- `node --test courses/map2302/trial/spring/physics.test.mjs`

Archived on 21 December 2026. The lab is now `courses/map2302/src/labs/oscillator.js`. The paths above
are the old ones.

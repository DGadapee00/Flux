# Trial: heating water

A trial of a new look for the EML 3100 labs. It is not part of the course, and neither the course
build nor the hub includes it.

Water's own surface is the scene: pressure over volume and temperature. One kilogram is heated at a
steady rate and draws its path. From the front the surface is the P–v diagram, from above T–v, and
from the end P–T. The cylinder beside it is to scale.

The course library stops short of the critical point. `physics.js` adds IF97 region 3, and the tests
check it against the check values in IAPWS R7-97(2012), where it meets the other regions, by equal
areas, and by the area under T against s.

From the repo root:

- `node node_modules/vite/bin/vite.js courses/eml3100/trial/water --config courses/eml3100/trial/water/vite.config.js`
- `node --test courses/eml3100/trial/water/physics.test.mjs`

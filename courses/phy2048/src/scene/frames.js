/**
 * A map with things that drift over it: the ground, and a river or the air moving across the ground. A frame of
 * reference is one offset, so riding with the water is the same picture with the water held still.
 */
import { createLines } from '@flux/shells/scene/bodies.js';
import { M, THREE } from '@flux/shells/scene/stage.js';
import { paint, v3 } from './bodies.js';

const wrap = (x, lo, hi) => lo + ((((x - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));
/** Places scattered evenly and the same every time (a Halton sequence). */
const halton = (i, b) => { let f = 1; let r = 0; for (let k = i; k > 0; k = Math.floor(k / b)) { f /= b; r += f * (k % b); } return r; };

export function createMap(stage, { x = [-4, 4], y = [-3.9, 3.9], flecks = 54, trees = 14 } = {}) {
  const grid = createLines(stage, { color: M.blueD, width: 1.2, opacity: 0.32, most: 60 });
  const edge = createLines(stage, { width: 1.4, opacity: 0.35 });
  const flow = createLines(stage, { color: M.teal, width: 1.8, opacity: 0.6, most: flecks });
  const flat = (color, z) => {
    const m = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paint(color, { roughness: 1 })));
    m.position.z = z;
    return m;
  };
  const water = flat(0x16384a, -0.4);
  const banks = [flat(0x24402c, -0.39), flat(0x24402c, -0.39)];
  const leaf = paint(0x3f7a4c, { roughness: 0.9 });
  const wood = Array.from({ length: trees }, (_, i) => {
    const m = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13 + 0.05 * (i % 3), 16, 12), leaf));
    m.position.z = -0.3;
    return m;
  });
  const north = createLines(stage, { width: 2, opacity: 0.8 });
  const N = stage.tag('N', { rank: 6, given: true });
  return {
    x, y,
    /** `ground` and `medium` are how far each has slid, `along` the medium's direction and `river` the water's two edges. */
    draw({ ground, medium, along, speed, river }) {
      const [gx, gy] = [ground.x, ground.y];
      const lines = [];
      if (!river) {
        for (let u = wrap(gx, 0, 1) + x[0]; u <= x[1]; u += 1) lines.push([[u, y[0], -0.35], [u, y[1], -0.35]]);
        for (let u = wrap(gy, 0, 1) + y[0]; u <= y[1]; u += 1) lines.push([[x[0], u, -0.35], [x[1], u, -0.35]]);
      }
      grid.draw(...lines);
      edge.draw([[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]], [x[0], y[0]]]);
      const band = river || y;
      const L = speed > 0 ? 0.24 : 0.02;
      flow.draw(...Array.from({ length: flecks }, (_, i) => {
        const px = wrap(x[0] + halton(i + 1, 2) * (x[1] - x[0]) + medium.x, x[0], x[1]);
        const py = wrap(band[0] + halton(i + 1, 3) * (band[1] - band[0]) + medium.y, band[0], band[1]);
        const end = [Math.min(x[1], Math.max(x[0], px + L * along.x)), Math.min(band[1], Math.max(band[0], py + L * along.y)), -0.2];
        return [[px, py, -0.2], end];
      }));
      water.visible = !!river;
      for (const m of [...banks, ...wood]) m.visible = !!river;
      if (river) {
        const put = (m, lo, hi) => { m.position.set((x[0] + x[1]) / 2, (lo + hi) / 2, m.position.z); m.scale.set(x[1] - x[0], Math.max(0.01, hi - lo), 1); };
        put(water, river[0], river[1]);
        put(banks[0], y[0], river[0]);
        put(banks[1], river[1], y[1]);
        wood.forEach((m, i) => {
          const far = i % 2;
          const [lo, hi] = far ? [river[1] + 0.35, y[1] - 0.2] : [y[0] + 0.2, river[0] - 0.35];
          m.visible = hi > lo;
          m.position.x = wrap(x[0] + halton(i + 1, 2) * (x[1] - x[0]) + gx, x[0] + 0.15, x[1] - 0.15);
          m.position.y = lo + halton(i + 1, 5) * (hi - lo);
        });
      }
      const [cx, cy] = [x[1] - 0.4, y[1] - 0.85];
      north.draw([[cx, cy], [cx, cy + 0.42]], [[cx - 0.09, cy + 0.27], [cx, cy + 0.42], [cx + 0.09, cy + 0.27]]);
      N.position.set(cx, cy + 0.62, 0);
    },
  };
}

/** Ease between two frames of reference: 0 is the ground, 1 rides along. */
export function easeFrame(h, on, dt = 0.016) {
  const goal = on ? 1 : 0;
  h.ride = h.ride === undefined ? goal : h.ride + (goal - h.ride) * Math.min(1, dt * 6);
  if (Math.abs(h.ride - goal) < 0.004) h.ride = goal;
  return h.ride;
}
export const flat3 = (p, k = 1, z = 0) => v3(p.x * k, p.y * k, z);

/**
 * The speeds of a turning body, stood up as a cone. Its tip is the point at rest, and its rings join points that
 * move equally fast. No sums: the lab gives the centre and the steepness.
 */
import { M, THREE, fatSegments } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';

const { PI, abs, atan2, cos, hypot, max, min, sin } = Math;
const RAYS = 180;
const RINGS = 9;

export function createCone(stage, win, { color = M.teal } = {}) {
  const pos = new Float32Array((RAYS + 1) * 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(Array.from({ length: RAYS }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const skin = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })), true);
  const rings = stage.add(fatSegments(new Array(RINGS * 121 * 6).fill(0), { color, width: 1.4, opacity: 0.6 }), true);
  skin.frustumCulled = rings.frustumCulled = false;
  return {
    hide() { skin.visible = rings.visible = false; },
    /** `centre` is in the window's units, `w` the speed for each unit of distance, `levels` the ringed speeds. */
    draw([cx, cy], w, levels) {
      const [[x0, x1], [y0, y1], top] = [win.goal.x, win.goal.z, win.goal.y[1]];
      const inside = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
      // From a centre off the picture, only the angles that cross it.
      let [a0, a1] = [0, 2 * PI];
      if (!inside(cx, cy)) {
        const mid = atan2((y0 + y1) / 2 - cy, (x0 + x1) / 2 - cx);
        const off = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => { const d = atan2(y - cy, x - cx) - mid; return atan2(sin(d), cos(d)); });
        [a0, a1] = [mid + min(...off), mid + max(...off)];
      }
      const reach = top / abs(w);
      const put = (i, [r, a]) => pos.set([win.X(cx + r * cos(a)), win.Y(abs(w) * r) + 0.01, win.Z(cy + r * sin(a))], i * 3);
      for (let i = 0; i <= RAYS; i++) {
        const a = a0 + ((a1 - a0) * i) / RAYS;
        const [u, v] = [cos(a), sin(a)];
        const cut = (c, d, lo, hi) => (abs(d) < 1e-9 ? (c >= lo && c <= hi ? [0, Infinity] : [1, 0]) : [min((lo - c) / d, (hi - c) / d), max((lo - c) / d, (hi - c) / d)]);
        const [p, q] = [cut(cx, u, x0, x1), cut(cy, v, y0, y1)];
        const near = max(0, p[0], q[0]);
        const far = max(near, min(p[1], q[1], reach));
        put(2 * i, [min(near, far), a]);
        put(2 * i + 1, [near > reach ? near : far, a]);
        if (near > reach) pos.copyWithin((2 * i + 1) * 3, 2 * i * 3, 2 * i * 3 + 3);
      }
      g.attributes.position.needsUpdate = true;
      const out = [];
      for (const L of levels.filter((v) => v > 0 && v <= top).slice(0, RINGS)) {
        const r = L / abs(w);
        const at = Array.from({ length: 121 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 120; return [cx + r * cos(a), cy + r * sin(a)]; });
        for (let i = 1; i < at.length; i++) if (inside(...at[i - 1]) && inside(...at[i]) && hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1])) for (const [x, y] of [at[i - 1], at[i]]) out.push(win.X(x), win.Y(L) + 0.015, win.Z(y));
      }
      setFatSegments(rings, out.length ? out : [0, -60, 0, 0, -61, 0]);
      skin.visible = rings.visible = true;
    },
    skin, rings,
  };
}

/**
 * The inertia of a body about every axis at once, stood up as a bowl: height IG + m d² over each place d from the
 * mass centre. Its rings join axes with the same inertia. No sums: the lab gives the centre and the two numbers.
 */
import { M, THREE, fatSegments } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';

const { PI, abs, cos, max, min, sin, sqrt } = Math;
const RAYS = 120;
const STEPS = 14;
const RINGS = 9;

export function createBowl(stage, win, { color = M.teal } = {}) {
  const pos = new Float32Array((RAYS + 1) * (STEPS + 1) * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cell = (i, j) => i * (STEPS + 1) + j;
  g.setIndex(Array.from({ length: RAYS }, (_, i) => Array.from({ length: STEPS }, (_q, j) => [cell(i, j), cell(i, j + 1), cell(i + 1, j), cell(i, j + 1), cell(i + 1, j + 1), cell(i + 1, j)]).flat()).flat());
  const skin = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })), true);
  const rings = stage.add(fatSegments(new Array((RINGS + 1) * 96 * 6).fill(0), { color, width: 1.4, opacity: 0.55 }), true);
  skin.frustumCulled = rings.frustumCulled = false;
  return {
    skin, rings,
    draw([cx, cy], low, m, levels) {
      const [[x0, x1], [y0, y1], top] = [win.goal.x, win.goal.z, win.goal.y[1]];
      const reach = sqrt(max(0, top - low) / m);
      const edge = [];
      for (let i = 0; i <= RAYS; i++) {
        const a = (i / RAYS) * 2 * PI;
        const [u, v] = [cos(a), sin(a)];
        const wall = (c, d, lo, hi) => (abs(d) < 1e-9 ? Infinity : max((lo - c) / d, (hi - c) / d));
        const far = min(wall(cx, u, x0, x1), wall(cy, v, y0, y1), reach);
        for (let j = 0; j <= STEPS; j++) {
          const r = (far * j) / STEPS;
          pos.set([win.X(cx + r * u), win.Y(low + m * r * r), win.Z(cy + r * v)], cell(i, j) * 3);
        }
        edge.push([cx + far * u, cy + far * v, low + m * far * far]);
      }
      g.attributes.position.needsUpdate = true;
      const out = [];
      const join = (p, q) => out.push(win.X(p[0]), win.Y(p[2]), win.Z(p[1]), win.X(q[0]), win.Y(q[2]), win.Z(q[1]));
      const inside = (p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
      for (const L of levels.filter((q) => q > low && q < top).slice(0, RINGS)) {
        const r = sqrt((L - low) / m);
        const ring = Array.from({ length: 97 }, (_, i) => [cx + r * cos((i * PI) / 48), cy + r * sin((i * PI) / 48), L]);
        for (let i = 1; i < 97; i++) if (inside(ring[i - 1]) && inside(ring[i])) join(ring[i - 1], ring[i]);
      }
      setFatSegments(rings, out);
    },
  };
}

/** A round tube along any line in the picture's plane, redrawn as the line changes. */
import { THREE } from '@flux/shells/scene/stage.js';

const SIDES = 20;

export function createPipe(stage, material, { n = 60, open = false } = {}) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((n + 1) * SIDES * 3 + 6);
  const nor = new Float32Array(pos.length);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < SIDES; j++) {
    const [a, b] = [i * SIDES + j, i * SIDES + ((j + 1) % SIDES)];
    idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
  }
  const caps = [(n + 1) * SIDES, (n + 1) * SIDES + 1];
  if (!open) for (let j = 0; j < SIDES; j++) {
    const k = (j + 1) % SIDES;
    idx.push(caps[0], k, j, caps[1], n * SIDES + j, n * SIDES + k);
  }
  g.setIndex(idx);
  const mesh = stage.add(new THREE.Mesh(g, material));
  mesh.frustumCulled = false;
  return {
    mesh,
    show(on) { mesh.visible = on; },
    /** `at(f)` gives [x, y, z] for f from 0 to 1. */
    draw(at, r) {
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const c = at(f);
        const a = at(Math.max(0, f - 0.5 / n));
        const b = at(Math.min(1, f + 0.5 / n));
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
        for (let j = 0; j < SIDES; j++) {
          const th = (j / SIDES) * 2 * Math.PI;
          const [u, w] = [Math.cos(th), Math.sin(th)];
          const k = (i * SIDES + j) * 3;
          nor.set([nx * u, ny * u, w], k);
          pos.set([c[0] + r * nx * u, c[1] + r * ny * u, c[2] + r * w], k);
        }
      }
      pos.set([...at(0), ...at(1)], caps[0] * 3);
      nor.set([0, 0, 1, 0, 0, 1], caps[0] * 3);
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
    },
  };
}

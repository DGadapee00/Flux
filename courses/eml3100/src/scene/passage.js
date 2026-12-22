/**
 * A round passage with a wall of even thickness, cut in half along its axis so that the inside shows.
 * The bore follows the radius the caller gives.
 */
import { THREE } from '@flux/shells/scene/stage.js';

const SIDES = 28;

/** The back half of a surface of revolution about X, or the flat faces where it is cut. */
export function createPassage(stage, { n = 120 } = {}) {
  const sheet = (rows, cols, material, colored = false) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rows * cols * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rows * cols * 3), 3));
    if (colored) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rows * cols * 3), 3));
    const idx = [];
    for (let i = 0; i + 1 < rows; i++) for (let j = 0; j + 1 < cols; j++) { const a = i * cols + j; idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
    g.setIndex(idx);
    const mesh = stage.add(new THREE.Mesh(g, material));
    mesh.frustumCulled = false;
    return { mesh, g, cols, set(i, j, p, q, c) { const k = (i * cols + j) * 3; g.attributes.position.array.set(p, k); g.attributes.normal.array.set(q, k); if (c) g.attributes.color.array.set([c.r, c.g, c.b], k); }, done() { for (const a of Object.values(g.attributes)) a.needsUpdate = true; } };
  };
  const metal = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide, ...more });
  const bore = sheet(n + 1, SIDES + 1, metal(0x9d9a98));
  const face = [1, -1].map(() => sheet(n + 1, 2, metal(0xd4cec8, { roughness: 0.7, metalness: 0.15 })));
  const ends = [0, 1].map(() => sheet(2, SIDES + 1, metal(0xb9b4af)));
  const skin = sheet(n + 1, SIDES + 1, metal(0x77757a));
  const gas = sheet(n + 1, SIDES + 1, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), true);
  const turn = (j) => { const th = Math.PI / 2 + (Math.PI * j) / SIDES; return [Math.sin(th), Math.cos(th)]; };
  return {
    parts: [bore.mesh, ...face.map((f) => f.mesh), ...ends.map((e) => e.mesh), skin.mesh, gas.mesh],
    gas: gas.mesh,
    /** `at(f)` gives { x, r, ink } from the inlet, f = 0, to the exit, f = 1. `wall` is its thickness. */
    draw(at, wall) {
      const rows = Array.from({ length: n + 1 }, (_, i) => { const { x, r, ink } = at(i / n); return { x, r, ink: ink?.clone() }; });
      rows.forEach(({ x, r, ink }, i) => {
        const [a, b] = [rows[Math.max(0, i - 1)], rows[Math.min(n, i + 1)]];
        const slope = (b.r - a.r) / (b.x - a.x || 1);
        const l = Math.hypot(1, slope);
        for (let j = 0; j <= SIDES; j++) {
          const [cy, cz] = turn(j);
          const q = [slope / l, -cy / l, -cz / l];
          bore.set(i, j, [x, r * cy, r * cz], q);
          gas.set(i, j, [x, 0.985 * r * cy, 0.985 * r * cz], q, ink || new THREE.Color(1, 1, 1));
          skin.set(i, j, [x, (r + wall) * cy, (r + wall) * cz], [-slope / l, cy / l, cz / l]);
        }
        face.forEach((f, k) => { const s = k ? -1 : 1; f.set(i, 0, [x, s * r, 0], [0, 0, 1]); f.set(i, 1, [x, s * (r + wall), 0], [0, 0, 1]); });
      });
      const [first, last] = [rows[0], rows[n]];
      for (let j = 0; j <= SIDES; j++) {
        const [cy, cz] = turn(j);
        [first, last].forEach((row, k) => { for (const [i, r] of [[0, row.r], [1, row.r + wall]]) ends[k].set(i, j, [row.x, r * cy, r * cz], [k ? 1 : -1, 0, 0]); });
      }
      for (const o of [bore, ...face, ...ends, skin, gas]) o.done();
    },
  };
}

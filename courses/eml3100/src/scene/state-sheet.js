/**
 * The sheet of states a substance can be in: pressure as a height over volume and temperature, ruled
 * with isotherms and isobars. It is worked out again when the axes change. `P(T, V)` is the pressure,
 * and `V(T, P)` is the volume at that pressure, which says where each isotherm enters the picture.
 */
import { M, THREE, fatSegments } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { warmth } from './heat.js';

const ROWS = 25;
const COLS = 33;

export function createStateSheet(stage) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(ROWS * COLS * 3);
  const col = new Float32Array(ROWS * COLS * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const idx = [];
  for (let i = 0; i + 1 < ROWS; i++) for (let j = 0; j + 1 < COLS; j++) { const a = i * COLS + j; idx.push(a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS); }
  g.setIndex(idx);
  const mesh = stage.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.4, roughness: 0.85, depthWrite: false })));
  mesh.frustumCulled = false;
  const lines = stage.add(fatSegments(new Array(6 * 700).fill(0), { color: M.white, width: 1, opacity: 0.24 }));
  return {
    show(on) { mesh.visible = lines.visible = on; },
    /** Fainter in a flat view, where the graph matters and the sheet is background. */
    fade(flat) {
      mesh.material.opacity = flat ? 0.12 : 0.4;
      lines.material.opacity = flat ? 0.2 : 0.26;
    },
    /** `range` is { V: [0, most], P: [0, most], T: [low, high] }, and the ticks are SI values. */
    draw({ P, V, range, place, ticksT, ticksP }) {
      const [T0, T1] = range.T;
      const [pMax, vMax] = [range.P[1], range.V[1]];
      const row = (T, n) => {
        const from = Math.min(vMax, Math.max(V(T, pMax), 1e-9));
        return Array.from({ length: n }, (_, j) => { const w = from * (vMax / from) ** (j / (n - 1)); return place(w, j ? Math.min(pMax, P(T, w)) : Math.min(pMax, P(T, from)), T); });
      };
      for (let i = 0; i < ROWS; i++) {
        const T = T0 + ((T1 - T0) * i) / (ROWS - 1);
        const c = warmth((T - T0) / (T1 - T0));
        row(T, COLS).forEach((q, j) => {
          pos.set(q, (i * COLS + j) * 3);
          col.set([c.r, c.g, c.b], (i * COLS + j) * 3);
        });
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
      g.computeVertexNormals();
      const q = [];
      const join = (list) => { for (let i = 0; i + 1 < list.length; i++) if (list[i] && list[i + 1]) q.push(...list[i], ...list[i + 1]); };
      for (const T of ticksT) join(row(T, 29));
      for (const p of ticksP) if (p > 0 && p < pMax) join(Array.from({ length: 21 }, (_, i) => { const T = T0 + ((T1 - T0) * i) / 20; const w = V(T, p); return w <= vMax ? place(w, p, T) : null; }));
      setFatSegments(lines, q.slice(0, 6 * 700));
    },
  };
}

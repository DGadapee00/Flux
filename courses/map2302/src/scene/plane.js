/**
 * A phase plane whose depth is time. The portrait is drawn on the back wall and every motion grows
 * out of it toward the viewer. From the front it is the phase portrait. From above it is a graph of
 * the first state against time.
 */
import { M, THREE, fatSegments, grip } from './stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { createWindow } from './window.js';

export const PLANE_VIEWS = {
  space: { label: '3D', dir: [0.62, 0.36, 0.86], at: [0, -0.2, 0], w: 5.5, h: 4.3 },
  plane: { label: 'Phase portrait', flat: true, dir: [0, 0, 1], at: [-0.25, -0.15, 0], w: 3.9, h: 3.2 },
  graph: { label: 'Time graph', flat: true, dir: [-0.001, 1, -0.000001], at: [-0.15, 0, -0.1], w: 4.2, h: 3.7 },
};
const SEGMENTS = 9000;
const FLOW = 14;
const GAP = 0.2;

export function createPlane(stage, { x, y, unit = 's' }) {
  const win = createWindow(stage, {
    x: { n: 5, at: [-3, 3], ...x },
    y: { n: 5, at: [-2.5, 2.5], ...y },
    z: { name: 'time', unit, n: 5, at: [-3.4, 3.4] },
  });
  const wall = win.at.z[0];
  const flow = stage.add(fatSegments(new Array(SEGMENTS * 6).fill(0), { color: M.blueD, width: 1.5, opacity: 0.62 }), true);
  const drift = Array.from({ length: FLOW }, () => stage.bead(0.055, M.blueD));
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const startGrip = grip(start, 0.6);
  // The open plane, just behind the start: press anywhere and the start comes there.
  const open = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ visible: false })));
  open.position.set(0, 0, wall - 0.02);
  let drawn = '';

  /** Whether a state is inside the window that has been asked for. */
  const inside = ([p, q], by = 1e-9) => {
    const [[a, b], [c, d]] = [win.goal.x, win.goal.y];
    return p >= a - by * (b - a) && p <= b + by * (b - a) && q >= c - by * (d - c) && q <= d + by * (d - c);
  };
  /** Lines of the flow through each seed, both ways, in steps of equal length on the page. A line stops
   * where it would run beside another one, or beside its own last turn. */
  function streams(field, seeds) {
    const out = [];
    const [sx, sy] = [6 / (win.goal.x[1] - win.goal.x[0]), 5 / (win.goal.y[1] - win.goal.y[0])];
    const dir = (z) => { const [u, v] = field(z); const d = Math.hypot(u * sx, v * sy); return d > 1e-9 ? [u / d, v / d] : null; };
    const at = ([p, q]) => [win.X(p), win.Y(q), wall];
    const taken = new Map();
    const cell = ([p, q]) => `${Math.floor((p - win.goal.x[0]) * sx / GAP)},${Math.floor((q - win.goal.y[0]) * sy / GAP)}`;
    let steps = 0;
    seeds.forEach((seed, id) => { if (!taken.has(cell(seed))) for (const way of [1, -1]) {
      let z = seed;
      const h = 0.07 * way;
      for (let i = 0; i < 260; i++) {
        const k = dir(z);
        if (!k) break;
        const m = dir([z[0] + (h / 2) * k[0], z[1] + (h / 2) * k[1]]);
        if (!m) break;
        const next = [z[0] + h * m[0], z[1] + h * m[1]];
        // Past an equilibrium the direction flips, and a closed orbit comes back to its seed.
        if (!inside(next, 0.002) || k[0] * m[0] * sx * sx + k[1] * m[1] * sy * sy < 0.2) break;
        const mine = taken.get(cell(next));
        steps++;
        if (mine && (mine.id !== id || steps - mine.step > 12)) break;
        taken.set(cell(next), { id, step: steps });
        out.push(...at(z), ...at(next));
        if (i > 12 && Math.hypot((next[0] - seed[0]) * sx, (next[1] - seed[1]) * sy) < 0.05) break;
        z = next;
      }
      if (way > 0) {
        const k = dir(seed);
        if (!k) continue;
        const [a, b] = [k[0] * sx, k[1] * sy];
        const [X, Y] = at(seed);
        for (const s of [1, -1]) out.push(X, Y, wall, X - 0.16 * a - 0.09 * s * b, Y - 0.16 * b + 0.09 * s * a, wall);
      }
    } });
    return out.slice(0, SEGMENTS * 6);
  }

  return {
    win, start, startGrip, open, wall, inside, drift,
    /** Redraw the portrait when the field, its seeds or the window have changed. */
    portrait(key, field, seeds, seen) {
      if (key === drawn && !seen.moved) return;
      drawn = key;
      setFatSegments(flow, streams(field, seeds));
    },
    /** What the hand can hold. The open plane counts only where the view shows the plane itself. */
    parts: (h) => [{ grip: startGrip, axis: 'xy' }, ...(h.facing ? [{ grip: open, axis: 'xy', here: true }] : [])],
    place(q, t) {
      return [win.X(q[0]), win.Y(q[1]), win.Z(t)];
    },
  };
}

/** Evenly spread seeds over a box, a little inside its edge, for a portrait that fills it. */
export function spread([a, b], [c, d], n = 4) {
  const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out.push([a + ((i + 0.5) / n) * (b - a), c + ((j + 0.5) / n) * (d - c)]);
  return out;
}

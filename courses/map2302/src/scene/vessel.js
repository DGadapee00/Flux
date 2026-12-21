/**
 * A tank seen from the side: water to a level, and dots that stand for what is dissolved in it.
 * Each dot is the same amount of salt, so more dots in the same water is a stronger brine.
 */
import { M, THREE, fatLine, updateFatLine } from './stage.js';

/** Spread points evenly without a pattern: the golden-ratio sequence in two dimensions. */
const spread = (i) => [(0.5 + i * 0.7548776662) % 1, (0.5 + i * 0.5698402909) % 1];

export function createVessel(stage, { w = 1.3, h = 2, dots = 0, color = M.yellow, answer = true } = {}) {
  const g = stage.add(new THREE.Group());
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: M.blue, transparent: true, opacity: 0.26, depthWrite: false }));
  const top = fatLine([0, 0, 0, 1, 0, 0], { color: M.blue, width: 2.2 });
  const wall = fatLine([-w / 2, h, 0, -w / 2, 0, 0, w / 2, 0, 0, w / 2, h, 0], { color: 0xd8d2cc, width: 2.4 });
  const jet = fatLine([0, 0, 0, 0, -1, 0], { color: M.blue, width: 3 });
  g.add(water, top, wall, jet);
  const grains = Array.from({ length: dots }, () => {
    const o = new THREE.Mesh(new THREE.CircleGeometry(0.038, 12), new THREE.MeshBasicMaterial({ color }));
    if (answer) o.layers.set(1);
    g.add(o);
    return o;
  });
  /** `level` and `salt` run from 0 to 1. `out` is how hard it runs out of the bottom. */
  function draw({ level = 1, salt = 0, out = 0, stir = 0 }) {
    const L = Math.max(1e-4, level) * h;
    water.scale.set(w - 0.04, L, 1);
    water.position.set(0, L / 2, -0.01);
    updateFatLine(top, [-w / 2, L, 0, w / 2, L, 0]);
    jet.visible = out > 0.02;
    updateFatLine(jet, [0, 0, 0, 0, -0.9 * out, 0]);
    grains.forEach((o, i) => {
      o.visible = i < Math.round(salt * dots);
      if (!o.visible) return;
      const [a, b] = spread(i + 1);
      o.position.set((((a + 0.03 * Math.sin(stir + i)) % 1) - 0.5) * (w - 0.2), 0.07 + b * Math.max(0, L - 0.14), 0.02);
    });
  }
  return { g, draw, w, h };
}

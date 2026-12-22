/** A sheet of heights over a rectangle, with level lines. No sums: the lab gives the height. */
import { M, THREE, fatSegments } from './stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';

export function createLandscape(stage, win, { nx = 48, nz = 32, color = M.blueD, answer = false } = {}) {
  const geometry = new THREE.PlaneGeometry(1, 1, nz, nx);
  const skin = stage.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 })), answer);
  const lines = stage.add(fatSegments(new Array(9000 * 6).fill(0), { color, width: 1.3, opacity: 0.55 }), answer);
  let key = '';
  return {
    skin, lines,
    /** Redraw when `next` or the window has changed. `height(x, z)` is in the window's units. */
    draw(next, height, levels, moved) {
      if (next === key && !moved) return;
      key = next;
      const [[x0, x1], [z0, z1]] = [win.goal.x, win.goal.z];
      const xs = (i) => x0 + (i / nx) * (x1 - x0);
      const zs = (j) => z0 + (j / nz) * (z1 - z0);
      const v = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (__, j) => height(xs(i), zs(j))));
      const top = win.goal.y[1];
      const p = geometry.attributes.position;
      v.forEach((row, i) => row.forEach((h, j) => p.setXYZ(i * (nz + 1) + j, win.X(xs(i)), win.Y(Math.min(h, top)), win.Z(zs(j)))));
      p.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const out = [];
      for (const L of levels) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const cut = [];
        for (let k = 0; k < 4; k++) {
          const [a, b] = [c[k], c[(k + 1) % 4]];
          const [s, t] = [v[a[0]][a[1]] - L, v[b[0]][b[1]] - L];
          if (s > 0 !== t > 0) { const f = s / (s - t); cut.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]); }
        }
        for (let k = 0; k + 1 < cut.length; k += 2) for (const q of [cut[k], cut[k + 1]]) out.push(win.X(xs(q[0])), win.Y(L) + 0.01, win.Z(zs(q[1])));
      }
      setFatSegments(lines, out.slice(0, 9000 * 6));
    },
  };
}

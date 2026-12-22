/**
 * The frame of a scene whose scales are its own: logarithms, temperatures, anything. The caller gives
 * each axis its ticks as `[place, text]`. The ruled walls and the numbers go to the side that faces
 * the viewer, so that each flat view reads as an ordinary diagram.
 */
import { M, THREE, fatSegments } from './stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';

/** `at` is `{ x: [left, right], y: [bottom, top], z: [near, far] }`. `axes` is `{ x: { name, unit, ticks }, … }`. */
export function createBox(stage, at, axes) {
  const keys = ['x', 'y', 'z'];
  const [x0, x1] = at.x;
  const [y0, y1] = at.y;
  const [z0, z1] = at.z;
  const list = (k) => axes[k].ticks.map(([u]) => u);
  const rule = (a, b, map) => [...list(a).flatMap((u) => [...map(u, at[b][0]), ...map(u, at[b][1])]), ...list(b).flatMap((u) => [...map(at[a][0], u), ...map(at[a][1], u)])];
  const wall = (q) => stage.add(fatSegments(q, { color: M.blueD, width: 1.1, opacity: 0.22 }));
  const walls = {
    x: wall(rule('z', 'y', (a, b) => [x0, b, a])),
    y: wall(rule('x', 'z', (a, b) => [a, y0, b])),
    z: wall(rule('x', 'y', (a, b) => [a, b, z1])),
  };
  const ticks = Object.fromEntries(keys.map((k) => [k, axes[k].ticks.map(([u, text]) => Object.assign(stage.tag(text, { cls: 'tick', rank: 3 }), { u }))]));
  const names = Object.fromEntries(keys.map((k) => {
    const o = stage.tag(axes[k].name, { cls: axes[k].name.length > 2 ? 'part' : 'name', rank: 4 });
    if (axes[k].unit) o.element.append(Object.assign(document.createElement('span'), { className: 'unit', textContent: ` (${axes[k].unit})` }));
    return [k, o];
  }));
  const edge = stage.add(fatSegments(new Array(18).fill(0), { color: M.white, width: 1.8, opacity: 0.55 }));
  const look = new THREE.Vector3();
  const right = new THREE.Vector3();

  function hide() {
    for (const o of [...Object.values(walls), edge]) o.visible = false;
    for (const k of keys) for (const o of [...ticks[k], names[k]]) stage.show(o, false);
  }
  function face({ camera, controls }) {
    look.copy(camera.position).sub(controls.target).normalize();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    const [fx, fy, fz] = look.toArray().map(Math.abs);
    const front = fz > 0.985;
    const end = fx > 0.97;
    const above = fy > 0.97;
    walls.z.visible = !above && !end;
    walls.x.visible = !above && !front;
    walls.y.visible = !front && !end;
    walls.z.position.z = look.z > 0 ? 0 : z0 - z1;
    walls.x.position.x = look.x > 0 ? 0 : x1 - x0;
    edge.visible = true;
    const zx = look.z >= 0 ? z0 : z1;
    const xz = look.x >= 0 && !above ? x1 : x0;
    let best = null;
    for (const ex of at.x) for (const ez of at.z) {
      const d = ex * right.x + ez * right.z;
      if (!best || d < best[2]) best = [ex, ez, d];
    }
    const [yx, yz] = best;
    const on = { x: !end, y: !above, z: !front };
    const out = above ? 0 : 0.3;
    for (const o of ticks.x) o.position.set(o.u, y0 - out, zx + (above ? 0.32 : 0));
    for (const o of ticks.y) o.position.set(yx - right.x * 0.55, o.u, yz - right.z * 0.55);
    for (const o of ticks.z) o.position.set(xz - (above ? 0.36 : 0), y0 - out, o.u);
    for (const k of keys) for (const o of [...ticks[k], names[k]]) stage.show(o, on[k]);
    names.x.position.set(0, y0 - (above ? 0 : 0.8), zx + (above ? 0.8 : 0));
    names.y.position.set(yx, y1 + 0.4, yz);
    names.z.position.set(xz - (above ? 0.95 : 0), y0 - (above ? 0 : 0.8), 0);
    setFatSegments(edge, [...(end ? [] : [x0, y0, zx, x1, y0, zx]), ...(above ? [] : [yx, y0, yz, yx, y1, yz]), ...(front ? [] : [xz, y0, z0, xz, y0, z1])]);
    return { front, end, above, flat: front || end || above, right, look };
  }
  return { face, hide, at, ticks, names };
}

/** A sheet from rows of places, coloured point by point. `ink(i, j)` gives a colour. */
export function createSheet(stage, rows, ink, { opacity = 0.42, answer = false } = {}) {
  const w = rows[0].length;
  const pos = [];
  const col = [];
  rows.forEach((row, i) => row.forEach((q, j) => {
    pos.push(...q);
    const c = ink(i, j);
    col.push(c.r, c.g, c.b);
  }));
  const idx = [];
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) {
    const a = i * w + j;
    idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return stage.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, depthWrite: false })), answer);
}

/**
 * A path already worked out as a list of places: bright as far as the dot, fainter ahead. The strands
 * use the path's own points, so a corner stays a corner. A null place is outside the picture.
 */
export function createTrace(stage, n = 420, color = undefined) {
  const past = stage.strand(n, () => 1, { width: 4.6, color });
  const ahead = stage.strand(n, () => 0.45, { width: 2.4, color });
  for (const o of [past, ahead]) Object.assign(o.line, { renderOrder: 6 }).material.depthTest = false;
  const dot = stage.bead(0.13, color);
  dot.renderOrder = 7;
  Object.assign(dot.material, { depthTest: false, transparent: true });
  return {
    dot, past, ahead,
    /** `u` is where the dot is along `points`, as an index with a fraction. */
    draw(points, u) {
      const end = points.length - 1;
      const at = (w) => {
        const a = Math.min(end, Math.max(0, Math.floor(w)));
        const [A, B] = [points[a], points[Math.min(end, a + 1)]];
        return A && B ? A.map((c, k) => c + (w - a) * (B[k] - c)) : A || null;
      };
      past.draw((_, f) => at(f * u));
      ahead.draw((_, f) => at(u + f * (end - u)));
      const here = at(u);
      dot.visible = !!here;
      if (here) dot.position.set(...here);
      return here;
    },
  };
}

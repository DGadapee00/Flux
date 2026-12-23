import * as THREE from 'three';

/** Shapes a lathe makes. A profile is a list of [radius, y] points, going round the solid's section once. */

/** Rounds the corners named in `soft` ({index: size}) of a profile: a chamfer with `steps` = 1, a fillet with more. */
export function ease(points, soft) {
  const out = [];
  points.forEach((p, i) => {
    const s = soft[i];
    if (!s) return out.push(p);
    const [size, steps = 1] = [].concat(s);
    const go = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * size) / d, p[1] + ((q[1] - p[1]) * size) / d]; };
    const a = go(points[(i - 1 + points.length) % points.length]);
    const b = go(points[(i + 1) % points.length]);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      out.push([0, 1].map((j) => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * p[j] + t * t * b[j]));
    }
    return out;
  });
  return out;
}

const area = (p) => p.reduce((s, [r, y], i) => { const [q, z] = p[(i + 1) % p.length]; return s + r * z - q * y; }, 0);

/** The profile turned about the y axis. Neighbouring faces within 32° of each other shade as one curve. */
export function revolve(points, { seg = 112, open = false } = {}) {
  const pts = area(points) > 0 ? points : [...points].reverse();
  const n = open ? pts.length - 1 : pts.length;
  const normal = (i) => { const [a, b] = [pts[i], pts[(i + 1) % pts.length]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; };
  const blend = (i, j) => { const [a, b] = [normal(i), normal(j)]; if (a[0] * b[0] + a[1] * b[1] < 0.848) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const [pos, nor, tan, uv, idx] = [[], [], [], [], []];
  for (let i = 0; i < n; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
    if (a[0] < 1e-6 && b[0] < 1e-6) continue;
    const [na, nb] = [blend(i, open && i === 0 ? i : (i - 1 + n) % n), blend(i, open && i === n - 1 ? i : (i + 1) % n)];
    const base = pos.length / 3;
    for (let k = 0; k <= seg; k++) {
      const [c, s] = [Math.cos((2 * Math.PI * k) / seg), Math.sin((2 * Math.PI * k) / seg)];
      for (const [[r, y], [u, v], e] of [[a, na, 0], [b, nb, 1]]) {
        pos.push(r * c, y, r * s); nor.push(u * c, v, u * s); tan.push(-s, 0, c, 1); uv.push(k / seg, e);
      }
      if (k < seg) { const q = base + 2 * k; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['tangent', tan, 4], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  g.setIndex(idx);
  return g;
}

/** The flat faces left when a turned part is cut through its axis, on both sides. */
export function capShape(points) {
  return [1, -1].map((s) => { const shape = new THREE.Shape(points.map(([r, y]) => new THREE.Vector2(s * r, y))); return shape; });
}

export const mesh = (geometry, material, o = {}) => { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; return Object.assign(m, o); };
export const turned = (points, material, o) => mesh(revolve(points, o), material);
/** A plain cylinder with eased edges, standing on y0. */
export const rod = (r, y0, y1, material, { ri = 0, c = 0.015, seg = 48 } = {}) => turned(ease([[ri, y0], [r, y0], [r, y1], [ri, y1]], { 1: c, 2: c }), material, { seg });

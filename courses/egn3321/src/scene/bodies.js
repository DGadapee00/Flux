/**
 * Parts the force labs share: a body, a rope with knots that move with it, a pulley wheel, flashes that mark
 * equal times, and the ghost of a limit. No sums: a lab gives every number.
 *
 * Colours across the unit: weight blue, the surface's push green, friction and drag red, a rope's pull gold,
 * m a purple, velocity white.
 */
import { M, THREE, fatSegments, iron, steel } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { niceStep } from '@flux/shells/scene/run.js';

export const v3 = (...q) => new THREE.Vector3(...q);

/** A block. `place(x, y, turn, size)` sets its middle, its turn in radians and how big it is drawn. */
export function createBlock(stage, { w = 0.9, h = 0.6, d = 0.6 } = {}) {
  const o = stage.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel()));
  return {
    o, w, h,
    place(x, y, turn = 0, size = 1) {
      o.position.set(x, y, 0);
      o.rotation.z = turn;
      o.scale.setScalar(size);
    },
  };
}
/** How big to draw a mass: its volume goes as the mass, kept within what the picture can hold. */
export const sizeOf = (m, at = 4) => Math.min(1.35, Math.max(0.6, Math.cbrt(m / at)));

/** Straight pieces through `points`, redrawn when they move. */
export function createLines(stage, { most = 200, color = M.white, width = 2.4, opacity = 0.75, answer = false } = {}) {
  const o = stage.add(fatSegments(new Array(most * 6).fill(0), { color, width, opacity }), answer);
  return {
    o,
    /** A list of chains, each a list of [x, y] or [x, y, z]. */
    draw(...chains) {
      const out = [];
      for (const c of chains) for (let i = 1; i < c.length; i++) for (const [x, y, z = 0] of [c[i - 1], c[i]]) out.push(x, y, z);
      setFatSegments(o, out);
    },
  };
}
export const arc = (x, y, r, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const u = a + ((b - a) * i) / n; return [x + r * Math.cos(u), y + r * Math.sin(u)]; });

/** One rope through `points`. The knots sit a fixed length apart along it, so they show how fast each part runs. */
export function createRope(stage, { knots = 26, gap = 0.62 } = {}) {
  const line = createLines(stage, { width: 3, opacity: 0.9, most: 260 });
  const g = new THREE.SphereGeometry(0.055, 14, 10);
  const m = new THREE.MeshBasicMaterial({ color: M.white });
  const beads = Array.from({ length: knots }, () => stage.add(new THREE.Mesh(g, m)));
  return {
    /** `run` is how far the rope has moved along itself, toward its end. */
    draw(points, run = 0) {
      line.draw(points);
      const cut = [0];
      for (let i = 1; i < points.length; i++) cut.push(cut[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
      const L = cut.at(-1);
      let j = 1;
      let s = ((run % gap) + gap) % gap;
      for (const b of beads) {
        b.visible = s <= L;
        if (!b.visible) continue;
        while (j < cut.length - 1 && cut[j] < s) j++;
        const f = (s - cut[j - 1]) / (cut[j] - cut[j - 1] || 1);
        b.position.set(points[j - 1][0] + f * (points[j][0] - points[j - 1][0]), points[j - 1][1] + f * (points[j][1] - points[j - 1][1]), 0.02);
        s += gap;
      }
    },
  };
}

/** A pulley wheel with a spoke, so that its turning shows. */
export function createWheel(stage, r = 0.34) {
  const o = stage.add(new THREE.Group());
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 14, 48), steel());
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 20), iron());
  hub.rotation.x = Math.PI / 2;
  const spokes = [0, 1, 2].map((i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2 * r, 0.03, 0.03), steel());
    b.rotation.z = (i * Math.PI) / 3;
    return b;
  });
  o.add(rim, hub, ...spokes);
  return {
    o, r,
    place(x, y, turn = 0) { o.position.set(x, y, 0); o.rotation.z = turn; },
  };
}

/** Flashes at equal times: bright behind the clock, faint ahead of it. Their spacing is the speed. */
export function createFlashes(stage, { most = 40, color = M.white, r = 0.06, answer = true } = {}) {
  const g = new THREE.SphereGeometry(r, 14, 10);
  const dots = Array.from({ length: most }, () => stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true })), answer));
  return {
    /** `at(t)` gives a place. Marks stand every `dt` from 0 to T. */
    draw(at, T, dt, now) {
      dots.forEach((o, i) => {
        const t = i * dt;
        const q = t <= T + 1e-9 ? at(t) : null;
        o.visible = !!q;
        if (!q) return;
        o.position.set(...q);
        o.material.opacity = t <= now + 1e-9 ? 0.95 : 0.28;
      });
    },
  };
}
/** The time between flashes: round, and about `n` of them in the run. */
export const flashEvery = (T, n = 8) => niceStep(T / n);

/** A force drawn as an arrow with its size beside it. `K` is scene units for each newton. */
export function put(arrow, from, angle, size, K, text, side) {
  arrow.set(from, v3(Math.cos(angle), Math.sin(angle), 0), Math.max(0, size * K), text, side);
}
/** The longest force is drawn this long. */
export const scaleFor = (forces, long = 1.9) => long / Math.max(1e-9, ...forces.map(Math.abs));

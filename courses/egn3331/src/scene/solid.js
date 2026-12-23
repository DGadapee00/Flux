/**
 * Parts the stress labs share: a plate of any straight-sided shape, a stress that stands on a cut, and a load
 * you can hold. No sums: a lab gives every number.
 *
 * Colours across the course: a load is yellow, tension red, compression blue, shear green.
 */
import { M, THREE, fatSegments, grip } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { v3 } from '@flux/shells/scene/bodies.js';

export const PULL = [M.red, 'var(--red)'];
export const PUSH = [M.blue, 'var(--blue)'];
export const SHEAR = [M.green, 'var(--green)'];
export const LOAD = [M.yellow, 'var(--yellow)'];
/** Tension is red and compression is blue. */
export const sign = (x) => (x < 0 ? PUSH : PULL);
export const STEEL = 0x3f444d;
export const DARK = 0x282c33;

/** A flat plate. `draw` takes its corners in order, as [x, y]. The shape must be convex. */
export function createPlate(stage, { most = 8, color = STEEL, opacity = 1, edge = 0.75, z = 0, answer = false } = {}) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(most * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(Array.from({ length: most - 2 }, (_, i) => [0, i + 1, i + 2]).flat());
  const mat = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide });
  const face = stage.add(new THREE.Mesh(g, mat), answer);
  face.frustumCulled = false;
  const rim = stage.add(fatSegments(new Array(most * 6).fill(0), { color: M.white, width: 1.8, opacity: edge }), answer);
  return {
    face,
    draw(points) {
      for (let i = 0; i < most; i++) pos.set([...(points[i] || points.at(-1)), z], i * 3);
      g.attributes.position.needsUpdate = true;
      setFatSegments(rim, points.flatMap(([x, y], i) => { const [X, Y] = points[(i + 1) % points.length]; return [x, y, z + 0.01, X, Y, z + 0.01]; }));
      this.show(true);
    },
    show(on) {
      face.visible = on;
      rim.visible = on && edge > 0;
    },
    paint(c) { mat.color.set(c); },
  };
}
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Arrow heads as two short strokes, so many small arrows stay light. */
function stroke(out, a, b, z, head = 0.11) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const L = Math.hypot(dx, dy);
  if (L < 0.02) return;
  const [ux, uy] = [dx / L, dy / L];
  const h = Math.min(head, 0.6 * L);
  out.push(...a, z, ...b, z);
  for (const k of [1, -1]) out.push(...b, z, b[0] - h * ux + 0.55 * k * h * uy, b[1] - h * uy - 0.55 * k * h * ux, z);
}

/**
 * A stress on a straight cut from `a` to `b`. `normal` stands it on the cut: a filled block as tall as the stress,
 * with arrows that leave the face in tension and press on it in compression. `along` lays arrows on the cut.
 * A stress that the question gives is not an answer, so pass `answer: false` and practice keeps it.
 */
export function createStress(stage, { color, most = 60, z = 0.3, n = 40, answer = true } = {}) {
  const pos = new Float32Array((n + 1) * 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(Array.from({ length: n }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const fill = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })), answer);
  fill.frustumCulled = false;
  const lines = stage.add(fatSegments(new Array(most * 18).fill(0), { color, width: 2.4, opacity: 0.95 }), answer);
  const set = (out) => { lines.visible = out.length > 0; setFatSegments(lines, out); };
  const paint = (c) => { fill.material.color.set(c); lines.material.color.set(c); };
  return {
    /** `out` is the way the face looks, as a unit vector. `tall(u)` is the height at a fraction u of the cut. */
    normal(a, b, out, tall, { gap = 0.42, press = false } = {}) {
      const h = typeof tall === 'function' ? tall : () => tall;
      const at = (u, r) => [a[0] + u * (b[0] - a[0]) + r * out[0], a[1] + u * (b[1] - a[1]) + r * out[1]];
      for (let i = 0; i <= n; i++) pos.set([...at(i / n, 0), z, ...at(i / n, h(i / n)), z], i * 6);
      g.attributes.position.needsUpdate = true;
      const list = [];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const count = Math.max(1, Math.round(long / gap));
      let peak = 0;
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        peak = Math.max(peak, h(u));
        if (press) stroke(list, at(u, h(u)), at(u, 0), z + 0.02); else stroke(list, at(u, 0), at(u, h(u)), z + 0.02);
      }
      for (let i = 0; i < 12; i++) list.push(...at(i / 12, h(i / 12)), z + 0.02, ...at((i + 1) / 12, h((i + 1) / 12)), z + 0.02);
      fill.visible = peak > 0.015;
      set(peak > 0.015 ? list : []);
    },
    /** Arrows along the cut, each `size` long, `side` off it. */
    along(a, b, size, { gap = 0.5, side = 0 } = {}) {
      fill.visible = false;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      const list = [];
      const count = Math.max(1, Math.floor(long / gap));
      for (let i = 0; i < count; i++) {
        const m = ((i + 0.5) / count) * long;
        const p = (s) => [a[0] + (m + s) * ux - side * uy, a[1] + (m + s) * uy + side * ux];
        if (Math.abs(size) > 0.03) stroke(list, p(-size / 2), p(size / 2), z + 0.04);
      }
      set(list);
    },
    paint,
    hide() { fill.visible = false; lines.visible = false; },
  };
}

/** A load: a yellow arrow that is part of the question, so it stays in practice. With `hold`, its far end can be held. */
export function createLoad(stage, { hold = false, rank = 9 } = {}) {
  const [color, css] = LOAD;
  const f = stage.force(color, css, rank);
  f.arrow.traverse((o) => o.layers.set(0));
  const label = stage.tag('', { cls: 'part', color: css, rank, given: true });
  const knob = hold ? stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 22, 16), new THREE.MeshBasicMaterial({ color }))) : null;
  const o = { arrow: f.arrow, label, knob, grip: knob ? grip(knob, 0.5) : null };
  const dir = new THREE.Vector3();
  /** From `from` along the unit vector `way`, `long` units. `text` stands at `side` from the arrow's outer end. */
  o.set = (from, way, long, text, side = [0, 0.32], outer = 1) => {
    stage.show(f.label, false);
    f.arrow.visible = long > 0.12;
    if (f.arrow.visible) {
      f.arrow.position.set(from[0], from[1], 0.5);
      f.arrow.setDirection(dir.set(way[0], way[1], 0));
      f.arrow.setLength(long);
    }
    const end = [from[0] + outer * long * way[0], from[1] + outer * long * way[1]];
    knob?.position.set(...end, 0.55);
    stage.say(label, text);
    label.position.set(end[0] + side[0], end[1] + side[1], 0.5);
    stage.show(label, !!text);
  };
  o.hide = () => { f.arrow.visible = false; stage.show(f.label, false); stage.show(label, false); if (knob) knob.visible = false; };
  return o;
}
export { v3 };

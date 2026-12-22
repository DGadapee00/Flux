/**
 * Drawing parts every scene lab shares: labels that never overlap, ruled planes, the past and
 * future curve, and force arrows. Anything that would answer a problem goes on the answer layer.
 */
import * as THREE from 'three';
import { CSS2DObject } from '@flux/core/scene3d/createScene.js';
import { ANSWER_LAYER, Arrow, M, fatLine, fatSegments, markAnswer, updateFatLine } from '@flux/core/scene3d/manim.js';

export { ANSWER_LAYER, Arrow, M, THREE, fatLine, fatSegments, markAnswer, updateFatLine };
export const CSS = { blue: 'var(--blue)', green: 'var(--green)', yellow: 'var(--yellow)', gold: 'var(--gold)', teal: 'var(--teal)', red: 'var(--red)' };
export const steel = () => new THREE.MeshStandardMaterial({ color: 0xc9c3bd, roughness: 0.42, metalness: 0.35 });
export const iron = () => new THREE.MeshStandardMaterial({ color: 0x4b4a4c, roughness: 0.8 });
export const smooth = THREE.MathUtils.smoothstep;

const bg = new THREE.Color(M.bg);

export function createStage(ctx) {
  const group = new THREE.Group();
  ctx.scene.add(group);
  const tags = [];
  const add = (o, answer = false) => {
    group.add(o);
    if (answer) markAnswer(o);
    return o;
  };

  /** A label. Where two would touch, the one with the lower `rank` is hidden. */
  function tag(text, { cls = '', color = '', rank = 1, answer = false, given = false, x = 0, y = 0, z = 0, dx = 0, dy = 0 } = {}) {
    const el = document.createElement('div');
    // Practice hides labels with numbers in them. An axis tick is a scale and a `given` is in the question, so both stay.
    el.className = `tag ${cls}${cls === 'tick' || given ? ' axis-label' : ''}`;
    el.textContent = text;
    if (answer) el.dataset.answer = '1';
    if (color) el.style.color = color;
    const o = new CSS2DObject(el);
    o.position.set(x, y, z);
    o.center.set(0.5 - dx, 0.5 + dy);
    Object.assign(o.userData, { rank, on: true, answer, text: '', w: 0, h: 0 });
    tags.push(o);
    return add(o, answer);
  }
  const say = (o, text) => {
    if (o.element.textContent !== text) o.element.textContent = text;
  };
  const show = (o, on) => {
    o.userData.on = on;
  };

  const at = new THREE.Vector3();
  /** Hide labels that would touch a more important one, a body in `avoid`, or leave the free space. */
  function settleTags(camera, free, avoid = []) {
    const taken = [];
    const W = innerWidth;
    const H = innerHeight;
    const px = (v) => [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
    for (const { object, r } of avoid) {
      object.getWorldPosition(at);
      const d = at.distanceTo(camera.position);
      const [x, y] = px(at.project(camera));
      const s = ((r / (d * Math.tan((camera.fov * Math.PI) / 360))) * H) / 2;
      taken.push([x - s, y - s, x + s, y + s]);
    }
    const blind = !camera.layers.isEnabled(ANSWER_LAYER);
    for (const o of [...tags].sort((a, b) => b.userData.rank - a.userData.rank)) {
      const u = o.userData;
      let on = u.on && o.visible && !(blind && u.answer);
      if (on) {
        const text = o.element.textContent;
        if (text.length !== u.text.length || !u.w) {
          u.w = o.element.offsetWidth;
          u.h = o.element.offsetHeight;
          u.text = text;
        }
        const [x, y] = px(o.getWorldPosition(at).project(camera));
        const l = x - u.w * o.center.x;
        const t = y - u.h * o.center.y;
        const box = [l - 3, t - 1, l + u.w + 3, t + u.h + 1];
        on = at.z < 1 && box[0] > free.left && box[2] < free.right && box[1] > free.top && box[3] < free.bottom && !taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
        if (on) taken.push(box);
      }
      o.element.style.opacity = on ? 1 : 0;
      o.element.dataset.on = on ? '1' : '';
    }
  }

  /** A ruled plane in PHY 2049's grid colours. `map(a, b)` places its two axes in the scene. */
  function plane([a0, a1], [b0, b1], map) {
    const minor = [];
    const major = [];
    for (let a = a0; a <= a1; a += 0.5) (Number.isInteger(a) ? major : minor).push(...map(a, b0), ...map(a, b1));
    for (let b = b0; b <= b1; b += 0.5) (Number.isInteger(b) ? major : minor).push(...map(a0, b), ...map(a1, b));
    const parts = [
      [add(fatSegments(minor, { color: M.blueE, width: 1, opacity: 0.22 })), 0.22],
      [add(fatSegments(major, { color: M.blueD, width: 1.3, opacity: 0.36 })), 0.36],
    ];
    return (f) => {
      for (const [o, base] of parts) {
        o.material.opacity = base * f;
        o.visible = f > 0.01;
      }
    };
  }

  const axis = (q) => add(fatSegments(q, { color: M.white, width: 1.8, opacity: 0.6 }));

  /** A curve of n points whose brightness is fixed along its length: 1 is full ink. */
  function strand(n, bright, { width = 3.6, color = M.yellow, answer = true } = {}) {
    const ink = new THREE.Color(color);
    const colors = [];
    for (let i = 0; i < n; i++) {
      const c = bg.clone().lerp(ink, bright(i / (n - 1)));
      colors.push(c.r, c.g, c.b);
    }
    const line = add(fatLine(new Array(n * 3).fill(0), { colors, width }), answer);
    const flat = new Float32Array(n * 3);
    /** `f(i, fraction)` gives a point, or null where there is nothing to draw. */
    const draw = (f) => {
      let last = null;
      for (let i = 0; i < n; i++) {
        const q = f(i, i / (n - 1)) || last || [0, -99, 0];
        last = q;
        flat.set(q, i * 3);
      }
      updateFatLine(line, flat);
    };
    return { line, n, draw };
  }
  const PAST = (f) => 1 - 0.86 * f ** 1.4;
  const FUTURE = (f) => 0.42 * (1 - f) ** 0.8;

  /** An arrow with its value beside it. `set(from, dir, length, text, side)`; a short arrow hides. */
  function force(color, css, rank = 6) {
    const arrow = add(new Arrow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, color, undefined, undefined, 0.045), true);
    const label = tag('', { color: css, rank, answer: true });
    return {
      arrow,
      label,
      set(from, dir, length, text, side) {
        const on = length > 0.14;
        arrow.visible = on;
        show(label, on);
        if (!on) return;
        arrow.position.copy(from);
        arrow.setDirection(dir);
        arrow.setLength(length);
        say(label, text);
        label.position.copy(from).addScaledVector(dir, length * 0.75);
        if (side) label.position.add(side);
      },
      hide() {
        arrow.visible = false;
        show(label, false);
      },
    };
  }
  const bead = (r = 0.13, color = M.yellow, answer = true) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer);

  return { group, tags, add, tag, say, show, settleTags, plane, axis, strand, PAST, FUTURE, force, bead };
}

/** An invisible ball that is easy to grab. */
export function grip(parent, r) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), new THREE.MeshBasicMaterial({ visible: false }));
  parent.add(o);
  return o;
}

/** A wound spring between two heights, redrawn as it stretches. */
export function coil(stage, { coils = 11, radius = 0.34, n = 420, color = 0xd8d2cc, width = 2.6 } = {}) {
  const line = stage.add(fatLine(new Array(n * 3).fill(0), { color, width }));
  const flat = new Float32Array(n * 3);
  return (x, y0, y1, z = 0) => {
    const lead = Math.min(0.22, (y1 - y0) * 0.08);
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const g = Math.min(1, Math.max(0, (f - 0.04) / 0.92));
      const r = radius * Math.min(1, g / 0.05, (1 - g) / 0.05);
      const th = g * coils * 2 * Math.PI;
      flat[i * 3] = x + r * Math.cos(th);
      flat[i * 3 + 1] = f < 0.04 ? y0 + (f / 0.04) * lead : f > 0.96 ? y1 - ((1 - f) / 0.04) * lead : y0 + lead + g * (y1 - y0 - 2 * lead);
      flat[i * 3 + 2] = z + r * Math.sin(th);
    }
    updateFatLine(line, flat);
  };
}

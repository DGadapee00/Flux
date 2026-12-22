/**
 * Parts the motion labs share: an arrow you can hold by its tip, a ruler for motion along a line, a
 * filled area, and the four arrows' placing. No sums: a lab gives every number.
 */
import { M, THREE, fatLine, fatSegments, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { signed } from '@flux/shells/scene/number.js';
import { roundTicks } from '@flux/shells/scene/window.js';

export const PURPLE = '#b58bc8';
export const WHITE = 'var(--text)';
const dir = new THREE.Vector3();
const from = new THREE.Vector3();

/** An arrow whose tip can be held. The ring marks the tip. It is part of the question, so it stays in practice. */
export function createAim(stage, { color = M.white, css = '', rank = 8, reach = 0.5 } = {}) {
  const f = stage.force(color, css, rank);
  const label = stage.tag('', { cls: 'part', color: css, rank, given: true });
  // The shell's force sits on the answer layer. A velocity you are given does not.
  f.arrow.traverse((o) => o.layers.set(0));
  const ring = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), new THREE.MeshBasicMaterial({ color })));
  const tip = grip(ring, reach);
  return {
    grip: tip,
    /** `at` and `v` are places and lengths in the scene. `side` moves the label off the tip. */
    set(at, v, text, side = [0, 0.3, 0]) {
      const L = v.length();
      f.arrow.visible = L > 0.02;
      if (L > 0.02) {
        f.arrow.position.copy(at);
        f.arrow.setDirection(dir.copy(v).normalize());
        f.arrow.setLength(L);
      }
      stage.show(f.label, false);
      ring.position.copy(at).add(v);
      stage.say(label, text);
      label.position.copy(ring.position).add(from.set(...side));
      stage.show(label, !!text);
    },
    hold(on) {
      ring.visible = on;
      tip.visible = on;
    },
    hide() {
      f.arrow.visible = false;
      ring.visible = false;
      tip.visible = false;
      stage.show(label, false);
    },
    label,
  };
}

/** A straight track with its own round numbers. `fit(lo, hi)` sets its ends; `X(s)` places a point. */
export function createRuler(stage, { x: [a, b], y, name, unit, most = 9 }) {
  let range = [0, 1];
  let drawn = '';
  const line = stage.add(fatLine([a, y, 0, b, y, 0], { color: M.white, width: 2, opacity: 0.7 }));
  const marks = stage.add(fatSegments(new Array(most * 12).fill(0), { color: M.white, width: 1.6, opacity: 0.6 }));
  const ticks = Array.from({ length: most }, () => stage.tag('', { cls: 'tick', rank: 3 }));
  const title = stage.tag(name, { cls: 'name', rank: 4 });
  title.element.append(Object.assign(document.createElement('span'), { className: 'unit', textContent: ` (${unit})` }));
  title.position.set(b + 0.1, y + 0.42, 0);
  const X = (s) => a + ((s - range[0]) / (range[1] - range[0])) * (b - a);
  return {
    X, line,
    get range() { return range; },
    /** Put the whole track away, for a scenario that has none. */
    hide() {
      line.visible = marks.visible = false;
      drawn = '';
      for (const o of [title, ...ticks]) stage.show(o, false);
    },
    fit(lo, hi) {
      range = [lo, hi];
      const key = `${lo},${hi}`;
      if (key === drawn) return;
      drawn = key;
      line.visible = marks.visible = true;
      stage.show(title, true);
      const { list } = roundTicks(lo, hi, 6);
      setFatSegments(marks, list.flatMap((s) => [X(s), y - 0.07, 0, X(s), y + 0.07, 0]));
      ticks.forEach((o, i) => {
        stage.show(o, i < list.length);
        if (i >= list.length) return;
        stage.say(o, signed(list[i]));
        o.position.set(X(list[i]), y - 0.3, 0);
      });
    },
  };
}

/** The area between a curve and a level. `draw` takes [[x, y0, y1], …] in scene places. */
export function createArea(stage, { n = 200, color = M.blue, opacity = 0.34, answer = true } = {}) {
  const pos = new Float32Array((n + 1) * 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(Array.from({ length: n }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const mesh = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })), answer);
  mesh.frustumCulled = false;
  return {
    n, mesh,
    draw(f) {
      for (let i = 0; i <= n; i++) {
        const [x, y0, y1, z = 0, z1 = z] = f(i / n);
        pos.set([x, y0, z, x, y1, z1], i * 6);
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}

/** A thin straight line, moved every frame. */
export function createLink(stage, { color = M.white, width = 1.6, opacity = 0.6, answer = true } = {}) {
  const o = stage.add(fatLine([0, 0, 0, 0, 0, 1], { color, width, opacity }), answer);
  return {
    o,
    set(a, b) {
      o.visible = true;
      updateFatLine(o, [...a, ...b]);
    },
    hide() { o.visible = false; },
  };
}

/** A round step no smaller than x, from a finer ladder than an axis needs: arrows stay a good length. */
export function ladder(x) {
  const p = 10 ** Math.floor(Math.log10(x) + 1e-9);
  return p * [1, 1.5, 2, 3, 4, 6, 8, 10].find((k) => k * p >= x * (1 - 1e-9));
}

/** Take hold of something: the clock waits, and the picture keeps its scale until the hand lets go. */
export function take(s, h) {
  h.offered = false;
  h.held = true;
  Object.assign(s.run, { playing: false, stopAt: null, touched: true, rate: Math.min(1, s.run.rate) });
}

/** Shows that any sway of a two-storey frame is two simple sways added: its normal modes. Mode
 * projections weighted by the masses give the motion; verify() steps both floors by RK4 and checks
 * that the energy stays what it was. */
import { twoMassModes } from '@flux/subjects/math/linear-system2.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, iron, steel, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { signed, steady } from '../scene/phase.js';

const { abs, cos, max, min, round, sin } = Math;
/** A chosen steel frame: 20 t and 10 t floors, with storeys of 4 and 2 MN/m. */
const frame = { m1: 20000, m2: 10000, k1: 4e6, kc: 2e6, k3: 0, x10: 0, x20: 0.03, v10: 0, v20: 0, t: 0.4, t0: 0, long: 2.5, most: 0.03, big: true };
const scenarios = [
  { id: 'roof', short: 'Pull the roof', name: 'The roof is pulled 30 mm and let go', ...frame },
  { id: 'slow', short: 'Slow mode', name: 'Both floors the same way', ...frame, x10: 0.015, x20: 0.03 },
  { id: 'fast', short: 'Fast mode', name: 'The floors opposite ways', ...frame, x10: 0.02, x20: -0.02 },
  { id: 'soft', short: 'Soft ground floor', name: 'A ground floor with few walls', ...frame, k1: 1e6 },
  { id: 'unequal', name: 'Two unequal masses in round numbers', ...frame, m1: 2, m2: 1, k1: 4, kc: 2, x10: 1, x20: -1, v20: 6, t: 1, long: 12, most: 6, big: false },
];
const time = clock({ end: (s) => s.long, watch: 11 });
const exact = (s, t) => twoMassModes(s.m1, s.m2, s.k1, s.kc, s.k3, s.x10, s.x20, s.v10, s.v20, t);

/** Each mode as a shape (1, r) of the lower and upper floor, with the amplitude and lead its start gives it. */
export function modes(s) {
  const { w1, w2 } = exact(s, 0);
  const r = [w1, w2].map((w) => (s.k1 + s.kc - s.m1 * w * w) / s.kc);
  const split = (x, y) => { const b = (y - r[0] * x) / (r[1] - r[0]); return [x - b, b]; };
  const [A, B] = [split(s.x10, s.x20), split(s.v10, s.v20)];
  return [w1, w2].map((w, i) => ({ w, r: r[i], a: A[i], b: B[i] / w, at: (t) => A[i] * cos(w * t) + (B[i] / w) * sin(w * t) }));
}

const FLOOR = -2.6;
const [ONE, TWO] = [-0.6, 1.4];
const HOME = -5.3;
const HALF = 0.85;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 's', n: 5, at: [-2.3, 5.7] },
    y: { name: 'roof', color: CSS.gold, n: 5, at: [-2.6, 2.2] },
    z: { name: 'floor 1', color: CSS.blue, n: 5, at: [2.4, -2.4] },
  });
  const slab = (color) => {
    const g = stage.add(new THREE.Group());
    const o = new THREE.Mesh(new THREE.BoxGeometry(2 * HALF + 0.3, 0.26, 1.2), steel());
    o.material.color.set(color);
    g.add(o);
    return g;
  };
  const ground = stage.add(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 1.5), iron()));
  ground.position.set(HOME, FLOOR - 0.07, 0);
  const column = () => stage.add(fatLine(new Array(17 * 3).fill(0), { color: 0xd8d2cc, width: 3.2 }));
  const floors = [slab(M.blue), slab(M.gold)];
  return {
    stage, win, ground, floors,
    columns: Array.from({ length: 8 }, column),
    grips: floors.map((o) => grip(o, 1)),
    run: createRun(stage, { extras: [{ color: M.blue, width: 3 }, { color: M.teal, width: 2.4 }, { color: M.green, width: 2.4 }, { color: M.gold, width: 3 }] }),
    shapes: [M.teal, M.green].map((color) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width: 1.6, opacity: 0.5 }), true)),
    tags: {
      one: stage.tag('', { color: CSS.blue, rank: 7, answer: true }),
      two: stage.tag('', { color: CSS.gold, rank: 8, answer: true }),
      slow: stage.tag('', { color: CSS.teal, rank: 6, answer: true }),
      fast: stage.tag('', { color: CSS.green, rank: 5, answer: true }),
    },
    hint: stage.tag('Drag a floor', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}

export default defineScene({
  id: 'normal-modes', exam: 'u4', title: 'Two-storey frame', hint: 'Pull a floor sideways and let go.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.4, 0.3, 0.88], at: [-0.75, -0.2, 0], w: 7.3, h: 4.2 },
      graph: { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [-0.9, -0.2, 0], w: 7.2, h: 3.7 },
      pair: { label: 'Roof against floor 1', flat: true, dir: [1, 0, 0], at: [0, -0.3, 0], w: 3.6, h: 3.5 },
    },
    hand: {
      parts: (h) => (h.floors[0].visible ? h.grips.map((o, i) => ({ grip: o, axis: 'x', i })) : []),
      down(s, h) {
        h.offered = false;
        // The floors stop where they are, and that is the new start.
        const r = exact(s, s.t);
        Object.assign(s, { x10: r.x1, x20: r.x2, v10: 0, v20: 0 });
        holdStart(s);
      },
      move(s, h, x, part) {
        const u = s.most / 60;
        s[part.i ? 'x20' : 'x10'] = Number((round(min(max((x - HOME) / h.sway, -s.most), s.most) / u) * u).toPrecision(6)) + 0;
        s.t = 0;
      },
      up: runOn,
    },
  },
  sliders: [
    ['M1', 'Floor 1 (t)', [5, 60, 1], CSS.blue],
    ['M2', 'Roof (t)', [5, 60, 1], CSS.gold],
    ['K1', 'Ground storey (MN/m)', [0.5, 8, 0.1]],
    ['K2', 'Upper storey (MN/m)', [0.5, 8, 0.1]],
  ],
  switches: [['modes', 'Modes']],
  get: (s, key) => ({ M1: s.m1 / 1000, M2: s.m2 / 1000, K1: s.k1 / 1e6, K2: s.kc / 1e6 })[key],
  set(s, key, v) { Object.assign(s, { M1: { m1: v * 1000 }, M2: { m2: v * 1000 }, K1: { k1: v * 1e6 }, K2: { kc: v * 1e6 } }[key]); },
  hidden: (s) => !s.big,
  note: 'The sway of the frame is drawn much larger than life.',
  ...time,
  compute(s) {
    const r = exact(s, s.t);
    const [p, q] = modes(s);
    return { t: s.t, ...r, slow: p.at(s.t), fast: q.at(s.t), r1: p.r, r2: q.r };
  },
  verify(s, c) {
    const { end } = integrate((_, [x, y, u, v]) => [u, v, (-(s.k1 + s.kc) * x + s.kc * y) / s.m1, (s.kc * x - (s.k3 + s.kc) * y) / s.m2], 0, [s.x10, s.x20, s.v10, s.v20], s.t, 8192);
    const size = max(s.most, abs(c.x1), abs(c.x2));
    const E = exact(s, 0).energy;
    return max(abs(end[0] - c.x1), abs(end[1] - c.x2), abs(c.slow + c.fast - end[0]), abs(c.r1 * c.slow + c.r2 * c.fast - end[1])) / size + abs(c.energy - E) / E;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags, run } = h;
    const pair = modes(s);
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      s.long = max(s.long, 1.2 * s.t);
      const far = pair.reduce((a, m) => a + Math.hypot(m.a, m.b) * max(1, abs(m.r)), 0);
      s.most = max(s.most, s.big ? 0.03 : 1.05 * far);
      const [unit, times] = s.big ? ['mm', 1000] : ['m', 1];
      win.label({ y: { unit, times }, z: { unit, times } });
      time.pace(s);
    }
    const room = 1.12 * max(s.most, pair.reduce((a, m) => a + Math.hypot(m.a, m.b) * max(1, abs(m.r)), 0));
    win.fit({ x: [0, s.long], y: [-room, room], z: [-room, room] });
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const on = s.show.modes !== false;
    const [p, q] = pair;
    const at = (t) => { const [a, b] = [p.at(t), q.at(t)]; return [a + b, p.r * a + q.r * b]; };
    const deep = (x, y, t) => [X(t), Y(y), Z(x)];
    const now = run.draw(0, ctx.t, s.long,
      (t) => { const [x, y] = at(t); return seen.front ? [X(t), Y(y), 0] : deep(x, y, t); },
      (t) => [X(t), Y(at(t)[0]), 0.02],
      (t) => deep(p.at(t), p.r * p.at(t), t),
      (t) => deep(q.at(t), q.r * q.at(t), t),
      (t) => [X(t), Y(at(t)[1]), 0]);
    const pick = (i, v) => { run.lines[i].past.line.visible = v; run.lines[i].ahead.line.visible = v; };
    pick(0, !seen.front);
    pick(4, seen.front);
    pick(1, seen.front);
    pick(2, on && !seen.front);
    pick(3, on && !seen.front);
    const gold = seen.front ? M.gold : M.yellow;
    if (h.hue !== gold) { h.hue = gold; run.dot.material.color.set(gold); }

    // Head on along time, each mode is one straight line through rest.
    h.shapes.forEach((line, i) => {
      const { r } = pair[i];
      line.visible = on && seen.end;
      const k = room / max(1, abs(r));
      updateFatLine(line, [X(s.long), Y(-r * k), Z(-k), X(s.long), Y(r * k), Z(k)]);
    });

    // The frame itself. The hand holds a floor where it is dragged.
    const [x1, x2] = at(now);
    h.sway = 0.85 / room;
    const shown = !seen.end && !seen.above;
    const spots = [[HOME + x1 * h.sway, ONE], [HOME + x2 * h.sway, TWO]];
    h.floors.forEach((g, i) => { g.visible = shown; g.position.set(...spots[i], 0); });
    h.ground.visible = shown;
    h.columns.forEach((line, i) => {
      line.visible = shown;
      const up = i >= 4;
      const [a, ya] = up ? spots[0] : [HOME, FLOOR];
      const [b, yb] = up ? spots[1] : spots[0];
      const side = i % 2 ? HALF : -HALF;
      const z = i % 4 < 2 ? 0.5 : -0.5;
      // Columns fixed at both ends stay upright there, so they bend in an S.
      updateFatLine(line, Array.from({ length: 17 }, (_, j) => { const f = j / 16; return [a + (b - a) * f * f * (3 - 2 * f) + side, ya + (yb - ya) * f, z]; }).flat());
    });

    const len = (v) => (s.big ? `${steady(v * 1000, room * 300)} mm` : `${signed(Number(v.toPrecision(3)))} m`);
    const dot = run.dot.position;
    stage.say(tags.two, seen.end ? `floor 1 ${len(x1)}, roof ${len(x2)}` : len(x2));
    tags.two.element.style.color = seen.end ? CSS.yellow : CSS.gold;
    if (shown) tags.two.position.set(HOME, TWO + 0.5, 0);
    else tags.two.position.copy(dot).add(new THREE.Vector3(0, 0.36, 0));
    stage.show(tags.two, true);
    stage.say(tags.one, len(x1));
    tags.one.position.set(HOME - 1.95, ONE, 0);
    stage.show(tags.one, shown);
    const f = (m) => `${Number((m.w / 2 / Math.PI).toPrecision(3))} Hz`;
    stage.say(tags.slow, `slow mode${s.big ? ` ${f(p)}` : ''}`);
    stage.say(tags.fast, `fast mode${s.big ? ` ${f(q)}` : ''}`);
    [[tags.slow, p, 1], [tags.fast, q, -1]].forEach(([tag, m, way]) => {
      const k = (0.8 * room) / max(1, abs(m.r));
      if (seen.end) tag.position.set(X(s.long), Y(way * m.r * k), Z(way * k));
      else { const t = s.long; const v = m.at(t); tag.position.set(...deep(v, m.r * v, t)); tag.position.x += 0.4; tag.position.y += way * 0.35; }
      stage.show(tag, on && !seen.front && !seen.above);
    });
    h.hint.position.set(HOME, TWO + 1, 0);
    stage.show(h.hint, h.offered && !ctx.blind && shown);
    return shown ? h.floors.map((object) => ({ object, r: 0.2 })) : [];
  },
  law: () => [String.raw`M\mathbf x''+K\mathbf x=0,\quad K=\begin{pmatrix}k_1+k_2&-k_2\\-k_2&k_2\end{pmatrix}`, String.raw`K\mathbf v=\omega^2M\mathbf v`],
  liveRows(s, c) {
    const n = (v) => signed(Number(v.toPrecision(3)));
    const len = (v) => (s.big ? `${steady(v * 1000, s.most * 300)} mm` : `${n(v)} m`);
    const shape = (r) => `(1, ${n(r)})`;
    return term('floor 1', len(c.x1), CSS.blue) + term('roof', len(c.x2), CSS.gold) + total('slow ω₁', `${n(c.w1)} rad/s`) + term('its shape', shape(c.r1), CSS.teal) + term('fast ω₂', `${n(c.w2)} rad/s`) + term('its shape', shape(c.r2), CSS.green) + term('energy', s.big ? `${n(c.energy / 1000)} kJ` : `${n(c.energy)} J`);
  },
  coach(s) {
    const [p, q] = modes(s).map((m) => Math.hypot(m.a, m.b) * max(1, abs(m.r)));
    if (p < 1e-6 * (p + q)) return { title: 'The fast mode alone', body: 'The floors move opposite ways and pass the middle together. The upper storey does most of the bending, so this mode is stiffer and faster.' };
    if (q < 1e-6 * (p + q)) return { title: 'The slow mode alone', body: 'Both floors move the same way, and the ratio of their movements never changes. Seen along time, the motion is one straight line.' };
    if (s.k1 < 0.6 * s.kc) return { title: 'A soft storey takes it all', body: 'In the slow mode the two floors move almost together, so nearly all the bending is in the ground storey. That storey carries most of the damage when the ground shakes.' };
    return { title: 'Two simple motions, added', body: 'The pull puts some of each mode in. After that each one keeps its own rate and its own energy. The floors swap energy because they share both modes.' };
  },
});

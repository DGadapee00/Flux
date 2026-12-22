/**
 * Shows that the v–t graph holds the whole motion: its slope is the acceleration and the area under it is the
 * distance gone. Area above the axis is metres forward and area below it is metres back, in the same two
 * colours as the body's own track. So distance and displacement part at the moment the body turns.
 *
 * compute() integrates the pieces of a(t) in closed form and adds the legs between turns. verify() steps the
 * same motion by RK4 and integrates |v| by Simpson's rule.
 */
import { integrateAbsSpeed, integratePieces, rk4Pieces } from '@flux/subjects/mechanics/path.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { niceStep } from '@flux/shells/scene/run.js';
import { CSS, M, THREE, createStage, fatLine, grip, steel, updateFatLine } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, WHITE, createArea, createLink, createRuler, take } from '@flux/shells/scene/parts.js';
import { fig } from '../ui/format.js';

const { abs, max, min, round } = Math;
const N = 240;
const LEGS = 4;
const TRACK = 2.5;
const steps = (...list) => {
  let t = 0;
  return list.map(([dt, ...coeff]) => { const p = { t0: t, t1: t + dt, coeff }; t = p.t1; return p; });
};
const scenarios = [
  { id: 'metro', short: 'Train', name: 'A train between two stations', s0: 0, v0: 0, pieces: steps([20, 1.1], [27.5, -0.8]), t: 47.5 },
  { id: 'cruise', short: 'With a cruise', name: 'A train that reaches line speed', s0: 0, v0: 0, pieces: steps([20, 1.1], [30, 0], [27.5, -0.8]), t: 77.5 },
  { id: 'brake', short: 'Turns back', name: 'A cart that slows, stops and rolls back', s0: 0, v0: 4, pieces: steps([5, -2]), t: 5 },
  { id: 'ramp', short: 'Smooth start', name: 'An acceleration that builds up', s0: 0, v0: 2, pieces: steps([4, 1, 0.5]), t: 4 },
];

const end = (s) => s.pieces.at(-1).t1;
const motionOf = (s) => integratePieces(s.pieces, s.s0, s.v0);

/** The instants the body turns: where v = 0 inside a piece and changes sign. */
function turnsOf(s, motion = motionOf(s)) {
  const out = [];
  for (const { t0, t1, coeff: [a, j = 0] } of s.pieces) {
    const v = motion(t0 + 1e-12).v;
    // v + aτ + ½jτ² = 0 for the time τ into the piece, with a taken at its start.
    const a0 = a + j * t0;
    const d = a0 * a0 - 2 * j * v;
    const roots = abs(j) < 1e-12 ? (a0 ? [-v / a0] : []) : d >= 0 ? [(-a0 - Math.sqrt(d)) / j, (-a0 + Math.sqrt(d)) / j] : [];
    for (const r of roots.sort((p, q) => p - q)) if (r > 1e-9 && r < t1 - t0 - 1e-9) out.push(t0 + r);
  }
  return out;
}
/** The legs up to time t: [from, to, metres], where a metre back is negative. */
function legsOf(s, t, motion = motionOf(s)) {
  const cuts = [0, ...turnsOf(s, motion).filter((u) => u < t), t];
  return cuts.slice(1).map((b, i) => [cuts[i], b, motion(b).s - motion(cuts[i]).s]);
}

/** The velocity at each corner of the graph, and the pieces rebuilt after one corner has moved. */
const corners = (s) => { const m = motionOf(s); return [[0, s.v0], ...s.pieces.map((p) => [p.t1, m(p.t1).v])]; };
function moveCorner(s, i, t, v) {
  const list = corners(s);
  list[i] = [i ? t : 0, v];
  s.v0 = list[0][1];
  s.pieces = s.pieces.map((p, k) => {
    const [[t0, a], [t1, b]] = [list[k], list[k + 1]];
    const j = p.coeff[1] || 0;
    const first = (b - a - (j / 2) * (t1 * t1 - t0 * t0)) / (t1 - t0);
    return { t0, t1, coeff: p.coeff.length > 1 ? [first, j] : [first] };
  });
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'time', unit: 's', at: [-4.6, 4.6] }, y: { name: 'v', unit: 'm/s', at: [-3.1, 1.35] } });
  const ruler = createRuler(stage, { x: [-4.1, 4.3], y: TRACK, name: 's', unit: 'm' });
  const body = stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.34), steel()));
  const knots = Array.from({ length: 5 }, () => {
    const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })), true);
    o.renderOrder = 8;
    return Object.assign(o, { hold: grip(o, 0.42) });
  });
  const trace = createTrace(stage, N, M.white);
  const area = (color, opacity) => createArea(stage, { n: N, color, opacity });
  return {
    stage, win, ruler, body, knots, trace, dot: grip(trace.dot, 0.4),
    past: { fore: area(M.blue, 0.42), back: area(M.red, 0.42) },
    ahead: { fore: area(M.blue, 0.1), back: area(M.red, 0.1) },
    zero: createLink(stage, { opacity: 0.55, answer: false }),
    slope: createLink(stage, { color: M.purple, width: 3.4, opacity: 1 }),
    legs: Array.from({ length: LEGS }, () => ({
      past: stage.add(fatLine([0, 0, 0, 0, 0, 1], { color: M.white, width: 4 }), true),
      ahead: stage.add(fatLine([0, 0, 0, 0, 0, 1], { color: M.white, width: 2, opacity: 0.3 }), true),
      tag: stage.tag('', { cls: 'part', rank: 7, answer: true }),
      sum: stage.tag('', { cls: 'part', rank: 6, answer: true }),
    })),
    v: stage.force(M.white, WHITE, 6),
    tags: {
      slope: stage.tag('', { cls: 'part', color: PURPLE, rank: 9, answer: true }),
      hint: stage.tag('Drag a corner', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

const blueOrRed = (d) => (d < 0 ? [M.red, CSS.red] : [M.blue, CSS.blue]);
const RIGHT = new THREE.Vector3(1, 0, 0);
const LEFT = new THREE.Vector3(-1, 0, 0);
const from = new THREE.Vector3();
const above = new THREE.Vector3(0, 0.34, 0);
const accelOf = (i) => ({ get: (s) => s.pieces[i]?.coeff[0] ?? 0, set: (s, v) => { s.pieces[i].coeff[0] = v; } });
const KEYS = { a1: accelOf(0), a2: accelOf(1), a3: accelOf(2), j: { get: (s) => s.pieces[0].coeff[1] ?? 0, set: (s, v) => { s.pieces[0].coeff[1] = v; } } };
const accel = (s) => (end(s) > 15 ? [-2, 2, 0.05] : [-8, 8, 0.1]);

const time = clock({ end, watch: 9 });

export default defineScene({
  id: 'rectilinear', exam: 'u1', title: 'Motion graphs', hint: 'Drag a corner of the graph.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { graph: { label: 'Velocity and time', flat: true, dir: [0, 0, 1], at: [0, 0.2, 0], w: 5.6, h: 4.2 } },
    hand: {
      parts: (h) => [...h.knots.map((k, i) => ({ grip: k.hold, axis: i ? 'xy' : 'y', knot: i })), { grip: h.dot, axis: 'x', scrub: true }],
      down(s, h) { take(s, h); },
      move(s, h, at, { knot, scrub }) {
        if (scrub) { s.t = min(end(s), max(0, h.win.inv('x', at))); return; }
        const [x, y] = knot ? [at.x, at.y] : [0, at];
        const list = corners(s);
        const [dt, dv] = [niceStep(h.win.goal.x[1] / 100), niceStep((h.win.goal.y[1] - h.win.goal.y[0]) / 100)];
        const lo = knot ? list[knot - 1][0] + 2 * dt : 0;
        const hi = knot < list.length - 1 ? list[knot + 1][0] - 2 * dt : h.win.goal.x[1];
        const t = min(hi, max(lo, round(h.win.inv('x', x) / dt) * dt));
        const v = round(min(h.win.goal.y[1], max(h.win.goal.y[0], h.win.inv('y', y))) / dv) * dv;
        moveCorner(s, knot, Number(t.toPrecision(9)), Number(v.toPrecision(9)));
        s.t = end(s);
        h.pulled = true;
      },
      up(s, h) {
        h.held = false;
        if (h.pulled) { time.pace(s); runOn(s); }
        h.pulled = false;
      },
    },
  },
  sliders: [
    ['v0', 'Velocity at the start (m/s)', [-12, 12, 0.5]],
    ['a1', 'First acceleration (m/s²)', accel, PURPLE],
    ['j', 'How fast it builds (m/s³)', [-3, 3, 0.1], PURPLE],
    ['a2', 'Second acceleration (m/s²)', accel, PURPLE],
    ['a3', 'Third acceleration (m/s²)', accel, PURPLE],
  ],
  get: (s, key) => (KEYS[key] ? KEYS[key].get(s) : s[key]),
  set(s, key, v) {
    if (KEYS[key]) KEYS[key].set(s, v);
    else s[key] = v;
  },
  hidden: (s, key) => (key === 'j' ? s.pieces[0].coeff.length < 2 : key === 'a2' ? s.pieces.length < 2 : key === 'a3' ? s.pieces.length < 3 : false),
  note: 'Drag a corner of the graph to change the motion. Drag the dot through time.',
  ...time,
  sweep: () => ({ key: 'v0', lo: -12, hi: 12 }),
  compute(s) {
    const T = end(s);
    const t = min(max(s.t, 0), T);
    const motion = motionOf(s);
    const now = motion(t);
    const legs = legsOf(s, t, motion);
    const sum = (f) => legs.reduce((k, [, , d]) => k + f(d), 0);
    const stops = [0, ...turnsOf(s, motion), T].map((u) => motion(u).s);
    return {
      t, tEnd: T, s: now.s, v: now.v, a: now.a, displacement: now.s - s.s0,
      distance: sum(abs), fore: sum((d) => max(0, d)), back: sum((d) => max(0, -d)),
      vTop: max(...corners(s).map(([, v]) => abs(v))), far: max(...stops), whole: motion(T).s - s.s0,
    };
  },
  verify(s, c) {
    const rk = rk4Pieces(s.pieces, s.s0, s.v0, c.t, 200);
    const motion = motionOf(s);
    // |v| has a kink at each turn, so Simpson's rule is applied between them.
    const cuts = [0, ...s.pieces.map((p) => p.t1), ...turnsOf(s, motion)].filter((u) => u < c.t).concat(c.t).sort((a, b) => a - b);
    let far = 0;
    for (let i = 1; i < cuts.length; i++) far += integrateAbsSpeed((u) => motion(u).v, cuts[i - 1] + 1e-12, cuts[i], 40);
    const size = max(1, c.distance);
    return max(abs(rk.s - c.s) / size, abs(rk.v - c.v) / max(1, c.vTop), abs(far - c.distance) / size, abs(c.fore - c.back - c.displacement) / size);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, ruler, tags } = h;
    const T = end(s);
    const motion = motionOf(s);
    const list = corners(s);
    const times = Array.from({ length: N }, (_, i) => (T * i) / (N - 1));
    const run = times.map((t) => ({ t, ...motion(t) }));
    if (!h.held) {
      const vs = run.map((r) => r.v).concat(0);
      const [lo, hi] = [min(...vs), max(...vs)];
      const pad = 0.14 * (hi - lo || 1);
      win.fit({ x: [0, T * 1.06], y: [lo < 0 ? lo - pad : 0, hi + pad] });
    }
    {
      const ss = run.map((r) => r.s);
      const [lo, hi] = [min(0, ...ss), max(0, ...ss)];
      const pad = 0.06 * (hi - lo || 1);
      const next = [lo < 0 ? lo - pad : lo, hi + pad];
      // While a corner is held the track only grows, so a longer trip looks longer.
      ruler.fit(...(h.held ? [min(next[0], ruler.range[0]), max(next[1], ruler.range[1])] : next));
    }
    win.face(ctx);
    const { X, Y } = win;
    const { X: S } = ruler;
    const t = ctx.blind ? 0 : c.t;
    const now = motion(t);
    h.zero.set([X(0), Y(0), 0], [win.at.x[1], Y(0), 0]);
    h.trace.draw(run.map((r) => [X(r.t), Y(r.v), 0.04]), (t / T) * (N - 1));
    const fill = ({ fore, back }, a, b) => {
      const at = (f) => { const u = a + f * (b - a); return [X(u), motion(u).v]; };
      fore.draw((f) => { const [x, v] = at(f); return [x, Y(0), Y(max(0, v)), 0.01]; });
      back.draw((f) => { const [x, v] = at(f); return [x, Y(0), Y(min(0, v)), 0.01]; });
    };
    fill(h.past, 0, t);
    fill(h.ahead, t, T);
    h.knots.forEach((k, i) => {
      k.visible = i < list.length;
      k.hold.visible = k.visible;
      if (k.visible) k.position.set(X(list[i][0]), Y(list[i][1]), 0.06);
    });

    // The slope at now, drawn as a short straight line through the dot.
    const [ux, uy] = [X(1) - X(0), Y(now.a) - Y(0)];
    const L = 0.95 / Math.hypot(ux, uy);
    const [px, py] = [X(t), Y(now.v)];
    h.slope.set([px - ux * L, py - uy * L, 0.05], [px + ux * L, py + uy * L, 0.05]);
    stage.say(tags.slope, `slope ${fig(now.a).replace('-', '−')} m/s²`);
    const left = px > 2.2;
    // On the side of the line that is empty, and clear of the time axis.
    const high = py + (left === now.a > 0 ? 0.45 : -0.05) + (abs(now.a) < 1e-9 ? 0.35 : 0);
    tags.slope.position.set(px + (left ? -1.25 : 1.25), min(1.5, abs(high - Y(0)) < 0.35 ? Y(0) + 0.38 : high), 0);

    // The body, and its track folded at each turn.
    h.body.position.set(S(now.s), TRACK + 0.21, 0);
    const cuts = [0, ...turnsOf(s, motion), T].slice(0, LEGS + 1);
    h.legs.forEach((g, i) => {
      const on = i + 1 < cuts.length;
      const [a, b] = on ? [cuts[i], cuts[i + 1]] : [0, 0];
      const d = on ? motion(b).s - motion(a).s : 0;
      const [ink, css] = blueOrRed(d);
      const y = TRACK + 0.6 + 0.42 * i;
      const mid = min(b, max(a, t));
      const gone = motion(mid).s - motion(a).s;
      for (const [o, p, q] of [[g.past, a, mid], [g.ahead, mid, b]]) {
        o.visible = on && q > p + 1e-9;
        o.material.color.set(ink);
        if (o.visible) updateFatLine(o, [S(motion(p).s), y, 0, S(motion(q).s), y, 0]);
      }
      const shown = on && abs(S(motion(mid).s) - S(motion(a).s)) > 0.5;
      const text = `${fig(abs(gone))} m`;
      for (const o of [g.tag, g.sum]) o.element.style.color = css;
      stage.say(g.tag, i ? `${text} back` : text);
      g.tag.position.set((S(motion(a).s) + S(motion(mid).s)) / 2, y + 0.26, 0);
      stage.show(g.tag, shown);
      stage.say(g.sum, `area ${text}`);
      // At the middle of the filled piece, half way up it.
      const c0 = (a + mid) / 2;
      g.sum.position.set(X(a + (mid - a) * (abs(motion(a).v) < abs(motion(mid).v) ? 0.64 : 0.36)), (Y(0) + Y(motion(c0).v * 0.8)) / 2, 0);
      stage.show(g.sum, shown && X(mid) - X(a) > 1.3);
    });
    const speed = abs(now.v);
    const long = (1.1 * speed) / (c.vTop || 1);
    from.copy(h.body.position).add(now.v < 0 ? LEFT.clone().multiplyScalar(0.33) : RIGHT.clone().multiplyScalar(0.33));
    h.v.set(from, now.v < 0 ? LEFT : RIGHT, long, `${steady(speed, c.vTop || 1)} m/s`, above);

    const k = list.length > 2 ? 1 : list.length - 1;
    tags.hint.position.set(X(list[k][0]) + (X(list[k][0]) > 2 ? -1.1 : 1.1), Y(list[k][1]) + 0.12, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [{ object: h.body, r: 0.24 }];
  },
  law: () => [String.raw`a=\frac{dv}{dt}\ \text{(slope)}`, String.raw`\Delta s=\int v\,dt\ \text{(area)}`],
  liveRows: (s, c) => term('time', `${fig(c.t)} s`) + term('velocity', `${fig(c.v)} m/s`) + term('acceleration', `${fig(c.a)} m/s²`, PURPLE)
    + term('forward', `${fig(c.fore)} m`, CSS.blue) + (c.back > 0 ? term('back', `${fig(c.back)} m`, CSS.red) : '')
    + term('distance', `${fig(c.distance)} m`) + total('displacement', `${fig(c.displacement)} m`),
  coach(s, c) {
    if (c.back > 0) return { title: 'It turned, so the two totals part', body: `Blue is ${fig(c.fore)} m forward and red is ${fig(c.back)} m back. Distance adds them: ${fig(c.distance)} m. Displacement takes one from the other: ${fig(c.displacement)} m. At the turn the velocity is zero, but the slope is not.` };
    if (s.pieces[0].coeff.length > 1) return { title: 'A bent line is a changing acceleration', body: 'The slope grows as you go along, so the acceleration does too. The area rule does not care: the metres gone are still the area under the curve.' };
    return { title: 'The area is the distance', body: `The line rises while the motors push and falls while the brakes hold. The space under it is ${fig(c.distance)} m so far. The braking part depends only on the top speed and the brakes, so a faster top speed always costs more track.` };
  },
});

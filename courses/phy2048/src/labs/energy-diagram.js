/**
 * Shows how to read motion from a potential-energy curve: the body can be only where E ≥ U, it turns
 * round where E = U, the force F = −dU/dx points down the slope, and it can rest where the slope is
 * zero. A minimum is stable; a maximum is not.
 *
 * Three curves: the double well U = 2(x⁴ − x²) J, from OpenStax §8.4, a spring, U = ½kx², and the quartic
 * U = ¼cx⁴ of §8.2's "Force due to a Quartic Potential Energy". The total
 * energy E is a horizontal line. The turning points, the force and the period come from the curve:
 * T = 2∫dx/v with v = √(2(E − U)/m). The check releases the body from rest at a turning point and
 * steps F = ma in time (velocity Verlet), reading off how far it goes and how long a round trip takes.
 */
import { equilibria, forceFrom, period, simulate, wellAround } from '@flux/subjects/mechanics/potential.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { PURPLE, WHITE, createArea, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { v3 } from '../scene/bodies.js';
import { defineScene, watchSpeed } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, max, min, round, sign, sin, sqrt } = Math;

const CURVES = {
  well: { name: 'Double well, 2(x⁴ − x²)', span: 1.2, lo: -0.6, hi: 1.2, U: () => (x) => 2 * (x ** 4 - x * x), F: () => (x) => -2 * (4 * x ** 3 - 2 * x) },
  spring: { name: 'Spring, ½kx²', span: 2, lo: -0.4, hi: 4.4, U: (s) => (x) => 0.5 * s.k * x * x, F: (s) => (x) => -s.k * x },
  quartic: { name: 'Quartic, ¼cx⁴ (c = k)', span: 1.6, lo: -0.4, hi: 4.4, U: (s) => (x) => 0.25 * s.k * x ** 4, F: (s) => (x) => -s.k * x ** 3 },
};

const scenarios = [
  { id: 'well', short: 'In a well', name: 'In the right-hand well, E = −0.25 J', curve: 'well', E: -0.25, x0: 0.5, m: 1, k: 2 },
  { id: 'over', short: 'Over the hump', name: 'Above the barrier, E = +0.25 J', curve: 'well', E: 0.25, x0: 0.5, m: 1, k: 2 },
  { id: 'spring', short: 'Spring', name: 'A spring of 2 N/m, E = 1 J', curve: 'spring', E: 1, x0: 0, m: 1, k: 2 },
  { id: 'quartic', short: 'Quartic', name: 'A quartic well, c = 8 N/m³, E = 2 J', curve: 'quartic', E: 2, x0: 0, m: 1, k: 8 },
];

/** The search range for turning points: wider than the drawn one, so none is missed. */
const REACH = 4;

function read(s) {
  const c = CURVES[s.curve];
  const U = c.U(s);
  const x0 = Math.max(-c.span, Math.min(c.span, s.x0));
  const U0 = U(x0);
  const K = s.E - U0;
  const well = wellAround(U, s.E, x0, -REACH, REACH);
  return { c, U, x0, U0, K, well };
}

/** One round trip from the left turning point, stepped in time once and kept: positions at equal times over half a period. */
const HALF = 1200;
let kept = { key: '' };
function swing(s) {
  const r = read(s);
  const { well } = r;
  const key = [s.curve, s.E, s.m, s.k, well?.a, well?.b].join();
  if (kept.key === key) return kept;
  kept = { key, T: 0, list: null };
  if (r.K < -1e-12 || !well || !Number.isFinite(well.a) || !Number.isFinite(well.b) || well.b - well.a < 1e-6) return kept;
  const T = period(r.U, s.E, s.m, well.a, well.b, 4000);
  const F = r.c.F(s);
  const sub = 8;
  const dt = T / 2 / HALF / sub;
  let [x, v] = [well.a, 0];
  const list = [x];
  for (let i = 0; i < HALF; i += 1) {
    for (let j = 0; j < sub; j += 1) { v += (F(x) / s.m) * (dt / 2); x += v * dt; v += (F(x) / s.m) * (dt / 2); }
    list.push(min(well.b, max(well.a, x)));
  }
  kept = { key, T, list };
  return kept;
}
/** Where the body is at a phase from 0 to 1 of the round trip, and which way it is going. */
function placeAt(w, phase) {
  const f = ((phase % 1) + 1) % 1;
  const u = (f < 0.5 ? 2 * f : 2 - 2 * f) * HALF;
  const i = min(HALF - 1, Math.floor(u));
  return { x: w.list[i] + (u - i) * (w.list[i + 1] - w.list[i]), way: f < 0.5 ? 1 : -1 };
}
function phaseOf(w, x) {
  let [lo, hi] = [0, HALF];
  while (hi - lo > 1) { const k = (lo + hi) >> 1; if (w.list[k] <= x) lo = k; else hi = k; }
  return (lo + min(1, max(0, (x - w.list[lo]) / (w.list[hi] - w.list[lo] || 1)))) / HALF / 2;
}
/** The body now: where the clock has taken it from x₀. */
function now(s, t) {
  const w = swing(s);
  const x0 = read(s).x0;
  return w.list ? placeAt(w, phaseOf(w, x0) + t / w.T) : { x: x0, way: 1 };
}
const RAIL = -3.35;

function build(ctx) {
  const stage = createStage(ctx);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  const body = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 22), steel()));
  return {
    stage, knob, body, lift: grip(knob, 0.45), hold: grip(body, 0.42),
    win: createWindow(stage, { x: { name: 'position x', unit: 'm', at: [-3.25, 3.35], n: 6 }, y: { name: 'U', unit: 'J', color: CSS.blue, at: [-1.75, 3.35], n: 6 } }),
    curve: stage.strand(260, () => 1, { width: 4, color: M.blue, answer: false }),
    room: createArea(stage, { n: 160, color: M.white, opacity: 0.12 }),
    line: createLines(stage, { color: M.yellow, width: 2.6, opacity: 0.95, most: 2 }), rest: createLines(stage, { color: M.yellow, width: 1.4, opacity: 0.35, most: 4 }),
    gap: createLines(stage, { width: 5, opacity: 0.95, answer: true, most: 1 }), slope: createLines(stage, { color: M.purple, width: 3, opacity: 0.9, answer: true, most: 1 }),
    drop: createLines(stage, { width: 1.4, opacity: 0.35, answer: true, most: 60 }), rail: createLines(stage, { width: 2.4, opacity: 0.7, most: 6 }), coil: createLines(stage, { color: M.gold, width: 2.4, opacity: 0.85, most: 70 }),
    dot: stage.bead(0.13, M.white, false), turns: [stage.bead(0.1, M.yellow), stage.bead(0.1, M.yellow)],
    rests: Array.from({ length: 4 }, () => stage.bead(0.1, M.teal)),
    F: stage.force(M.purple, PURPLE, 9), v: stage.force(M.white, WHITE, 8),
    tags: {
      E: stage.tag('', { color: CSS.yellow, rank: 8, given: true }), K: stage.tag('', { color: WHITE, rank: 9, answer: true }),
      turns: [0, 1].map(() => stage.tag('', { cls: 'part', color: CSS.yellow, rank: 7, answer: true })), rests: Array.from({ length: 4 }, () => stage.tag('', { cls: 'part', color: CSS.teal, rank: 5, answer: true })),
      warn: stage.tag('E is less than U here, so the body cannot be here', { cls: 'live', color: CSS.red, rank: 10 }), hint: stage.tag('Drag the energy line', { cls: 'hint', rank: 11 }),
    },
    offered: true,
  };
}

const pace = (s) => { const { T } = swing(s); s.run.speed = T ? watchSpeed(T, 3, 7) : 1; };

export default defineScene({
  id: 'energy-diagram', exam: 'u4', title: 'Energy diagram', scenarios,
  hint: 'The body slides on the wire below. Its energy is the yellow line, and the gap down to the curve is how fast it goes.',
  scene: {
    views: { graph: { label: 'Diagram', flat: true, dir: [0, 0, 1], at: [-0.05, -0.05, 0], w: 3.95, h: 4.2 } },
    hand: {
      parts: (h) => [{ grip: h.lift, axis: 'y', key: 'E' }, { grip: h.hold, axis: 'x', key: 'x0' }],
      down(s, h, { key }) { take(s, h); if (key === 'E') { s.x0 = now(s, s.t).x; } s.t = 0; },
      move(s, h, u, { key }) {
        if (key === 'E') s.E = min(3.5, max(-0.5, round(h.win.inv('y', u) * 50) / 50));
        else { const { span } = CURVES[s.curve]; s.x0 = min(span, max(-span, round(h.win.inv('x', u) * 50) / 50)); }
      },
      up(s, h) { h.held = false; pace(s); s.t = 0; s.run.playing = !!swing(s).list; },
    },
  },
  choices: [['curve', 'Potential energy', Object.entries(CURVES).map(([id, c]) => [id, c.name])]],
  sliders: [
    ['E', 'Total energy E (J)', [-0.5, 3.5, 0.01], CSS.yellow],
    ['x0', 'Where the body starts, x (m)', [-2, 2, 0.01]],
    ['m', 'Mass (kg)', [0.1, 5, 0.1]],
    ['k', 'Spring constant k (N/m), or c for the quartic (N/m³)', [0.5, 10, 0.1], CSS.blue],
  ],
  hidden: (s, key) => key === 'k' && s.curve === 'well',
  set(s, key, x) { if (key !== 'x0') s.x0 = now(s, s.t).x; s[key] = x; s.t = 0; pace(s); },
  end: (s) => (swing(s).list ? Infinity : 0),
  pace,
  tick(dt, s) {
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate * s.run.speed;
    return true;
  },
  predictions: [
    {
      id: 'ed-barrier',
      scenario: 'well',
      ask: String.raw`Raise the total energy from $-0.25$ to $+0.25\ \mathrm{J}$. The hump at $x = 0$ is $U = 0$. Can the body now reach the left-hand well?`,
      apply(s) { s.E = 0.25; },
      watch: [{ id: 'left', label: 'it reaches the left-hand well', get: (c) => c.a !== null && c.a < 0, mode: 'bool' }],
      expect: { left: true },
      why: String.raw`The body can be wherever $E \ge U$. With $E$ above the top of the hump, that is true right across it, so the body runs from one outer wall to the other. It slows over the hump and speeds up in each well.`,
    },
    {
      id: 'ed-push',
      scenario: 'well',
      ask: String.raw`The body is at $x = 0.5\ \mathrm{m}$, where the force pushes it toward $+x$. Look at it again at $x = 0.9\ \mathrm{m}$, past the bottom of the well. Does the force still point toward $+x$?`,
      apply(s) { s.x0 = 0.9; },
      watch: [{ id: 'plus', label: 'the force points toward +x', get: (c) => c.F > 0, mode: 'bool' }],
      expect: { plus: false },
      why: String.raw`$F = -dU/dx$: the force points downhill on the curve. At $0.5$ the curve falls to the right, so $F$ is toward $+x$. Past the bottom, at $x = 1/\sqrt2 = 0.707$, the curve rises, so $F$ points back toward $-x$. That restoring force is what makes the bottom stable.`,
    },
    {
      id: 'ed-spring',
      scenario: 'spring',
      ask: String.raw`Double the spring's energy, from $1$ to $2\ \mathrm{J}$. What happens to the time for one round trip, and to how far it swings?`,
      apply(s) { s.E *= 2; },
      watch: [
        { id: 'T', label: 'the period', get: (c) => c.T, mode: 'factor' },
        { id: 'b', label: 'how far it swings', get: (c) => c.b, mode: 'dir' },
      ],
      expect: { T: 1, b: 'bigger' },
      why: String.raw`The swing grows as $\sqrt E$, by $\sqrt2$. But a stretched spring pulls harder in proportion, so the body covers the longer swing faster. The period stays $2\pi\sqrt{m/k}$. Only this parabola does that; the double well's period changes with $E$.`,
    },
  ],
  recompute(state, computed) {
    const r = read(state);
    computed.U0 = r.U0;
    computed.K = r.K;
    computed.allowed = r.K >= -1e-12;
    computed.v = computed.allowed ? Math.sqrt((2 * Math.max(0, r.K)) / state.m) : null;
    computed.F = forceFrom(r.U, r.x0);
    const bounded = r.well && Number.isFinite(r.well.a) && Number.isFinite(r.well.b);
    computed.a = bounded ? r.well.a : null;
    computed.b = bounded ? r.well.b : null;
    computed.T = bounded ? period(r.U, state.E, state.m, r.well.a, r.well.b, 20000) : null;
    computed.Fb = bounded ? forceFrom(r.U, r.well.b) : null;
    const at = now(state, state.t || 0).x;
    computed.now = { x: at, K: state.E - r.U(at), F: forceFrom(r.U, at) };
    computed.rests = equilibria(r.U, -r.c.span, r.c.span);
  },
  second(state) {
    // Release from rest at the right turning point and step F = ma. The force is the curve's own
    // derivative, written out, not the numerical slope used above.
    const r = read(state);
    const out = { F: r.c.F(state)(r.x0), K: state.E - r.U(r.x0) };
    if (!r.well || !Number.isFinite(r.well.a) || !Number.isFinite(r.well.b)) return { ...out, a: null, b: null, T: null, Fb: null };
    const run = simulate(r.U, state.m, r.well.b, { dt: 1e-4, tMax: 200 });
    return { ...out, a: run.lo, b: run.hi, T: run.period, Fb: r.c.F(state)(run.hi) };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const r = read(s);
    const { span, hi } = r.c;
    const lo = r.c.lo - 0.1 * (hi - r.c.lo);
    const { x, way } = now(s, ctx.blind ? 0 : s.t);
    const U = r.U(x);
    win.fit({ x: [-span, span], y: [lo, hi] });
    win.face(ctx);
    const clip = (v) => min(hi, max(lo, v));
    // Where the curve leaves the top of the window it stops there.
    const inside = (u) => r.U(u) <= hi;
    let [a, b] = [-span, span];
    while (!inside(a) && a < 0) a += span / 400;
    while (!inside(b) && b > 0) b -= span / 400;
    h.curve.draw((_, f) => [win.X(a + f * (b - a)), win.Y(clip(r.U(a + f * (b - a)))), 0.02]);
    const E = clip(s.E);
    const [p, q] = [c.a, c.b];
    const bound = p !== null;
    h.line.draw(...(bound && !ctx.blind ? [[[win.X(max(-span, p)), win.Y(E), 0.03], [win.X(min(span, q)), win.Y(E), 0.03]]] : []));
    h.rest.draw([[win.X(-span), win.Y(E), 0.025], [win.X(span), win.Y(E), 0.025]]);
    h.knob.position.set(win.X(span), win.Y(E), 0.05);
    h.lift.visible = h.hold.visible = !ctx.blind;
    stage.say(tags.E, `E = ${fmt(s.E, 3)} J`);
    tags.E.center.set(1, 0.5);
    tags.E.position.set(win.X(span) + 0.2, win.Y(E) - 0.3, 0);
    h.room.mesh.visible = bound;
    if (bound) h.room.draw((f) => { const u = max(-span, p) + f * (min(span, q) - max(-span, p)); return [win.X(u), win.Y(clip(min(s.E, r.U(u)))), win.Y(E)]; });
    const X = win.X(x);
    const K = max(0, s.E - U);
    h.dot.position.set(X, win.Y(clip(U)), 0.06);
    h.gap.draw(...(K > 1e-9 ? [[[X, win.Y(clip(U)), 0.05], [X, win.Y(E), 0.05]]] : []));
    stage.say(tags.K, `K ${fmt(K, 3)} J`);
    tags.K.position.set(X + (X > 0 ? -0.55 : 0.55), win.Y((clip(U) + E) / 2), 0);
    stage.show(tags.K, c.allowed && K > 0.02 * (hi - lo));
    const F = forceFrom(r.U, x);
    // The slope at the dot. The force is minus this slope.
    const per = ((win.at.y[1] - win.at.y[0]) / (hi - lo)) / ((win.at.x[1] - win.at.x[0]) / (2 * span));
    const l = 0.62 / Math.hypot(1, F * per);
    const Y = win.Y(clip(U));
    h.slope.draw([[X - l, Y + l * F * per, 0.045], [X + l, Y - l * F * per, 0.045]]);

    // The wire, with a stop at each turning point.
    const ends = bound ? [p, q].filter((u) => abs(u) <= span) : [];
    h.rail.draw([[win.X(-span) - 0.2, RAIL], [win.X(span) + 0.2, RAIL]]);
    const dash = (x_, y0, y1) => Array.from({ length: 14 }, (_, i) => [[x_, y0 + ((y1 - y0) * i) / 14, 0], [x_, y0 + ((y1 - y0) * (i + 0.5)) / 14, 0]]);
    h.drop.draw(...ends.flatMap((u) => dash(win.X(u), RAIL, win.Y(E))), ...dash(X, RAIL + 0.25, Y));
    h.turns.forEach((o, i) => { o.visible = i < ends.length; if (o.visible) o.position.set(win.X(ends[i]), win.Y(E), 0.06); });
    tags.turns.forEach((o, i) => { stage.show(o, i < ends.length); if (i < ends.length) { stage.say(o, `${fmt(ends[i], 3)} m`); o.position.set(win.X(ends[i]) + (i ? 0.1 : -0.1), RAIL - 0.62, 0); } });
    h.rests.forEach((o, i) => {
      const e = c.rests[i];
      o.visible = !!e && e.U <= hi;
      stage.show(tags.rests[i], o.visible);
      if (!o.visible) return;
      o.material.color.set(e.stable ? M.teal : M.red);
      o.position.set(win.X(e.x), win.Y(e.U), 0.055);
      stage.say(tags.rests[i], e.stable ? 'stable' : 'unstable');
      tags.rests[i].element.style.color = e.stable ? CSS.teal : CSS.red;
      tags.rests[i].position.set(win.X(e.x), win.Y(e.U) + (e.stable ? -0.27 : 0.27), 0);
    });
    h.body.position.set(X, RAIL, 0.1);
    h.coil.draw(...(s.curve === 'spring' ? [Array.from({ length: 61 }, (_, i) => { const L = win.X(-span) - 0.2; const w = i < 3 || i > 57 ? 0 : 0.13 * sin((i * PI) / 2); return [L + ((X - 0.2 - L) * i) / 60, RAIL + w, 0.02]; })] : []));
    const big = max(1e-9, ...Array.from({ length: 41 }, (_, i) => abs(r.c.F(s)(-span + (2 * span * i) / 40))));
    const size = abs(F) < 1e-6 ? 0 : 0.3 + 1.1 * min(1, (2.2 * abs(F)) / big);
    h.F.set(v3(X, RAIL, 0.35), v3(sign(F) || 1, 0, 0), size, `F ${fmt(abs(F), 3)} N`, v3(sign(F) * 0.3, -0.3, 0));
    const v = sqrt((2 * K) / s.m);
    const fast = sqrt((2 * max(1e-9, s.E - min(0, ...c.rests.map((e) => e.U)))) / s.m);
    if (c.allowed && s.t > 0 && v > 0.02 * fast) h.v.set(v3(X, RAIL + 0.42, 0.35), v3(way, 0, 0), 1.1 * min(1, v / fast) + 0.12, `${fmt(v, 3)} m/s`, v3(way * 0.35, 0.24, 0)); else h.v.hide();
    tags.warn.position.set(0, 3.0, 0);
    stage.show(tags.warn, !c.allowed);
    tags.hint.position.set(win.X(span) - 1.0, win.Y(E) + 0.6, 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: () => [
    String.raw`E = K + U(x),\qquad F = -\dfrac{dU}{dx}`,
    String.raw`T = 2\int_a^b \dfrac{dx}{\sqrt{2(E - U)/m}}`,
  ],
  readoutCells(state, computed) {
    const { now: at } = computed;
    return [
      ['Speed here', computed.allowed ? `${fmt(Math.sqrt((2 * Math.max(0, at.K)) / state.m))} m/s` : 'not allowed: E < U', computed.allowed ? '' : 'warn'],
      ['Force here', Math.abs(at.F) < 1e-9 ? 'none: a rest point' : `${fmt(at.F, 3)} N, toward ${at.F > 0 ? '+x' : '−x'}`],
      ['Kinetic energy, E − U', `${fmt(at.K)} J`],
      ['Turning points', computed.a === null ? 'none' : `x = ${fmt(computed.a, 3)} m and ${fmt(computed.b, 3)} m`],
      ['Time for a round trip', computed.T === null ? '—' : `${fmt(computed.T)} s`],
      ['Rest points', computed.rests.map((e) => `${fmt(e.x, 3)} m, ${e.stable ? 'stable' : 'unstable'}`).join('; ') || 'none'],
    ];
  },
  coach(state, computed) {
    return {
      title: 'Read the motion off the curve',
      body: [
        String.raw`The yellow line is the total energy. Where it is above the curve, the gap is the kinetic energy, so the body moves there. Where the line meets the curve, $K = 0$: the body stops and turns back. Here that is at $x = ${computed.a === null ? '—' : fmt(computed.a, 3)}$ and $${computed.b === null ? '—' : fmt(computed.b, 3)}$ m.`,
        String.raw`The force is $F = -dU/dx$, so it points downhill on the curve. At a bottom (teal) the force on either side points back: a stable rest point. At a top (red) it points away: unstable.`,
        String.raw`<b>What the model leaves out.</b> No friction, so $E$ never changes and the body swings for ever. The double well is a made-up curve; a molecule's bond, or a ball between two dips, has the same shape.`,
      ],
    };
  },
});

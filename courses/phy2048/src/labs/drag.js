/**
 * Shows that a falling body with drag settles at a terminal speed that does not depend on how fast it
 * started, that the linear case gets 63% of the way there in one time constant m/b, that four times
 * the area halves a quadratic terminal speed, and that a canopy slows a jumper because it multiplies
 * the drag area C·A many times over.
 *
 * Numbers: OpenStax University Physics Vol. 1 §6.4, "Terminal Velocity of a Skydiver": 85 kg,
 * spread-eagle, A = 0.70 m², C = 1.0, ρ = 1.21 kg/m³; head first, 75 kg, A = 0.18 m², C = 0.70. The
 * canopy's drag area, C·A = 25 m², is an illustrative value, not a manufacturer's: it lands the 85 kg
 * jumper at about 7 m/s.
 *
 * The closed forms are `linearFall` (an exponential) and `quadraticFall` (tanh below the terminal
 * speed, coth above it), in two pieces when a canopy opens. The check integrates m dv/dt = mg − F(v)
 * with RK4 through the same pieces.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { dragConstant, linearFall, quadraticFall, rk4Line, terminalSpeed } from '@flux/subjects/mechanics/drag.js';
import { createLines, put } from '@flux/shells/scene/bodies.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createPerson, paint, v3 } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, abs, max, min, round, sin } = Math;
const RHO = 1.21;
const N = 241;

const jumper = { model: 'quadratic', m: 85, b: 0.5, C: 1, A: 0.7, v0: 0, T: 20, canopy: 0, td: 20 };
const jump = { ...jumper, canopy: 25, T: 30 };
const scenarios = [
  { id: 'skydiver', short: 'Free fall', name: 'A skydiver, spread-eagle: quadratic drag', ...jumper },
  { id: 'dive', short: 'From a dive', name: 'The same skydiver, leaving a fast dive at 70 m/s', ...jumper, v0: 70 },
  { id: 'spread', short: 'Canopy', name: 'The whole jump: free fall, then a canopy at 20 s', ...jump },
  { id: 'headfirst', short: 'Head first', name: 'Head first: 75 kg, 0.18 m², C = 0.70, then a canopy', ...jump, m: 75, C: 0.7, A: 0.18 },
  { id: 'oil', short: 'Bead in oil', name: 'A bead sinking in thick oil: linear drag', ...jumper, model: 'linear', m: 0.05, T: 0.6 },
  { id: 'light', name: 'A 50 kg jumper, spread-eagle, then a canopy', ...jump, m: 50 },
];

const opens = (s) => s.model !== 'linear' && s.canopy > 0 && s.td < s.T;

/** The drag force at speed v, and the closed-form fall over [0, t], in free fall and then under a canopy. */
function model(s) {
  if (s.model === 'linear') {
    const force = (v) => s.b * v;
    return { force, forceAt: force, at: (t) => linearFall({ m: s.m, b: s.b, g: G, v0: s.v0, t }), vt: terminalSpeed({ m: s.m, g: G, b: s.b }) };
  }
  const k = dragConstant({ rho: RHO, C: s.C, A: s.A });
  const free = (t) => quadraticFall({ m: s.m, k, g: G, v0: s.v0, t });
  const vt = terminalSpeed({ m: s.m, g: G, k });
  const force = (v) => k * v * abs(v);
  if (!opens(s)) return { force, forceAt: force, at: free, vt };
  const k2 = 0.5 * RHO * s.canopy;
  const open = free(s.td);
  return {
    force, vt, open, k2,
    vt2: terminalSpeed({ m: s.m, g: G, k: k2 }),
    forceAt: (v, t) => (t > s.td ? k2 * v * abs(v) : force(v)),
    at(t) {
      if (t <= s.td) return free(t);
      const r = quadraticFall({ m: s.m, k: k2, g: G, v0: open.v, t: t - s.td });
      return { v: r.v, y: open.y + r.y };
    },
  };
}
const time = clock({ end: (s) => s.T, watch: 9 });

/** Where the body hangs, and the box of air or oil that rushes past it. */
const BODY = [-2.45, -0.35];
const BOX = { x: [-3.75, -1.15], y: [-3.35, 3.35] };

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'time', unit: 's', at: [0.15, 3.85], n: 5 }, y: { name: 'v', unit: 'm/s', at: [-2.5, 2.7], n: 5 } });
  const f = (color, css, rank) => stage.force(color, css, rank);
  const dome = stage.add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 18, 0, 2 * PI, 0, PI / 2), paint(0xc0503f, { side: THREE.DoubleSide, roughness: 0.8 })));
  dome.position.set(BODY[0], BODY[1] + 1.55, -0.2);
  const bead = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 20), steel()));
  bead.position.set(...BODY, 0);
  const trace = createTrace(stage, N);
  const knob = (color) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true })), true); o.renderOrder = 9; return Object.assign(o, { hold: grip(o, 0.4) }); };
  const lights = stage.add(new THREE.Mesh(new THREE.PlaneGeometry(BOX.x[1] - BOX.x[0], BOX.y[1] - BOX.y[0]), new THREE.MeshBasicMaterial({ color: 0x16384a, transparent: true, opacity: 0.5 })));
  lights.position.set((BOX.x[0] + BOX.x[1]) / 2, 0, -0.9);
  return {
    stage, win, dome, bead, fluid: lights, trace, scrub: grip(trace.dot, 0.36),
    flyer: createPerson(stage, { pose: 'spread', color: 0xc0503f }), diver: createPerson(stage, { color: 0xc0503f }),
    cords: createLines(stage, { width: 1.4, opacity: 0.7 }), wind: createLines(stage, { color: M.white, width: 1.6, opacity: 0.45, most: 40 }), edge: createLines(stage, { width: 1.4, opacity: 0.35 }),
    free: createLines(stage, { color: M.blue, width: 1.8, opacity: 0.7, answer: true }), levels: [createLines(stage, { color: M.green, width: 2.2, opacity: 0.85, answer: true }), createLines(stage, { color: M.green, width: 2.2, opacity: 0.85, answer: true })],
    start: knob(M.white), pull: knob(M.red), tau: stage.bead(0.08, M.gold),
    W: f(M.blue, CSS.blue, 8), D: f(M.red, CSS.red, 9), v: f(M.white, WHITE, 7),
    tags: {
      vt: stage.tag('', { cls: 'part', color: CSS.green, rank: 8, answer: true }), vt2: stage.tag('', { cls: 'part', color: CSS.green, rank: 8, answer: true }),
      free: stage.tag('with no drag', { cls: 'part', color: CSS.blue, rank: 4, answer: true }), tau: stage.tag('', { cls: 'part', color: CSS.gold, rank: 7, answer: true }),
      fell: stage.tag('', { rank: 6, answer: true }), net: stage.tag('', { cls: 'live', rank: 7, answer: true }),
      hint: stage.tag('Drag the white dot', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

const small = (s) => s.model === 'linear';

export default defineScene({
  id: 'drag', exam: 'u3', title: 'Drag', scenarios,
  hint: 'Every fall settles at one speed. Drag the start of the curve, or the moment the canopy opens.',
  scene: {
    views: { fall: { label: 'The fall', flat: true, dir: [0, 0, 1], at: [0.1, -0.05, 0], w: 4.1, h: 4 } },
    hand: {
      parts: (h) => [{ grip: h.pull.hold, axis: 'x', key: 'td' }, { grip: h.start.hold, axis: 'y', key: 'v0' }, { grip: h.scrub, axis: 'x', key: 't' }],
      down(s, h) { take(s, h); },
      move(s, h, at, { key }) {
        if (key === 't') { s.t = min(s.T, max(0, h.win.inv('x', at))); return; }
        if (key === 'td') s.td = min(28, max(2, round(h.win.inv('x', at) * 2) / 2));
        else {
          const step = small(s) ? 0.05 : 1;
          s.v0 = Number(min(h.win.goal.y[1], max(0, round(h.win.inv('y', at) / step) * step)).toFixed(2));
        }
        s.t = s.T;
        h.pulled = true;
      },
      up(s, h) { h.held = false; if (h.pulled) runOn(s); h.pulled = false; },
    },
  },
  sliders: [
    ['m', 'Mass (kg)', (s) => (small(s) ? [0.01, 0.5, 0.01] : [30, 200, 0.5]), CSS.blue],
    ['b', 'Drag constant b (kg/s)', [0.05, 5, 0.01], CSS.red],
    ['A', 'Area facing the air, A (m²)', [0.05, 4, 0.01], CSS.red],
    ['C', 'Drag coefficient, C', [0.1, 1.5, 0.05], CSS.red],
    ['v0', 'Starting speed, downward (m/s)', (s) => (small(s) ? [0, 3, 0.05] : [0, 120, 0.5])],
    ['canopy', 'Canopy drag area, C·A (m²)', [5, 60, 0.5], CSS.red],
    ['td', 'Canopy opens at (s)', [2, 28, 0.5]],
  ],
  hidden: (s, key) => (key === 'b' ? !small(s) : ['A', 'C'].includes(key) ? small(s) : ['canopy', 'td'].includes(key) ? !(s.canopy > 0) : false),
  note: 'You fall beside the body, so the air rushes up past it. Green is the terminal speed.',
  ...time,
  predictions: [
    {
      id: 'drag-area',
      scenario: 'skydiver',
      ask: String.raw`The skydiver opens a drogue that makes the area four times as big, $2.8\ \mathrm{m^2}$, with the same drag coefficient. What happens to the terminal speed?`,
      apply(s) { s.A *= 4; },
      watch: [{ id: 'vt', label: 'the terminal speed', get: (c) => c.vt, mode: 'factor' }],
      expect: { vt: 0.5 },
      why: String.raw`At terminal speed $\tfrac12\rho CAv_t^2 = mg$, so $v_t \propto 1/\sqrt{A}$. Four times the area halves it, from 44 to 22 m/s. Drag grows as the square of the speed, so a quarter of the speed is not needed.`,
    },
    {
      id: 'drag-mass',
      scenario: 'oil',
      ask: String.raw`Drop a bead twice as heavy, with the same size and shape, so the same $b$. What happens to its terminal speed in the oil?`,
      apply(s) { s.m *= 2; },
      watch: [{ id: 'vt', label: 'the terminal speed', get: (c) => c.vt, mode: 'factor' }],
      expect: { vt: 2 },
      why: String.raw`With linear drag $bv_t = mg$, so $v_t = mg/b$ grows in proportion to the mass. With quadratic drag it would grow only as $\sqrt m$, by 1.41.`,
    },
    {
      id: 'drag-start',
      scenario: 'skydiver',
      ask: String.raw`Instead of falling from rest, the skydiver comes out of a steep dive at $70\ \mathrm{m/s}$. After $20\ \mathrm{s}$, how does her speed compare with the speed she would have reached from rest?`,
      apply(s) { s.v0 = 70; },
      watch: [{ id: 'vEnd', label: 'the speed after 20 s', get: (c) => c.vEnd }],
      mode: 'dir',
      expect: { vEnd: 'same' },
      why: String.raw`Above $v_t$ drag beats the weight and slows her; below it the weight wins and speeds her up. Either way she ends at $v_t = 44$ m/s. The start fades out within a few multiples of $v_t/g = 4.5$ s.`,
    },
    {
      id: 'sky-late',
      scenario: 'spread',
      ask: String.raw`The jumper opens the canopy $5\ \mathrm{s}$ later, at $25\ \mathrm{s}$ instead of $20$. How does the speed $30\ \mathrm{s}$ into the jump compare?`,
      apply(s) { s.td = 25; },
      watch: [{ id: 'vEnd', label: 'the speed at 30 s', get: (c) => c.vEnd }],
      mode: 'dir',
      expect: { vEnd: 'same' },
      why: String.raw`Either way the canopy has had several seconds to work, and the speed has settled at the canopy's terminal speed, 7.4 m/s. The time constant under the canopy is only $v_t/g = 0.76$ s.`,
    },
  ],

  recompute(state, computed) {
    for (const key of Object.keys(computed)) delete computed[key];
    const md = model(state);
    const end = md.at(state.T);
    computed.vt = md.vt;
    computed.vEnd = end.v;
    computed.yEnd = end.y;
    computed.a0 = G - md.force(state.v0) / state.m;
    // The time constant: m/b for linear drag; v_t/g, the time free fall would take to reach v_t, for quadratic.
    computed.tau = state.model === 'linear' ? state.m / state.b : md.vt / G;
    computed.vTau = md.at(computed.tau).v;
    computed.share = computed.vTau / md.vt;
    if (md.open) Object.assign(computed, { vt2: md.vt2, vOpen: md.open.v, yOpen: md.open.y, ratio: md.vt / md.vt2 });
  },
  second(state) {
    // The equation of motion, stepped. A canopy changes the drag part of the way through.
    const md = model(state);
    const acc = (force) => (v) => G - force(v) / state.m;
    const tau = state.model === 'linear' ? state.m / state.b : md.vt / G;
    const march = (t1) => {
      const cut = md.open ? min(t1, state.td) : t1;
      const a = rk4Line(acc(md.force), { v0: state.v0, t1: cut, steps: 6000 });
      if (cut >= t1) return { a, end: a };
      const b = rk4Line(acc((v) => 0.5 * RHO * state.canopy * v * abs(v)), { v0: a.v, t1: t1 - cut, steps: 20000 });
      return { a, end: { v: b.v, y: a.y + b.y } };
    };
    const whole = march(state.T);
    const out = {
      vEnd: whole.end.v, yEnd: whole.end.y, vTau: march(tau).end.v, a0: acc(md.force)(state.v0),
      vt: state.model === 'linear' ? (state.m * G) / state.b : Math.sqrt((2 * state.m * G) / (RHO * state.C * state.A)),
    };
    if (md.open) Object.assign(out, { vOpen: whole.a.v, yOpen: whole.a.y, ratio: Math.sqrt(state.canopy / (state.C * state.A)) });
    return out;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const md = model(s);
    const t = ctx.blind ? 0 : min(s.T, max(0, s.t));
    const now = md.at(t);
    const W = s.m * G;
    const drag = md.forceAt(now.v, t);
    const canopy = !!md.open && t > s.td;
    if (!h.held) win.fit({ x: [0, s.T], y: [0, 1.18 * max(c.vt, s.v0, md.open?.v || 0)] });
    win.face(ctx);

    // The body hangs still and the air goes by at its speed. A streak is as long as the speed is great.
    const oil = small(s);
    h.fluid.material.color.set(oil ? 0x5a4216 : 0x16384a);
    const share = now.v / (1.25 * max(c.vt, s.v0));
    h.slip = ((h.slip || 0) + min(0.05, ctx.dt || 0) * (s.run.playing ? s.run.rate : 0) * 9 * share) % 1000;
    const tall = BOX.y[1] - BOX.y[0];
    h.wind.draw(...Array.from({ length: 34 }, (_, i) => {
      const x = BOX.x[0] + 0.08 + ((i * 0.618034) % 1) * (BOX.x[1] - BOX.x[0] - 0.16);
      const y = BOX.y[0] + (((i * 0.381966 + 0.13 * i) * tall + h.slip) % tall);
      return [[x, y, -0.6], [x, min(BOX.y[1], y + 0.03 + 0.85 * share), -0.6]];
    }));
    h.edge.draw([[BOX.x[0], BOX.y[0]], [BOX.x[1], BOX.y[0]], [BOX.x[1], BOX.y[1]], [BOX.x[0], BOX.y[1]], [BOX.x[0], BOX.y[0]]]);
    const headFirst = !oil && s.A < 0.35;
    h.bead.visible = oil;
    h.flyer.o.visible = !oil && !canopy && !headFirst;
    h.diver.o.visible = !oil && (canopy || headFirst);
    h.flyer.place(...BODY, 0.04 * sin(3 * t), 1.25);
    if (canopy) h.diver.place(BODY[0], BODY[1] - 0.6, 0, 1.05);
    else h.diver.place(BODY[0], BODY[1] + 0.6, PI, 1.15);
    // It fills over a second, which only the picture does: the sums open it at once.
    const full = canopy ? min(1, 0.25 + (t - s.td) / 1) : 0;
    h.dome.visible = canopy;
    h.dome.scale.set(1.15 * full, 0.75, 0.6 * full);
    h.cords.o.visible = canopy;
    if (canopy) h.cords.draw(...[-1.1, -0.55, 0.55, 1.1].map((x) => [[BODY[0] + x * full, h.dome.position.y, 0], [BODY[0], BODY[1] + 0.2, 0]]));

    const F = 1.35 / W;
    const C = v3(...BODY, 0.5);
    put(h.W, C.clone().add(v3(-0.06, 0, 0)), -PI / 2, W, F, `mg ${fmt(W, 3)} N`, v3(0.72, -0.1, 0));
    // A canopy at full speed pulls dozens of times the weight. The arrow stops at the top of the box and keeps its number.
    put(h.D, C.clone().add(v3(0.06, 0, 0)), PI / 2, min(drag, 2.4 / F), F, `drag ${fmt(drag, 3)} N`, v3(0.72, 0.1, 0));
    h.v.set(C.clone().add(v3(-0.75, 0.3, 0)), v3(0, -1, 0), 1.3 * share * 1.2, `${fmt(now.v, 3)} m/s`, v3(-0.05, -0.62 * share - 0.35, 0));
    stage.say(tags.fell, now.y < 1 ? `${fmt(100 * now.y, 3)} cm down` : `${fmt(round(now.y), 4)} m down`);
    tags.fell.position.set(BODY[0], BOX.y[0] + 0.25, 0);
    const net = W - drag;
    stage.say(tags.net, abs(net) < 0.02 * W ? 'balanced: steady speed' : net > 0 ? 'speeding up' : 'slowing down');
    tags.net.position.set(BODY[0], BOX.y[1] - 0.28, 0);

    const { X, Y } = win;
    const cap = (y) => min(win.at.y[1], Y(y));
    const ts = Array.from({ length: N }, (_, i) => (s.T * i) / (N - 1));
    h.trace.draw(ts.map((u) => [X(u), cap(md.at(u).v), 0.04]), (t / s.T) * (N - 1));
    const top = win.range.y[1];
    const hit = min(s.T, max(0, (top - s.v0) / G));
    h.free.draw([[X(0), cap(s.v0), 0.02], [X(hit), cap(s.v0 + G * hit), 0.02]]);
    tags.free.position.set(X(hit) + 0.72, win.at.y[1] - 0.12, 0);
    const dash = (y, a, b) => Array.from({ length: 22 }, (_, i) => [[X(a + ((b - a) * i) / 22), Y(y), 0.01], [X(a + ((b - a) * (i + 0.55)) / 22), Y(y), 0.01]]);
    h.levels[0].draw(...dash(c.vt, 0, md.open ? s.td : s.T));
    h.levels[1].o.visible = !!md.open;
    if (md.open) h.levels[1].draw(...dash(md.vt2, s.td, s.T));
    stage.say(tags.vt, `terminal ${fmt(c.vt, 3)} m/s`);
    tags.vt.position.set(X((md.open ? s.td : s.T) * 0.62), Y(c.vt) + (s.v0 > c.vt ? -0.26 : 0.26), 0);
    stage.say(tags.vt2, `canopy ${fmt(md.vt2 || 0, 3)} m/s`);
    tags.vt2.position.set(X((s.td + s.T) / 2) - 0.25, Y(md.vt2 || 0) + (md.vt2 > 0.13 * top ? -0.27 : 0.27), 0);
    stage.show(tags.vt2, !!md.open);
    const mark = s.v0 === 0 && c.tau < s.T;
    stage.show(h.tau, mark);
    h.tau.position.set(X(c.tau), Y(c.vTau), 0.08);
    stage.say(tags.tau, `${fmt(100 * c.share, 2)}% at ${fmt(c.tau, 3)} s`);
    tags.tau.position.set(X(c.tau) + 0.95, Y(c.vTau) - 0.24, 0);
    stage.show(tags.tau, mark);
    h.start.position.set(X(0), Y(s.v0), 0.07);
    h.start.visible = !ctx.blind;
    h.pull.visible = !ctx.blind && !!md.open;
    if (md.open) h.pull.position.set(X(s.td), Y(md.open.v), 0.07);
    tags.hint.position.set(X(0) + 1.25, Y(s.v0) + (s.v0 > 0.5 * top ? 0.35 : 0.3), 0);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law(state) {
    if (state && state.model === 'linear') return [String.raw`m\dfrac{dv}{dt} = mg - bv`, String.raw`v = v_t + (v_0 - v_t)e^{-t/\tau},\quad v_t = \dfrac{mg}{b},\quad \tau = \dfrac{m}{b}`];
    return [String.raw`m\dfrac{dv}{dt} = mg - \tfrac12\rho C A v^2`, String.raw`v_t = \sqrt{\dfrac{2mg}{\rho CA}}`];
  },
  readoutCells(state, computed) {
    const jumped = computed.vt2 !== undefined;
    const rows = [
      ['Terminal speed', `${fmt(computed.vt)} m/s`],
      [`Speed after ${fmt(state.T, 3)} s`, `${fmt(computed.vEnd)} m/s`],
    ];
    if (jumped) rows.push(['Terminal speed, canopy', `${fmt(computed.vt2)} m/s`], ['Speed as it opens', `${fmt(computed.vOpen)} m/s`], ['Fallen by then', `${fmt(computed.yOpen, 4)} m`]);
    else rows.push(['Acceleration at the start', `${fmt(computed.a0)} m/s²`]);
    if (state.v0 === 0) rows.push([state.model === 'linear' ? 'One time constant, $m/b$' : '$v_t/g$', `${fmt(computed.tau, 3)} s`], ['Speed then (gold mark)', String.raw`${fmt(100 * computed.share, 3)}% of $v_t$`]);
    rows.push([`Fallen in ${fmt(state.T, 3)} s`, `${fmt(computed.yEnd)} m`]);
    return rows;
  },
  coach(state, computed) {
    if (computed.vt2 !== undefined) {
      return {
        title: 'The canopy multiplies the drag area',
        body: [
          String.raw`In free fall drag grows as $v^2$ until $\tfrac12\rho CAv^2 = mg$. At $v_t = ${fmt(computed.vt, 4)}$ m/s the jumper stops speeding up.`,
          String.raw`The canopy raises the drag area $CA$ from $${fmt(state.C * state.A, 3)}$ to $${fmt(state.canopy, 3)}\ \mathrm{m^2}$. As it opens, drag is far more than the weight. The net force points up and the jumper slows, until drag falls back to $mg$ at $${fmt(computed.vt2, 3)}$ m/s. The terminal speed fell by $\sqrt{${fmt(state.canopy / (state.C * state.A), 3)}} = ${fmt(computed.ratio, 3)}$.`,
          String.raw`<b>What the model leaves out.</b> A real canopy opens over two or three seconds, so the jolt here is too hard. The air is denser near the ground, so terminal speed falls on the way down. A ram-air canopy also glides forward. The canopy's drag area is an illustrative value, not a maker's figure.`,
        ],
      };
    }
    return {
      title: 'Drag grows until it matches the weight',
      body: [
        String.raw`The weight is fixed and the drag grows with speed. While drag is less than $mg$ the body speeds up. While it is more, the body slows. At $v_t = ${fmt(computed.vt, 4)}$ m/s they balance, so the net force and the acceleration are zero. The blue line is a fall with no drag, which never levels off.`,
        state.model === 'linear'
          ? String.raw`With $F = bv$ the gap to $v_t$ shrinks by the same fraction each second: $v = v_t(1 - e^{-t/\tau})$ from rest. After one time constant $\tau = m/b$ it is $1 - 1/e = 63\%$ of the way.`
          : String.raw`With $F = \tfrac12\rho CAv^2$, from rest $v = v_t\tanh(gt/v_t)$. After $v_t/g$ it is $\tanh 1 = 76\%$ of the way. A body that starts faster than $v_t$ slows down to it.`,
        String.raw`<b>What the model leaves out.</b> The drag coefficient is taken as a constant, and the air's density as the same at every height. Buoyancy is left out, which matters for a bead in oil. A real body may also tumble or turn, which changes its area.`,
      ],
    };
  },
});

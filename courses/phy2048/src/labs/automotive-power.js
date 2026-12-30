/**
 * Application lab: the power a car needs to hold its speed up a hill, P = F · v.
 *
 * At a steady speed the kinetic energy does not change, so all the engine's work goes into height and
 * into losses. Two ways to count the losses. The book's: a fixed share of the power. The forces': air
 * drag ½ρ(CA)v² and rolling resistance C_rr·mg cos θ, each times v. Climbing takes mgv sin θ, with
 * tan θ the grade. Drag power grows as v³, which is why speed costs fuel.
 *
 * Numbers: OpenStax University Physics Vol. 1 §7.4, "Automotive Power Driving Uphill": 1200 kg, a 15%
 * grade, 90 km/h, 25% of the power lost; the book prints 58 kW, about 78 hp, with g = 9.8 m/s². Drag
 * areas from §6.4's problems: a Toyota Camry 0.70 m², a Hummer H2 2.44 m²; air at 1.21 kg/m³ as in §6.4.
 * The rolling-resistance coefficient, 0.010, is an illustrative value for car tires on asphalt, not a
 * measured one. The masses, 1500 kg for the sedan and 2900 kg for the SUV, are round illustrative figures. The check counts energy over one kilometer of road and divides by the time it takes.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { climbPower } from '@flux/subjects/mechanics/energy.js';
import { MPS_PER_KMH, W_PER_HP } from '@flux/subjects/convert.js';
import { arc, createLines } from '@flux/shells/scene/bodies.js';
import { WHITE, createArea, take } from '@flux/shells/scene/parts.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { createBody, v3 } from '../scene/bodies.js';
import { defineScene } from '../scene/lab.js';
import { fmt } from './define.js';

const { PI, atan, cos, max, min, round, sin } = Math;
const RHO = 1.21;

const scenarios = [
  { id: 'book', short: 'Hill', name: 'A 1200 kg car up a 15% grade at 90 km/h, 25% lost', model: 'share', m: 1200, grade: 15, kmh: 90, share: 25, CA: 0.7, Crr: 0.01 },
  { id: 'highway', short: 'Highway', name: 'A Camry on a level highway at 100 km/h', model: 'forces', m: 1500, grade: 0, kmh: 100, share: 25, CA: 0.7, Crr: 0.01 },
  { id: 'hummer', short: 'Big SUV', name: 'A Hummer H2 up a 6% grade at 100 km/h', model: 'forces', m: 2900, grade: 6, kmh: 100, share: 25, CA: 2.44, Crr: 0.01 },
];

const MODELS = [['share', 'A fixed share of the power is lost'], ['forces', 'Air drag and rolling resistance']];

function powers(s) {
  const v = s.kmh * MPS_PER_KMH;
  const th = Math.atan(s.grade / 100);
  if (s.model === 'share') {
    const r = climbPower({ mass: s.m, speed: v, grade: s.grade / 100, lossShare: s.share / 100 });
    return { v, theta: r.theta, climb: r.climb, drag: 0, roll: 0, losses: r.losses, total: r.total };
  }
  const Fd = 0.5 * RHO * s.CA * v * v;
  const Fr = s.Crr * s.m * G * Math.cos(th);
  const r = climbPower({ mass: s.m, speed: v, grade: s.grade / 100, lossForce: Fd + Fr });
  return { v, theta: r.theta, climb: r.climb, drag: Fd * v, roll: Fr * v, losses: r.losses, total: r.total, Fd, Fr };
}

/** The foot of the hill and the length of road in the picture. */
const FOOT = [-3.6, 1.05];
const LONG = 7.1;
const N = 60;

function build(ctx) {
  const stage = createStage(ctx);
  const knob = (color, answer) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); return Object.assign(o, { hold: grip(o, 0.45) }); };
  const hill = new THREE.Shape([[0, 0], [1, 0], [1, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const area = (color) => createArea(stage, { n: N, color, opacity: 0.5 });
  const f = (color, css) => stage.force(color, css, 8);
  return {
    stage, top: knob(M.white, false), at: knob(M.yellow, true),
    ground: stage.add(new THREE.Mesh(new THREE.ShapeGeometry(hill), new THREE.MeshBasicMaterial({ color: M.blueE, transparent: true, opacity: 0.16, side: THREE.DoubleSide }))),
    cars: { small: createBody(stage, 'carSide', 0x4f86a8), big: createBody(stage, 'carSide', 0xa8743f) },
    road: createLines(stage, { width: 4.5, opacity: 0.85, most: 2 }), base: createLines(stage, { width: 1.8, opacity: 0.5 }), posts: createLines(stage, { width: 2, opacity: 0.4, most: 20 }),
    win: createWindow(stage, { x: { name: 'speed', unit: 'km/h', at: [-3.05, 3.4], n: 6 }, y: { name: 'power', unit: 'kW', times: 1e-3, at: [-3.25, -0.35], n: 5 } }),
    climb: area(M.blue), roll: area(M.gold), drag: area(M.red),
    line: stage.strand(N + 1, () => 1, { width: 3.6 }), now: createLines(stage, { width: 1.8, opacity: 0.8, answer: true, most: 1 }),
    W: f(M.blue, CSS.blue), D: f(M.red, CSS.red), R: f(M.gold, CSS.gold), T: f(M.green, CSS.green), v: stage.force(M.white, WHITE, 7),
    tags: {
      grade: stage.tag('', { rank: 7, given: true }), total: stage.tag('', { color: CSS.yellow, rank: 9, answer: true }),
      climb: stage.tag('climbing', { cls: 'part', rank: 5, answer: true }), roll: stage.tag('rolling', { cls: 'part', rank: 4, answer: true }), drag: stage.tag('', { cls: 'part', rank: 6, answer: true }),
      hint: stage.tag('Drag the yellow dot to change speed', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}

export default defineScene({
  id: 'automotive-power', exam: 'u4', title: 'Automotive power', app: true, scenarios,
  hint: 'Change the speed, the hill and the car. The graph shows where the power goes at every speed.',
  scene: {
    views: { road: { label: 'Road', flat: true, dir: [0, 0, 1], at: [-0.05, -0.05, 0], w: 4.0, h: 4.25 } },
    hand: {
      parts: (h) => [{ grip: h.at.hold, axis: 'x', key: 'kmh' }, { grip: h.top.hold, axis: 'y', key: 'grade' }],
      down(s, h) { const { playing } = s.run; take(s, h); s.run.playing = playing; },
      move(s, h, u, { key }) {
        if (key === 'kmh') s.kmh = min(200, max(10, round(h.win.inv('x', u))));
        else s.grade = min(30, max(0, round((100 * Math.tan(Math.asin(min(0.4, max(0, (u - FOOT[1]) / LONG))))) * 2) / 2));
      },
      up(s, h) { h.held = false; },
    },
  },
  choices: [['model', 'Losses', MODELS]],
  sliders: [
    ['kmh', 'Speed (km/h)', [10, 200, 1]],
    ['grade', 'Grade (%)', [0, 30, 0.5], CSS.blue],
    ['m', 'Mass with passengers (kg)', [600, 3500, 10], CSS.blue],
    ['share', 'Share of the power lost (%)', [0, 60, 1], CSS.red],
    ['CA', 'Drag area, C·A (m²)', [0.3, 3, 0.01], CSS.red],
    ['Crr', 'Rolling-resistance coefficient', [0, 0.03, 0.001], CSS.gold],
  ],
  hidden: (s, key) => (s.model === 'share' ? ['CA', 'Crr'] : ['share']).includes(key),
  end: () => Infinity,
  tick(dt, s) {
    if (!s.run.playing) return false;
    s.t += dt * s.run.rate;
    // The road runs by in step with the speed, slower than life so the eye can follow.
    s.run.road = (s.run.road || 0) + dt * s.run.rate * s.kmh * 0.022;
    return true;
  },
  predictions: [
    {
      id: 'ap-speed',
      scenario: 'book',
      ask: String.raw`The car climbs the same hill at $180\ \mathrm{km/h}$ instead of $90$, still losing a quarter of its power. What happens to the power it needs?`,
      apply(s) { s.kmh *= 2; },
      watch: [{ id: 'total', label: 'the power', get: (c) => c.total }],
      mode: 'factor',
      expect: { total: 2 },
      why: String.raw`Climbing takes $mgv\sin\theta$: the same height gained in half the time. In this model the losses are a fixed share, so they double too. The forces model says otherwise: drag would grow far faster.`,
    },
    {
      id: 'ap-drag',
      scenario: 'highway',
      ask: String.raw`On the level highway, drive at $200\ \mathrm{km/h}$ instead of $100$. What happens to the power that goes into air drag?`,
      apply(s) { s.kmh *= 2; },
      watch: [{ id: 'drag', label: 'the power lost to drag', get: (c) => c.drag }],
      mode: 'factor',
      factors: [8, 4, 2, 1],
      expect: { drag: 8 },
      why: String.raw`Drag force is $\tfrac12\rho CAv^2$, four times as big at twice the speed. Power is force times speed, so another factor of two: eight times. That is why fuel use climbs so steeply above highway speeds.`,
    },
    {
      id: 'ap-grade',
      scenario: 'hummer',
      ask: String.raw`The Hummer meets a $12\%$ grade instead of $6\%$, at the same speed. Does climbing take a bigger share of its power?`,
      apply(s) { s.grade = 12; },
      watch: [{ id: 'part', label: 'the share of the power spent climbing', get: (c) => c.climb / c.total }],
      mode: 'dir',
      expect: { part: 'bigger' },
      why: String.raw`Climbing power is $mgv\sin\theta$, which nearly doubles with the grade. Drag does not care about the hill, and rolling resistance falls a little, as $\cos\theta$. So climbing takes a larger share of a larger total.`,
    },
  ],
  recompute(state, computed) {
    Object.assign(computed, powers(state));
    computed.hp = computed.total / W_PER_HP;
  },
  second(state) {
    // Energy over one kilometer of road, divided by the time to drive it.
    const d = 1000;
    const v = state.kmh / 3.6;
    const rise = (d * (state.grade / 100)) / Math.sqrt(1 + (state.grade / 100) ** 2);
    const dU = state.m * G * rise;
    const t = d / v;
    if (state.model === 'share') return { climb: dU / t, total: dU / t / (1 - state.share / 100) };
    const cos = 1 / Math.sqrt(1 + (state.grade / 100) ** 2);
    const Wd = 0.5 * RHO * state.CA * v * v * d;
    const Wr = state.Crr * state.m * G * cos * d;
    return { climb: dU / t, drag: Wd / t, roll: Wr / t, total: (dU + Wd + Wr) / t };
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const th = atan(s.grade / 100);
    const d = [cos(th), sin(th)];
    const n = [-sin(th), cos(th)];
    const on = (q, up = 0, z = 0) => [FOOT[0] + q * d[0] + up * n[0], FOOT[1] + q * d[1] + up * n[1], z];
    const top = on(LONG);
    h.road.draw([FOOT, top]);
    h.base.draw([FOOT, [top[0], FOOT[1]]], s.grade > 3 ? arc(...FOOT, 1.7, 0, th) : []);
    h.ground.position.set(...FOOT, -0.3);
    h.ground.scale.set(top[0] - FOOT[0], top[1] - FOOT[1] || 0.001, 1);
    h.top.position.set(...top.slice(0, 2), 0.05);
    h.top.hold.visible = h.at.hold.visible = !ctx.blind;
    stage.say(tags.grade, `${fmt(s.grade, 3)}% grade`);
    tags.grade.position.set(FOOT[0] + 2.5, FOOT[1] - 0.24, 0);
    const run = ((s.run.road || 0) % 1.2 + 1.2) % 1.2;
    h.posts.draw(...Array.from({ length: 6 }, (_, i) => { const q = 0.35 + i * 1.2 - run + (i ? 0 : 1.2) * (0.35 - run < 0); return q < LONG - 0.1 ? [on(q, 0.04, -0.6), on(q, 0.5, -0.6)] : []; }));
    const big = s.m > 2200;
    const size = big ? 1.75 : 1.5;
    h.cars.big.o.visible = big; h.cars.small.o.visible = !big;
    const car = big ? h.cars.big : h.cars.small;
    const q = 3.5;
    car.place(...on(q, 0.03).slice(0, 2), th, size);
    car.roll(((s.run.road || 0) / 0.13));

    // Along the road the forces balance. The longest is the drive from the road.
    const Ft = c.total / c.v;
    const K = 1.75 / max(1e-9, Ft);
    const back = v3(-d[0], -d[1], 0);
    const lost = s.model === 'share' ? c.losses / c.v : c.Fd;
    h.T.set(v3(...on(q + 0.5 * size, 0.12, 0.45)), v3(d[0], d[1], 0), Ft * K, `drive ${fmt(Ft, 3)} N`, v3(0.1, -0.33, 0));
    h.W.set(v3(...on(q - 0.52 * size, 0.12, 0.45)), back, s.m * G * sin(th) * K, `mg sin θ ${fmt(s.m * G * sin(th), 3)} N`, v3(0.2, -0.3 - 0.9 * sin(th), 0));
    if (h.W.label.position.y < FOOT[1] + 0.2) h.W.label.position.y = FOOT[1] - 0.24;
    h.D.set(v3(...on(q - 0.4 * size, 0.62, 0.45)), back, lost * K, `${s.model === 'share' ? 'losses' : 'drag'} ${fmt(lost, 3)} N`, v3(-0.1, 0.28, 0));
    if (s.model === 'share') h.R.hide(); else h.R.set(v3(...on(q - 0.52 * size, 0.33, 0.45)), back, c.Fr * K, `rolling ${fmt(c.Fr, 3)} N`, v3(-0.75, 0.04, 0));
    h.v.set(v3(...on(q - 0.25, 1.05, 0.3)), v3(d[0], d[1], 0), 0.35 + 0.008 * s.kmh, `${fmt(s.kmh, 3)} km/h`, v3(0.1, 0.27, 0));

    // The same car at every speed.
    const fast = h.held ? win.goal.x[1] : max(140, round((s.kmh * 1.3) / 20) * 20);
    const at = (kmh) => powers({ ...s, kmh: max(0.01, kmh) });
    const most = max(1, at(fast).total);
    win.fit({ x: [0, fast], y: [0, most * 1.04] });
    win.face(ctx);
    const list = Array.from({ length: N + 1 }, (_, i) => at((fast * i) / N));
    const X = (i) => win.X((fast * i) / N);
    const fill = (a, lo, hi) => a.draw((e) => { const i = round(e * N); return [X(i), win.Y(lo(list[i])), win.Y(hi(list[i])), 0.01]; });
    const shared = s.model === 'share';
    fill(h.climb, () => 0, (r) => r.climb);
    fill(h.roll, (r) => r.climb, (r) => r.climb + r.roll);
    fill(h.drag, (r) => r.climb + r.roll, (r) => r.total);
    h.line.draw((i) => [X(i), win.Y(list[i].total), 0.03]);
    const x = win.X(s.kmh);
    h.at.position.set(x, win.Y(c.total), 0.06);
    h.now.draw([[x, win.Y(0), 0.04], [x, win.Y(c.total), 0.04]]);
    stage.say(tags.total, `${fmt(c.total / 1000, 3)} kW`);
    tags.total.position.set(x - 0.55, win.Y(c.total) + 0.27, 0);
    const edge = list[N - 6];
    const label = (o, lo, hi, on_) => { stage.show(o, on_ && win.Y(hi) - win.Y(lo) > 0.2); o.position.set(X(N - 6) - 0.1, win.Y((lo + hi) / 2), 0.05); };
    stage.say(tags.drag, shared ? 'losses' : 'drag');
    label(tags.climb, 0, edge.climb, true);
    label(tags.roll, edge.climb, edge.climb + edge.roll, !shared);
    label(tags.drag, edge.climb + edge.roll, edge.total, true);
    tags.hint.position.set(0.9, 0.02, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    return [];
  },
  law: () => [
    String.raw`P = \vec F\cdot\vec v = mgv\sin\theta + P_{\text{loss}},\qquad \tan\theta = \text{grade}`,
    String.raw`P_{\text{drag}} = \tfrac12\rho\,CA\,v^3,\qquad P_{\text{roll}} = C_{rr}\,mg\cos\theta\,v`,
  ],
  readoutCells(state, computed) {
    const cells = [
      ['Power needed', `${fmt(computed.total / 1000)} kW, ${fmt(computed.hp, 3)} hp`],
      ['Spent climbing', `${fmt(computed.climb / 1000)} kW`],
      ['Angle of the road', `${fmt(computed.theta, 3)}°`],
      ['Speed', `${fmt(computed.v, 4)} m/s`],
    ];
    if (state.model === 'forces') {
      cells.push(['Lost to air drag', `${fmt(computed.drag / 1000)} kW, from ${fmt(computed.Fd, 3)} N`]);
      cells.push(['Lost to rolling resistance', `${fmt(computed.roll / 1000)} kW, from ${fmt(computed.Fr, 3)} N`]);
    } else {
      cells.push(['Lost to air and friction', `${fmt(computed.losses / 1000)} kW`]);
    }
    return cells;
  },
  coach(state, computed) {
    return {
      title: 'At a steady speed, power goes into height and losses',
      body: [
        String.raw`The speed does not change, so the net work is zero and the drive force balances gravity's pull down the slope and the losses. Power is force times speed: climbing takes $mgv\sin\theta = ${fmt(computed.climb / 1000, 3)}$ kW of the $${fmt(computed.total / 1000, 3)}$ kW.`,
        state.model === 'share'
          ? String.raw`Every loss is lumped into a fixed share of the power, $${fmt(state.share, 3)}\%$ here, so $${fmt(1 - state.share / 100, 3)}\,P = mgv\sin\theta$. That is a fair figure for one hill at one speed. It cannot tell you what happens at another speed.`
          : String.raw`Drag needs $\tfrac12\rho CAv^2 \times v$: it grows as the cube of the speed. Rolling resistance needs $C_{rr}mg\cos\theta \times v$, which grows only in proportion. At highway speed drag is the bigger loss for most cars.`,
        String.raw`<b>What the model leaves out.</b> This is the power at the wheels. The engine burns about three times as much, because most of the fuel's energy leaves as heat through the radiator and the exhaust. Wind, and the drivetrain's own friction, are left out. The rolling-resistance coefficient and the two highway cars' masses are illustrative values.`,
      ],
    };
  },
});

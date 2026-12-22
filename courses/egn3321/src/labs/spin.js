/**
 * Shows that pulling weights in spins a turning body up, and that the arms pay for it. Nothing outside turns the body
 * about its axis, so H = Iω stays: the band keeps its length, and only its split between the body and the weights moves.
 * The energy H²/2I does not stay. The gold area under the pull is the work that raises it.
 *
 * compute() uses I₁ω₁ = I₂ω₂. verify() pulls the weights in step by step with forces alone and adds up the pull's work.
 */
import { pullRun } from '@flux/subjects/mechanics/rigid-momentum-runs.js';
import { spinChange } from '@flux/subjects/mechanics/rigid-momentum.js';
import { clock } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, createArea, createLink, take } from '@flux/shells/scene/parts.js';
import { arc, createLines, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, cos, max, min, round, sin, sqrt } = Math;
const FAR = 30;
const base = { t: 0, asks: '' }; // asks: a slider that is itself the answer to a problem
const scenarios = [
  { id: 'skater', short: 'On a turntable', name: 'A person on a turntable with a 2 kg weight in each hand', I0: 2, m: 2, r1: 0.8, r: 0.2, w1: 3, ...base },
  { id: 'chair', short: 'Office chair', name: 'An office chair and two 3 kg dumbbells', I0: 3, m: 3, r1: 0.7, r: 0.15, w1: 2, ...base },
  { id: 'masses', short: 'A light rod', name: 'Two 1 kg masses on a rod that weighs almost nothing', I0: 0.0001, m: 1, r1: 0.8, r: 0.4, w1: 2, ...base },
  { id: 'craft', short: 'A spacecraft', name: 'A spinning spacecraft that lets two weights out on arms', I0: 60, m: 15, r1: 0.6, r: 2.4, w1: 5, ...base },
];
const cache = { key: '', run: null };
function runOf(s) {
  const key = [s.I0, s.m, s.r1, s.r, s.w1].join();
  if (key !== cache.key) Object.assign(cache, { key, run: pullRun({ I0: s.I0, m: s.m, r1: s.r1, r2: s.r, w1: s.w1 }) });
  return cache.run;
}
const LEAD = 0.9;
const PULL = 1.5;
const time = clock({ end: () => LEAD + PULL + 4 });
const pace = (s) => { s.run.speed = 1; };
const wide = (s) => s.scenarioId === 'craft';
const reach = (s) => (wide(s) ? [0.3, 4] : [0.1, 1]);

const HUB = [0, 0.42];
const LOW = -2.2; // the band
const BAND = 2.55; // half of it

function build(ctx) {
  const stage = createStage(ctx);
  const axis = { name: 'weights from the axis', unit: 'm' };
  const win = createWindow(stage, { x: { ...axis, at: [FAR - 4, FAR + 3.4] }, y: { name: 'energy', unit: 'J', at: [-2.4, 2.3] } });
  const pulls = createWindow(stage, { x: { ...axis, at: [2 * FAR - 4, 2 * FAR + 3.4] }, y: { name: 'both pulls', unit: 'N', at: [-2.4, 2.3] } });
  const line = (color, width, opacity, answer = false, most = 200) => createLines(stage, { color, width, opacity, answer, most });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const turned = stage.add(new THREE.Group());
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 72), iron());
  disc.rotation.x = PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 10, 72), steel());
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.07, 0.07), steel());
  arm.position.z = 0.12;
  turned.add(disc, rim, arm);
  const weights = [1, -1].map(() => stage.add(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), steel())));
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  return {
    stage, win, pulls, turned, disc, rim, arm, weights, knob, hold: grip(knob, 0.5), hub: stage.bead(0.07, M.teal, false),
    first: line(M.white, 1.5, 0.4), ring: line(M.yellow, 2, 0.8),
    v: [0, 1].map(() => stage.force(M.white, WHITE, 8)), f: [0, 1].map(() => stage.force(M.gold, CSS.gold, 7)),
    body: createLink(stage, { color: M.teal, width: 9, opacity: 0.95 }), load: createLink(stage, { width: 9, opacity: 0.95 }), ends: line(M.white, 1.4, 0.5, true),
    curve: line(M.white, 3.2, 0.95, true), level: line(M.white, 1.4, 0.45, true), gap: createLink(stage, { color: M.gold, width: 6, opacity: 0.95 }), dot: stage.bead(0.11, M.yellow), start: stage.bead(0.08, M.white),
    pull: line(M.gold, 3.2, 0.95, true), area: createArea(stage, { n: 80, color: M.gold, opacity: 0.38 }), spot: stage.bead(0.11, M.yellow),
    tags: {
      rate: tag(9, { answer: true, color: WHITE }), size: tag(6, { given: true }), body: tag(6, { answer: true, color: CSS.teal }), load: tag(6, { answer: true, color: WHITE }), H: tag(8, { answer: true, color: WHITE }), hint: stage.tag('', { cls: 'hint', rank: 10 }),
      gap: tag(9, { answer: true, color: CSS.gold }), level: tag(7, { answer: true, color: WHITE }), curve: tag(6, { answer: true, color: WHITE }), area: tag(9, { answer: true, color: CSS.gold }), pull: tag(6, { answer: true, color: CSS.gold }),
    },
    offered: true, held: false, extra: 0, ang: 0,
  };
}
const joules = (E) => (abs(E) >= 10000 ? `${fig(E / 1000)} kJ` : `${fig(E)} J`);
const graph = (label, x = FAR) => ({ label, flat: true, dir: [0, 0, 1], at: [x - 0.2, -0.2, 0], w: 5.1, h: 3.6 });

export default defineScene({
  id: 'spin', exam: 'u8', title: 'Pull in', hint: 'Pull the yellow ring in or out. The body answers while you hold it.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { above: { label: 'From above', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.4, h: 3.15 }, energy: graph('Energy'), pull: graph('The pull', 2 * FAR) },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'x' }],
      // The body keeps turning in your hand, at the rate its new shape gives it.
      down(s, h) { take(s, h); s.t = LEAD + PULL; },
      move(s, h, at) {
        const [lo, hi] = reach(s);
        s.r = round(100 * min(hi, max(lo, ((at.x ?? at) - HUB[0]) / h.K))) / 100;
        s.t = LEAD + PULL;
      },
      up(s, h) { h.held = false; h.let = true; s.run.playing = true; },
    },
  },
  sliders: [
    ['r', 'The weights end up at r (m)', (s) => [...reach(s), 0.01], CSS.yellow], ['r1', 'They start at r₁ (m)', (s) => [...reach(s), 0.05]], ['w1', 'It starts at ω₁ (rad/s)', [0.5, 8, 0.1]],
    ['m', 'Each weight m (kg)', (s) => (wide(s) ? [2, 40, 1] : [0.5, 5, 0.25])], ['I0', 'The body’s own I₀ (kg·m²)', (s) => (wide(s) ? [10, 200, 5] : [0.0001, 6, 0.05]), CSS.teal],
  ],
  set(s, key, v) { s[key] = v; if (key === 'r') s.t = max(s.t, LEAD + PULL); pace(s); },
  hidden: (s, key) => key === s.asks,
  note: 'The band is the angular momentum. Teal is the body’s share and white is the weights’. Gold is the pull of the arms, and the work it does.',
  ...time,
  pace,
  sweep: (s) => ({ key: 'r', lo: reach(s)[0], hi: reach(s)[1] }),
  compute(s) {
    const c = spinChange({ I0: s.I0, m: s.m, r1: s.r1, r2: s.r, w1: s.w1 });
    const run = runOf(s);
    const t = min(max(s.t, 0), run.T);
    const q = run.at(t);
    return { ...c, w1: s.w1, ratioW: c.w2 / s.w1, ratioT: c.T2 / c.T1, pull1: s.m * s.w1 ** 2 * s.r1, pull2: s.m * c.w2 ** 2 * s.r, out: s.r * c.w2, t, tEnd: run.T, now: q.w, rNow: q.r, F: q.F, done: q.work, K: q.K };
  },
  verify(s, c) {
    const run = runOf(s);
    const last = run.at(run.T);
    const half = run.at(LEAD + 0.6 * PULL);
    const size = max(c.T1, c.T2);
    const H = (s.I0 + 2 * s.m * half.r ** 2) * half.w;
    return max(abs(last.w - c.w2) / c.w2, abs(last.work - c.work) / size, abs(H - c.H) / c.H, abs(half.K - c.T1 - half.work) / size);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const run = runOf(s);
    const blind = ctx.blind;
    const q = run.at(blind ? 0 : c.t);
    if (!h.held) h.K = 2 / max(s.r1, s.r, wide(s) ? 2.4 : 0.8);
    const K = h.K;
    // In the hand the turning goes on by itself, and the clock picks it up from there.
    if (h.held) h.ang += c.w2 * min(0.05, ctx.dt ?? 0) * s.run.rate;
    else {
      if (h.let) { h.extra = h.ang - q.turn; h.let = false; }
      if (c.t < 0.05) h.extra = 0;
      h.ang = q.turn + h.extra;
    }
    const a = h.ang + 0.35;
    const at = (r, b, z = 0) => [HUB[0] + r * cos(b), HUB[1] + r * sin(b), z];
    h.hub.position.set(...HUB, 0.6);
    h.turned.position.set(...HUB, 0);
    h.turned.rotation.z = a;
    const big = min(0.75, max(0.13, 0.42 * sqrt(sqrt(s.I0 / (wide(s) ? 60 : 2)))));
    h.disc.scale.set(big, 1, big);
    h.rim.scale.set(big, big, 1);
    h.arm.scale.x = 2 * K * max(q.r, s.r1, s.r);
    const ball = 0.17 * min(1.35, max(0.75, Math.cbrt(s.m / (wide(s) ? 15 : 2))));
    const F = q.F;
    const far = K * q.r;
    h.first.draw(...Array.from({ length: 36 }, (_, i) => arc(...HUB, K * s.r1, (i * PI) / 18, ((i + 0.5) * PI) / 18, 3)));
    const show = !(blind && s.asks === 'r');
    h.ring.draw(show ? arc(...HUB, K * s.r, 0, 2 * PI, 96).map((p) => [...p, 0.02]) : []);
    h.knob.position.set(HUB[0] + K * s.r, HUB[1], 0.8);
    h.knob.visible = h.hold.visible = !blind;
    const vMost = max(s.r1 * s.w1, s.r * c.w2);
    const fMost = max(c.pull1, c.pull2);
    h.weights.forEach((o, i) => {
      const b = a + i * PI;
      const p = at(far, b, 0.2);
      o.position.set(...p);
      o.scale.setScalar(ball);
      const side = [cos(b), sin(b)];
      const l = (1.25 * q.r * q.w) / vMost;
      h.v[i].set(v3(p[0], p[1], 0.4), v3(-side[1], side[0], 0), l, i ? '' : `${steady(q.r * q.w, vMost)} m/s`, v3(-side[1] * (0.3 * l + 0.45) + 0.1 * side[0], side[0] * (0.3 * l + 0.28) + 0.1 * side[1], 0));
      // The arm's pull on each weight, inward. It is drawn just outside the weight, pushing at it, so the hub stays clear.
      const g = max(0, (1.05 * F) / fMost);
      h.f[i].set(v3(p[0] + side[0] * (ball + g), p[1] + side[1] * (ball + g), 0.4), v3(-side[0], -side[1], 0), g, i ? '' : `${steady(F, fMost)} N`, v3(side[0] * (0.2 * g + 0.1) + side[1] * 0.5, side[1] * (0.2 * g + 0.1) - side[0] * 0.34, 0));
    });

    stage.say(tags.rate, `ω ${steady(q.w, max(s.w1, c.w2))} rad/s`);
    tags.rate.position.set(-2.75, 2.7, 0);
    stage.say(tags.size, `two ${fig(s.m)} kg, ${show ? `${fig(s.r1)} to ${fig(s.r)} m` : `at ${fig(s.r1)} m`}`);
    tags.size.position.set(blind ? 0 : 2.15, blind ? -2.15 : 2.7, 0);
    stage.say(tags.hint, 'Pull the yellow ring');
    tags.hint.position.set(2.3, HUB[1] - 1.55, 0);
    stage.show(tags.hint, h.offered && h.hold.visible);

    // The band: one length all along, shared between the body and the weights.
    const cut = -BAND + (2 * BAND * s.I0) / (s.I0 + 2 * s.m * q.r ** 2);
    if (cut > -BAND + 0.02) h.body.set([-BAND, LOW, 0.1], [cut, LOW, 0.1]); else h.body.hide();
    h.load.set([cut, LOW, 0.1], [BAND, LOW, 0.1]);
    h.ends.draw(...[-BAND, BAND].map((x) => [[x, LOW - 0.16, 0.1], [x, LOW + 0.16, 0.1]]));
    stage.say(tags.H, `angular momentum ${fig(c.H)} kg·m²/s`);
    tags.H.position.set(0, LOW + 0.33, 0);
    stage.say(tags.body, `body ${steady(s.I0 * q.w, c.H)}`);
    tags.body.position.set(max((cut - BAND) / 2, -BAND + 0.55), LOW - 0.33, 0);
    stage.show(tags.body, cut > -BAND + 0.12);
    stage.say(tags.load, `weights ${steady(c.H - s.I0 * q.w, c.H)}`);
    tags.load.position.set(min((cut + BAND) / 2, BAND - 0.6), LOW - 0.33, 0);
    graphs(h, s, c, q, ctx);
    return h.weights.map((object) => ({ object, r: ball }));
  },
  law: () => [String.raw`(\textcolor{#5cd0b3}{I_0}+2mr^2)\,\omega=H\ \text{ stays}`, String.raw`T=\dfrac{H^2}{2I},\qquad T_2-T_1=\textcolor{#f0ac5f}{\text{work of the pull}}`],
  liveRows: (s, c) => term('I, before and after', `${fig(c.I1)} and ${fig(c.I2)} kg·m²`) + term('H, before and after', `${fig(c.H)} kg·m²/s`) + term('energy at the start', joules(c.T1)) + term('the pull does', `${c.work < 0 ? '−' : ''}${joules(abs(c.work))}`, CSS.gold) + term('energy at the end', joules(c.T2)) + total('ω', `${fig(s.w1)} becomes ${fig(c.w2)} rad/s`),
  coach(s, c) {
    if (abs(s.r - s.r1) < 0.005) return { title: 'Nothing has moved yet', body: `It turns at ${fig(s.w1)} rad/s and keeps ${fig(c.H)} kg·m²/s of angular momentum. Pull the ring in.` };
    if (s.r > s.r1) return { title: 'Letting out slows it down', body: `I grows from ${fig(c.I1)} to ${fig(c.I2)} kg·m², so ω falls to ${fig(c.w2)} rad/s. The weights pull on the arms all the way out, and the energy falls by ${joules(-c.work)}. ${wide(s) ? 'Spacecraft slow their spin this way without burning fuel.' : ''}` };
    if (s.I0 < 0.02) return { title: `${fig(s.r1 / s.r)} times closer, ${fig(c.ratioW)} times faster`, body: `Nearly all of I is 2mr², so ω goes as 1/r². The energy grows ${fig(c.ratioT)} times too. The pull has to do ${joules(c.work)} for that.` };
    return { title: 'H stays, and the energy does not', body: `Nothing outside turns the body, so I falls from ${fig(c.I1)} to ${fig(c.I2)} kg·m² and ω rises to match. The pull reaches ${fig(c.pull2)} N on each weight, and it moves inward with them. Its work, ${joules(c.work)}, is the whole gain in energy.` };
  },
});

/** The same pull as energy against radius, and as force against radius with its work as the area. */
function graphs(h, s, c, q, ctx) {
  const { win, pulls, stage, tags } = h;
  const I = (r) => s.I0 + 2 * s.m * r * r;
  const T = (r) => c.H ** 2 / (2 * I(r));
  const F = (r) => 2 * s.m * r * (c.H / I(r)) ** 2;
  const hi = max(s.r1, s.r, wide(s) ? 2.4 : 0.8) * 1.2;
  const lo = min(s.r1, s.r);
  const fresh = h.of !== s.scenarioId;
  h.of = s.scenarioId;
  const steps = Array.from({ length: 161 }, (_, i) => (hi * i) / 160);
  // The range is chosen from what has been used, so that the curve near the axis may run off the top.
  const tall = 1.3 * max(T(lo), 1.6 * T(max(s.r1, s.r)));
  const strong = 1.3 * max(...steps.filter((r) => r >= lo).map(F));
  if (!h.held || fresh) { win.fit({ x: [0, hi], y: [0, tall] }, fresh); pulls.fit({ x: [0, hi], y: [0, strong] }, fresh); }
  const inside = (w, f) => steps.filter((r) => f(r) <= w.goal.y[1]).map((r) => [w.X(r), w.Y(f(r)), 0.05]);
  h.curve.draw(inside(win, T));
  const x = win.X(q.r);
  const [y1, y] = [win.Y(c.T1), win.Y(min(T(q.r), win.goal.y[1]))];
  h.level.draw([[win.X(0), y1, 0.04], [win.X(hi), y1, 0.04]]);
  if (abs(y - y1) > 0.03) h.gap.set([x, y1, 0.1], [x, y, 0.1]); else h.gap.hide();
  h.dot.position.set(x, y, 0.14);
  h.start.position.set(win.X(s.r1), y1, 0.12);
  stage.say(tags.gap, `the pull has done ${q.work < -1e-6 ? '−' : ''}${steady(abs(q.work), max(c.T1, c.T2))} J`);
  const under = y > y1 ? -0.26 : 0.26;
  tags.gap.position.set(min(max(x, win.X(0) + 1.4), win.X(hi) - 1.4), y1 + under, 0.1);
  stage.show(tags.gap, abs(y - y1) > 0.35);
  stage.say(tags.level, joules(c.T1));
  tags.level.position.set(win.X(s.r1) + 0.4, y1 + 0.24, 0.1);
  stage.say(tags.curve, 'H²/2I');
  tags.curve.position.set(win.X(0.94 * hi), win.Y(T(0.94 * hi)) + (s.r > s.r1 ? 0.3 : -0.3), 0.1);

  h.pull.draw(inside(pulls, F));
  const px = pulls.X(q.r);
  h.area.draw((f) => { const r = s.r1 + f * (q.r - s.r1); return [pulls.X(r), pulls.Y(0), pulls.Y(F(r)), 0.03]; });
  h.spot.position.set(px, pulls.Y(F(q.r)), 0.14);
  stage.say(tags.area, `area ${steady(abs(q.work), max(c.T1, c.T2))} J`);
  tags.area.position.set((px + pulls.X(s.r1)) / 2, pulls.Y(0.42 * min(F(s.r1), F(q.r))), 0.1);
  stage.show(tags.area, abs(px - pulls.X(s.r1)) > 1.3);
  stage.say(tags.pull, 'both pulls, 2mω²r');
  tags.pull.position.set(pulls.X(hi) - 1, pulls.Y(max(F(0.55 * hi), F(0.75 * hi), F(hi))) + 0.3, 0.1);
  win.face(ctx);
  pulls.face(ctx);
}

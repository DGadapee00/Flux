/**
 * Shows a blow that misses the middle of a bar. Slide the ball up or down and let it go. On a pin, the pin takes part of
 * the blow: its impulse is teal. It points one way for a low hit, the other way for a high one, and is nothing at 2L/3.
 * The bands show what the blow keeps: turning about the pin, or on ice the momentum. A swung bat is the same bar, coming
 * to meet the ball.
 *
 * compute() uses angular momentum about the pin with restitution, in closed form. verify() solves the impulse equations of
 * the ball and the bar with the pin's impulse unknown, and steps the swing afterwards.
 *
 * The ball and the bat are the sizes that the Official Baseball Rules allow (MLB, 3.01 and 3.02), and e is the cap of the
 * NCAA's BBCOR standard, 0.50. The bat is a uniform rod held at its knob.
 */
import { blow, blowRun } from '@flux/subjects/mechanics/rigid-momentum-runs.js';
import { solveLinear, strikeBarByImpulses } from '@flux/subjects/mechanics/rigid-momentum.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, createAim, createLink, take } from '@flux/shells/scene/parts.js';
import { createFlashes, createLines, flashEvery, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, cbrt, cos, max, min, round, sin } = Math;
const DEG = PI / 180;
const MPH = 0.44704;
const FAR = 30;
const base = { kind: 'pin', w0: 0, t: 0, asks: '' }; // asks: a slider that is itself the answer to a problem
const scenarios = [
  { id: 'pinned', short: 'On a pin', name: 'A ball meets a bar that hangs from a pin', ...base, M: 3, L: 1.2, m: 0.5, u: 6, dFrac: 1, e: 0.4 },
  { id: 'bullet', short: 'It sticks', name: 'A bullet that stays in the bar', ...base, M: 5, L: 1.2, m: 0.03, u: 200, dFrac: 1, e: 0 },
  { id: 'free', short: 'On ice', name: 'A puck meets a bar that lies free on ice', ...base, kind: 'ice', M: 2, L: 1, m: 0.3, u: 5, dFrac: 1, e: 0.6 },
  { id: 'wood', short: 'A bat', name: 'A 31 oz bat meets a 90 mph pitch', ...base, kind: 'bat', M: 0.88, L: 0.84, m: 0.145, u: 40.2, dFrac: 0.8, e: 0.5, w0: 55 },
];
const spec = (s) => ({ kind: s.kind, M: s.M, L: s.L, m: s.m, u: s.u, d: s.dFrac * s.L, e: s.e, w0: s.w0 });
const isBat = (s) => s.kind === 'bat';
const cache = { key: '', run: null };
function runOf(s) {
  const key = [s.kind, s.M, s.L, s.m, s.u, s.dFrac, s.e, s.w0].join();
  if (key !== cache.key) Object.assign(cache, { key, run: blowRun(spec(s)) });
  return cache.run;
}
const end = (s) => runOf(s).T;
const time = clock({ end });
const pace = (s) => { s.run.speed = min(1, end(s) / 4); };
const TOP = 2.35;
const SIDE = 0.25; // where the ball meets the bar
const [ROW1, ROW2] = [-2.2, -2.62];
/** How long an arrow is for each m/s. */
const arrowScale = (s) => 1.15 / (isBat(s) ? 47 : s.scenarioId === 'bullet' ? 400 : 12);
const fastest = (s) => (isBat(s) ? 47 : s.scenarioId === 'bullet' ? 500 : 12);

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'struck, from the pin', unit: 'm', at: [FAR - 4, FAR + 3.4] }, y: { name: 'pin’s impulse', unit: 'N·s', at: [-2.4, 2.3] } });
  const line = (color, width, opacity, answer = false, most = 200) => createLines(stage, { color, width, opacity, answer, most });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  const shape = (material) => stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1, 28), material));
  // A bat is thin where it is held and thick at the far end.
  const bat = stage.add(new THREE.Mesh(new THREE.LatheGeometry([[0, -0.5], [0.12, -0.49], [0.13, -0.3], [0.1, 0], [0.055, 0.3], [0.05, 0.46], [0.085, 0.485], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 32), steel()));
  const band = (color) => createLink(stage, { color, width: 8, opacity: 0.95 });
  return {
    stage, win, knob, hold: grip(knob, 0.5), aim: createAim(stage, { color: M.white, css: WHITE, rank: 9 }),
    bar: shape(steel()), bat, ball: stage.add(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), iron())), pin: stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), iron())),
    wall: line(M.white, 3, 0.7), path: line(M.white, 1.4, 0.3), ghost: line(M.white, 1.6, 0.4, true), middle: stage.bead(0.07, M.blue), quiet: stage.bead(0.08, M.teal),
    marks: createFlashes(stage, { most: 40, r: 0.045 }), v: stage.force(M.white, WHITE, 9), P: stage.force(M.green, CSS.green, 7), J: stage.force(M.teal, CSS.teal, 8),
    rows: [band(M.teal), band(M.white), band(M.teal), band(M.white)], ends: line(M.white, 1.4, 0.5, true),
    curve: line(M.teal, 3.2, 0.95, true), other: line(M.white, 3.2, 0.95, true), zero: line(M.white, 1.4, 0.45, true), here: line(M.teal, 1.4, 0.5, true), dot: stage.bead(0.11, M.yellow), best: stage.bead(0.08, M.white),
    tags: {
      size: tag(6, { given: true }), hint: stage.tag('', { cls: 'hint', rank: 10 }), quiet: tag(6, { answer: true, color: CSS.teal }), rate: tag(7, { answer: true, color: WHITE }), before: tag(6, { answer: true, color: WHITE }), after: tag(6, { answer: true, color: WHITE }), kept: tag(8, { answer: true, color: WHITE }),
      dot: tag(9, { answer: true, color: CSS.yellow }), here: tag(7, { answer: true, color: CSS.teal }), best: tag(6, { answer: true, color: WHITE }),
    },
    offered: true,
  };
}
const NAMES = {
  pin: { x: 'struck, from the pin', y: 'pin’s impulse', unit: 'N·s' },
  ice: { x: 'struck, from the top end', y: 'the middle moves off at', unit: 'm/s' },
  bat: { x: 'struck, from the hands', y: 'the ball leaves at', unit: 'mph' },
};

export default defineScene({
  id: 'strike', exam: 'u8', title: 'Strike', hint: 'Slide the ball up or down the bar, pull its arrow for speed, and let go.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { blow: { label: 'The blow', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.4, h: 3.15 }, place: { label: 'Where to hit it', flat: true, dir: [0, 0, 1], at: [FAR - 0.2, -0.2, 0], w: 5.1, h: 3.6 } },
    hand: {
      parts: (h) => [{ grip: h.aim.grip, axis: 'x', pull: true }, { grip: h.hold, axis: 'y' }],
      down(s, h) { take(s, h); s.t = 0; },
      move(s, h, at, { pull }) {
        s.t = 0;
        if (pull) { const step = isBat(s) ? 0.5 : s.scenarioId === 'bullet' ? 10 : 0.25; s.u = min(fastest(s), max(4 * step, round((at - h.tail) / h.KV / step) * step)); return; }
        s.dFrac = round(100 * min(1, max(s.kind === 'ice' ? 0 : 0.1, (h.top - at) / (h.K * s.L)))) / 100;
      },
      up(s, h) { h.held = false; pace(s); runOn(s); },
    },
  },
  sliders: [
    ['dFrac', 'Struck at this share of L from the top', (s) => [s.kind === 'ice' ? 0 : 0.1, 1, 0.01], CSS.yellow], ['u', 'The ball comes in at u (m/s)', (s) => (isBat(s) ? [20, 47, 0.1] : s.scenarioId === 'bullet' ? [50, 500, 10] : [1, 12, 0.25])], ['w0', 'The bat turns at ω₀ (rad/s)', [20, 80, 1]],
    ['e', 'Restitution e', [0, 1, 0.05]], ['m', 'Ball m (kg)', (s) => (isBat(s) ? [0.1, 0.2, 0.005] : s.scenarioId === 'bullet' ? [0.01, 0.1, 0.005] : [0.1, 2, 0.05])], ['M', 'Bar M (kg)', (s) => (isBat(s) ? [0.7, 1.1, 0.01] : [0.5, 8, 0.25])], ['L', 'Bar L (m)', (s) => (isBat(s) ? [0.7, 1, 0.01] : [0.5, 2, 0.05])],
  ],
  set(s, key, v) { s[key] = v; s.t = min(s.t, end(s)); pace(s); },
  hidden: (s, key) => key === s.asks || (key === 'w0' ? !isBat(s) : key === 'e' ? s.scenarioId === 'bullet' : false),
  note: 'Green is the ball’s impulse on the bar and teal is the pin’s. Marks are the ball at equal times. The bands show what the blow keeps.',
  ...time,
  pace,
  sweep: (s) => ({ key: 'dFrac', lo: s.kind === 'ice' ? 0 : 0.1, hi: 1 }),
  compute(s) {
    const run = runOf(s);
    const { b } = run;
    const d = s.dFrac * s.L;
    const t = min(max(s.t, 0), run.T);
    const q = run.at(t);
    const out = { d, P: b.P, vG: b.vG, T0: b.E0, T1: b.E1, loss: b.E0 - b.E1, percussion: (2 * s.L) / 3, t, tEnd: run.T, lead: run.lead, since: t - run.lead, theta: q.theta / DEG, omega: q.omega, struck: t >= run.lead - 1e-9 };
    if (isBat(s)) {
      // About a bat people speak from the batter's side: the ball's way out and the swing are positive.
      const at = (f) => -blow({ ...spec(s), d: f * s.L }).v;
      let [lo, hi] = [0.3, 1];
      for (let i = 0; i < 60; i++) { const [x, y] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]; if (at(x) < at(y)) lo = x; else hi = y; }
      const v = -b.v;
      return { ...out, v, w1: -b.w, J: -b.J, I: b.I, exitMph: v / MPH, batMph: (s.w0 * d) / MPH, pitchMph: s.u / MPH, bestFrac: (lo + hi) / 2, bestV: at((lo + hi) / 2), H: b.I * s.w0 - s.m * s.u * d };
    }
    const more = s.kind === 'ice' ? { IG: b.I, meff: 1 / (1 / s.M + (d - s.L / 2) ** 2 / b.I) } : { IO: b.I, Hpin: s.m * s.u * d, swing: run.top / DEG, over: run.over, Itot: b.I + s.m * d * d };
    return { ...out, ...more, v: b.v, w: b.w, J: b.J, pBefore: s.m * s.u, pAfter: s.m * b.v + s.M * b.vG, bounces: b.v < -1e-9 };
  },
  verify(s) {
    const run = runOf(s);
    const { b } = run;
    const q = spec(s);
    const v = max(s.u, abs(b.v));
    if (isBat(s)) {
      const I = (s.M * s.L ** 2) / 3;
      const [out, w1, , J] = solveLinear([[s.m, 0, -1, 0], [0, (s.M * s.L) / 2, 1, -1], [0, I, q.d, 0], [1, -q.d, 0, 0]], [-s.m * s.u, ((s.M * s.L) / 2) * s.w0, I * s.w0, s.e * (s.w0 * q.d + s.u)]);
      return max(abs(out + b.v) / v, (abs(w1 + b.w) * s.L) / v, abs(J + b.J) / (s.m * v));
    }
    const k = strikeBarByImpulses({ ...q, pinned: s.kind === 'pin' });
    const gap = max(abs(k.v - b.v) / v, (abs(k.w - b.w) * s.L) / v, abs(k.J - b.J) / (s.m * v), abs(k.P - b.P) / (s.m * v));
    // On ice the momentum must come out the same. On the pin the stepped swing must reach what the energy allows.
    if (s.kind === 'ice') return max(gap, abs(s.m * b.v + s.M * b.vG - s.m * s.u) / (s.m * v));
    return max(gap, abs(run.swing - run.top));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const run = runOf(s);
    const { b } = run;
    const blind = ctx.blind;
    const [bat, ice] = [isBat(s), s.kind === 'ice'];
    const q = run.at(blind ? 0 : c.t);
    // A bar that swings high needs room above its pin.
    const high = s.kind === 'pin' && run.top > 75 * DEG;
    if (!h.held) { h.K = (high ? 2.1 : ice ? 3.3 : 3.75) / s.L; h.top = high ? 0.55 : ice ? 2.05 : TOP; }
    const K = h.K;
    const O = [ice ? -0.6 : bat ? 0.9 : high ? 0 : SIDE, ice ? h.top - (K * s.L) / 2 : h.top];
    const r = min(0.24, max(0.09, 0.2 * cbrt(s.m / 0.5)));
    const thick = bat ? 0.11 : 0.085;
    const at = ([x, y], z = 0) => [O[0] + K * x, O[1] + K * y, z];
    const seat = (p) => { const [x, y] = at(p); return run.stuck && q.t >= 0 ? [x, y] : [x - r - thick, y]; };
    const rod = bat ? h.bat : h.bar;
    (bat ? h.bar : h.bat).visible = false;
    rod.visible = true;
    // The middle of the bar, from the pin or from where it lay.
    const mid = ice ? q.G : [(s.L / 2) * sin(q.theta), (-s.L / 2) * cos(q.theta)];
    rod.position.set(...at(mid));
    rod.scale.set(1, K * s.L, 1);
    rod.rotation.z = q.theta;
    h.middle.position.set(...at(mid, 0.3));
    h.middle.visible = ice;
    h.pin.visible = !ice;
    h.pin.position.set(O[0], O[1], 0.15);
    h.wall.draw(...(s.kind === 'pin' ? [[[O[0] - 0.4, O[1] + 0.18], [O[0] + 0.4, O[1] + 0.18]]] : []));
    const straight = ice ? [[0, s.L / 2], [0, -s.L / 2]] : [[0, 0], [0, -s.L]];
    const hit = !blind && q.t >= -1e-9;
    h.ghost.draw(...(hit && abs(q.theta) + abs(q.G[0]) > 0.03 ? [straight.map((p) => at(p, -0.2))] : []));
    const y = ice ? s.L / 2 - c.d : -c.d;
    const first = seat(run.at(0).ball);
    const spot = seat(q.ball);
    h.ball.position.set(spot[0], spot[1], 0.35);
    h.ball.scale.setScalar(r);
    h.ball.visible = spot[1] > ROW1 + 0.55 || run.stuck;
    const touch = seat([0, y]);
    const told = !(blind && s.asks === 'dFrac'); // the place is the answer, so the ball is not shown
    h.ball.visible = h.ball.visible && told;
    h.path.draw(...(told ? [[[first[0], first[1], -0.1], [touch[0], touch[1], -0.1]]] : []));
    const T = run.T;
    const dt = flashEvery(min(T, run.lead + 0.02 * T + (run.lead * s.u) / max(abs(b.v), 0.3 * s.u)), 14);
    h.marks.draw((t) => { const p = run.at(run.lead + (t - floorTo(run.lead, dt))).ball; const g = run.stuck && t > floorTo(run.lead, dt) ? at(p) : [at(p)[0] - r - thick, at(p)[1]]; return g[1] < ROW1 + 0.62 || t < floorTo(run.lead, dt) - (0.72 * s.L) / s.u - 1e-9 ? null : [g[0], g[1], 0.5]; }, T, dt, (blind ? 0 : c.t) - run.lead + floorTo(run.lead, dt));

    // Before: the ball in the hand, and its speed as an arrow.
    const early = !blind && c.t < 1e-6;
    h.KV = arrowScale(s);
    h.tail = first[0] + r - 0.02;
    h.knob.position.set(first[0], first[1], 0.75);
    h.knob.visible = h.hold.visible = !blind;
    if ((early || blind) && told) { h.aim.set(v3(h.tail, first[1], 0.6), v3(s.asks === 'u' ? 0.7 : max(0.25, s.u * h.KV), 0, 0), s.asks === 'u' ? '' : bat ? `${fig(s.u / MPH)} mph` : `${fig(s.u)} m/s`, [-0.1, 0.32, 0]); h.aim.hold(!blind); } else h.aim.hide();

    // The two impulses, where they act, once the blow has come.
    const most = max(abs(b.P), abs(b.J), 1e-9);
    const push = (o, from, I, text, dy) => { const g = (1.35 * abs(I)) / most; if (!hit || g < 0.05) { o.hide(); return; } const way = Math.sign(I); o.set(v3(from[0] - way * (g + 0.14), from[1], 0.65), v3(way, 0, 0), max(0.16, g), text, v3(-way * (0.75 * g + 0.95), dy, 0)); };
    const [px, py] = at([0, y]);
    // The ball's own arrow and its blow would share a line, so the blow is drawn on the far side of the bar.
    if (hit) { const g = (1.35 * abs(b.P)) / most; h.P.set(v3(px + 0.12, py, 0.65), v3(1, 0, 0), max(0.16, g), `blow ${fig(b.P)} N·s`, bat ? v3(-0.1 * g, 0.3, 0) : v3(0.25 * g + 0.9, 0, 0)); } else h.P.hide();
    push(h.J, [O[0], O[1]], b.J, `${bat ? 'hands' : 'pin'} ${fig(abs(b.J))} N·s`, 0);
    const speed = abs(b.v);
    const len = speed * h.KV;
    if (hit && !run.stuck && len > 0.15 && h.ball.visible) { const way = Math.sign(b.v); h.v.set(v3(spot[0] + way * r, spot[1], 0.6), v3(way, 0, 0), len, bat ? `${fig(speed / MPH)} mph` : `${fig(speed)} m/s`, v3(way * 0.1, -0.32, 0)); } else h.v.hide();

    // Where the pin feels nothing.
    const rest = at([(2 / 3) * s.L * sin(q.theta), (-2 / 3) * s.L * cos(q.theta)], 0.4);
    h.quiet.position.set(...rest);
    h.quiet.visible = !ice && !blind;
    stage.say(tags.quiet, bat ? 'no sting here' : 'no push at the pin');
    tags.quiet.position.set(rest[0] + (bat ? -1.15 : 1.4), rest[1], 0);
    stage.show(tags.quiet, h.quiet.visible && !hit);
    stage.say(tags.rate, bat ? `the bat keeps ${fig(abs(b.w))} of ${fig(s.w0)} rad/s` : `ω ${steady(q.omega, max(0.5, abs(b.w)))} rad/s${s.kind === 'pin' ? `, ${fig(round(abs(q.theta / DEG)))}°` : ''}`);
    tags.rate.position.set(bat ? -1.7 : 2.35, bat ? 1.5 : ice ? 2.7 : 1.9, 0);
    stage.show(tags.rate, hit);
    stage.say(tags.size, bat ? `${fig(s.M)} kg bat, ${fig(s.L)} m, at ${fig(s.w0)} rad/s` : `${fig(s.M)} kg bar, ${fig(s.L)} m`);
    tags.size.position.set(bat ? -1.7 : ice ? -2.35 : -2.1, bat ? 2.75 : ice ? 2.7 : 1.4, 0);
    stage.say(tags.hint, 'Slide the ball');
    tags.hint.position.set(first[0] + 0.45, first[1] + (first[1] < -0.5 ? 0.85 : -0.5), 0);
    stage.show(tags.hint, h.offered && early);
    bands(h, s, c, b, hit);
    graph(h, s, c, ctx);
    return [{ object: h.ball, r }];
  },
  law: (s) => (s.kind === 'ice' ? [String.raw`mu=mv+Mv_G`, String.raw`mua=mva+I_G\omega`, String.raw`(v_G+\omega a)-v=e\,u`] : isBat(s) ? [String.raw`I\omega_0-mud=I\omega_1+mvd`, String.raw`v-\omega_1d=e\,(\omega_0d+u)`] : [String.raw`mud=mvd+I_O\,\omega,\qquad \omega d-v=e\,u`, String.raw`\textcolor{#5cd0b3}{J}=0\ \text{ at }\ d=\dfrac{I_O}{M\bar r}=\tfrac23L`]),
  liveRows(s, c) {
    const lost = term('energy lost', `${fig(c.loss)} of ${fig(c.T0)} J`);
    if (isBat(s)) return term('the bat meets it at', `${fig(c.batMph)} mph`) + term('the pitch', `${fig(c.pitchMph)} mph`) + term('the bat turns, after', `${fig(c.w1)} rad/s`) + term('the hands’ impulse', `${signed(c.J)} N·s`, CSS.teal) + term('no sting at', `${fig(c.percussion)} m`, CSS.teal) + term('fastest ball from', `${fig(c.bestFrac * s.L)} m`) + total('the ball leaves at', `${fig(c.exitMph)} mph`);
    if (s.kind === 'ice') return term('momentum, before and after', `${fig(c.pBefore)} kg·m/s`) + term('the blow', `${fig(c.P)} N·s`, CSS.green) + term('the puck, after', `${signed(c.v)} m/s`) + term('the bar’s middle', `${fig(c.vG)} m/s`) + lost + total('ω', `${fig(abs(c.w))} rad/s`);
    return term('turning about the pin, all along', `${fig(c.Hpin)} kg·m²/s`) + term('momentum, before', `${fig(c.pBefore)} kg·m/s`) + term('momentum, after', `${fig(c.pAfter)} kg·m/s`) + term('the pin’s impulse', `${signed(c.J)} N·s`, CSS.teal) + term('the ball, after', `${signed(c.v)} m/s`) + lost + term('then it swings to', c.over ? 'over the top' : `${fig(c.swing)}°`) + total('ω', `${fig(c.w)} rad/s`);
  },
  coach(s, c) {
    const quiet = abs(c.J) < 0.02 * c.P;
    if (isBat(s)) {
      if (quiet) return { title: 'No sting here', body: `Two thirds of the way out, the blow alone slows the bat as a turning body must slow, so the hands have nothing to add. The ball leaves a little faster from ${fig(c.bestFrac * s.L)} m, where the bat moves faster.` };
      return { title: s.dFrac > 0.9 ? 'The end moves fastest, and gives way most' : s.dFrac < 0.6 ? 'Close to the hands the bat is slow' : 'Near the best place', body: `The ball leaves at ${fig(c.exitMph)} mph. Farther out the bat moves faster, but less of its inertia stands behind the contact. The two balance ${fig(c.bestFrac * s.L)} m from the hands, at ${fig(c.bestV / MPH)} mph. The hands take ${fig(abs(c.J))} N·s here.` };
    }
    if (s.kind === 'ice') return abs(s.dFrac - 0.5) < 0.006 ? { title: 'Through the middle, no turning', body: `The whole bar has to move at once, so the puck meets all ${fig(s.M)} kg and the blow is as big as it can be.` } : { title: 'The end gives way', body: `The bar turns as it is pushed. At this place it acts like only ${fig(c.meff)} kg, so the blow is smaller than one through the middle. Nothing outside pushes, so the momentum stays.` };
    if (quiet) return { title: 'The pin feels nothing', body: 'Hit two thirds of the way down, the blow gives the bar just the turning that swings it about the pin. The pin has nothing to add. This place is called the centre of percussion.' };
    const way = c.J > 0 ? 'The top would kick back, so the pin pushes it forward' : 'The top would be carried forward, so the pin holds it back';
    return { title: 'The pin joins in', body: `${way}: ${fig(abs(c.J))} N·s. That changes the momentum. But a push at the pin has no turning effect about the pin, so the turning there, ${fig(c.Hpin)} kg·m²/s, is kept.${s.e === 0 ? ` ${fig((100 * c.loss) / c.T0)}% of the energy is gone, and what is left lifts the bar.` : ''}` };
  },
});
const floorTo = (x, step) => Math.floor(x / step) * step;

/** What the blow keeps, before and after, as two bands of one length. */
function bands(h, s, c, b, hit) {
  const { stage, tags, rows } = h;
  const ice = s.kind === 'ice';
  const bat = isBat(s);
  // Everything here is measured along the ball's way, or for a bat along the swing.
  const [bar0, ball0, bar1, ball1] = ice ? [0, c.pBefore, s.M * c.vG, s.m * c.v] : bat ? [b.I * s.w0, -s.m * s.u * c.d, b.I * c.w1, s.m * c.v * c.d] : [0, c.Hpin, c.IO * c.w, s.m * c.v * c.d];
  const F = 4.3 / max(bar0, bar0 + ball0, bar1, bar1 + ball1, 1e-9);
  const X = (v) => -1.65 + F * v;
  const draw = (i, y, bar, ball, on) => {
    const back = ball < 0 ? 0.13 : 0;
    if (on && abs(bar) * F > 0.03) rows[i].set([X(0), y, 0.1], [X(bar), y, 0.1]); else rows[i].hide();
    if (on && abs(ball) * F > 0.03) rows[i + 1].set([X(bar), y - back, 0.12], [X(bar + ball), y - back, 0.12]); else rows[i + 1].hide();
  };
  draw(0, ROW1, bar0, ball0, true);
  draw(2, ROW2, bar1, ball1, hit);
  const sum = X(bar0 + ball0);
  h.ends.draw(...[X(0), sum].map((x) => [[x, ROW1 + 0.14, 0.14], [x, ROW2 - 0.2, 0.14]]));
  stage.say(tags.kept, `${ice ? 'momentum' : 'turning about the ' + (bat ? 'hands' : 'pin')} ${fig(bar0 + ball0)} ${ice ? 'kg·m/s' : 'kg·m²/s'}`);
  tags.kept.position.set(0.75, ROW1 + 0.34, 0);
  stage.say(tags.before, 'before');
  tags.before.position.set(-2.35, ROW1, 0);
  stage.say(tags.after, 'after');
  tags.after.position.set(-2.35, ROW2, 0);
  stage.show(tags.after, hit);
}

/** The same blow at every place along the bar. */
function graph(h, s, c, ctx) {
  const { win, stage, tags } = h;
  const kind = s.kind;
  const at = (f) => { const q = blow({ ...spec(s), d: f * s.L }); return kind === 'pin' ? q.J : kind === 'ice' ? q.vG : -q.v / MPH; };
  const from = kind === 'ice' ? 0 : kind === 'bat' ? 0.3 : 0.05;
  const list = Array.from({ length: 81 }, (_, i) => { const f = from + ((1 - from) * i) / 80; return [f * s.L, at(f)]; });
  const ys = list.map(([, y]) => y);
  const [lo, hi] = [min(...ys), max(...ys)];
  const fresh = h.of !== s.scenarioId;
  h.of = s.scenarioId;
  const n = NAMES[kind];
  if (fresh) win.label({ x: { name: n.x }, y: { name: n.y, unit: n.unit } });
  const room = 0.22 * (hi - lo || 1);
  const y0 = kind === 'pin' ? lo - room : kind === 'ice' ? 0 : lo - room;
  if (!h.held || fresh) win.fit({ x: [0, 1.04 * s.L], y: [y0, hi + 1.4 * room] }, fresh);
  const pts = list.map(([x, y]) => [win.X(x), win.Y(y), 0.05]);
  const pin = kind === 'pin';
  h.curve.draw(pin ? pts : []);
  h.other.draw(pin ? [] : pts);
  h.zero.draw(pin ? [[win.X(0), win.Y(0), 0.04], [win.X(1.04 * s.L), win.Y(0), 0.04]] : []);
  const q = win.X((2 / 3) * s.L);
  h.here.draw(kind === 'ice' ? [] : [[q, win.at.y[0], 0.04], [q, pin ? win.Y(0) : win.at.y[1], 0.04]]);
  const now = at(s.dFrac);
  const X = win.X(c.d);
  const Y = min(win.at.y[1], max(win.at.y[0], win.Y(now)));
  h.dot.position.set(X, Y, 0.14);
  stage.say(tags.dot, `${signed(now)} ${n.unit}`);
  // Beside the dot, on the side where the curve is not.
  tags.dot.position.set(X + (s.dFrac > 0.75 ? -0.95 : 0.95), Y + (pin ? (s.dFrac > 0.75 ? 0.3 : -0.3) : s.dFrac > 0.9 ? -0.4 : 0.32), 0.1);
  stage.say(tags.here, pin ? '2L/3: no push' : '2L/3: no sting');
  tags.here.position.set(pin ? q + 0.95 : q - 1, pin ? win.Y(0) - 0.28 : win.at.y[0] + 0.3, 0.1);
  stage.show(tags.here, kind !== 'ice');
  h.best.visible = kind === 'bat';
  if (kind === 'bat') h.best.position.set(win.X(c.bestFrac * s.L), win.Y(c.bestV / MPH), 0.12);
  stage.say(tags.best, `best ${fig(c.bestV / MPH)} mph`);
  if (kind === 'bat') tags.best.position.set(win.X(c.bestFrac * s.L) + 0.2, win.Y(c.bestV / MPH) + 0.34, 0.1);
  stage.show(tags.best, kind === 'bat' && abs(s.dFrac - c.bestFrac) > 0.05);
  win.face(ctx);
}

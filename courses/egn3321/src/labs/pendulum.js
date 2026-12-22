/**
 * Shows the force at the pin of a swinging body. The tip of the pin's arrow draws its own curve round the pin.
 * The dashed ring is the weight: inside it the pin carries less than the body weighs, outside it more. Let go
 * level, a bar loads its pin with a quarter of its weight. Through the bottom it is two and a half times.
 *
 * compute() takes moments about the pin, then ΣF = m a at the mass centre. verify() differentiates the mass
 * centre's path, and holds the energy of the swing to its value at the start.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { barPin, platePin } from '@flux/subjects/mechanics/inertia.js';
import { swingRun } from '@flux/subjects/mechanics/kinetics-runs.js';
import { pinnedAt } from '@flux/subjects/mechanics/pinned.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, take } from '@flux/shells/scene/parts.js';
import { arc, createLines, put, v3 } from '@flux/shells/scene/bodies.js';
import { createPair, pairView } from '../scene/pair.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, cos, hypot, max, min, round, sin, sqrt } = Math;
const DEG = PI / 180;
const N = 240;
const PAIR = 60;
const base = { mode: 'bar', mass: 4, length: 2, side: 0.4, bobM: 6, bobR: 0.15, theta: 90, omega: 0, asks: '', t: 0 };
const scenarios = [
  { id: 'bar', short: 'Let go level', name: 'A bar pinned at one end, let go level', ...base },
  { id: 'hanging', short: 'Pushed', name: 'A bar struck as it hangs, so that it goes nearly to the top', ...base, theta: 0, omega: 5 },
  { id: 'plate', short: 'A plate', name: 'A square plate pinned at a corner, let go with its base level', ...base, mode: 'plate', mass: 2, theta: 135 },
  { id: 'bob', short: 'With a bob', name: 'A rod with a heavy ball at its end', ...base, mode: 'bob', length: 1.2, theta: 60 },
];
/** The body: its mass, its inertia about the pin, how far its mass centre is, and how far its far end is. */
function bodyOf(s) {
  if (s.mode === 'plate') return { m: s.mass, IO: (2 / 3) * s.mass * s.side ** 2, r: s.side / sqrt(2), far: s.side * sqrt(2) };
  const [IO, moment] = [(s.mass * s.length ** 2) / 3, (s.mass * s.length) / 2];
  if (s.mode === 'bar') return { m: s.mass, IO, r: s.length / 2, far: s.length };
  const m = s.mass + s.bobM;
  return { m, IO: IO + s.bobM * (0.4 * s.bobR ** 2 + s.length ** 2), r: (moment + s.bobM * s.length) / m, far: s.length + s.bobR };
}
const cache = { key: '', run: null };
function runOf(s) {
  const key = [s.mode, s.mass, s.length, s.side, s.bobM, s.bobR, s.theta, s.omega].join();
  if (key === cache.key) return cache.run;
  const b = bodyOf(s);
  const a = s.theta * DEG;
  const run = swingRun({ mass: b.m, IO: b.IO, r0: [b.r * sin(a), -b.r * cos(a)], omega0: s.omega });
  const at = (t) => { const q = run.at(t); return { ...q, ...pinnedAt({ mass: b.m, IO: b.IO, r: q.r, omega: q.omega }) }; };
  const loop = Array.from({ length: N + 1 }, (_, i) => at((i / N) * run.T));
  return Object.assign(cache, { key, run: { b, at, T: run.T, loop, most: max(b.m * G, ...loop.map((q) => q.pin)) } }).run;
}
const end = (s) => runOf(s).T;
const time = clock({ end });
const PIN = [-0.1, -0.15];
const pace = (s) => { s.run.speed = min(1, end(s) / 4); };

function build(ctx) {
  const stage = createStage(ctx);
  const line = (color, width, opacity, answer = true, most = 200) => createLines(stage, { color, width, opacity, answer, most });
  const part = (g) => stage.add(new THREE.Mesh(g, steel()));
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  const force = (color, css, rank) => stage.force(color, css, rank);
  const hub = stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 28), iron()));
  hub.rotation.x = PI / 2;
  hub.position.set(...PIN, 0);
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, bar: part(new THREE.BoxGeometry(1, 1, 0.16)), ball: part(new THREE.SphereGeometry(1, 40, 28)), knob, hold: grip(knob, 0.5), dot: stage.bead(0.07, M.blue), pair: createPair(stage, PAIR),
    ring: line(M.blue, 1.8, 0.7), way: line(M.white, 1.4, 0.3), start: line(M.white, 1.4, 0.4, false), trace: createTrace(stage, N + 1, M.green),
    W: force(M.blue, CSS.blue, 7), O: force(M.green, CSS.green, 9), ma: force(M.purple, PURPLE, 7),
    tags: { ring: tag(5, { answer: true, color: CSS.blue }), angle: tag(6, { given: true }), size: tag(5, { given: true }), hint: stage.tag('Pull the end, and let go', { cls: 'hint', rank: 10 }) },
    offered: true,
  };
}
const newtons = (F) => (abs(F) >= 1000 ? `${fig(F / 1000)} kN` : `${fig(F)} N`);

export default defineScene({
  id: 'pendulum', exam: 'u6', title: 'Pinned bar', hint: 'Pull the free end anywhere round the pin and let go.', gapLimit: 1e-3, scenarios,
  scene: {
    views: { swing: { label: 'The swing', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.55, h: 3.15 }, pair: pairView(PAIR) },
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy' }],
      down(s, h) { take(s, h); s.t = 0; s.omega = 0; },
      move(s, h, at) {
        s.t = 0;
        const a = round(atan2(at.x - PIN[0], -(at.y - PIN[1])) / DEG);
        // Straight up it would balance for ever, so it stays a little to one side.
        s.theta = abs(a) > 175 ? 175 * Math.sign(a || 1) : a;
      },
      up(s, h) { h.held = false; pace(s); runOn(s); },
    },
  },
  sliders: [
    ['theta', 'Let go from (° from hanging)', [-175, 175, 1], CSS.yellow], ['omega', 'Already turning at (rad/s)', [0, 9, 0.05]], ['mass', 'Mass (kg)', [1, 12, 0.5], CSS.blue], ['length', 'Length (m)', [0.4, 3, 0.1]], ['side', 'Side (m)', [0.2, 1, 0.05]], ['bobM', 'Ball (kg)', [0.5, 12, 0.5]],
  ],
  set(s, key, v) { s[key] = v; s.t = min(s.t, end(s)); pace(s); },
  hidden: (s, key) => (key === 'length' ? s.mode === 'plate' : key === 'side' ? s.mode !== 'plate' : key === 'bobM' ? s.mode !== 'bob' : false),
  note: 'The green curve is where the tip of the pin’s arrow goes. The blue ring is as long as the weight.',
  ...time,
  pace,
  sweep: () => ({ key: 'theta', lo: 5, hi: 170 }),
  compute(s) {
    const r = runOf(s);
    const t = min(max(s.t, 0), r.T);
    const q = r.at(t);
    return {
      t, tEnd: r.T, alpha: abs(q.alpha), alphaSigned: q.alpha, omega: q.omega, Ox: q.Ox, Oy: q.Oy, pin: q.pin, weight: q.weight, ratio: q.pin / q.weight, at: abs(q.at), an: q.an, ax: q.ax, ay: q.ay, m: r.b.m,
      r: r.b.r, IO: r.b.IO, IG: r.b.IO - r.b.m * r.b.r ** 2, theta: atan2(q.r[0], -q.r[1]) / DEG, x: q.r[0], y: q.r[1], most: r.most, moment: r.b.m * G * abs(q.r[0]),
    };
  },
  verify(s, c) {
    const r = runOf(s);
    const W = c.weight;
    // The path of G, differenced twice, needs W and the pin and nothing else.
    const d = 5e-3;
    const t = min(r.T - d, max(d, c.t));
    const [a, m, b] = [t - d, t, t + d].map((u) => r.at(u));
    const acc = [0, 1].map((i) => (a.r[i] - 2 * m.r[i] + b.r[i]) / (d * d));
    const path = hypot(c.m * acc[0] - m.Ox, c.m * acc[1] - (m.Oy - W)) / r.most;
    const energy = (q) => 0.5 * c.IO * q.omega ** 2 + W * q.r[1];
    const kept = abs(energy(r.at(c.t)) - energy(r.at(0))) / (W * c.r);
    // Where the course has a closed form for the release, it must agree with that too.
    const q = r.at(0);
    const ref = s.mode === 'bar' ? barPin({ mass: s.mass, length: s.length, thetaDeg: s.theta, omega: s.omega }) : s.mode === 'plate' && s.theta === 135 && s.omega === 0 ? platePin({ mass: s.mass, width: s.side, height: s.side, omega: 0 }) : null;
    return max(path / 4, kept, ref ? abs(hypot(ref.Ox, ref.Oy) - q.pin) / W : 0);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const r = runOf(s);
    const q = r.at(ctx.blind ? 0 : c.t);
    const K = (s.mode === 'plate' ? 1.9 : 2.5) / r.b.far;
    const dir = [q.r[0] / r.b.r, q.r[1] / r.b.r];
    const at = (d, side = 0) => [PIN[0] + K * (d * dir[0] - side * dir[1]), PIN[1] + K * (d * dir[1] + side * dir[0])];
    const turn = atan2(dir[1], dir[0]);
    const plate = s.mode === 'plate';
    const L = plate ? s.side : s.length;
    h.bar.scale.set(L * K, plate ? L * K : 0.2, 1);
    h.bar.position.set(...at(plate ? r.b.r : L / 2), -0.1);
    h.bar.rotation.z = turn + (plate ? PI / 4 : 0);
    h.ball.visible = s.mode === 'bob';
    h.ball.scale.setScalar(s.bobR * K);
    h.ball.position.set(...at(s.length), 0);
    const far = s.mode === 'bob' ? s.length : r.b.far;
    h.knob.position.set(...at(far), 0.4);
    h.hold.visible = h.knob.visible = !ctx.blind;
    const mid = at(r.b.r);
    h.dot.position.set(...mid, 0.3);
    h.dot.visible = r.b.r < 0.93 * far;
    h.way.draw(arc(...PIN, K * far, 0, 2 * PI, 72).filter((_, i, l) => i < l.length));
    const a0 = s.theta * DEG - PI / 2;
    h.start.draw([PIN, [PIN[0] + K * far * cos(a0), PIN[1] + K * far * sin(a0)]]);
    h.start.o.visible = !ctx.blind && abs(q.phi) > 0.12;
    h.way.o.visible = !ctx.blind;

    // Every force to one scale: the longest the pin gives in this swing fills the picture.
    const F = 2.45 / r.most;
    put(h.W, v3(...mid, 0.45), -PI / 2, c.weight, F, `${fig(c.weight)} N`, v3((dir[0] >= 0) === plate ? -0.6 : 0.6, -0.12, 0));
    const P = [q.Ox * F, q.Oy * F];
    const len = hypot(...P);
    if (len > 0.1) h.O.set(v3(...PIN, 0.5), v3(...P, 0).normalize(), len, `pin ${steady(q.pin, r.most)} N`, v3(P[0] >= 0 && q.r[0] < 0 ? 0.85 : q.r[0] < 0 ? 0.85 : -0.85, 0.12, 0)); else h.O.hide();
    const A = [c.m * q.ax, c.m * q.ay];
    if (hypot(...A) * F > 0.14) put(h.ma, v3(...mid, 0.47), atan2(A[1], A[0]), hypot(...A), F, 'ma', v3(0, 0.26, 0)); else h.ma.hide();
    h.ring.draw(...Array.from({ length: 30 }, (_, i) => arc(...PIN, c.weight * F, (i / 15) * PI, ((i + 0.55) / 15) * PI, 3)));
    h.trace.draw(r.loop.map((o) => [PIN[0] + o.Ox * F, PIN[1] + o.Oy * F, 0.1]), (c.t / r.T) * N);
    h.trace.dot.visible = false;
    h.trace.past.line.visible = h.trace.ahead.line.visible = !ctx.blind;

    stage.say(tags.ring, 'as long as the weight');
    const left = q.r[0] > 0 ? -1 : 1;
    tags.ring.position.set(PIN[0] + left * (c.weight * F * 0.75 + 1.05), PIN[1] - c.weight * F * 0.78, 0.1);
    const now = atan2(q.r[0], -q.r[1]) / DEG;
    stage.say(tags.angle, `${fig(round(abs(ctx.blind ? s.theta : now)))}° from hanging`);
    tags.angle.position.set(-3.1, 2.75, 0);
    stage.show(tags.angle, s.asks !== 'theta');
    stage.say(tags.size, plate ? `${fig(s.side)} m square, ${fig(s.mass)} kg` : `${fig(s.length)} m, ${fig(s.mass)} kg${s.mode === 'bob' ? `, ball ${fig(s.bobM)} kg` : ''}`);
    tags.size.position.set(3.1, 2.75, 0);
    tags.hint.position.set(0, 2.85, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);

    // The same instant as Newton's laws read it.
    const k2 = 2.3 / r.b.far;
    const place = (d, side = 0) => [k2 * ((d - r.b.r) * dir[0] - side * dir[1]), k2 * ((d - r.b.r) * dir[1] + side * dir[0])];
    const box = (a, b, w) => [place(a, -w), place(b, -w), place(b, w), place(a, w), place(a, -w)];
    const half = s.side / sqrt(2);
    const shape = plate ? [[place(0), place(half, half), place(2 * half), place(half, -half), place(0)]] : [box(0, s.length, 0.03 * r.b.far), ...(s.mode === 'bob' ? [arc(...place(s.length), k2 * s.bobR, 0, 2 * PI, 28)] : [])];
    const toward = [-dir[0], -dir[1]];
    const along = [-dir[1] * Math.sign(q.alpha || 1), dir[0] * Math.sign(q.alpha || 1)];
    const [mt, mn] = [c.m * abs(q.at), c.m * q.an];
    h.pair.draw({
      shape, most: r.most, long: 1.9, ring: 0.42,
      list: { W: { v: [0, -c.weight], text: newtons(c.weight), side: [0.55, -0.1] }, N: { at: place(0), v: [q.Ox, q.Oy], text: `pin ${newtons(q.pin)}`, side: [0.15, 0.3] } },
      ma: [{ v: along.map((v) => v * mt), text: `m r α ${newtons(mt)}`, side: [0.2 + 0.4 * along[0], -0.28] }, { v: toward.map((v) => v * mn), text: `m r ω² ${newtons(mn)}`, side: [0.75 * (toward[0] >= 0 ? 1 : -1), 0.22] }],
      spin: abs(q.alpha) > 0.02 * G / r.b.r ? { way: q.alpha, text: 'Iα' } : null,
    });
    return [{ object: h.dot, r: 0.1 }];
  },
  law: () => [String.raw`\textcolor{#58c4dd}{mg}\,r\sin\theta=I_O\,\alpha`, String.raw`\textcolor{#83c167}{\vec O}+\textcolor{#58c4dd}{\vec W}=\textcolor{#b58bc8}{m\vec a_G}`],
  liveRows: (s, c) => term('weight', newtons(c.weight), CSS.blue) + term('turning at', `${signed(c.omega, 10)} rad/s`) + term('α', `${signed(c.alphaSigned, 10)} rad/s²`) + term('inertia about the pin', `${fig(c.IO)} kg·m²`) + term('pin, sideways', `${signed(c.Ox, c.most)} N`, CSS.green) + term('pin, upward', `${signed(c.Oy, c.most)} N`, CSS.green) + total('pin force', newtons(c.pin)) + term('against the weight', `${fig(c.ratio)} times`),
  coach(s, c) {
    const q = runOf(s).at(0);
    const share = q.pin / q.weight;
    if (s.mode === 'plate') return { title: 'The pin pushes sideways too', body: `Let go like this, the mass centre does not start straight down. It starts square to its line from the pin, down and to the right. The weight pulls straight down, so the sideways part, ${newtons(abs(q.Ox))}, has to come from the pin.` };
    if (s.mode === 'bob') return { title: 'Most of the swing is the ball', body: `The ball is ${fig((100 * s.bobM) / c.m)}% of the mass and most of the inertia about the pin, because distance counts squared. The mass centre sits ${fig(c.r)} m out, and the whole body swings as one.` };
    if (abs(s.omega) > 0) return { title: 'Fast at the bottom, light at the top', body: `As it leaves the bottom the pin gives ${newtons(q.pin)}, which is ${fig(share)} times the weight. The extra is m r ω², which turns the mass centre upward. Near the top it moves slowly and the curve comes close to the ring, or inside it.` };
    return { title: 'The pin does not hold the weight', body: `At the moment of release the pin gives ${newtons(q.pin)}, only ${fig(share)} of the weight, because the mass centre is falling. In the swing it reaches ${newtons(c.most)}, or ${fig(c.most / c.weight)} times. The mass changes both forces and never α.` };
  },
});

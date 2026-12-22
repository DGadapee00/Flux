/**
 * Shows where a rolling body's energy goes. The bodies start together on one slope. The band under each is the energy
 * the drop has given it, and its length is the same at the same place for every body. Teal is the part in the spin,
 * white the part in the motion of the centre. A hoop spends half on spin, so it is the slowest. Mass and radius do
 * nothing. A wheelchair is the same picture: nearly all of its energy is motion, and rolling resistance takes a red part.
 *
 * compute() uses T₁ + V₁ = T₂ + V₂. verify() steps the forces and the moments of each body, and compares with the race
 * and the wheelchair that the course already had.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { chairSpec, rollRun } from '@flux/subjects/mechanics/energy-runs.js';
import { raceDown } from '@flux/subjects/mechanics/rigid-energy.js';
import { rollDown, rollDownStepped } from '@flux/subjects/mechanics/wheelchair.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { createLines } from '@flux/shells/scene/bodies.js';
import { createRoller, nameOf } from '../scene/roller.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan, atan2, cos, max, min, round, sin, tan } = Math;
const DEG = PI / 180;
const N = 120;
const FAR = 30;
const LANES = 3;
const base = { kind: 'round', ks: 3, kA: 0.4, kB: 1, theta: 30, distance: 2, mass: 2, radius: 0.18, rise: 30, run12: 12, rider: 80, mw: 1.2, c: 0, t: 0 };
const scenarios = [
  { id: 'even', short: 'All three', name: 'A ball, a solid disk and a hoop let go together', ...base },
  { id: 'two', short: 'Pick two', name: 'Two bodies, each as you make it', ...base, ks: 2, kA: 0.5, kB: 0.9 },
  { id: 'block', short: 'Against a block', name: 'A block on ice beside a ball', ...base, ks: 2, kA: 0, kB: 0.4 },
  { id: 'chair', short: 'A wheelchair', name: 'A wheelchair let go on a 1:12 ramp, without and with rolling resistance', ...base, kind: 'chair', ks: 2, c: 0.012 },
];
const isChair = (s) => s.kind === 'chair';
const spec = (s, c = s.c) => chairSpec({ rise: s.rise, run: s.run12, rider: s.rider, mw: s.mw, c });
/** One entry for each lane: its k, its resistance and its run. */
function lanesOf(s) {
  if (isChair(s)) {
    return [0, s.c].map((c) => { const q = rollDown(spec(s, c)); const k = q.mEff / spec(s).m - 1; return { k, c, m: spec(s).m, D: q.L, slope: 1 / s.run12, name: c ? 'with resistance' : 'without resistance', ...rollRun({ k, slope: 1 / s.run12, D: q.L, c }) }; });
  }
  const slope = tan(s.theta * DEG);
  return (s.ks === 3 ? [0.4, 0.5, 1] : [s.kA, s.kB]).map((k) => ({ k, c: 0, m: s.mass, D: s.distance, slope, name: nameOf(k), ...rollRun({ k, slope, D: s.distance }) }));
}
const cache = { key: '', lanes: null };
function runOf(s) {
  const key = [s.kind, s.ks, s.kA, s.kB, s.theta, s.distance, s.mass, s.rise, s.run12, s.rider, s.mw, s.c].join();
  if (key !== cache.key) Object.assign(cache, { key, lanes: lanesOf(s) });
  return cache.lanes;
}
/** Until the last one home. One that never starts is not waited for. */
const end = (s) => { const T = runOf(s).map((q) => q.T).filter(Number.isFinite); return T.length ? max(...T) : 2; };
const time = clock({ end });
const pace = (s) => { s.run.speed = min(1, end(s) / 4.5); };
const angle = (s) => (isChair(s) ? atan(1 / s.run12) / DEG : s.theta);

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'time', unit: 's', at: [FAR - 4, FAR + 3.4] }, y: { name: 'gone', unit: 'm', at: [-2.4, 2.3] } });
  const map = createWindow(stage, { x: { name: 'k', unit: 'I over mR²', at: [2 * FAR - 4, 2 * FAR + 3.4] }, y: { name: 'speed at the post', unit: 'm/s', at: [-2.4, 2.3] } });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  const line = (color, width, opacity, answer = false, most = 60) => createLines(stage, { color, width, opacity, answer, most });
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  const each = (f) => Array.from({ length: LANES }, (_, i) => f(i));
  return {
    stage, win, map, knob, hold: grip(knob, 0.5),
    ground: line(M.white, 3, 0.85), posts: line(M.white, 2, 0.45), curve: line(M.white, 3, 0.9, true, 200), foot: line(M.white, 1.4, 0.4, true),
    lanes: each(() => {
      const ghost = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ visible: false })));
      const band = (color) => createLink(stage, { color, width: 8, opacity: 0.95 });
      return { roller: createRoller(stage), ghost, push: grip(ghost, 0.45), spin: band(M.teal), lost: band(M.red), go: band(M.white), trace: createTrace(stage, N + 1, M.white), dot: stage.bead(0.11, M.yellow), spot: stage.bead(0.11, M.yellow), tags: { name: tag(8, { given: true, color: WHITE }), v: tag(9, { answer: true, color: WHITE }), spin: tag(6, { answer: true, color: CSS.teal }), lost: tag(8, { answer: true, color: CSS.red }), graph: tag(6, { answer: true, color: WHITE }), map: tag(6, { answer: true, color: WHITE }) } };
    }),
    tags: { size: tag(5, { given: true }), angle: tag(6, { given: true, color: CSS.yellow }), hint: stage.tag('', { cls: 'hint', rank: 10 }), law: tag(5, { answer: true }) },
    offered: true,
  };
}
const joules = (E) => (abs(E) >= 10000 ? `${fig(E / 1000)} kJ` : `${fig(E)} J`);
const share = (x) => (x === 0 ? '0%' : `${100 * x < 9.95 ? (100 * x).toFixed(1) : round(100 * x)}%`);
const lane = { label: 'The slope', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.55, h: 3.15 };
const graph = (label, x = FAR) => ({ label, flat: true, dir: [0, 0, 1], at: [x - 0.2, -0.2, 0], w: 5.1, h: 3.6 });
const VIEWS = { round: { side: lane, graph: graph('Against time'), shape: graph('Against the shape', 2 * FAR) }, chair: { side: lane, graph: graph('Against time') } };

export default defineScene({
  id: 'race', exam: 'u7', title: 'Race', hint: 'Tip the slope by its yellow end, or pull a body down it.', gapLimit: 1e-6, scenarios,
  scene: {
    views: (s) => VIEWS[s.kind],
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy', tip: true }, ...h.lanes.map((l) => ({ grip: l.push, track: () => ({ points: l.way, i: l.now }) }))],
      down(s, h, { tip }) { take(s, h); h.tip = tip; if (tip) { s.t = 0; h.pivot = h.foot0; } },
      move(s, h, at, { tip }) {
        if (!tip) { s.t = h.when[round(at)] ?? 0; return; }
        const a = max(0.5, atan2(at.y - h.pivot[1], h.pivot[0] - at.x) / DEG);
        if (isChair(s)) s.run12 = min(20, max(4, round(1 / tan(a * DEG)))); else s.theta = min(50, max(5, round(a)));
        s.t = 0;
      },
      up(s, h, { tip } = {}) { h.held = false; if (tip ?? h.tip) { pace(s); runOn(s); } h.tip = false; },
    },
  },
  sliders: [
    ['kA', 'Upper body: its k', [0, 1, 0.05]], ['kB', 'Lower body: its k', [0, 1, 0.05]], ['theta', 'Slope (°)', [5, 50, 1], CSS.yellow], ['run12', 'Slope, 1 in', [4, 20, 1], CSS.yellow], ['c', 'Rolling resistance c', [0, 0.05, 0.001], CSS.red],
    ['distance', 'Along the slope (m)', [0.5, 4, 0.1]], ['rise', 'Rise (in)', [6, 30, 1]], ['mass', 'Mass of each (kg)', [0.5, 10, 0.5], CSS.blue], ['radius', 'Radius of each (m)', [0.1, 0.5, 0.02]], ['rider', 'Rider (kg)', [40, 140, 5], CSS.blue],
  ],
  set(s, key, v) { s[key] = v; s.t = min(s.t, end(s)); pace(s); },
  hidden: (s, key) => (isChair(s) ? !['run12', 'c', 'rise', 'rider'].includes(key) : ['run12', 'c', 'rise', 'rider'].includes(key) || (s.ks === 3 && key[0] === 'k')),
  note: 'The band under each body is the energy the drop has given it. White is in its motion along the slope, teal is in its spin, red is gone.',
  ...time,
  pace,
  sweep: (s) => (isChair(s) ? { key: 'run12', lo: 4, hi: 20 } : { key: 'theta', lo: 5, hi: 50 }),
  compute(s) {
    const L = runOf(s);
    const tEnd = end(s);
    const t = min(max(s.t, 0), tEnd);
    const now = L.map((q) => q.at(t));
    const [A, B] = L;
    const Z = L.at(-1);
    const H = A.D * sin(atan(A.slope));
    const of = (k) => rollRun({ k, slope: A.slope, D: A.D });
    const [sphere, disk, hoop] = [0.4, 0.5, 1].map(of);
    const order = [...L].sort((p, q) => p.T - q.T);
    const out = {
      t, tEnd, D: A.D, H, energy: A.m * G * H, k: A.k, vA: A.v, vB: B.v, vZ: Z.v, tA: A.T, tB: B.T, vNowA: now[0].v, vNowB: now[1].v, shareA: A.k / (1 + A.k), shareB: B.k / (1 + B.k),
      first: abs(order[0].T - order[1].T) < 1e-9 ? 'tie' : order[0].name, winner: 'sphere',
      sphere: sphere.v, disk: disk.v, hoop: hoop.v, tSphere: sphere.T, tDisk: disk.T, tHoop: hoop.T,
    };
    if (!isChair(s)) return out;
    const q = rollDown(spec(s));
    return { ...out, tB: Number.isFinite(B.T) ? B.T : -1, L: q.L, v: q.v, mEff: q.mEff, drop: q.drop, lost: q.lost, Trot: q.Trot, rear: q.spin[0].omega, caster: q.spin[1].omega, moves: q.a > 0, free: rollDown(spec(s, 0)).v };
  },
  verify(s, c) {
    let gap = 0;
    for (const q of runOf(s)) {
      if (!Number.isFinite(q.T)) continue;
      // F = ma along the slope and f R = I a/R at the rim, with the friction hunted for that leaves no slip.
      const [m, th] = [q.m, atan(q.slope)];
      const pull = m * G * (sin(th) - q.c * cos(th));
      let [lo, hi] = [0, pull];
      for (let i = 0; i < 60; i++) { const f = (lo + hi) / 2; if ((pull - f) / m > (q.k ? f / (q.k * m) : Infinity)) lo = f; else hi = f; }
      const a = (pull - (lo + hi) / 2) / m;
      let [x, v] = [0, 0];
      const n = 2000;
      const dt = min(c.t, q.T) / n;
      for (let i = 0; i < n; i++) { x += v * dt + 0.5 * a * dt * dt; v += a * dt; }
      const now = q.at(c.t);
      const kept = 0.5 * m * now.v ** 2 * (1 + q.k) + q.c * m * G * cos(th) * now.x - m * G * sin(th) * now.x;
      gap = max(gap, abs(x - now.x) / q.D, abs(v - now.v) / q.v, abs(kept) / c.energy);
    }
    if (isChair(s)) return max(gap, c.moves ? abs(rollDownStepped(spec(s)).v - c.v) / c.v : 0);
    const ref = raceDown({ thetaDeg: s.theta, distance: s.distance, mass: s.mass });
    return max(gap, ref.gap, ...['sphere', 'disk', 'hoop'].map((k) => abs(ref[k].v - c[k]) / c[k]));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags } = h;
    const L = runOf(s);
    const chair = isChair(s);
    const t = ctx.blind ? 0 : c.t;
    const th = angle(s) * DEG;
    const n = L.length;
    const gap = chair ? 2.05 : n === 3 ? 1.32 : 1.75;
    const [ux, uy, nx, ny] = [cos(th), -sin(th), sin(th), cos(th)];
    const size = chair ? 0.36 : min(0.5, max(0.3, 0.42 + 0.5 * (s.radius - 0.18)));
    const long = min(chair ? 6.4 : 6, (4.35 - (n - 1) * gap * cos(th)) / max(0.05, sin(th)));
    const lead = chair ? 0.5 : size + 0.12;
    const K = (long - lead - (chair ? 0.85 : size)) / L[0].D;
    // The middle of all the lanes stays in the middle of the picture.
    const at = (i, u, up = 0) => { const v = ((n - 1) / 2 - i) * gap; return [-0.55 + (u - long / 2) * ux + up * nx, -0.1 + v + (u - long / 2) * uy + up * ny]; };
    h.ground.draw(...L.map((_, i) => [at(i, 0), at(i, long)]));
    h.posts.draw(...L.map((_, i) => [at(i, lead + L[i].D * K, 0), at(i, lead + L[i].D * K, 0.55)]));
    h.knob.position.set(...at(0, 0), 0.5);
    h.foot0 = h.held ? h.foot0 : at(0, long);
    h.knob.visible = h.hold.visible = !ctx.blind;
    h.when = Array.from({ length: N + 1 }, (_, j) => (c.tEnd * j) / N);
    h.lanes.forEach((o, i) => {
      const q = L[i];
      const T = o.tags;
      const on = i < n;
      for (const k of ['v', 'spin', 'lost', 'graph', 'map', 'name']) stage.show(T[k], on);
      o.push.visible = on && !ctx.blind;
      o.trace.past.line.visible = o.trace.ahead.line.visible = on;
      o.dot.visible = o.spot.visible = on;
      o.trace.dot.visible = false;
      if (!on) { for (const b of [o.spin, o.lost, o.go]) b.hide(); o.roller.draw({ k: 1, foot: [0, 60], th: 0, size: 0.1, turn: 0 }); return; }
      const p = q.at(t);
      const u = lead + p.x * K;
      o.roller.draw({ k: q.k, foot: at(i, u), th, size, turn: (p.x * K) / size, chair });
      const mid = at(i, u, size);
      o.ghost.position.set(...mid, 0.3);
      o.way = h.when.map((tt) => new THREE.Vector3(...at(i, lead + q.at(tt).x * K, size), 0.3));
      o.now = round((t / c.tEnd) * N);
      // The band: the drop so far, split into spin, loss and motion.
      const lost = q.c * cos(th) / sin(th);
      const cuts = [0, (1 - lost) * (q.k / (1 + q.k)), (1 - lost) * (q.k / (1 + q.k)) + lost, 1].map((f) => lead + f * p.x * K);
      [o.spin, o.lost, o.go].forEach((b, j) => { if (cuts[j + 1] - cuts[j] > 0.015 && Number.isFinite(q.T)) b.set([...at(i, cuts[j], -0.17), 0.1], [...at(i, cuts[j + 1], -0.17), 0.1]); else b.hide(); });
      // Beside the end of each lane: who it is, how fast, and what its spin took.
      const side = at(i, long, 0);
      const put = (g, x, y) => g.position.set(x, y, 0.1);
      const right = side[0] + (chair ? 0.55 : 0.85);
      stage.say(T.name, q.name);
      stage.say(T.v, `${chair ? '' : `${q.name}, `}${Number.isFinite(q.T) ? `${steady(p.v, L[0].v)} m/s` : 'it stays put'}`);
      // Once it runs, the name and the speed share one line.
      stage.show(T.name, chair || ctx.blind);
      stage.say(T.spin, q.k === 0 ? 'no spin' : `spin ${share((1 - lost) * (q.k / (1 + q.k)))}`);
      stage.say(T.lost, `lost ${share(lost)}`);
      if (chair) {
        put(T.name, at(i, 0.2 * long)[0], at(i, 0.2 * long)[1] - 0.5);
        put(T.v, right, side[1] + 0.5);
        put(T.spin, at(i, 0.52 * long)[0], at(i, 0.52 * long)[1] - 0.5);
        put(T.lost, at(i, 0.76 * long)[0], at(i, 0.76 * long)[1] - 0.5);
      } else {
        for (const g of [T.name, T.v]) put(g, right + 0.15, side[1] + 0.42);
        put(T.spin, right + 0.15, side[1] + 0.06);
      }
      stage.show(T.lost, chair && lost > 0 && Number.isFinite(q.T));
    });
    stage.say(tags.angle, chair ? `1 in ${fig(s.run12)}` : `${fig(s.theta)}°`);
    tags.angle.position.set(at(0, 0)[0] - 0.1, at(0, 0)[1] + (chair ? 0.95 : 0.4) + (chair ? 0 : 0.75), 0.1);
    stage.say(tags.size, chair && ctx.blind ? `${fig(s.rider)} kg rider, wheels ${fig(s.mw)} kg, c ${fig(s.c)}` : chair ? `rise ${fig(s.rise)} in, ${fig(c.D)} m long, ${fig(L[0].m)} kg in all` : `${fig(s.distance)} m to the post, ${fig(s.mass)} kg each`);
    tags.size.position.set(-0.6, -2.95, 0);
    stage.say(tags.hint, 'Tip the slope');
    tags.hint.position.set(chair ? -1.6 : 1.2, 2.75, 0);
    stage.show(tags.hint, h.offered && !ctx.blind);
    second(h, s, c, L, ctx);
    return [{ object: h.lanes[0].ghost, r: 0.15 }];
  },
  law: (s) => (isChair(s) ? [String.raw`mgH-\textcolor{#fc6255}{c\,mg\cos\theta\,L}=\tfrac12\Big(m+\textcolor{#5cd0b3}{\sum\frac{I}{R^2}}\Big)v^2`] : [String.raw`mgH=\tfrac12mv^2+\textcolor{#5cd0b3}{\tfrac12I_G\omega^2}=\tfrac12mv^2(1+\textcolor{#5cd0b3}{k})`, String.raw`\textcolor{#5cd0b3}{k}=I_G/(mR^2),\quad v=\omega R`]),
  liveRows(s, c) {
    const L = runOf(s);
    if (isChair(s)) return term('the drop gives', joules(c.drop)) + term('resistance takes', joules(c.lost), CSS.red) + term('in the wheels’ spin', joules(c.Trot), CSS.teal) + term('rear wheels', `${fig(c.rear)} rad/s`) + term('casters', `${fig(c.caster)} rad/s`) + term('at the foot, without', `${fig(c.free)} m/s`) + total('at the foot, with', `${fig(c.v)} m/s`);
    return term('the drop gives each', joules(c.energy)) + L.map((q) => term(`${q.name}, k ${fig(q.k)}`, `${share(q.k / (1 + q.k))} in spin`, CSS.teal)).join('') + L.map((q) => term(`${q.name} at the post`, `${fig(q.v)} m/s, ${fig(q.T)} s`)).join('') + total('first', c.first === 'tie' ? 'neither' : c.first);
  },
  coach(s, c) {
    if (isChair(s)) {
      if (!c.moves) return { title: 'It stays where it is', body: `Rolling resistance of ${fig(s.c)} is as much as the slope, 1 in ${fig(s.run12)}. The chair needs a push.` };
      return { title: 'The rise sets the speed', body: `The weight does ${joules(c.drop)} over the rise, whatever the slope. A steeper ramp only gets the chair there sooner. The wheels are light, so their spin takes ${share(c.Trot / (c.drop - c.lost))} of the motion. Resistance acts over the whole ${fig(c.L)} m, and takes ${share(c.lost / c.drop)}.` };
    }
    const [A, B] = [runOf(s)[0], runOf(s).at(-1)];
    if (c.first === 'tie') return { title: 'The same k, so they tie', body: 'Both put the same share of their energy in spin. Change the mass or the radius of both as you like, and they still arrive together.' };
    if (A.k === 0 || B.k === 0) return { title: 'Rolling loses to sliding', body: `The block does not turn, so all of its energy is motion along the slope. It arrives at ${fig(A.k === 0 ? A.v : B.v)} m/s. The other keeps ${share(A.k === 0 ? c.shareB : c.shareA)} in spin.` };
    return { title: 'Only the shape decides', body: `Each body gets ${joules(c.energy)} from the same drop. The ${A.name} puts ${share(A.k / (1 + A.k))} of it in spin and the ${B.name} ${share(B.k / (1 + B.k))}. What is left moves the body, so the smaller k is ahead at every place. The mass and the radius cancel.` };
  },
});

/** How far each has gone against time. In its own window: the speed at the post against the shape. */
function second(h, s, c, L, ctx) {
  const { win, map, stage } = h;
  const X = (v) => win.X(v);
  const U = (v) => map.X(v);
  const fresh = h.kind !== s.kind;
  h.kind = s.kind;
  const speed = (k) => rollRun({ k, slope: L[0].slope, D: c.D }).v;
  if (!h.held || fresh) { win.fit({ x: [0, c.tEnd * 1.02], y: [0, 1.1 * c.D] }, fresh); map.fit({ x: [0, 1], y: [0, 1.15 * speed(0)] }, fresh); }
  h.foot.draw([[X(0), win.Y(c.D), 0.03], [X(c.tEnd), win.Y(c.D), 0.03]], ...L.map((q) => [[U(q.k), map.Y(0), 0.03], [U(q.k), map.Y(q.v), 0.03]]));
  h.curve.draw(Array.from({ length: 61 }, (_, i) => [U(i / 60), map.Y(speed(i / 60)), 0.05]));
  const n = L.length;
  h.lanes.forEach((o, i) => {
    const q = L[i];
    if (!q) return;
    const last = min(q.T, c.tEnd);
    o.trace.draw(Array.from({ length: N + 1 }, (_, j) => [X((last * j) / N), win.Y(q.at((last * j) / N).x), 0.06]), min(1, c.t / last) * N);
    o.trace.dot.visible = false;
    o.dot.position.set(X(min(c.t, last)), win.Y(q.at(c.t).x), 0.12);
    o.spot.position.set(U(q.k), map.Y(q.v), 0.12);
    // Names stand on their curves at different heights, so that they do not meet.
    const t = last * [0.8, 1, 0.8][n === 2 && i ? 2 : i];
    for (const g of [o.tags.graph, o.tags.map]) stage.say(g, q.name);
    const [first, over] = [q.T <= min(...L.map((p) => p.T)) && i === 0, n === 3 && i === 1];
    o.tags.graph.position.set(X(t) + (over ? 0.25 : (first ? -1 : 1) * (0.35 + 0.055 * q.name.length)), win.Y(q.at(t).x) + (over ? 0.3 : first ? 0.15 : -0.2), 0.1);
    o.tags.map.position.set(U(q.k) + (q.k > 0.85 ? -0.25 : i ? 0.6 : -0.15), map.Y(q.v) + 0.36, 0.1);
    stage.show(o.tags.map, !(i && q.k === L[i - 1].k));
  });
  win.face(ctx);
  map.face(ctx);
}

/**
 * Shows when a round body rolls and when it slips. Two ribbons lie along the ground: how far the body has gone,
 * and how much of its rim has met the ground. Rolling, they match. Slipping, they part, and the difference is the
 * skid. Friction has a job here: it is what makes the body turn, and it can only be so large.
 *
 * compute() plays phases of constant acceleration, slipping or rolling. verify() steps F = ma and M = Iα with the
 * friction of the contact, not knowing which it is, and compares the energy lost with the work done in the skid.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { SHAPES, slopeRun } from '@flux/subjects/mechanics/kinetics-runs.js';
import { createTrace } from '@flux/shells/scene/box.js';
import { clock, runOn } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, WHITE, createLink, take } from '@flux/shells/scene/parts.js';
import { arc, createLines, put, v3 } from '@flux/shells/scene/bodies.js';
import { createPair, pairView } from '../scene/pair.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, cos, max, min, round, sin } = Math;
const DEG = PI / 180;
const base = { shape: 'disk', mass: 2, radius: 0.25, theta: 30, mu: 0.3, P: 0, e: 0, v0: 0, kr: 0, asks: '', t: 0 };
const scenarios = [
  { id: 'disk', short: 'A disk', name: 'A disk let go on a slope', ...base },
  { id: 'hoop', short: 'A hoop', name: 'A hoop on the same slope, with less grip', ...base, shape: 'hoop', mu: 0.15 },
  { id: 'sphere', short: 'A ball', name: 'A solid ball let go on a slope', ...base, shape: 'sphere' },
  { id: 'pull', short: 'Pulled', name: 'A reel pulled along a level floor by its rope', ...base, theta: 0, mu: 0.4, P: 6, e: 0.25 },
  { id: 'thrown', short: 'Thrown', name: 'A ball sent sliding along a level floor', ...base, shape: 'sphere', mass: 6, radius: 0.11, theta: 0, mu: 0.2, v0: 3 },
];
/** I/(mR²): the shape's own, or a wheel given by its radius of gyration, kr of its radius. */
const kOf = (s) => (s.kr ? s.kr ** 2 : SHAPES[s.shape]);
const kind = (s) => (s.v0 > 0 ? 'thrown' : s.P !== 0 ? 'pull' : 'slope');
/** How far it runs: enough to fill the picture, and to see a throw settle. */
const reach = (s) => max(11 * s.radius, s.v0 > 0 ? 1.7 * ((s.v0 ** 2 * (1 - 1 / (1 + kOf(s)) ** 2)) / (2 * s.mu * G)) : 0);
const cache = { key: '', run: null };
function runOf(s) {
  const key = [s.shape, s.kr, s.mass, s.radius, s.theta, s.mu, s.P, s.e, s.v0].join();
  if (key !== cache.key) Object.assign(cache, { key, run: slopeRun({ m: s.mass, R: s.radius, k: kOf(s), theta: s.theta, mu: s.mu, P: s.P, e: s.e, v0: s.v0, D: reach(s) }) });
  return cache.run;
}
const end = (s) => runOf(s).T;
const time = clock({ end });
const pace = (s) => { s.run.speed = min(1, end(s) / 4); };
const FAR = 30;
const PAIR = 60;
const LONG = 7;
const MID = [0, 0.15];
const N = 160;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 'slope', unit: '°', at: [FAR - 4.1, FAR + 4.2] }, y: { name: 'friction', unit: 'N', color: CSS.red, at: [-2.4, 2.4] } });
  const line = (color, width, opacity, answer = false, most = 200) => createLines(stage, { color, width, opacity, answer, most });
  const part = (g) => { const o = stage.add(new THREE.Group()); const m = new THREE.Mesh(g, steel()); o.add(m); return o; };
  const disc = new THREE.CylinderGeometry(1, 1, 0.5, 80);
  disc.rotateX(PI / 2);
  const knob = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: M.yellow })));
  const wheel = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ visible: false })));
  const force = (color, css, rank) => stage.force(color, css, rank);
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, win, pair: createPair(stage, PAIR), bodies: { disk: part(disc), hoop: part(new THREE.TorusGeometry(0.93, 0.07, 18, 90)), sphere: part(new THREE.SphereGeometry(1, 56, 40)) },
    face: line(M.white, 2, 0.6), rim: line(M.teal, 5, 0.95, true), ground: line(M.white, 3, 0.85), ghost: line(M.white, 1.4, 0.35),
    gone: createLink(stage, { color: M.white, width: 5, opacity: 0.9 }), laid: createLink(stage, { color: M.teal, width: 5, opacity: 0.95 }), skid: createLink(stage, { color: M.red, width: 5, opacity: 0.55 }),
    sign: line(M.yellow, 4, 1), knob, hold: grip(knob, 0.5), wheel, push: grip(wheel, 0.55), limit: createLink(stage, { color: M.red, width: 11, opacity: 0.26 }),
    W: force(M.blue, CSS.blue, 6), N: force(M.green, CSS.green, 7), f: force(M.red, CSS.red, 9), P: force(M.yellow, CSS.yellow, 8), v: force(M.white, WHITE, 5),
    curves: [line(M.white, 3, 0.9, true, 120), line(M.red, 3, 0.9, true, 120), line(M.white, 1.4, 0.45, true)], trace: createTrace(stage, N + 1, M.yellow), rimTrace: createTrace(stage, N + 1, M.teal), at: createLink(stage, { color: M.yellow, width: 1.6, opacity: 0.6 }),
    tags: {
      gone: tag(7, { answer: true, color: WHITE }), laid: tag(8, { answer: true, color: CSS.teal }), state: stage.tag('', { cls: 'live', rank: 9, answer: true }), size: tag(6, { given: true }), told: tag(7, { given: true, color: CSS.yellow }), rim: tag(7, { answer: true, color: CSS.teal }), need: tag(7, { answer: true, color: WHITE }), most: tag(7, { answer: true, color: CSS.red }),
      hint: stage.tag('', { cls: 'hint', rank: 10 }),
    },
    offered: true,
  };
}
const newtons = (F) => (abs(F) >= 1000 ? `${fig(F / 1000)} kN` : `${fig(F)} N`);
const VIEW = { side: { label: 'The run', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.55, h: 3.15 }, pair: pairView(PAIR) };
const second = (label) => ({ side: VIEW.side, graph: { label, flat: true, dir: [0, 0, 1], at: [FAR - 0.2, -0.2, 0], w: 5.3, h: 3.6 }, pair: VIEW.pair });
const VIEWS = { slope: second('Friction against slope'), pull: second('Friction against pull height'), thrown: second('The two speeds') };
/** The pull runs from nothing to more than any grip can use. */
const pulls = (s) => [0, Math.ceil(max(30, 1.5 * s.mass * G, s.P))];

export default defineScene({
  id: 'roll-slip', exam: 'u6', title: 'Roll or slip', hint: 'Tip the ground by its yellow end, or run the wheel along it.', gapLimit: 4e-3, scenarios,
  scene: {
    views: (s) => VIEWS[kind(s)],
    hand: {
      parts: (h) => [{ grip: h.hold, axis: 'xy', set: true }, { grip: h.push, track: (o) => ({ points: o.way, i: o.now }) }],
      down(s, h, { set }) { take(s, h); h.set = set; if (set) s.t = 0; },
      move(s, h, at, { set }) {
        if (!set) { s.t = h.when[round(at)] ?? 0; return; }
        const k = kind(s);
        if (k === 'slope') s.theta = min(60, max(2, round(atan2(at.y - MID[1], -(at.x - MID[0])) / DEG)));
        else if (k === 'pull') { s.P = min(pulls(s)[1], max(0.5, round((at.x - h.root[0]) / h.F * 2) / 2)); s.e = min(1, max(-1, round(((at.y - h.root[1]) / h.r) * 20) / 20)) * s.radius; } else s.v0 = min(6, max(0.5, round(((at.x - h.root[0]) / h.V) * 10) / 10));
        s.t = 0;
      },
      up(s, h, { set } = {}) { h.held = false; if (set ?? h.set) pace(s); if (h.set) runOn(s); h.set = false; },
    },
  },
  sliders: [
    ['theta', 'Slope (°)', [0, 60, 1], CSS.yellow], ['P', 'Pull (N)', (s) => [...pulls(s), 0.5], CSS.yellow], ['e', 'The pull acts above the middle by (m)', (s) => [-s.radius, s.radius, s.radius / 50], CSS.yellow], ['v0', 'Speed at the start (m/s)', [0.5, 6, 0.1], CSS.yellow],
    ['mu', 'Friction μ', [0.02, 0.9, 0.01], CSS.red], ['mass', 'Mass (kg)', [0.5, 10, 0.5], CSS.blue], ['radius', 'Radius (m)', [0.05, 0.5, 0.01]],
  ],
  set(s, key, v) { const u = s.e / s.radius; s[key] = v; if (key === 'radius') s.e = u * v; if (key === 'P' && !v) s.P = 0.5; s.t = min(s.t, end(s)); pace(s); },
  hidden: (s, key) => ({ theta: kind(s) !== 'slope', P: kind(s) !== 'pull', e: kind(s) !== 'pull', v0: kind(s) !== 'thrown' })[key] ?? false,
  note: 'White is how far it has gone. Teal is how much of its rim has met the ground. The pale red band is the most friction there can be.',
  ...time,
  pace,
  sweep: () => ({ key: 'mu', lo: 0.05, hi: 0.6 }),
  compute(s) {
    const r = runOf(s);
    const t = min(max(s.t, 0), r.T);
    const q = r.at(t);
    const k = kOf(s);
    const first = r.at(0);
    return {
      t, tEnd: r.T, I: k * s.mass * s.radius ** 2, k, W: s.mass * G, N: q.N, a: q.a, f: abs(q.f), fs: q.f, alpha: q.alpha, mode: q.mode, start: first.mode, x: q.x, turned: q.turned, rolled: q.turned * s.radius, skid: q.x - q.turned * s.radius,
      v: q.v, w: q.w, wR: q.w * s.radius, need: r.need, limit: r.limit, muMin: r.need / q.N, tRoll: r.tRoll, vRoll: r.tRoll == null ? null : r.at(r.tRoll).v, xRoll: r.tRoll == null ? null : r.at(r.tRoll).x, steepest: atan2(s.mu * (1 + k), k) / DEG,
    };
  },
  verify(s, c) {
    // Step the two laws with the friction any contact has: against the skid, and at rest whatever stops one starting.
    const [m, R, I, th] = [s.mass, s.radius, c.I, s.theta * DEG];
    const push = m * G * sin(th) + s.P;
    const most = s.mu * m * G * cos(th);
    const n = 2000;
    const dt = max(c.t, 1e-9) / n;
    let [x, turned, v, w, lost, work] = [0, 0, s.v0, 0, 0, 0];
    const E0 = 0.5 * m * v * v;
    for (let i = 0; i < n; i++) {
      // The friction that would leave no skid at the end of the step.
      const slip = v + (dt * push) / m - R * (w + (dt * s.P * s.e) / I);
      const f = max(-most, min(most, -slip / (dt * (1 / m + (R * R) / I))));
      const [v1, w1] = [v + (dt * (push + f)) / m, w + (dt * (s.P * s.e - f * R)) / I];
      const [vm, wm] = [(v + v1) / 2, (w + w1) / 2];
      x += vm * dt;
      turned += wm * dt;
      lost -= f * (vm - wm * R) * dt;
      work += m * G * sin(th) * vm * dt + s.P * (vm + wm * s.e) * dt;
      [v, w] = [v1, w1];
    }
    const size = max(0.05 * reach(s), abs(c.x));
    const energy = 0.5 * m * c.v ** 2 + 0.5 * I * c.w ** 2 + lost - E0 - work;
    return max(abs(x - c.x) / size, abs(turned * R - c.rolled) / size, abs(energy) / max(1e-6, E0 + abs(work), 0.02 * c.W * reach(s)));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, tags, win } = h;
    const r = runOf(s);
    const t = ctx.blind ? 0 : c.t;
    const q = r.at(t);
    const how = kind(s);
    const D = reach(s);
    const K = (LONG - 1) / D;
    const R = s.radius * K;
    const th = s.theta * DEG;
    const [ux, uy, nx, ny] = [cos(th), -sin(th), sin(th), cos(th)];
    // A place along the ground, u from its upper end, and up from it.
    const at = (u, up = 0) => [MID[0] + (u - LONG / 2) * ux + up * nx, MID[1] - 0.35 + (u - LONG / 2) * uy + up * ny];
    const from = 0.5;
    const u = from + q.x * K;
    const mid = at(u, R);
    h.ground.draw([at(0), at(LONG)]);
    for (const [k, o] of Object.entries(h.bodies)) { o.visible = k === s.shape; o.scale.set(R, R, min(R, 0.6)); o.position.set(...mid, 0); o.rotation.z = -th - q.turned; }
    // Marks on the body, so that its turning shows.
    const spin = -PI / 2 - th - q.turned;
    const on = (a, k) => [mid[0] + k * R * cos(spin + a), mid[1] + k * R * sin(spin + a), 0.62];
    const cut = s.shape === 'hoop' ? [[on(0, 0.86), on(0, 1)], [on(PI, 0.86), on(PI, 1)]] : [[on(0, 1), on(PI, 1)], [on(PI / 2, 1), on(-PI / 2, 1)]];
    h.face.draw(...cut);
    // The part of the rim that has met the ground, up to one turn.
    const laidArc = min(2 * PI, abs(q.turned));
    h.rim.draw(laidArc > 0.01 ? Array.from({ length: 49 }, (_, i) => [...on(((Math.sign(q.turned) || 1) * laidArc * i) / 48, 1.02).slice(0, 2), 0.63]) : []);
    const M0 = 160;
    if (h.of !== r || h.tilt !== s.theta) {
      h.of = r;
      h.tilt = s.theta;
      h.when = Array.from({ length: M0 + 1 }, (_, i) => (r.T * i) / M0);
      h.way = h.when.map((tt) => new THREE.Vector3(...at(from + r.at(tt).x * K, R), 0.2));
    }
    h.now = round((t / r.T) * M0);
    h.wheel.position.set(...mid, 0.3);
    h.push.visible = !ctx.blind;
    h.ghost.draw(arc(...at(from, R), R, 0, 2 * PI, 48).map((p) => [...p, -0.4]));
    h.ghost.o.visible = q.x * K > 0.1;

    // The two ribbons, under the ground.
    const drop = [-0.24, -0.44];
    const rolled = q.turned * s.radius;
    const lay = (o, a, b, d) => { if (abs(b - a) * K > 0.02) o.set([...at(from + a * K, d), 0.1], [...at(from + b * K, d), 0.1]); else o.hide(); };
    lay(h.gone, 0, q.x, drop[0]);
    lay(h.laid, 0, rolled, drop[1]);
    lay(h.skid, min(rolled, q.x), max(rolled, q.x), rolled < q.x ? drop[1] : drop[0]);
    if (abs(q.x - rolled) * K < 0.03) h.skid.hide();
    stage.say(tags.gone, `gone ${steady(q.x, D)} m`);
    stage.say(tags.laid, `rolled ${steady(rolled, D)} m`);
    const low = (v, d) => { const p = at(from + 0.5 + v * 0, d); return [p[0], p[1], 0.1]; };
    tags.gone.position.set(...low(0, -0.8));
    tags.laid.position.set(...low(0, -1.27));
    if (how === 'slope') for (const g of [tags.gone, tags.laid]) g.position.set(-3.15, g === tags.gone ? -2.25 : -2.72, 0.1);
    stage.show(tags.gone, q.x * K > 0.4);
    stage.show(tags.laid, q.x * K > 0.4);

    // The forces. The most friction there can be stands behind friction as a pale band.
    const F = (how === 'slope' ? 1.45 : 1.25) / c.W;
    // Friction is drawn larger than the weight, to the same scale as its limit and the pull.
    const f1 = 1.7 / max(r.limit, abs(s.P), 1e-9);
    const foot = at(u, 0.05);
    put(h.W, v3(...mid, 0.7), -PI / 2, c.W, F, `${fig(c.W)} N`, how === 'slope' ? v3(-0.5, -0.2, 0) : v3(0.55, -0.12, 0));
    const Nl = q.N * F;
    h.N.set(v3(foot[0], foot[1], 0.7), v3(nx, ny, 0), Nl, `N ${newtons(q.N)}`, v3(-0.65 * ny - 0.1, 0.12, 0));
    const way = Math.sign(q.f) || -1;
    const fl = abs(q.f) * f1;
    if (fl > 0.12) h.f.set(v3(...foot, 0.75), v3(way * ux, way * uy, 0), fl, `friction ${steady(abs(q.f), max(r.limit, 1))} N`, v3(0.3 * way, 0.34 + 0.45 * abs(sin(th)), 0)); else h.f.hide();
    const lim = at(u + way * r.limit * f1, 0.05);
    h.limit.set([...foot, 0.72], [...lim, 0.72]);
    h.r = R;
    h.F = f1;
    h.V = 1.9 / max(s.v0, 0.1);
    const vr = 1.6 / max(r.at(r.T).v, s.v0, 0.1);
    if (how === 'thrown') {
      const v = q.v;
      if (v * vr > 0.12) h.v.set(v3(mid[0], mid[1], 0.8), v3(ux, uy, 0), v * vr, `${steady(v, max(1, s.v0))} m/s`, v3(0.2, 0.3, 0)); else h.v.hide();
    } else h.v.hide();
    if (how === 'pull') {
      const root = [mid[0], mid[1] + (s.e / s.radius) * R];
      h.root = h.held && h.root ? h.root : root;
      h.P.set(v3(...root, 0.8), v3(1, 0, 0), s.P * f1, `${fig(s.P)} N`, v3(-0.1, 0.3, 0));
      h.knob.position.set(root[0] + s.P * f1, root[1], 0.85);
    } else {
      h.P.hide();
      h.root = h.held && h.root ? h.root : mid;
      if (how === 'slope') h.knob.position.set(...[MID[0] - (LONG / 2) * ux, MID[1] - (LONG / 2) * uy - 0.35], 0.4);
      else h.knob.position.set(mid[0] + s.v0 * vr, mid[1], 0.85);
    }
    h.V = vr;
    // The hand sets a throw or a pull at the start of the run.
    h.knob.visible = !ctx.blind && (how === 'slope' || q.x * K < 0.05 || how === 'pull');
    h.hold.visible = h.knob.visible;

    // Before a problem is solved, the picture shows only what the problem gives: the pull, or the first speed.
    const told = ctx.blind && how !== 'slope' && s.asks !== 'P';
    const [gx, gy, gl] = how === 'pull' ? [mid[0], mid[1] + (s.e / s.radius) * R, 1.6] : [mid[0] + R, mid[1], 1.3];
    h.sign.draw(...(told ? [[[gx, gy, 0.8], [gx + gl, gy, 0.8]], [[gx + gl - 0.2, gy + 0.12, 0.8], [gx + gl, gy, 0.8], [gx + gl - 0.2, gy - 0.12, 0.8]]] : []));
    stage.say(tags.told, how === 'pull' ? `${fig(s.P)} N` : `${fig(s.v0)} m/s`);
    tags.told.position.set(gx + gl + 0.6, gy + 0.12, 0.8);
    stage.show(tags.told, told);
    stage.say(tags.state, q.mode === 'roll' ? 'it rolls' : q.v > q.w * s.radius ? 'it slips: the rim lags' : 'it slips: the rim leads');
    tags.state.position.set(2.6, 2.75, 0);
    stage.say(tags.size, `${s.kr ? 'wheel' : s.shape === 'sphere' ? 'ball' : s.shape}, ${fig(s.mass)} kg, ${fig(s.radius)} m${s.asks === 'mu' ? '' : `, μ ${fig(s.mu)}`}${how === 'slope' && s.asks !== 'theta' ? `, ${fig(s.theta)}°` : ''}`);
    tags.size.position.set(how === 'slope' ? 1.9 : 0, -2.85, 0);
    stage.say(tags.hint, { slope: 'Tip the ground', pull: 'Move the pull: up, down, harder', thrown: 'Throw it harder' }[how]);
    tags.hint.position.set(...(how === 'slope' ? [0.4, 2.2] : [-0.6, 2.2]), 0);
    stage.show(tags.hint, h.offered && h.hold.visible);

    graph(h, s, c, r, how, ctx);

    // Newton's laws for the same instant.
    const ring = arc(0, 0, 0.75, 0, 2 * PI, 40);
    const P2 = how === 'pull' ? { P: { at: [0, 0.75 * (s.e / s.radius)], v: [s.P, 0], text: `P ${newtons(s.P)}`, side: [0.2, 0.3] } } : {};
    const big = max(c.W, abs(s.P));
    const nl = (1.6 * q.N) / big;
    h.pair.draw({
      shape: [ring, ...(s.shape === 'hoop' ? [arc(0, 0, 0.65, 0, 2 * PI, 40)] : [])], most: big, long: 1.6, ring: 0.98,
      list: { W: { v: [0, -c.W], text: newtons(c.W), side: [0.6, -0.1] }, N: { at: [-0.75 * nx, -0.75 * ny], v: [q.N * nx, q.N * ny], text: `N ${newtons(q.N)}`, side: [-nx * nl * 0.4 - 0.65, -ny * nl * 0.3], into: true }, f: { at: [-0.75 * nx, -0.75 * ny], v: [q.f * ux, q.f * uy], text: `f ${newtons(abs(q.f))}`, side: [0.45 * way, 0.28] }, ...P2 },
      ma: [{ v: [s.mass * q.a * ux, s.mass * q.a * uy], text: `ma ${newtons(s.mass * abs(q.a))}`, side: [0.3, 0.3] }],
      spin: abs(q.alpha) > 1e-6 ? { way: -q.alpha, text: `Iα ${fig(c.I * abs(q.alpha))} N·m` } : null,
    });
    return [{ object: h.wheel, r: 0.15 }];
  },
  law: (s) => (kind(s) === 'pull' ? [String.raw`\textcolor{#f4d345}{P}+\textcolor{#fc6255}{f}=\textcolor{#b58bc8}{ma},\quad \textcolor{#f4d345}{P}e-\textcolor{#fc6255}{f}R=I\alpha`, String.raw`a=\alpha R\ \text{ only while it rolls}`] : kind(s) === 'thrown' ? [String.raw`-\textcolor{#fc6255}{f}=\textcolor{#b58bc8}{ma},\quad \textcolor{#fc6255}{f}R=I\alpha`, String.raw`\textcolor{#fc6255}{f}=\mu \textcolor{#83c167}{N}\ \text{ until }\ v=\omega R`] : [String.raw`mg\sin\theta-\textcolor{#fc6255}{f}=\textcolor{#b58bc8}{ma},\quad \textcolor{#fc6255}{f}R=I\alpha`, String.raw`a=\alpha R\ \text{ only while }\ \textcolor{#fc6255}{f}\le\mu \textcolor{#83c167}{N}`]),
  liveRows: (s, c) => term('it moves at', `${signed(c.v, 10)} m/s`) + term('its rim turns at', `${signed(c.wR, 10)} m/s`, CSS.teal) + term('friction', newtons(c.f), CSS.red) + term('most it can be', newtons(c.limit), CSS.red) + (kind(s) === 'thrown' ? term('it rolls after', `${fig(c.tRoll)} s`) + total('and then keeps', `${fig(c.vRoll)} m/s`) : term('rolling needs', newtons(c.need)) + term('so μ of at least', fig(c.muMin)) + total('acceleration', `${fig(c.a)} m/s²`)),
  coach(s, c) {
    const how = kind(s);
    if (how === 'thrown') return { title: `It ends at ${{ sphere: 'five sevenths', disk: 'two thirds', hoop: 'half' }[s.shape]} of its speed`, body: `Friction does two things at once: it slows the ball and it spins it up. They meet at ${fig(c.vRoll)} m/s after ${fig(c.tRoll)} s. More grip only gets there sooner. Once it rolls, friction is zero and it keeps its speed.` };
    if (how === 'pull') return c.start === 'slip' ? { title: 'Pulled too hard for the grip', body: `Rolling needs ${newtons(c.need)} of friction and the floor can give ${newtons(c.limit)}, so the two ribbons part.` } : { title: c.fs > 0.01 ? 'Friction pushes it forward' : c.fs < -0.01 ? 'Friction holds it back' : 'No friction at all', body: c.fs > 0.01 ? `Pulled above the middle, the reel would spin faster than it travels. Friction pushes the bottom forward, and the reel gains ${fig(c.a)} m/s², more than ${fig(s.P / s.mass)} from the pull alone.` : c.fs < -0.01 ? `Pulled this low, the reel would slide without turning. Friction has to turn it, and it points back. The reel gains ${fig(c.a)} m/s², less than ${fig(s.P / s.mass)}.` : `Pulled at this height, the pull gives the reel the spin that rolling needs, with no help. For a disk that is half a radius above the middle.` };
    if (c.start === 'slip') return { title: 'The grip is not enough', body: `To roll here it needs ${newtons(c.need)} of friction. The ground gives at most ${newtons(c.limit)}, so the rim turns too slowly and it skids. It would roll with μ of ${fig(c.muMin)}, or on a slope under ${fig(c.steepest)}°.` };
    return { title: 'Friction is what makes it turn', body: `The weight and N pass through the middle and cannot turn it. Friction does, and it takes ${newtons(c.f)} of the ${newtons(c.limit)} there is. Past ${fig(c.steepest)}° it will slip. The mass and the radius change neither the acceleration nor that angle.` };
  },
});

/** The second picture: friction needed against friction there is, or the two speeds of a throw. */
function graph(h, s, c, r, how, ctx) {
  const { win, tags, stage } = h;
  const k = kOf(s);
  const X = (v) => win.X(v);
  const line = (n, fn, a, b) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [X(x), win.Y(fn(x)), 0.05]; });
  const fresh = h.how !== how;
  h.how = how;
  win.label({ x: how === 'slope' ? { name: 'slope', unit: '°' } : how === 'pull' ? { name: 'pull height above the middle', unit: 'm' } : { name: 'time', unit: 's' }, y: how === 'thrown' ? { name: 'speed', unit: 'm/s', color: WHITE } : { name: 'friction', unit: 'N', color: CSS.red } });
  const say = (o, text, x, y) => { stage.say(o, text); o.position.set(x, y, 0.1); };
  const thrown = how === 'thrown';
  h.trace.dot.visible = false;
  h.rimTrace.dot.visible = thrown;
  for (const o of [h.rimTrace.past, h.rimTrace.ahead]) o.line.visible = thrown;
  stage.show(tags.rim, thrown);
  stage.show(tags.most, !thrown);
  if (how === 'slope') {
    const need = (d) => (c.W * sin(d * DEG) * k) / (1 + k);
    const most = (d) => s.mu * c.W * cos(d * DEG);
    const top = 1.12 * max(need(60), most(0));
    if (!h.held) win.fit({ x: [0, 60], y: [0, top] }, fresh);
    h.curves[0].draw(line(60, need, 0, 60));
    h.curves[1].draw(line(60, most, 0, 60));
    h.curves[2].draw(c.steepest < 60 ? [[X(c.steepest), win.Y(0), 0.03], [X(c.steepest), win.Y(need(c.steepest)), 0.03]] : []);
    const y = c.start === 'roll' ? need(s.theta) : most(s.theta);
    h.at.set([X(s.theta), win.Y(0), 0.08], [X(s.theta), win.Y(y), 0.08]);
    h.trace.draw([[X(s.theta), win.Y(y), 0.12], [X(s.theta), win.Y(y), 0.12]], 0);
    h.trace.dot.visible = true;
    // Each name stands on the side where its curve is the upper one.
    say(tags.need, 'rolling needs', X(52) + 0.1, min(2.7, win.Y(need(52)) + 0.42));
    say(tags.most, 'the ground can give', X(9) + 0.4, win.Y(most(9)) + 0.38);
  } else if (how === 'pull') {
    const f = (e) => (s.P * (e / s.radius - k)) / (1 + k);
    const top = 1.15 * max(abs(f(-s.radius)), r.limit);
    if (!h.held) win.fit({ x: [-s.radius, s.radius], y: [-top, top] }, fresh);
    h.curves[0].draw(line(2, f, -s.radius, s.radius));
    h.curves[1].draw(line(2, () => r.limit, -s.radius, s.radius), line(2, () => -r.limit, -s.radius, s.radius));
    h.curves[2].draw(line(1, () => 0, -s.radius, s.radius));
    const y = r.at(0).f;
    h.at.set([X(s.e), win.Y(0), 0.08], [X(s.e), win.Y(y), 0.08]);
    h.trace.draw([[X(s.e), win.Y(y), 0.12], [X(s.e), win.Y(y), 0.12]], 0);
    h.trace.dot.visible = true;
    say(tags.need, 'rolling needs', X(-0.35 * s.radius) + 0.5, win.Y(f(-0.35 * s.radius)) - 0.42);
    say(tags.most, 'the floor can give', FAR - 2.2, win.Y(r.limit) - 0.3);
  } else {
    if (!h.held) win.fit({ x: [0, r.T], y: [0, 1.1 * s.v0] }, fresh);
    const both = (key) => (t) => { const q = r.at(t); return key === 'v' ? q.v : q.w * s.radius; };
    h.curves[0].draw(line(80, both('v'), 0, r.T));
    h.curves[1].draw();
    h.curves[2].draw([[X(r.tRoll), win.Y(0), 0.03], [X(r.tRoll), win.Y(c.vRoll), 0.03]]);
    h.rimTrace.draw(line(N, both('w'), 0, r.T), (c.t / r.T) * N);
    h.at.set([X(c.t), win.Y(0), 0.08], [X(c.t), win.Y(c.v), 0.08]);
    say(tags.need, 'the ball', X(0.1 * r.T) + 0.7, win.Y(both('v')(0.1 * r.T)) + 0.25);
    say(tags.rim, 'its rim', X(0.25 * r.T) + 0.75, win.Y(both('w')(0.25 * r.T)) - 0.3);
  }
  win.face(ctx);
}

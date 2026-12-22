/**
 * Shows a crank turning a slider. The mechanism moves into the picture as it turns, one step for each degree, so the
 * places it has been stand behind it in a stack. The slider's track through the stack is its position against crank
 * angle: steep where the slider is fast, level at the two dead centres. The second picture gives its speed and
 * acceleration, each beside the plain cosine an endless rod would give.
 *
 * compute() differentiates the closure by hand. verify() differences the slider's position in time.
 */
import { crankRun } from '@flux/subjects/mechanics/rigid-runs.js';
import { sliderCrank } from '@flux/subjects/mechanics/rigid2d.js';
import { clock } from '@flux/shells/scene/clock.js';
import { signed, steady } from '@flux/shells/scene/number.js';
import { CSS, M, THREE, createStage, grip, iron, steel } from '@flux/shells/scene/stage.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { defineScene, term, total } from '../scene/lab.js';
import { PURPLE, WHITE, take } from '@flux/shells/scene/parts.js';
import { createLines, v3 } from '@flux/shells/scene/bodies.js';
import { fig } from '../ui/format.js';

const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math;
const DEG = PI / 180;
const N = 360;
const STEP = 15; // degrees between the places left standing
const FAR = 30;
const base = { r: 0.2, l: 0.8, theta: 0, omega: 10, alpha: 0, t: 0 };
const scenarios = [
  { id: 'mid', short: 'A long rod', name: 'A 0.2 m crank and a 0.8 m rod', ...base },
  { id: 'short', short: 'A short rod', name: 'The same crank on a 0.3 m rod', ...base, l: 0.3 },
  { id: 'spin', short: 'Speeding up', name: 'The crank speeds up from rest', ...base, omega: 0, alpha: 20 },
];
const run = (s) => crankRun(s);
const pose = (s, t) => { const q = run(s).at(t); return { ...q, ...sliderCrank({ r: s.r, l: s.l, theta: q.deg * DEG, omega: q.omega, alpha: s.alpha }) }; };
const end = (s) => run(s).T || 1;
const time = clock({ end });
const pace = (s) => { s.run.speed = end(s) / 9; };
const HIGH = 4.4;
const WIDE = 7.2;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'slider position', unit: 'm', color: CSS.yellow, at: [-3.6, 3.6] }, y: { name: '', at: [-HIGH / 2, HIGH / 2], bare: true }, z: { name: 'crank angle', unit: '°', at: [3, -4.6], step: 90 },
  });
  const plot = (name, unit, color, at) => createWindow(stage, { x: { ...(name === 'speed' ? { name: '' } : { name: 'crank angle', unit: '°' }), at: [FAR - 4.1, FAR + 4.1], step: 90, bare: name === 'speed' }, y: { name, unit, color, at, n: 4 } });
  const dot = (r, color, answer = false) => { const o = stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), answer); o.renderOrder = 8; return o; };
  const bar = (h, m) => stage.add(new THREE.Mesh(new THREE.BoxGeometry(1, h, 0.12), m));
  const pin = dot(0.13, M.yellow);
  const lines = (color, width, opacity, answer = false, most = N + 40) => createLines(stage, { color, width, opacity, answer, most });
  const tag = (rank, more = {}) => stage.tag('', { cls: 'part', rank, ...more });
  return {
    stage, win, pin, speed: plot('speed', 'm/s', WHITE, [0.45, 2.75]), accel: plot('acceleration', 'm/s²', PURPLE, [-2.75, -0.45]),
    crank: bar(0.16, iron()), rod: bar(0.1, steel()), slider: stage.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.42), steel())), hub: dot(0.09, 0x8b8783), wrist: dot(0.08, M.white),
    guide: lines(M.white, 2, 0.6), axle: lines(M.white, 1.4, 0.35), was: lines(M.white, 1.5, 0.42, true, 120), next: lines(M.white, 1.2, 0.1, true, 120),
    helix: lines(M.white, 1.6, 0.4, true), track: lines(M.yellow, 4, 1, true), ahead: lines(M.yellow, 2, 0.34, true),
    v: stage.force(M.white, WHITE, 9), a: stage.force(M.purple, PURPLE, 9),
    curves: [lines(M.white, 3.4, 1, true), lines(M.white, 1.8, 0.35, true), lines(M.purple, 3.4, 1, true), lines(M.purple, 1.8, 0.4, true)], plain: [lines(M.gold, 1.6, 0.55, true), lines(M.gold, 1.6, 0.55, true)],
    beads: [dot(0.11, M.white, true), dot(0.11, M.purple, true)], turn: grip(pin, 0.55), scrub: null,
    tags: {
      r: tag(6, { given: true }), l: tag(6, { given: true }), angle: tag(8, { given: true, color: CSS.yellow }), v: tag(9, { answer: true }), a: tag(9, { answer: true, color: PURPLE }), plain: tag(5, { answer: true, color: CSS.gold }),
      hint: stage.tag('Turn the crank', { cls: 'hint', rank: 10 }),
    },
    offered: true, key: '',
  };
}
/** Nothing to draw. */
const GONE = [];

export default defineScene({
  id: 'slider-crank', exam: 'u5', title: 'Slider-crank', hint: 'Turn the crank by its yellow pin.', gapLimit: 1e-4, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.62, 0.5, 0.86], at: [0, -0.2, -0.5], w: 6.4, h: 4.6 },
      front: { label: 'The mechanism', flat: true, dir: [0, 0, 1], at: [0, 0, 0], w: 4.7, h: 3 },
      motion: { label: 'Speed and acceleration', flat: true, dir: [0, 0, 1], at: [FAR - 0.1, -0.2, 0], w: 5.3, h: 4.2 },
    },
    hand: {
      parts: (h) => [{ grip: h.turn, track: (o) => ({ points: o.way, i: o.now }) }],
      down(s, h) { take(s, h); },
      move(s, h, i) { s.t = (i / N) * end(s); },
      up(s, h) { h.held = false; },
    },
  },
  sliders: [
    ['r', 'Crank r (m)', (s) => [0.05, floor(s.l * 90) / 100, 0.01]], ['l', 'Rod ℓ (m)', (s) => [ceil(s.r * 111) / 100, 1.5, 0.01]],
    ['theta', 'It starts at (°)', [0, 360, 1]], ['omega', 'It turns at (rad/s)', [0, 20, 0.5], CSS.yellow], ['alpha', 'It speeds up at (rad/s²)', [-20, 40, 0.5]],
  ],
  note: 'Each faint copy is the mechanism 15° earlier. Yellow is the slider’s track. White is velocity and purple is acceleration.',
  ...time,
  pace,
  sweep: () => ({ key: 'theta', lo: 0, hi: 360 }),
  compute(s) {
    const T = run(s).T;
    const t = min(max(s.t, 0), T);
    const q = pose(s, t);
    const th = q.deg * DEG;
    return { t, tEnd: T || 1, x: q.x, v: q.v, a: q.a, phi: q.phi, phiDot: q.phiDot, deg: q.deg, omega: q.omega, pinX: s.r * cos(th), pinY: s.r * sin(th), pinSpeed: s.r * q.omega, pinA: s.r * q.omega ** 2, stroke: 2 * s.r, outer: (s.r + s.l) - q.x };
  },
  verify(s, c) {
    const at = (t) => { const u = (s.theta * DEG) + s.omega * t + 0.5 * s.alpha * t * t; return s.r * cos(u) + sqrt(s.l ** 2 - (s.r * sin(u)) ** 2); };
    const w = max(abs(c.omega), sqrt(abs(s.alpha)), 1e-6);
    const h = 2e-4 / w;
    const [a, m, b] = [at(c.t - h), at(c.t), at(c.t + h)];
    return max(abs(m - c.x) / s.r, abs((b - a) / (2 * h) - c.v) / (s.r * w), abs((b - 2 * m + a) / (h * h) - c.a) / (s.r * w * w));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const t = ctx.blind ? 0 : c.t;
    const here = pose(s, t);
    const T = run(s).T;
    // One scale both ways, so that the crank's circle is a circle.
    const reach = s.r + s.l;
    const span = max(1.25 * s.r + reach + 0.22 * reach, (2.3 * s.r * WIDE) / HIGH);
    const x0 = -1.25 * s.r - max(0, span - 1.25 * s.r - 1.22 * reach) / 2;
    const half = (span * HIGH) / WIDE / 2;
    const turn = [s.theta, s.theta + 360];
    win.fit({ x: [x0, x0 + span], y: [-half, half], z: turn }, !h.seen);
    const face = win.face(ctx);
    const { X, Y, Z } = win;
    const K = WIDE / span;
    const rows = Array.from({ length: N + 1 }, (_, i) => pose(s, (i / N) * T));
    const pin = (q) => [X(s.r * cos(q.deg * DEG)), Y(s.r * sin(q.deg * DEG)), Z(q.deg)];
    const now = round((t / (T || 1)) * N);
    h.now = now;
    h.way = rows.map((q) => v3(...pin(q)));

    // The mechanism, at its own depth.
    const z = Z(here.deg);
    const [O, A, B] = [[X(0), Y(0)], pin(here), [X(here.x), Y(0)]];
    const lay = (o, p, q, up) => { o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z + up); o.scale.x = hypot(q[0] - p[0], q[1] - p[1]); o.rotation.z = atan2(q[1] - p[1], q[0] - p[0]); };
    lay(h.crank, O, A, 0);
    lay(h.rod, A, B, 0.14);
    h.slider.position.set(B[0], B[1], z);
    h.hub.position.set(...O, z + 0.1);
    h.wrist.position.set(...B, z + 0.24);
    h.pin.position.set(A[0], A[1], z + 0.24);
    h.turn.visible = !ctx.blind;
    const [near, deep] = [win.at.z[0], win.at.z[1]];
    const rails = [0.23, -0.23].map((d) => [[X(max(0, s.l - s.r)) - 0.4, d, z], [X(reach) + 0.4, d, z]]);
    h.guide.draw(...rails);
    h.axle.draw(...(face.front ? [GONE] : [[[X(0), Y(0), near], [X(0), Y(0), deep]]]));

    // Where it has been, and where it will be.
    const [was, next] = [[], []];
    for (let d = STEP * ceil(s.theta / STEP); d <= s.theta + 360 && T; d += STEP) {
      const q = sliderCrank({ r: s.r, l: s.l, theta: d * DEG });
      if (d > rows.at(-1).deg + 1e-9) break;
      const p = [X(s.r * cos(d * DEG)), Y(s.r * sin(d * DEG)), Z(d)];
      (d <= here.deg + 1e-9 ? was : next).push([[X(0), Y(0), Z(d)], p, [X(q.x), Y(0), Z(d)]]);
    }
    h.was.draw(...(was.length ? was : [GONE]));
    h.next.draw(...(next.length ? next : [GONE]));
    h.was.o.material.opacity = face.front ? 0.16 : 0.42;
    h.next.o.material.opacity = face.front ? 0.05 : 0.12;
    h.helix.draw(rows.map(pin));
    const spot = (q) => [X(q.x), Y(0) + (face.front ? 0 : 0.02), Z(q.deg)];
    h.track.draw(now ? rows.slice(0, now + 1).map(spot) : GONE);
    h.ahead.draw(now < N ? rows.slice(now).map(spot) : GONE);

    const vMax = max(...rows.map((q) => abs(q.v)), 1e-9);
    const aMax = max(...rows.map((q) => abs(q.a)), 1e-9);
    const arrow = (o, u, most, text, up) => { const L = (1.45 * abs(u)) / most; if (L < 0.14) o.hide(); else o.set(v3(B[0], B[1] + up, z + 0.3), v3(u > 0 ? 1 : -1, 0, 0), L, text, v3(0, up > 0 ? 0.24 : -0.24, 0)); };
    arrow(h.v, here.v, vMax, `${steady(here.v, vMax)} m/s`, 0.42);
    arrow(h.a, here.a, aMax, `${steady(here.a, aMax)} m/s²`, -0.42);
    stage.say(tags.r, `${fig(s.r)} m`);
    tags.r.position.set((O[0] + A[0]) / 2 - 0.34 * sin(here.deg * DEG) - 0.05, (O[1] + A[1]) / 2 + 0.3 * cos(here.deg * DEG), z);
    stage.say(tags.l, `${fig(s.l)} m`);
    tags.l.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + (A[1] >= 0 ? 0.32 : -0.32), z);
    stage.say(tags.angle, `${fig(round(here.deg * 10) / 10)}°`);
    tags.angle.position.set(A[0] - (cos(here.deg * DEG) < -0.4 ? 0.5 : 0.1), A[1] + (A[1] >= -0.01 ? 0.36 : -0.36), z);
    tags.hint.position.set(A[0], A[1] + (A[1] >= -0.01 ? 0.85 : -0.85), z);
    stage.show(tags.hint, h.offered && !ctx.blind);
    h.seen = true;
    if (ctx.camera) drawGraphs(s, ctx, { rows, now, here, turn, vMax, aMax });
    return [{ object: h.slider, r: 0.24 }];
  },
  law: () => [String.raw`\textcolor{#ffff00}{x}=r\cos\theta+\ell\cos\phi,\quad \sin\phi=\tfrac r\ell\sin\theta`, String.raw`v=\dot x,\qquad \textcolor{#b58bc8}{a=\ddot x}`],
  liveRows: (s, c) => term('crank angle', `${fig(round(c.deg * 10) / 10)}°`) + term('crank’s pin', `${fig(c.pinSpeed)} m/s`) + term('the rod turns at', `${signed(-c.phiDot)} rad/s`) + term('slider at', `${fig(c.x)} m`, CSS.yellow) + term('speed', `${signed(c.v)} m/s`) + total('acceleration', `${signed(c.a)} m/s²`),
  coach(s, c) {
    const w = c.omega;
    const near = (d) => abs(((c.deg - d + 540) % 360) - 180) < 4;
    if (!w && !s.alpha) return { title: 'Nothing turns', body: 'Give the crank a speed.' };
    if (near(0) && !s.alpha) return { title: 'Stopped, and pulled back hardest', body: `The crank and rod are in line, so the slider has no speed. The pin’s own rω² and the rod’s turning point the same way: rω²(1 + r/ℓ) = ${fig(s.r * w * w * (1 + s.r / s.l))} m/s².` };
    if (near(180) && !s.alpha) return { title: 'Stopped again, and pushed out gently', body: `Folded back, the rod’s turning works against the pin’s rω²: rω²(1 − r/ℓ) = ${fig(s.r * w * w * (1 - s.r / s.l))} m/s².` };
    if (s.alpha) return { title: 'The same places, sooner and sooner', body: `The track does not change, because it is set by the lengths alone. The crank reaches ${fig(run(s).at(end(s)).omega)} rad/s, so each later part of it is passed faster.` };
    return { title: 'The two ends are not alike', body: `An endless rod would give the gold curves, the same at both ends. This rod is ${fig(s.l / s.r)} times the crank, so the slider is pulled back at ${fig(s.r * w * w * (1 + s.r / s.l))} m/s² at the far end and ${fig(s.r * w * w * (1 - s.r / s.l))} m/s² at the near one.` };
  },
});

/** Speed over acceleration, on one crank angle. Gold is an endless rod, whose slider follows the crank's pin exactly. */
function drawGraphs(s, ctx, { rows, now, here, turn, vMax, aMax }) {
  const h = ctx.handle;
  const { stage, tags } = h;
  const plain = rows.map((q) => { const th = q.deg * DEG; return [-s.r * sin(th) * q.omega, -s.r * cos(th) * q.omega ** 2 - s.r * sin(th) * s.alpha]; });
  const sets = [[h.speed, (q) => q.v, 0, vMax], [h.accel, (q) => q.a, 1, aMax]];
  sets.forEach(([w, f, k, top]) => {
    const most = 1.12 * max(top, ...plain.map((p) => abs(p[k])));
    w.fit({ x: turn, y: [-most, most] }, !h.drew);
    w.face({ ...ctx, camera: LOOK, controls: AIM });
    const at = (q, v) => [w.X(q.deg), w.Y(v), 0.05];
    h.curves[2 * k].draw(now ? rows.slice(0, now + 1).map((q) => at(q, f(q))) : GONE);
    h.curves[2 * k + 1].draw(now < N ? rows.slice(now).map((q) => at(q, f(q))) : GONE);
    h.plain[k].draw(rows.map((q, i) => at(q, plain[i][k])));
    h.beads[k].position.set(...at(here, f(here)));
    const tag = tags[k ? 'a' : 'v'];
    stage.say(tag, `${steady(f(here), top)} ${k ? 'm/s²' : 'm/s'}`);
    const right = w.X(here.deg) > FAR + 2.9;
    tag.position.set(w.X(here.deg) + (right ? -0.75 : 0.75), w.Y(f(here)) + (f(here) >= 0 ? 0.36 : -0.36), 0.1);
  });
  stage.say(tags.plain, 'an endless rod');
  tags.plain.position.set(FAR + 3.1, 3.05, 0.1);
  h.drew = true;
}
const LOOK = new THREE.PerspectiveCamera();
LOOK.position.set(0, 0, 10);
LOOK.updateMatrixWorld();
const AIM = { target: new THREE.Vector3() };

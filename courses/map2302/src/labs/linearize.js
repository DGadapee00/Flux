/** Shows what a linear model leaves out: the true path and the linear one start together and drift
 * apart. RK4 gives the true path and the matrix exponential the linear one. verify() uses what each
 * true motion conserves or loses, the exact pendulum swing, and differences for the Jacobian. */
import { flow2, nonlinearCentre, portrait2 } from '@flux/subjects/math/linear-system2.js';
import { densePath, jacobian2, localSystem } from '@flux/subjects/math/nonlinear2.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { simpson } from '@flux/subjects/math/quadrature.js';
import { swingFromRest } from '@flux/subjects/math/clockwork.js';
import { G_STANDARD } from '@flux/subjects/convert.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun } from '../scene/window.js';
import { PLANE_VIEWS, createPlane, spread } from '../scene/plane.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { PI, abs, cos, hypot, log, max, min, round, sin, sqrt } = Math;
const DEG = 180 / PI;
const alpha = (s) => G_STANDARD / s.L;
const swing = { kind: 'pendulum', L: 1, c: 0, x0: PI / 3, y0: 0, t: 5, t0: 0, long: 10 };
const prey = { kind: 'prey', p: { a: 1, b: 0.5, c: 0.75, d: 0.25 }, x0: 4, y0: 2, t: 5, t0: 0, long: 20 };
const cubic = { kind: 'centre', x0: 0.3, y0: 0, t: 3, t0: 0, long: 5 };
const scenarios = [
  { id: 'pendulum', short: 'Pendulum', name: 'A pendulum let go from 60°', ...swing },
  { id: 'drag', short: 'Air drag', name: 'The same pendulum in air', ...swing, c: 0.25 },
  { id: 'top', short: 'Near the top', name: 'A pendulum almost straight up', ...swing, kind: 'top', x0: 3 / DEG, t: 0.8, long: 2 },
  { id: 'prey', short: 'Predator and prey', name: 'Predators and prey near coexistence', ...prey },
  { id: 'far', short: 'Far from balance', name: 'Few prey and few predators', ...prey, x0: 1, y0: 1 },
  { id: 'sink', name: 'A centre whose cubic term pulls in', ...cubic, p: { a: -0.5 } },
  { id: 'source', name: 'The same centre with the cubic term reversed', ...cubic, p: { a: 0.5 } },
];
const time = clock({ end: (s) => s.long, watch: 12 });

/** Each system: its rule, where it rests, its Jacobian there, and the quantity E that its true motion keeps or loses. */
const KINDS = {
  pendulum: {
    f: (s) => ([x, v]) => [v, -alpha(s) * sin(x) - s.c * v * abs(v)],
    rest: () => [0, 0], J: (s) => [0, 1, -alpha(s), 0],
    E: (s) => ([x, v]) => (v * v) / 2 + alpha(s) * (1 - cos(x)), loss: (s) => ([, v]) => -s.c * abs(v) ** 3,
    box: (s) => [[-PI, PI], [-2.1 * sqrt(alpha(s)), 2.1 * sqrt(alpha(s))]], held: true,
  },
  top: {
    f: (s) => ([x, v]) => [v, alpha(s) * sin(x)],
    rest: () => [0, 0], J: (s) => [0, 1, alpha(s), 0],
    E: (s) => ([x, v]) => (v * v) / 2 + alpha(s) * (cos(x) - 1), loss: () => () => 0,
    box: (s) => [[-PI / 3, 2 * PI], [-2.1 * sqrt(alpha(s)), 2.1 * sqrt(alpha(s))]],
  },
  prey: {
    f: (s) => (z) => localSystem('prey', z, s.p),
    rest: ({ p }) => [p.c / p.d, p.a / p.b], J: ({ p }) => [0, (-p.b * p.c) / p.d, (p.d * p.a) / p.b, 0],
    E: ({ p }) => ([x, y]) => p.d * x - p.c * log(x) + p.b * y - p.a * log(y), loss: () => () => 0,
    box: () => [[0, 12], [0, 7]], held: true,
  },
  centre: {
    f: (s) => (z) => localSystem('centre', z, s.p),
    rest: () => [0, 0], J: () => [0, -1, 1, 0],
    E: () => ([x, y]) => (x * x + y * y) / 2, loss: (s) => ([x, y]) => s.p.a * (x * x + y * y) ** 2,
    box: (s) => { const r = max(0.5, 1.3 * hypot(s.x0, s.y0)); return [[-r, r], [-r, r]]; },
  },
};
const of = (s) => KINDS[s.kind];
const NAMES = {
  pendulum: { x: { name: 'angle', unit: '°', times: DEG }, y: { name: 'speed', unit: '°/s', times: DEG }, z: { unit: 's' } },
  top: { x: { name: 'from the top', unit: '°', times: DEG }, y: { name: 'speed', unit: '°/s', times: DEG }, z: { unit: 's' } },
  prey: { x: { name: 'prey', unit: 'thousands', times: 1 }, y: { name: 'predators', unit: 'hundreds', times: 1 }, z: { unit: 'yr' } },
  centre: { x: { name: 'x', unit: '', times: 1 }, y: { name: 'y', unit: '', times: 1 }, z: { unit: 's' } },
};

/** The true path from the start, solved once and kept until something changes. */
let kept = { key: '' };
function truth(s) {
  const T = max(s.long, s.t);
  const key = [s.kind, s.L, s.c, ...Object.values(s.p || {}), s.x0, s.y0, T].join();
  if (kept.key !== key) kept = { key, at: densePath(of(s).f(s), [s.x0, s.y0], T, 6000) };
  return kept.at;
}
const linear = (s, t) => { const [p, q] = of(s).rest(s); const [x, y] = flow2(of(s).J(s), [s.x0 - p, s.y0 - q], t); return [x + p, y + q]; };
/** Bring a start toward rest until its whole orbit fits in the window. */
function rein(s) {
  const k = of(s);
  if (!k.held) return;
  const [p, q] = k.rest(s);
  const [[x0, x1], [y0, y1]] = k.box(s);
  const E = k.E(s);
  const most = min(...[[x0, q], [x1, q], [p, y0], [p, y1]].map(E).map((v) => (Number.isFinite(v) ? v : Infinity)));
  const top = E([p, q]) + 0.96 * (most - E([p, q]));
  const at = (f) => [p + f * (s.x0 - p), q + f * (s.y0 - q)];
  if (E(at(1)) <= top) return;
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (E(at(m)) <= top) lo = m; else hi = m; }
  const u = unitOf(s);
  [s.x0, s.y0] = at(lo).map((v, i) => tidy(v, u[i], [p, q][i]));
}
const unitOf = (s) => of(s).box(s).map(([a, b]) => (NAMES[s.kind].x.times === DEG ? niceStep(((b - a) * DEG) / 200) / DEG : niceStep((b - a) / 200)));
/** A round value on the side of `to`, so rounding never pushes a start back out. */
const tidy = (v, u, to) => Number(((v > to ? Math.floor(v / u + 1e-9) : Math.ceil(v / u - 1e-9)) * u).toPrecision(9)) + 0;

function build(ctx) {
  const stage = createStage(ctx);
  const plane = createPlane(stage, { x: { name: 'x' }, y: { name: 'y' } });
  const rest = stage.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 10, 32), new THREE.MeshBasicMaterial({ color: M.white })));
  return {
    stage, plane, rest,
    run: createRun(stage),
    line: { past: stage.strand(320, () => 1, { width: 3, color: M.teal }), ahead: stage.strand(320, () => 0.36, { width: 2, color: M.teal }), dot: stage.bead(0.11, M.teal) },
    apart: stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: M.white, width: 1.4, opacity: 0.7 }), true),
    tags: {
      true: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      linear: stage.tag('', { color: CSS.teal, rank: 7, answer: true }),
      rest: stage.tag('', { cls: 'part', rank: 4 }),
    },
    hint: stage.tag('Drag the start', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}

export default defineScene({
  id: 'linearize', exam: 'u4', title: 'Linearization', hint: 'Drag the start away from balance. The two paths part sooner.', gapLimit: 1e-6, scenarios,
  scene: {
    views: PLANE_VIEWS,
    hand: {
      parts: (h) => h.plane.parts(h),
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, p) {
        const box = of(s).box(s);
        const u = unitOf(s);
        const pin = (v, i) => { const lo = s.kind === 'prey' ? 0.1 : box[i][0]; return Number((round(min(max(v, lo), box[i][1]) / u[i]) * u[i]).toPrecision(9)) + 0; };
        Object.assign(s, { x0: pin(h.plane.win.inv('x', p.x), 0), y0: pin(h.plane.win.inv('y', p.y), 1), t: 0 });
        rein(s);
      },
      up: runOn,
    },
  },
  sliders: [
    ['L', 'Length L (m)', [0.25, 3, 0.05]],
    ['c', 'Air drag c', [0, 0.6, 0.01], CSS.red],
    ['a', 'Prey growth a (1/yr)', [0.4, 1.6, 0.05]],
    ['m', 'Predator loss c (1/yr)', [0.4, 1.4, 0.05]],
    ['k', 'Cubic term a', [-1, 1, 0.1]],
  ],
  get: (s, key) => ({ L: s.L, c: s.c, a: s.p?.a, m: s.p?.c, k: s.p?.a })[key],
  set(s, key, v) {
    if (key === 'L' || key === 'c') s[key] = v;
    else s.p[{ a: 'a', m: 'c', k: 'a' }[key]] = v;
    rein(s);
  },
  hidden: (s, key) => !{ pendulum: ['L', 'c'], top: ['L'], prey: ['a', 'm'], centre: ['k'] }[s.kind].includes(key),
  note: 'Yellow is the true motion. Teal is the linear model. The blue lines are the true flow.',
  ...time,
  compute(s) {
    const [x, y] = truth(s)(s.t);
    const [linearX, linearY] = linear(s, s.t);
    const [p, q] = of(s).rest(s);
    const A = of(s).J(s);
    const w = portrait2(A).im ?? 0;
    return { t: s.t, x, y, linearX, linearY, error: hypot(x - linearX, y - linearY), radius: hypot(x - p, y - q), restX: p, restY: q, turn: abs(w), A, type: portrait2(A).type };
  },
  verify(s, c) {
    const k = of(s);
    const f = k.f(s);
    const A = k.J(s);
    let gap = max(...jacobian2(f, k.rest(s), 1e-7).map((v, i) => abs(v - A[i]) / max(1, abs(A[i]))));
    // The linear model again, by steps.
    const lin = integrate((_, [u, v]) => [A[0] * u + A[1] * v, A[2] * u + A[3] * v], 0, [s.x0 - c.restX, s.y0 - c.restY], s.t, 8192).end;
    gap = max(gap, hypot(lin[0] + c.restX - c.linearX, lin[1] + c.restY - c.linearY) / max(1, hypot(c.linearX, c.linearY)));
    // What the motion keeps, less what it has lost on the way.
    const at = truth(s);
    const E = k.E(s);
    const lost = s.t ? simpson((t) => k.loss(s)(at(t)), 0, s.t, 1e-9) : 0;
    gap = max(gap, abs(E([c.x, c.y]) - E([s.x0, s.y0]) - lost) / max(1, abs(E([s.x0, s.y0]))));
    // The exact answer, where there is one, and a separate integration where there is not.
    let want = integrate((_, z) => f(z), 0, [s.x0, s.y0], s.t, 9001).end;
    if (s.kind === 'pendulum' && !s.c && !s.y0) { const r = swingFromRest(alpha(s), s.x0, s.t); want = [r.x, r.v]; }
    if (s.kind === 'centre' && !s.y0) { const r = nonlinearCentre(s.p.a, s.x0, 0, s.t); want = [r.x, r.y]; }
    return max(gap, hypot(want[0] - c.x, want[1] - c.y));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, plane, tags } = h;
    const { win } = plane;
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      s.long = max(s.long, 1.2 * s.t);
      win.label(NAMES[s.kind]);
      time.pace(s);
    }
    const [bx, by] = of(s).box(s);
    win.fit({ x: bx, y: by, z: [0, s.long] });
    const seen = win.face(ctx);
    h.facing = seen.front;
    plane.portrait([s.kind, s.L, s.c, ...Object.values(s.p || {}), ...bx, ...by].join(), of(s).f(s), spread(bx, by, 5), seen);
    const at = truth(s);
    const lin = (t) => linear(s, t);
    const until = (g) => { for (let i = 1; i <= 400; i++) if (!plane.inside(g((i / 400) * s.long), 0.01)) return ((i - 1) / 400) * s.long; return s.long; };
    const [end, linEnd] = [until(at), until(lin)];
    const place = (t) => plane.place(at(t), t);
    const other = (t) => plane.place(lin(t), t);
    const now = h.run.draw(0, min(ctx.t, end), end, place);
    const then = min(ctx.t, linEnd);
    h.run.dot.visible = ctx.t <= end + 1e-9;
    h.line.past.draw((_, k) => other(k * then));
    h.line.ahead.draw((_, k) => other(then + k * (linEnd - then)));
    h.line.dot.position.set(...other(then));
    h.line.dot.visible = ctx.t <= linEnd + 1e-9;
    const both = h.run.dot.visible && h.line.dot.visible;
    h.apart.visible = both;
    updateFatLine(h.apart, [...place(now), ...other(then)]);
    plane.drift.forEach((o) => { o.visible = false; });
    plane.start.position.set(...place(0));
    const [p, q] = of(s).rest(s);
    h.rest.position.set(win.X(p), win.Y(q), plane.wall + 0.02);
    h.rest.visible = !seen.above;
    stage.say(tags.rest, { pendulum: 'at rest', top: 'straight up', prey: 'balance', centre: 'at rest' }[s.kind]);
    tags.rest.position.set(win.X(p), win.Y(q) - 0.34, plane.wall);
    stage.show(tags.rest, !seen.above);

    const show = (v) => ({ pendulum: `${round(v * DEG) + 0}°`, top: `${round(v * DEG) + 0}°`, prey: `${v.toFixed(1)}k`, centre: v.toFixed(3) })[s.kind].replace('-', '−');
    stage.say(tags.true, `true ${show(c.x)}`);
    stage.say(tags.linear, `linear ${show(c.linearX)}`);
    // Each reading sits on the far side of its dot from the other one.
    const [a, b] = [h.run.dot.position, h.line.dot.position];
    const [flip, axis] = seen.turned ? [a.x >= b.x ? 1 : -1, 'x'] : [a.y >= b.y ? 1 : -1, 'y'];
    tags.true.position.copy(a);
    tags.true.position[axis] += 0.38 * flip;
    tags.linear.position.copy(b);
    tags.linear.position[axis] -= 0.38 * flip;
    stage.show(tags.true, h.run.dot.visible);
    stage.show(tags.linear, h.line.dot.visible);
    h.hint.position.copy(plane.start.position);
    if (seen.turned) h.hint.position.x += 0.5;
    else h.hint.position.y += of(s).f(s)([s.x0, s.y0])[1] > 0 ? -0.5 : 0.55;
    stage.show(h.hint, h.offered && !ctx.blind);
    return [{ object: plane.start, r: 0.14 }];
  },
  law(s) {
    return {
      pendulum: [s.c ? String.raw`\theta''=-\frac gL\sin\theta-\textcolor{#fc6255}{c}\,\theta'|\theta'|` : String.raw`\theta''=-\frac gL\sin\theta`, String.raw`\textcolor{#5cd0b3}{\theta''=-\frac gL\,\theta}`],
      top: [String.raw`\varphi''=\frac gL\sin\varphi`, String.raw`\textcolor{#5cd0b3}{\varphi''=\frac gL\,\varphi}`],
      prey: [String.raw`x'=ax-bxy,\quad y'=-cy+dxy`, String.raw`\textcolor{#5cd0b3}{u'=-\frac{bc}{d}v,\quad v'=\frac{ad}{b}u}`],
      centre: [String.raw`r'=a\,r^3,\quad\theta'=1`, String.raw`\textcolor{#5cd0b3}{r'=0,\quad\theta'=1}`],
    }[s.kind];
  },
  liveRows(s, c) {
    const deg = NAMES[s.kind].x.times === DEG;
    const f = (v) => (deg ? `${signed(Number((v * DEG).toPrecision(3)))}°` : signed(Number(v.toPrecision(3))));
    const [nx, ny] = { pendulum: ['angle', ''], top: ['from the top', ''], prey: ['prey (thousands)', 'predators (hundreds)'], centre: ['x', 'y'] }[s.kind];
    const row = (name, a, b) => term(`${name}, true`, f(a), CSS.yellow) + term(`${name}, linear`, f(b), CSS.teal);
    const linearTime = c.turn > 1e-9 ? term('linear period', `${signed(Number(((2 * PI) / c.turn).toPrecision(3)))} ${s.kind === 'prey' ? 'yr' : 's'}`, CSS.teal) : '';
    return row(nx, c.x, c.linearX) + (ny ? row(ny, c.y, c.linearY) : '') + total('linear portrait', c.type) + linearTime;
  },
  coach(s) {
    if (s.kind === 'pendulum' && s.c) return { title: 'The linear model cannot see the drag', body: 'Drag grows with the square of the speed, so its slope at rest is zero and the Jacobian leaves it out. The linear model is a centre and swings for ever. The true pendulum winds in to rest.' };
    if (s.kind === 'pendulum') return { title: 'Close when small, late when wide', body: 'sin θ is less than θ, so a wide swing is pulled back more weakly than the linear model says. The true pendulum falls behind a little on every swing. Start nearer to rest and the two stay together longer.' };
    if (s.kind === 'top') return { title: 'A saddle decides at once', body: 'Straight up is a saddle. The linear model is right about the first moments and about falling. It then grows without end, while the true pendulum swings through the bottom and up the other side.' };
    if (s.kind === 'prey') return { title: 'An ellipse for an egg', body: 'Near the balance point the numbers circle with period 2π/√(ac). Far out, the true loop is lopsided and takes longer. The linear ellipse can even ask for fewer than no prey.' };
    return { title: 'The same centre can hide a pull or a push', body: 'The Jacobian is the same for every value of a. The cubic term decides whether the true path winds in or out. A centre settles nothing about the full system.' };
  },
});

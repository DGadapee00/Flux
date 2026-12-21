/** Shows that an equation is a field of slopes and a solution is the path a start takes through it.
 * Each closed form (one per equation) is checked by RK4 in verify(); Euler's polygon on a linear
 * equation is checked by its power formula. */
import { affineResponse, finiteGrowth, integrate } from '@flux/subjects/math/ode.js';
import { bernoulliSquare, homogeneousRatio } from '@flux/subjects/math/ode-methods.js';
import { simpson } from '@flux/subjects/math/quadrature.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, fatSegments, grip, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createWindow } from '../scene/window.js';
import { createVessel } from '../scene/vessel.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';
import { fig } from '../ui/format.js';

const { abs, exp, log, max, min, sqrt } = Math;
/** Water leaves a round hole as a jet about 0.65 of the hole's area (Torricelli's law with that coefficient). */
const JET = 0.65;
export const drainRate = (s) => JET * (s.d / s.D) ** 2 * sqrt(2 * G);
const volume = ({ mix }, t) => mix.V0 + (mix.qin - mix.qout) * t;

/** Each equation: its slope f, its solution from (t0, y0), and where that solution lives. */
export const MODELS = {
  drain: {
    f: (s) => (t, h) => -drainRate(s) * sqrt(max(0, h)),
    y: (s, t) => max(0, sqrt(s.y0) - (drainRate(s) / 2) * (t - s.t0)) ** 2,
  },
  mixing: {
    f: (s) => (t, m) => s.mix.qin * s.mix.ci - (s.mix.qout * m) / volume(s, t),
    y(s, t) {
      const { qin, qout, ci } = s.mix;
      return ci * volume(s, t) + (s.y0 - ci * volume(s, s.t0)) * (volume(s, s.t0) / volume(s, t)) ** (qout / (qin - qout));
    },
  },
  affine: { f: (s) => (t, y) => s.b * t - s.a * y, y: (s, t) => affineResponse(s.a, s.b, s.y0, t, s.t0) },
  linear: { f: (s) => (t, y) => s.a * y, y: (s, t) => s.y0 * exp(s.a * (t - s.t0)) },
  separable: { f: (s) => (t, y) => s.a * t * y, y: (s, t) => s.y0 * exp((s.a * (t * t - s.t0 * s.t0)) / 2) },
  polynomial: { f: (s) => (t) => s.a * t * t, y: (s, t) => s.y0 + (s.a * (t ** 3 - s.t0 ** 3)) / 3 },
  gaussian: { f: () => (t) => exp(-t * t), y: (s, t) => s.y0 + simpson((x) => exp(-x * x), s.t0, t) },
  variable: { f: () => (t, y) => exp(t - t * t) - 2 * t * y, y: (s, t) => exp(t - t * t) + (s.y0 * exp(s.t0 ** 2) - exp(s.t0)) * exp(-t * t) },
  'finite-growth': { f: (s) => (t, y) => (s.b * y) / (s.a + t) ** 2, y: (s, t) => finiteGrowth(s.a, s.b, s.y0, t, s.t0) },
  blowup: { f: () => (t, y) => y * y, y: (s, t) => s.y0 / (1 - s.y0 * (t - s.t0)), pole: (s) => (s.y0 ? s.t0 + 1 / s.y0 : Infinity) },
  ratio: { f: () => homogeneousRatio.f, y: (s, t) => homogeneousRatio.solve(s.t0, s.y0, t), from: (s) => s.t0 * exp(-((s.y0 / s.t0) ** 2) / 2) },
  'ratio-exp': { f: (s) => (x, y) => y / x + s.a * exp(-y / x), y: (s, x) => x * log(exp(s.y0 / s.t0) + s.a * log(x / s.t0)), from: (s) => s.t0 * exp(-exp(s.y0 / s.t0) / s.a) },
  bernoulli: { f: () => bernoulliSquare.f, y: (s, t) => bernoulliSquare.solve(s.t0, s.y0, t), pole: (s) => bernoulliSquare.pole(s.t0, s.y0), from: () => 0 },
  coast: {
    f: (s) => (t, v) => -(s.b * v + s.c * v * v) / s.m,
    y: (s, t) => { const g = s.c / s.b; return 1 / ((1 / s.y0 + g) * exp((s.b / s.m) * (t - s.t0)) - g); },
  },
};
export const slopeRhs = (s) => MODELS[s.model].f(s);
/** The solution through the start, or null where it does not exist. */
export function solution(s, t) {
  const m = MODELS[s.model];
  if (m.from && t <= m.from(s) * (1 + 1e-9)) return null;
  const pole = m.pole?.(s) ?? Infinity;
  if (pole > s.t0 ? t >= pole : t <= pole) return null;
  const y = m.y(s, t);
  return Number.isFinite(y) ? y : null;
}
/** Euler's polygon from the start, with step h, up to t. The last step is cut short to land on t. */
export function polygon(s, t = s.win[1], h = s.h) {
  const f = slopeRhs(s);
  const out = [[s.t0, s.y0]];
  let [x, y] = out[0];
  while (x < t - 1e-9 * abs(t) && out.length < 400) {
    const step = min(h, t - x);
    y += step * f(x, y);
    x += step;
    out.push([x, y]);
  }
  return out;
}

const plain = { a: 1, b: 1, t0: 0, y0: 1, h: 0.25, show: { steps: false } };
const S = (id, short, name, model, o) => ({ id, ...(short ? { short } : {}), name, model, ...plain, ...o });
const scenarios = [
  S('drain', 'Draining tank', 'A tank draining through a hole', 'drain', { d: 0.04, D: 1, y0: 1, t: 200, h: 60, win: [0, 600, 0, 1.2] }),
  S('mixing', 'Dosing tank', 'Salt in a tank that is filling', 'mixing', { mix: { V0: 60, qin: 4, qout: 2, ci: 0.2 }, y0: 0, t: 10, h: 5, win: [0, 30, 0, 24] }),
  S('lag', 'Slow reading', 'A thermometer in warming water', 'affine', { a: 0.5, b: 1, y0: 0, t: 6, h: 1, win: [0, 12, 0, 24] }),
  S('blowup', 'Blow-up', 'Finite-time blow-up: y′=y²', 'blowup', { y0: 1, t: 0.5, h: 0.1, win: [0, 1.5, 0, 6] }),
  S('decay', 'Euler steps', 'Euler steps on y′=−y', 'linear', { a: -1, y0: 1, t: 2, h: 0.5, win: [0, 4, -1, 1.5], show: { steps: true } }),
  S('ratio', 'Same ratio', 'Homogeneous: y′=(x²+y²)/(xy)', 'ratio', { t0: 1, y0: 1, t: 2, h: 0.5, win: [0, 4, 0, 6] }),
  S('unstable', '', 'Steps too long for a decay', 'linear', { a: -1, y0: 1, t: 6, h: 3, win: [0, 7, -3, 5], show: { steps: true } }),
  S('growth', '', 'Tangent steps under a growing curve', 'linear', { a: 1, y0: 1, t: 2, h: 0.5, win: [0, 2.5, 0, 9], show: { steps: true } }),
  S('affine', '', 'A sloping input: y′=t−2y', 'affine', { a: 2, y0: 1, t: 1, win: [0, 3, -1, 2] }),
  S('separate', '', 'Separable: y′=t y', 'separable', { t: 1, win: [0, 2, -3, 3] }),
  S('polynomial', '', 'Accumulation: y′=3t²', 'polynomial', { a: 3, y0: 0, t: 1, win: [0, 2, 0, 6] }),
  S('gaussian', '', 'Integral solution: y′=exp(−t²)', 'gaussian', { t: 1, win: [0, 2, 0, 3] }),
  S('variable', '', 'A coefficient that varies: y′+2ty=exp(t−t²)', 'variable', { y0: -1, t: 1, win: [0, 2, -2, 2] }),
  S('finite-growth', '', 'Growth that never ends and stays finite', 'finite-growth', { a: 2, b: 4, y0: 2, t: 2, h: 1, win: [0, 12, 0, 16] }),
  S('ratio-exp', '', 'Homogeneous: y′=y/x+a exp(−y/x)', 'ratio-exp', { a: 2, t0: 1, y0: 1, t: 2, win: [0, 4, 0, 8] }),
  S('bernoulli', '', 'Bernoulli: y′+y/x=xy²', 'bernoulli', { t0: 1, y0: 1, t: 1.5, win: [0, 2.5, 0, 5] }),
  S('coast', '', 'A boat coasting', 'coast', { m: 800, b: 40, c: 60, y0: 5, t: 10, h: 2, win: [0, 40, 0, 6] }),
];
const AXES = {
  drain: [['t', 's'], ['h', 'm']], mixing: [['t', 'min'], ['m', 'kg']], coast: [['t', 's'], ['v', 'm/s']],
  ratio: [['x', ''], ['y', '']], 'ratio-exp': [['x', ''], ['y', '']], bernoulli: [['x', ''], ['y', '']],
};
const axesOf = (s) => (s.scenarioId === 'lag' ? [['t', 'min'], ['y', '°C']] : AXES[s.model] || [['t', ''], ['y', '']]);

/** A window that holds what the scenario or the problem asks about. */
function windowFor(s) {
  const [a, b, c, d] = s.win;
  const y = solution(s, s.t) ?? s.y0;
  const wide = (v, edge, up) => { const u = niceStep(max(abs(v), 1e-9) / 4); return up ? (v > edge ? Math.ceil((1.1 * v) / u) * u : edge) : v < edge ? Math.floor((1.1 * v) / u) * u : edge; };
  return [wide(min(s.t, s.t0), a, false), wide(max(s.t, s.t0), b, true), wide(min(y, s.y0), c, false), wide(max(y, s.y0), d, true)];
}

const N = 480;
const memo = { key: '', path: null };
/** The solution sampled across the window, cut where it leaves. Kept until something but the time changes. */
function path(s) {
  const { t: _t, run: _r, show: _s, dirty: _d, ...rest } = s;
  const key = JSON.stringify(rest);
  if (key === memo.key) return memo.path;
  const [x0, x1, y0, y1] = s.win;
  const trace = (to) => {
    const pts = [[s.t0, s.y0]];
    for (let i = 1; i <= N; i++) {
      const t = s.t0 + ((to - s.t0) * i) / N;
      const y = solution(s, t);
      const [pt, py] = pts.at(-1);
      if (y === null) break;
      if (y > y1 || y < y0) {
        const edge = y > y1 ? y1 : y0;
        if (y !== py) pts.push([pt + ((t - pt) * (edge - py)) / (y - py), edge]);
        break;
      }
      pts.push([t, y]);
    }
    return pts;
  };
  memo.key = key;
  memo.path = { ahead: trace(x1), back: trace(x0) };
  return memo.path;
}
const time = clock({ end: (s) => max(path(s).ahead.at(-1)[0], s.t0 + 1e-6), watch: 8 });
/** The point of a sampled path a fraction f of the way from its start to `to`. */
function along(pts, t) {
  let lo = 0;
  let hi = pts.length - 1;
  const way = Math.sign(pts[hi][0] - pts[0][0]) || 1;
  if ((t - pts[hi][0]) * way >= 0) return pts[hi];
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if ((pts[mid][0] - t) * way <= 0) lo = mid; else hi = mid; }
  const f = (t - pts[lo][0]) / (pts[hi][0] - pts[lo][0] || 1);
  return [t, pts[lo][1] + f * (pts[hi][1] - pts[lo][1])];
}

const COLS = 17;
const ROWS = 13;
const FAN = 5;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, { x: { name: 't', n: 5, at: [-4.2, 5] }, y: { name: 'y', color: CSS.yellow, n: 6, at: [-3.5, 3.5] } });
  const faint = (n = 200) => stage.strand(n, () => 0.34, { width: 2.2 });
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  start.position.z = 0.05;
  return {
    stage, win, start,
    marks: stage.add(fatSegments(new Array(COLS * ROWS * 6).fill(0), { color: M.white, width: 1.7, opacity: 0.38 })),
    rays: stage.add(fatSegments(new Array(5 * 6).fill(0), { color: M.gold, width: 1.4, opacity: 0.55 })),
    target: stage.add(fatLine([0, 0, 0, 0, 0, 0], { color: M.blue, width: 2.4, opacity: 0.8 })),
    past: stage.strand(300, () => 1, { width: 4.4 }), ahead: faint(), back: faint(),
    fan: Array.from({ length: FAN }, () => faint(60)),
    steps: stage.add(fatSegments(new Array(120 * 6).fill(0), { color: M.teal, width: 2.6 }), true),
    knots: Array.from({ length: 41 }, () => stage.bead(0.075, M.teal)),
    dot: stage.bead(0.13),
    tank: createVessel(stage, { w: 1.25, h: 7, dots: 0 }),
    vat: createVessel(stage, { w: 1.25, h: 4.4, dots: 60 }),
    grip: grip(start, 0.8),
    now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
    euler: stage.tag('', { color: CSS.teal, rank: 7, answer: true }),
    line: stage.tag('', { cls: 'part', color: CSS.blue, rank: 5 }),
    note: stage.tag('', { cls: 'part', rank: 5, answer: true }),
    hint: stage.tag('Drag the start', { cls: 'hint', rank: 9 }),
    offered: true,
    key: '',
  };
}

const LAW = {
  drain: () => [String.raw`h'=-k\sqrt h`, String.raw`\sqrt h=\sqrt{h_0}-\tfrac k2t`],
  mixing: () => [String.raw`m'=q_\mathrm{in}c_\mathrm{in}-q_\mathrm{out}\,\dfrac{m}{V}`, String.raw`V=V_0+(q_\mathrm{in}-q_\mathrm{out})t`],
  affine: () => [String.raw`y'+ay=bt`, String.raw`y=\tfrac ba t-\tfrac b{a^2}+Ce^{-at}`],
  linear: () => [String.raw`y'=ay`, String.raw`y_{n+1}=y_n+h\,a\,y_n`],
  separable: () => [String.raw`y'=a\,t\,y`, String.raw`y=y_0e^{at^2/2}`],
  polynomial: () => [String.raw`y'=a\,t^2`, String.raw`y=y_0+\tfrac a3t^3`],
  gaussian: () => [String.raw`y'=e^{-t^2}`, String.raw`y=y_0+\int_0^te^{-u^2}du`],
  variable: () => [String.raw`y'+2ty=e^{t-t^2}`, String.raw`(e^{t^2}y)'=e^t`],
  'finite-growth': () => [String.raw`y'=\dfrac{b\,y}{(a+t)^2}`, String.raw`y\to y_0e^{b/a}`],
  blowup: () => [String.raw`y'=y^2`, String.raw`y=\dfrac{y_0}{1-y_0t}`],
  ratio: () => [String.raw`y'=\dfrac{x^2+y^2}{xy}`, String.raw`v=y/x,\quad xv'=1/v`],
  'ratio-exp': () => [String.raw`y'=\dfrac yx+a\,e^{-y/x}`, String.raw`v=y/x,\quad xv'=a\,e^{-v}`],
  bernoulli: () => [String.raw`y'+\dfrac yx=x\,y^2`, String.raw`w=1/y,\quad w'-\dfrac wx=-x`],
  coast: () => [String.raw`m\,v'=-bv-cv^2`, String.raw`w=1/v,\quad w'=\tfrac bm w+\tfrac cm`],
};
const COACH = {
  drain: { title: 'Slower and slower, then empty', body: 'The jet weakens as the water drops, so the level falls more and more gently. It still reaches zero in a finite time. Put the start on the floor and see why nobody can say when an empty tank emptied.' },
  mixing: { title: 'Use the water that is there now', body: 'Salt leaves at the outflow times the present strength, m/V. The tank is filling, so V changes, and the equation has a coefficient that varies with time.' },
  affine: { title: 'Parallel, and late', body: 'Once the start has died away, the reading climbs as fast as the water does. It stays behind by the same time, 1/a.' },
  linear: { title: 'Each step follows an old slope', body: 'Euler takes the slope at the left end and keeps it for the whole step. Halve the step and the error about halves. Make the step too long and a decay turns into a swing that grows.' },
  separable: { title: 'The sign belongs to the start', body: 'Start below zero and the curve stays below zero. It cannot cross y = 0, because that line is a solution too.' },
  polynomial: { title: 'Every curve is the same curve', body: 'The slope depends on t alone, so moving the start up moves the whole curve up.' },
  gaussian: { title: 'An integral is an answer', body: 'No elementary formula has this slope. The area under it is still one definite number at every t.' },
  variable: { title: 'Linear, with a coefficient that varies', body: 'The factor e^(t²) turns the left side into one derivative.' },
  'finite-growth': { title: 'Always rising, never past a limit', body: 'The rate of growth fades fast enough that all of it adds up to a finite amount.' },
  blowup: { title: 'A smooth rule can still run out', body: 'The taller it is, the faster it grows. The curve reaches the top of every window before t = 1/y₀, so the solution ends there.' },
  ratio: { title: 'One slope along each ray', body: 'The slope depends on y/x alone. Follow a gold ray out from the corner: every mark on it is parallel. That is why v = y/x works.' },
  bernoulli: { title: 'Turn it over and it is linear', body: 'With w = 1/y the equation is linear. Where w reaches zero, y runs off to infinity and the solution ends.' },
  coast: { title: 'Two kinds of drag', body: 'Fast, the squared term does most of the slowing. Slow, the linear term does. With w = 1/v the equation is linear.' },
};

export default defineScene({
  id: 'slope-field', exam: 'u1', title: 'Slope field', hint: 'Drag the start. The solution follows the slopes.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { field: { label: 'Field', flat: true, dir: [0, 0, 1], at: [-0.55, -0.15, 0], w: 6.3, h: 4.7 } },
    hand: {
      parts: (h) => [{ grip: h.grip, axis: 'xy' }],
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, p) {
        const [x0, x1, y0, y1] = s.win;
        const snap = (v, span) => { const u = niceStep(span / 200); return Number((Math.round(v / u) * u).toPrecision(6)); };
        const fixed = s.model === 'mixing';
        const positive = ['ratio', 'ratio-exp', 'bernoulli', 'coast'].includes(s.model);
        const left = x0 + (positive && s.model !== 'coast' ? 0.12 * (x1 - x0) : 0);
        if (!fixed) s.t0 = snap(min(max(h.win.inv('x', p.x), left), x0 + 0.8 * (x1 - x0)), x1 - x0);
        const low = positive ? 0.03 * (y1 - y0) : y0;
        const y = snap(min(max(h.win.inv('y', p.y), low), y1), y1 - y0);
        s.y0 = abs(y) < 0.015 * (y1 - y0) && !positive ? 0 : y;
        s.t = s.t0;
      },
      up: runOn,
    },
  },
  sliders: [
    ['d', 'Hole across (mm)', [20, 80, 1], CSS.blue],
    ['qin', 'Brine in (L/min)', [1, 10, 0.5], CSS.blue],
    ['qout', 'Out (L/min)', [0.5, 10, 0.5]],
    ['a', 'Coefficient a', (s) => (s.model === 'linear' ? [-2, 2, 0.1] : [0.25, 3, 0.05]), CSS.blue],
    ['h', 'Step h', (s) => { const u = niceStep((s.win[1] - s.win[0]) / 100); return [u, 60 * u, u]; }, CSS.teal],
  ],
  switches: [['steps', 'Euler steps']],
  get: (s, key) => (key === 'd' ? Number((s.d * 1000).toPrecision(6)) : key === 'qin' || key === 'qout' ? s.mix?.[key] ?? 1 : s[key]),
  set(s, key, v) {
    if (key === 'd') s.d = v / 1000;
    else if (key === 'qin' || key === 'qout') s.mix[key] = v === s.mix[key === 'qin' ? 'qout' : 'qin'] ? v + 0.01 : v;
    else s[key] = v;
  },
  hidden: (s, key) => (key === 'h' ? s.show.steps === false : key === 'd' ? s.model !== 'drain' : key === 'a' ? !['affine', 'linear', 'separable', 'polynomial', 'finite-growth', 'ratio-exp'].includes(s.model) : s.model !== 'mixing'),
  note: 'Each mark shows the slope the equation asks for at that point.',
  ...time,
  compute(s) {
    const y = solution(s, s.t) ?? NaN;
    const f = slopeRhs(s);
    const out = { t: s.t, y, slope: f(s.t0, s.y0), rate: f(s.t, y), h: s.h };
    const at = (h) => polygon(s, s.t, h).at(-1)[1];
    out.euler = at(s.h);
    out.error = abs(out.euler - y);
    out.fineError = abs(at(s.h / 2) - y);
    if (s.model === 'linear') out.multiplier = 1 + s.a * s.h;
    if (s.model === 'drain') Object.assign(out, { k: drainRate(s), empty: s.t0 + (2 * sqrt(s.y0)) / drainRate(s) });
    // Found empty at t₀, it held at most this much at the left edge: the case where it has only now run dry.
    if (s.model === 'drain' && s.y0 === 0) out.most = ((drainRate(s) / 2) * (s.t0 - s.win[0])) ** 2;
    if (s.model === 'mixing') Object.assign(out, { V: volume(s, s.t), strength: y / volume(s, s.t) });
    if (s.model === 'affine') Object.assign(out, { target: (s.b * s.t) / s.a, late: 1 / s.a });
    if (s.model === 'blowup' || s.model === 'bernoulli') out.pole = MODELS[s.model].pole(s);
    if (s.model.startsWith('ratio')) Object.assign(out, { v0: s.y0 / s.t0, v: y / s.t });
    if (s.model === 'finite-growth') out.limit = s.y0 * exp(s.b / (s.a + s.t0));
    if (!Number.isFinite(out.pole ?? 0)) delete out.pole;
    return out;
  },
  verify(s, c) {
    const size = max(abs(s.y0), abs(c.y), 1e-9);
    let gap = abs(integrate(slopeRhs(s), s.t0, s.y0, s.t, 8192).end - c.y) / size;
    if (s.model === 'linear') {
      const n = Math.floor((s.t - s.t0) / s.h + 1e-9);
      const rest = s.t - s.t0 - n * s.h;
      gap = max(gap, abs(s.y0 * (1 + s.a * s.h) ** n * (1 + s.a * rest) - c.euler) / max(size, abs(c.euler)));
    }
    // Run the fullest past forward: it has to be empty at the start.
    if (c.most) gap = max(gap, integrate((t, r) => -c.k / 2, s.win[0], sqrt(c.most), s.t0).end);
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win } = h;
    if (s.run.fresh) {
      s.win = windowFor(s);
      const [x, y] = axesOf(s);
      win.fit({ x: s.win.slice(0, 2), y: s.win.slice(2) });
      win.label({ x: { name: x[0], unit: x[1] }, y: { name: y[0], unit: y[1] } });
      h.offered = true;
      s.run.fresh = false;
      h.key = '';
      time.pace(s);
    }
    const seen = win.face(ctx);
    const { X, Y } = win;
    const [x0, x1, y0, y1] = s.win;
    const [L, R] = win.at.x;
    const inside = (p) => [X(p[0]), min(win.at.y[1], max(win.at.y[0], Y(p[1]))), 0.03];

    const key = [seen.moved, s.model, s.a, s.b, s.c, s.d, JSON.stringify(s.mix), s.win].join();
    if (key !== h.key || seen.moved) {
      h.key = key;
      const f = slopeRhs(s);
      const flat = [];
      const [ux, uy] = [(R - L) / (x1 - x0), 7 / (y1 - y0)];
      for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
        const [px, py] = [L + ((i + 0.5) / COLS) * (R - L), -3.5 + ((j + 0.5) / ROWS) * 7];
        const m = (f(win.inv('x', px), win.inv('y', py)) * uy) / ux;
        if (!Number.isFinite(m)) continue;
        const d = 0.17 / Math.hypot(1, m);
        flat.push(px - d, py - m * d, 0, px + d, py + m * d, 0);
      }
      setFatSegments(h.marks, flat);
      // Along a ray from the origin y/x is constant, so every mark on it is parallel.
      const rays = s.model.startsWith('ratio') ? [0.35, 0.8, 1.5, 2.8, 6].map((q) => q * ((y1 - y0) / (x1 - x0)) * 0.75) : [];
      setFatSegments(h.rays, rays.flatMap((q) => { const xe = min(x1, y1 / q); return [X(0), Y(0), 0, X(xe), Y(q * xe), 0]; }));
      h.target.visible = s.model === 'affine';
      if (h.target.visible) { const q = s.b / s.a; const xe = min(x1, y1 / q); updateFatLine(h.target, [X(max(x0, y0 / q)), Y(max(q * x0, y0)), 0, X(xe), Y(q * xe), 0]); }
    }

    const { ahead, back } = path(s);
    const t = ctx.t;
    const now = t >= s.t0 ? along(ahead, t) : along(back, t);
    const span = (a, b, pts) => (i, f) => inside(along(pts, a + f * (b - a)));
    h.past.draw(span(s.t0, now[0], t >= s.t0 ? ahead : back));
    h.ahead.draw(span(max(now[0], s.t0), ahead.at(-1)[0], ahead));
    const empty = s.model === 'drain' && s.y0 === 0;
    h.back.line.visible = !empty;
    h.back.draw(span(min(now[0], s.t0), back.at(-1)[0], back));
    h.fan.forEach((o, i) => {
      o.line.visible = empty;
      if (!empty) return;
      const when = s.t0 - ((i + (s.t0 > 0 ? 0 : 0.2)) / FAN) * (s.t0 - x0);
      const top = when - (2 * sqrt(y1)) / c.k;
      o.draw((j, f) => { const T = when + f * (max(x0, top) - when); return inside([T, ((c.k / 2) * (when - T)) ** 2]); });
    });
    h.start.position.set(X(s.t0), Y(s.y0), 0.05);
    h.dot.position.set(...inside(now));

    const poly = s.show.steps !== false ? polygon(s) : [];
    const clip = poly.filter(([, y]) => y >= y0 && y <= y1);
    h.steps.visible = poly.length > 1;
    if (h.steps.visible) setFatSegments(h.steps, poly.slice(1, 121).flatMap((p, i) => (poly[i][1] > y1 || poly[i][1] < y0 ? [] : [...inside(poly[i]), ...inside(p)])));
    h.knots.forEach((o, i) => {
      const p = clip[i];
      o.visible = !!p && clip.length <= h.knots.length;
      if (o.visible) o.position.set(...inside(p));
    });

    const [, yu] = axesOf(s)[1];
    const say = (v) => `${signed(v)}${yu ? ` ${yu}` : ''}`;
    const live = now[1] < y1 && now[1] >= y0;
    stage.say(h.now, say(live ? now[1] : s.y0));
    const falls = slopeRhs(s)(now[0], now[1]) < 0;
    const nearRight = X(now[0]) > R - 1.5;
    h.now.position.set(X(now[0]) + (nearRight ? -0.6 : 0.75), min(3.3, Y(now[1]) + (falls || nearRight ? 0.4 : -0.38)), 0);
    stage.show(h.now, live && !empty && now[0] > s.t0 + 0.02 * (x1 - x0));
    const e = poly.length ? along(poly, t) : null;
    stage.say(h.euler, e ? `Euler ${say(e[1])}` : '');
    if (e) h.euler.position.set(X(e[0]) + (nearRight ? -0.8 : 0.9), max(-3.2, min(3.2, Y(e[1]) + (e[1] < now[1] ? -0.42 : 0.42))), 0);
    stage.show(h.euler, !!e && t > s.t0 + 0.02 * (x1 - x0) && e[1] < y1 && e[1] > y0);
    const affine = s.model === 'affine';
    stage.say(h.line, s.scenarioId === 'lag' ? 'the water' : 'y = (b/a) t');
    if (affine) { const q = s.b / s.a; const xl = min(0.62 * x1, (0.9 * y1) / q); h.line.position.set(X(xl) - 0.75, Y(q * xl) + 0.3, 0); }
    stage.show(h.line, affine);
    stage.say(h.note, empty ? 'It could have emptied at any of these times' : s.model === 'drain' ? 'empty' : '');
    h.note.position.set(...(empty ? [0.4, 3.75, 0] : [X(min(c.empty ?? 0, x1)), Y(0) + 0.35, 0]));
    stage.show(h.note, empty || (s.model === 'drain' && c.empty < x1));
    h.hint.position.set(max(L + 1.1, X(s.t0) + 1), Y(s.y0) + (Y(s.y0) > 2.6 ? -0.7 : 0.62), 0);
    stage.show(h.hint, h.offered && !ctx.blind);

    // The tank's water stands at the height of the dot on the curve, so the picture is the axis.
    const y = live ? now[1] : s.y0;
    h.tank.g.visible = s.model === 'drain';
    if (h.tank.g.visible) {
      h.tank.g.position.set(-6.05, Y(0), 0);
      h.tank.draw({ level: (Y(y) - Y(0)) / 7, out: 0.8 * sqrt(max(0, y) / y1) });
    }
    h.vat.g.visible = s.model === 'mixing';
    if (h.vat.g.visible) {
      const most = max(volume(s, x0), volume(s, x1));
      h.vat.g.position.set(-6.05, -2.2, 0);
      h.vat.draw({ level: (0.94 * volume(s, now[0])) / most, salt: y / y1, out: 0.5, stir: now[0] / 2 });
    }
    return [{ object: h.start, r: 0.14 }];
  },
  law: (s) => LAW[s.model](s),
  liveRows(s, c) {
    const [[tn, tu], [yn, yu]] = axesOf(s);
    const u = (v, x) => `${signed(v)}${x ? ` ${x}` : ''}`;
    const rate = `${yu || (tu && '1')}${tu ? `/${tu}` : ''}`;
    const small = s.model === 'drain'; // a level falls by millimetres a second
    const rows = term(tn, u(c.t, tu)) + term('slope there', u(c.rate * (small ? 1000 : 1), small ? 'mm/s' : rate));
    const extra = {
      drain: () => (c.most === undefined ? term('empty at', u(c.empty, 's')) : term('at most this deep at 0 s', u(c.most, 'm'))),
      mixing: () => term('water V', u(c.V, 'L'), CSS.blue) + term('strength m/V', u(c.strength, 'kg/L')),
      affine: () => term('b t / a', u(c.target, yu), CSS.blue) + term('late by 1/a', u(c.late, tu)),
      linear: () => (s.show.steps === false ? '' : term('each step multiplies by', u(c.multiplier))),
      'finite-growth': () => term('limit', u(c.limit)),
      ratio: () => term('v = y/x', u(c.v)), 'ratio-exp': () => term('v = y/x', u(c.v)),
      coast: () => term('drag force', u(-c.rate * s.m, 'N')),
    }[s.model]?.() ?? (c.pole === undefined ? '' : term('ends at', u(c.pole)));
    return rows + extra + total(yn, Number.isFinite(c.y) ? u(c.y, yu) : '–') + (s.show.steps === false ? '' : term('Euler', u(c.euler, yu), CSS.teal) + term('error', u(c.error, yu)) + term('error at half the step', u(c.fineError, yu)));
  },
  coach: (s) => COACH[s.model] || COACH.ratio,
});

/** Shows how a clock keeps one swing: friction drains energy, the push at the bottom restores it, and
 * every start ends on one loop. Closed forms between pushes give the clock, Jacobi functions a free
 * wide swing, RK4 the driven one. verify() finds the pushes by stepping, and checks energy against work. */
import { kickedPendulum, steadyKick, swingFromRest } from '@flux/subjects/math/clockwork.js';
import { radialCycle } from '@flux/subjects/math/linear-system2.js';
import { cycleField, densePath } from '@flux/subjects/math/nonlinear2.js';
import { pendulumSeries } from '@flux/subjects/math/pendulum-series.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { simpson } from '@flux/subjects/math/quadrature.js';
import { G_STANDARD } from '@flux/subjects/convert.js';
import { CLOCK } from '../data/clock.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, grip, updateFatLine } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { createLandscape } from '../scene/landscape.js';
import { signed } from '../scene/phase.js';

const { PI, abs, ceil, cos, floor, hypot, max, min, round, sign, sin, sqrt } = Math;
const DEG = 180 / PI;
/** A tower clock's pendulum: 4 s for a full swing. Friction and push are chosen, and far above a real clock's. */
const tower = { kind: 'clock', L: CLOCK.effectiveLength, beta: 0.1, J: 1.25 / DEG, x0: 1 / DEG, y0: 0, t: 12, t0: 0, long: 48, box: [7 / DEG, 11 / DEG] };
const swing = { kind: 'swing', L: CLOCK.effectiveLength, beta: 0, x0: 1.2, y0: 0, t: 1, t0: 0, long: 16, box: [PI, 3.6] };
const loop = { kind: 'loop', mu: 1, x0: 0.3, y0: 0, t: 5, t0: 0, long: 12, box: [2.2, 2.2] };
const scenarios = [
  { id: 'clock', short: 'Start small', name: 'A tower clock started with a nudge', ...tower },
  { id: 'wide', short: 'Start wide', name: 'The same clock started too wide', ...tower, x0: 6 / DEG },
  { id: 'nopush', short: 'No push', name: 'The clock with its weight run down', ...tower, x0: 6 / DEG, J: 0 },
  { id: 'large', short: 'Swing wide', name: 'A free pendulum on a wide swing', ...swing },
  { id: 'chaos', short: 'Shaken', name: 'Two shaken pendulums that start 0.5° apart', kind: 'driven', L: G_STANDARD, beta: 0.25, drive: 1.15, w: 2 / 3, x0: 0.2, y0: 0, t: 20, t0: 0, long: 70, box: [PI, 3.4] },
  { id: 'small', name: 'A free pendulum on a small swing', ...swing, x0: 0.1, box: [0.3, 0.4] },
  { id: 'inside', name: 'A loop approached from inside', ...loop },
  { id: 'outside', name: 'A loop approached from outside', ...loop, x0: 1.7 },
  { id: 'no-cycle', name: 'No loop at all', ...loop, mu: -0.5, x0: 1, t: 3 },
];
const time = clock({ end: (s) => s.long, watch: 16 });
const APART = 0.5 / DEG;
const w0 = (s) => sqrt(G_STANDARD / s.L);
const driven = (s, x0) => densePath(([x, v, u]) => [v, -(w0(s) ** 2) * sin(x) - 2 * s.beta * v + s.drive * cos(s.w * u), 1], [x0, s.y0, 0], max(s.long, s.t), 24000);
let kept = { key: '' };
/** The path as a function of time, solved once for each setting. */
function path(s) {
  const key = [s.kind, s.L, s.beta, s.J, s.drive, s.w, s.mu, s.x0, s.y0, s.long, s.t > s.long && s.t].join();
  if (kept.key === key) return kept;
  kept = { key };
  if (s.kind === 'clock') kept.at = (t) => { const r = kickedPendulum(w0(s), s.beta, s.J, s.x0, s.y0, t); return [r.x, r.v, r.kicks]; };
  if (s.kind === 'loop') { const r0 = hypot(s.x0, s.y0); const a = Math.atan2(s.y0, s.x0); kept.at = (t) => { if (!r0) return [0, 0]; const r = radialCycle(s.mu, r0, a, t); return [r.x, r.y]; }; }
  if (s.kind === 'swing') {
    if (!s.beta && !s.y0) kept.at = (t) => { if (!s.x0) return [0, 0]; const r = swingFromRest(w0(s) ** 2, abs(s.x0), t); return [sign(s.x0) * r.x, sign(s.x0) * r.v]; };
    else kept.at = densePath(([x, v]) => [v, -(w0(s) ** 2) * sin(x) - 2 * s.beta * v], [s.x0, s.y0], max(s.long, s.t), 8000);
  }
  if (s.kind === 'driven') {
    kept.at = driven(s, s.x0);
    kept.twin = driven(s, s.x0 + APART);
    let [lo, hi] = [Infinity, -Infinity];
    kept.widest = 0;
    for (let i = 0; i <= 600; i++) {
      const [a, b] = [kept.at, kept.twin].map((g) => g((i / 600) * s.long)[0]);
      [lo, hi, kept.widest] = [min(lo, a, b), max(hi, a, b), max(kept.widest, abs(a - b))];
    }
    // Whole wells, so the picture starts and ends on a ridge.
    kept.span = [(2 * floor((lo - PI) / (2 * PI) + 1) - 1) * PI, (2 * ceil((hi + PI) / (2 * PI) - 1) + 1) * PI];
  }
  return kept;
}
/** Energy for each unit of mL². The loop has no pendulum, so its height is half the radius squared. */
const energy = (s, x, v) => (s.kind === 'loop' ? (x * x + v * v) / 2 : s.kind === 'clock' ? (v * v + w0(s) ** 2 * x * x) / 2 : (v * v) / 2 + w0(s) ** 2 * (1 - cos(x)));
/** The loop every start ends on, as [angle, speed] points, or null. */
function settled(s) {
  if (s.kind === 'loop') return s.mu > 0 ? Array.from({ length: 121 }, (_, i) => [sqrt(s.mu) * cos((i * PI) / 60), sqrt(s.mu) * sin((i * PI) / 60)]) : null;
  if (s.kind !== 'clock' || !s.J || !s.beta) return null;
  const { speed } = steadyKick(w0(s), s.beta, s.J);
  const half = PI / sqrt(w0(s) ** 2 - s.beta ** 2);
  const one = Array.from({ length: 60 }, (_, i) => { const r = kickedPendulum(w0(s), s.beta, 0, 0, speed, min((i / 59) * half, half * (1 - 1e-9))); return [r.x, r.v]; });
  return [...one, ...one.map(([x, v]) => [-x, -v]), one[0]];
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'angle', unit: '°', times: DEG, n: 5, at: [-3.6, 3.6] },
    y: { name: 'energy', n: 4, at: [-1.9, 1.9] },
    z: { name: 'speed', unit: '°/s', times: DEG, n: 5, at: [2.6, -2.6] },
  });
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const orange = { width: 2.6, color: M.red };
  return {
    stage, win, start,
    startGrip: grip(start, 0.6),
    land: createLandscape(stage, win),
    run: createRun(stage, { n: 1500, width: 2.8 }),
    twin: { past: stage.strand(1500, () => 1, orange), ahead: stage.strand(1500, () => 0.3, { ...orange, width: 1.6 }), dot: stage.bead(0.11, M.red) },
    loop: stage.add(fatLine(new Array(121 * 3).fill(0), { color: M.green, width: 3.4 }), true),
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      loop: stage.tag('', { color: CSS.green, rank: 7, answer: true }),
      twin: stage.tag('0.5° away', { color: CSS.red, cls: 'part', rank: 6, answer: true }),
    },
    hint: stage.tag('Drag the start', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}

const n3 = (v) => signed(Number(v.toPrecision(3)));
export default defineScene({
  id: 'clock-pendulum', exam: 'u4', app: true, title: 'Pendulum clock', hint: 'Drag the start up or down the bowl. Watch where it ends.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.52, 0.62, 0.86], at: [0, -0.2, 0], w: 6.4, h: 4.4 },
      plane: { label: 'Phase portrait', flat: true, dir: [0, 1, 0.0001], at: [-0.2, 0, 0.1], w: 4.5, h: 3.5 },
      energy: { label: 'Energy', flat: true, dir: [0, 0, 1], at: [-0.2, -0.25, 0], w: 4.5, h: 2.9 },
    },
    hand: {
      parts: (h) => [{ grip: h.startGrip, axis: 'xz' }],
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, p) {
        const [bx, by] = s.box;
        const deg = s.kind !== 'loop';
        const pin = (v, most, u) => Number((round(min(max(v, -most), most) / u) * u).toPrecision(9)) + 0;
        const u = !deg ? 0.05 : (bx > 1 ? 1 : 0.1) / DEG;
        let [x, y] = [pin(h.win.inv('x', p.x), 0.94 * bx, u), pin(h.win.inv('z', p.z), 0.94 * by, u)];
        // Stay under the rim, so the whole swing is in the picture.
        const rim = 0.94 * rimOf(s);
        while (energy(s, x, y) > rim) [x, y] = [abs(x) < u ? 0 : x - sign(x) * u, abs(y) < u ? 0 : y - sign(y) * u];
        Object.assign(s, { x0: Number(x.toPrecision(9)) + 0, y0: Number(y.toPrecision(9)) + 0, t: 0 });
      },
      up: runOn,
    },
  },
  sliders: [
    ['L', 'Length L (m)', [1, 6, 0.1]],
    ['beta', 'Friction β (1/s)', (s) => (s.kind === 'clock' ? [0.02, 0.25, 0.01] : [0, 0.3, 0.01]), CSS.red],
    ['J', 'Push each beat (°/s)', [0, 2.5, 0.05], CSS.green],
    ['drive', 'Shaking strength', [0, 1.8, 0.05]],
    ['mu', 'Growth μ', [-1, 2, 0.25]],
  ],
  get: (s, key) => (key === 'J' ? Number((s.J * DEG).toPrecision(4)) : key === 'L' ? Number(s.L.toPrecision(3)) : s[key]),
  set(s, key, v) { s[key] = key === 'J' ? v / DEG : v; },
  hidden: (s, key) => !{ clock: ['L', 'beta', 'J'], swing: ['L', 'beta'], driven: ['beta', 'drive'], loop: ['mu'] }[s.kind].includes(key),
  note: 'Height is energy. The clock’s friction and push are far larger than a real clock’s, so the change shows in a minute.',
  ...time,
  compute(s) {
    const [x, y, kicks = 0] = path(s).at(s.t);
    const out = { t: s.t, theta: x, v: y, energy: energy(s, x, y), initial: energy(s, s.x0, s.y0) };
    if (s.kind === 'loop') return { ...out, x, y, r: hypot(x, y), cycle: s.mu > 0 ? sqrt(s.mu) : 0 };
    out.T0 = (2 * PI) / w0(s);
    if (s.kind === 'clock') return { ...out, kicks, settles: s.beta ? steadyKick(w0(s), s.beta, s.J).amplitude : 0 };
    if (s.kind === 'driven') { const [X, V] = path(s).twin(s.t); return { ...out, twin: X, twinV: V, apart: abs(X - x) }; }
    const top = Math.acos(max(-1, 1 - out.initial / w0(s) ** 2));
    const p = pendulumSeries(s.L, min(top, 3.1), 14);
    return { ...out, reach: top, period: p.period, ratio: p.fraction };
  },
  verify(s, c) {
    const a2 = w0(s) ** 2;
    if (s.kind === 'loop') { const end = integrate((_, z) => cycleField(s.mu, z), 0, [s.x0, s.y0], s.t, 8192).end; return hypot(end[0] - c.x, end[1] - c.y); }
    if (s.kind === 'clock') {
      // Step the free motion, find each pass through the bottom by halving, and push there.
      const go = (z, h) => integrate((_, [x, v]) => [v, -a2 * x - 2 * s.beta * v], 0, z, h, 3).end;
      let [t, z] = [0, [s.x0, s.y0]];
      while (t < s.t - 1e-12) {
        const d = min(0.02, s.t - t);
        const next = go(z, d);
        if (z[0] !== 0 && z[0] * next[0] < 0) {
          let [lo, hi] = [0, d];
          for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (go(z, m)[0] * z[0] > 0) lo = m; else hi = m; }
          const [, v] = go(z, hi);
          z = [0, v + sign(v) * s.J];
          t += hi;
        } else { z = next; t += d; }
      }
      return hypot(z[0] - c.theta, z[1] - c.v);
    }
    const f = (t, [x, v]) => [v, -a2 * sin(x) - 2 * s.beta * v + (s.drive ? s.drive * cos(s.w * t) : 0)];
    const end = integrate(f, 0, [s.x0, s.y0], s.t, 60000).end;
    let gap = hypot(end[0] - c.theta, end[1] - c.v);
    // Energy now, less energy then, is the work done on the way.
    const { at } = path(s);
    const pieces = max(1, ceil(s.t));
    let work = 0;
    for (let i = 0; i < pieces; i++) work += simpson((t) => { const [, v] = at(t); return v * ((s.drive ? s.drive * cos(s.w * t) : 0) - 2 * s.beta * v); }, (i * s.t) / pieces, ((i + 1) * s.t) / pieces, 1e-11);
    gap = max(gap, abs(c.energy - c.initial - work));
    if (s.kind === 'swing' && c.reach > 0) gap = max(gap, abs(c.period - (4 / w0(s)) * simpson((u) => 1 / sqrt(1 - (sin(c.reach / 2) * sin(u)) ** 2), 0, PI / 2, 1e-12)));
    return gap;
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags, run } = h;
    const { at, twin, span } = path(s);
    const isLoop = s.kind === 'loop';
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      s.long = max(s.long, 1.2 * s.t);
      const rim = energy(s, s.x0, s.y0) * 1.1;
      while (s.kind !== 'driven' && rimOf(s) < rim) s.box = s.box.map((b, i) => (s.kind === 'swing' && i === 0 ? min(PI, b * 1.1) : b * 1.1));
      win.label(isLoop ? { x: { name: 'x', unit: '', times: 1 }, z: { name: 'y', unit: '', times: 1 }, y: { name: 'height' } } : { x: { name: 'angle', unit: '°', times: DEG }, z: { name: 'speed', unit: '°/s', times: DEG }, y: { name: 'energy' } });
      time.pace(s);
    }
    const [bx, by] = s.box;
    const xs = span || [-bx, bx];
    const top = s.kind === 'driven' ? energy(s, PI, 0) + (by * by) / 2 : 1.6 * rimOf(s);
    win.fit({ x: xs, y: [0, top], z: [-by, by] });
    const seen = win.face(ctx);
    const rim = rimOf(s);
    const levels = s.kind === 'driven' || (s.kind === 'swing' && bx > 1) ? [0.25, 0.75, 1.25, 1.75, 2.5, 3.5].map((k) => k * w0(s) ** 2) : [0.04, 0.16, 0.36, 0.64, 1, 1.44].map((k) => k * rim);
    const shown = levels.filter((v) => v < top);
    h.land.draw([s.kind, s.L, ...xs, by].join(), (x, v) => energy(s, x, v), shown, seen.moved);
    const place = ([x, v]) => [win.X(x), win.Y(energy(s, x, v)) + 0.03, win.Z(v)];
    const now = run.draw(0, ctx.t, s.long, (t) => place(at(t)));
    const two = !!twin;
    for (const o of [h.twin.past.line, h.twin.ahead.line, h.twin.dot]) o.visible = two;
    if (two) {
      h.twin.past.draw((_, k) => place(twin(k * now)));
      h.twin.ahead.draw((_, k) => place(twin(now + k * (s.long - now))));
      h.twin.dot.position.set(...place(twin(now)));
      tags.twin.position.copy(h.twin.dot.position).add(new THREE.Vector3(0, 0.1, 0.4));
    }
    stage.show(tags.twin, two && ctx.t > 0.02 * s.long);
    h.start.position.set(...place([s.x0, s.y0]));

    const ring = settled(s);
    h.loop.visible = !!ring;
    if (ring) {
      updateFatLine(h.loop, ring.flatMap((q) => { const [X, Y, Z] = place(q); return [X, Y + 0.02, Z]; }));
      const far = isLoop ? c.cycle : c.settles;
      stage.say(tags.loop, isLoop ? `radius ${n3(far)}` : `settles at ${(far * DEG).toFixed(2)}°`);
      const [X, Y, Z] = place([-far, 0]);
      tags.loop.position.set(X - 0.5, Y + (seen.above ? 0 : 0.5), Z + (seen.above ? -1.9 : 0));
    }
    stage.show(tags.loop, !!ring);
    stage.say(tags.now, isLoop ? `r ${c.r.toFixed(2)}` : s.kind === 'clock' ? `${(c.theta * DEG).toFixed(1)}°`.replace('-', '−') : `${round(c.theta * DEG) + 0}°`.replace('-', '−'));
    tags.now.position.copy(run.dot.position).add(seen.above ? new THREE.Vector3(0, 0, -0.38) : new THREE.Vector3(0, 0.38, 0));
    stage.show(tags.now, true);
    h.hint.position.copy(h.start.position).add(seen.above ? new THREE.Vector3(0, 0, 0.5) : new THREE.Vector3(0, -0.5, 0));
    stage.show(h.hint, h.offered && !ctx.blind);
    return [{ object: h.start, r: 0.14 }];
  },
  law(s) {
    return {
      clock: [String.raw`\theta''+2\textcolor{#fc6255}{\beta}\theta'+\frac gL\theta=0`, String.raw`\text{at the bottom: }|\theta'|\to|\theta'|+\textcolor{#83c167}{J}`],
      swing: [String.raw`\theta''+2\textcolor{#fc6255}{\beta}\theta'+\frac gL\sin\theta=0`],
      driven: [String.raw`\theta''+2\textcolor{#fc6255}{\beta}\theta'+\sin\theta=F\cos\tfrac23t`],
      loop: [String.raw`r'=\mu r-r^3,\quad\theta'=1`],
    }[s.kind];
  },
  liveRows(s, c) {
    const d = (v, k = 3) => `${signed(Number((v * DEG).toPrecision(k)))}°`;
    if (s.kind === 'loop') return term('radius', n3(c.r), CSS.yellow) + term('loop', c.cycle ? n3(c.cycle) : 'none', CSS.green) + total('origin', s.mu > 0 ? 'pushes out' : 'pulls in');
    const rows = term('angle', d(c.theta), CSS.yellow) + term('speed', `${d(c.v)}/s`);
    if (s.kind === 'clock') return rows + term('pushes so far', c.kicks) + total('settles at', c.settles ? d(c.settles) : 'rest', CSS.green) + term('full swing', `${n3((2 * PI) / sqrt(w0(s) ** 2 - s.beta ** 2))} s`);
    if (s.kind === 'driven') return rows + term('the other one', d(c.twin), CSS.red) + total('apart', d(c.apart));
    return rows + total(s.beta ? 'period at this swing' : 'period', `${c.period.toFixed(3)} s`) + term('small-swing period', `${c.T0.toFixed(3)} s`) + term('ratio', c.ratio.toFixed(4));
  },
  coach(s, c) {
    if (s.kind === 'clock') return !s.J ? { title: 'Without the push, it runs down', body: 'Friction takes the same share of the speed on every beat. The path winds down the bowl to rest. The equilibrium attracts everything.' }
      : { title: abs(s.x0) > c.settles ? 'Too wide: friction wins' : 'Too small: the push wins', body: 'The push adds the same speed each beat. Friction takes a share, so it takes more from a wide swing. They balance on one loop only, and every start except dead rest ends there. That is why a clock keeps time.' };
    if (s.kind === 'driven' && path(s).widest < 20 / DEG) return { title: 'This pair stays together', body: 'With these settings the small gap between them does not grow. Whether it grows depends on the shaking, the friction and the start. Try 1.15 or 1.2.' };
    if (s.kind === 'driven') return { title: 'Same rule, different futures', body: 'Both obey the same equation and start half a degree apart. For a while they move as one. Then the gap has grown so large that one start tells you nothing about the other. The time in the drive is a third state, and that makes room for this.' };
    if (s.kind === 'swing') return { title: 'A wide swing takes longer', body: 'High on the bowl the pull is weaker than a spring’s would be, so the pendulum lingers there. With no friction each start keeps its own loop. There is no loop that others are drawn to.' };
    return s.mu > 0 ? { title: 'One loop, reached from both sides', body: 'Inside it, r′ is positive. Outside, r′ is negative. The rest point in the middle pushes everything out.' } : { title: 'No loop', body: 'With μ at or below zero, r′ is negative for every r > 0. Everything comes to rest.' };
  },
});
/** The lowest edge of the bowl that is drawn. A swing that stays under it stays in the picture. */
function rimOf(s) { const [bx, by] = s.box; return min(energy(s, bx, 0), energy(s, 0, by)); }
export { CLOCK };

/** Shows a repeating wave as a row of sinusoids, one per frequency, and what a mount does to each.
 * Orthogonality gives the coefficients and the complex gain the steady motion. verify() finds the
 * coefficients by quadrature and steps the motion by RK4 round a whole period. */
import { coefficientIntegral, fourierSum, periodicResponse, periodicWave, waveCoefficients } from '@flux/subjects/math/causal-response.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { defineScene, term, total } from '../scene/lab.js';
import { CSS, M, THREE, createStage, fatLine, fatSegments, grip, updateFatLine } from '../scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { clock } from '../scene/clock.js';
import { createRun, createWindow } from '../scene/window.js';
import { createStrip } from '../scene/strip.js';
import { advance, niceStep } from '../scene/run.js';
import { signed, steady } from '../scene/phase.js';

const { PI, abs, ceil, cos, hypot, max, min, round, sin } = Math;
export const MOST = 19;
/** A coil of 0.12 H across ±24 V: the current climbs by V/L for half a period, so it peaks at 2 A. */
const drive = { kind: 'square', A: 24, L: 0.01, N: 9, forced: false, m: 64, c: 320, k: 40000, t: 0.004, t0: -0.005, unit: 'V', time: 'ms', of: 'voltage' };
const pure = { ...drive, A: 1, L: PI, t: 1, t0: -PI / 2, unit: '', time: '', of: 'wave' };
const scenarios = [
  { id: 'square', short: 'Motor drive', name: 'A drive that switches a voltage back and forth', ...drive },
  { id: 'triangle', short: 'Coil current', name: 'The current that voltage drives through a coil', ...drive, kind: 'triangle', A: 2, unit: 'A', of: 'current' },
  { id: 'periodic', short: 'Shaken mount', name: 'A machine on a mount, pushed back and forth', ...drive, A: 80, L: 0.375, t: 0.4, t0: -0.1875, forced: true, unit: 'mm', time: 's', of: 'motion' },
  { id: 'saw', short: 'Sawtooth', name: 'A ramp that repeats', ...pure, kind: 'saw', N: 6 },
  { id: 'plain', name: 'A square wave of height 1', ...pure },
];
const start = (s) => -s.L / 2;
const end = (s) => 3.5 * s.L;
const time = clock({ end, watch: 12 });
const size = (s, n) => { const { a, b } = waveCoefficients(s.kind, s.A, n); return a || b; };
const mean = (s) => (s.kind === 'triangle' ? s.A / 2 : 0);
/** One harmonic of what is on screen, as [cos part, sin part]: of the wave itself, or of the motion. */
function harmonic(s, n) {
  const { a, b } = waveCoefficients(s.kind, s.A, n);
  if (!s.forced) return [a, b];
  const w = (n * PI) / s.L;
  const d = s.k - s.m * w * w;
  const D = d * d + (s.c * w) ** 2;
  return [(a * d - b * s.c * w) / D, (a * s.c * w + b * d) / D];
}
const sum = (s, t) => (s.forced ? periodicResponse(s.kind, s.A, s.L, s.N, s.m, s.c, s.k, t).x : fourierSum(s.kind, s.A, s.L, s.N, t));
/** The top of the sum: the best of a coarse look, then closed in on. */
function top(s) {
  let best = 0;
  const at = (i) => (i / 400) * 2 * s.L;
  for (let i = 1; i < 400; i++) if (sum(s, at(i)) > sum(s, at(best))) best = i;
  let [lo, hi] = [at(best - 1), at(best + 1)];
  for (let i = 0; i < 40; i++) { const [p, q] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]; if (sum(s, p) < sum(s, q)) lo = p; else hi = q; }
  return [(lo + hi) / 2, sum(s, (lo + hi) / 2)];
}
/** What the numbers on screen are multiplied by: a motion is worked out in metres and shown in mm. */
const times = (s) => (s.forced ? 1000 : 1);
const FRONT = 3.9;
/** Frequency as the axis shows it: cycles a second for the drive, rad/s where ω₀ matters. */
const scale = (s) => (s.unit && !s.forced ? 1 / (2 * s.L) : PI / s.L);
const PTS = 220;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'time', unit: 'ms', n: 8, at: [-5.6, 5.6] },
    y: { name: 'voltage', unit: 'V', n: 6, at: [-3.1, 2.7] },
    z: { name: 'frequency', unit: 'Hz', color: CSS.blue, n: 5, at: [FRONT, -4.2] },
  });
  const line = (n, color, width, opacity = 1, answer = true) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), answer);
  const cut = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  return {
    stage, win, cut,
    strip: createStrip(stage, win, { base: 3.95, height: 0.5, z: FRONT }),
    run: createRun(stage, { n: 560 }),
    target: line(12, M.white, 1.8, 0.5, false),
    rows: Array.from({ length: MOST }, () => ({ line: line(PTS, M.blue, 2.2, 0.8), dot: stage.bead(0.08, M.blue) })),
    bars: stage.add(fatSegments(new Array(MOST * 6).fill(0), { color: M.blue, width: 6 }), true),
    still: stage.add(fatSegments(new Array(MOST * 6).fill(0), { color: M.gold, width: 3 }), true),
    gain: line(200, M.white, 2),
    peak: stage.bead(0.09, M.white),
    cutGrip: grip(cut, 0.85),
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      top: stage.tag('', { rank: 6, answer: true }),
      cut: stage.tag('', { rank: 7, given: true }),
      gain: stage.tag('', { cls: 'part', rank: 4, answer: true }),
      sizes: Array.from({ length: 4 }, (_, i) => stage.tag('', { color: CSS.blue, rank: 6 - i, answer: true })),
    },
    hint: stage.tag('Drag to keep more harmonics', { cls: 'hint', rank: 9 }),
    offered: true,
    key: '',
  };
}
const space = { label: '3D', dir: [0.62, 0.36, 0.72], at: [-0.1, 0.1, 0], w: 7.5, h: 5.4 };
const front = { label: 'Wave', flat: true, dir: [0, 0, 1], at: [-0.2, 0.3, 0], w: 6.4, h: 4.8 };
const side = { label: 'Spectrum', flat: true, dir: [1, 0, 0], at: [0, -0.2, -0.1], w: 5, h: 4.2 };

export default defineScene({
  id: 'fourier', exam: 'u3', title: 'Fourier synthesis', hint: 'Drag the white ball to keep more harmonics or fewer.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { space, graph: front, spectrum: side },
    hand: {
      parts: (h) => [{ grip: h.cutGrip, axis: 'z' }],
      down(s, h) {
        h.offered = false;
      },
      move(s, h, value) {
        s.N = min(MOST, max(1, round(h.win.inv('z', value) / scale(s))));
        s.run.touched = true;
      },
    },
  },
  sliders: [
    ['N', 'Highest harmonic N', [1, MOST, 1]],
    ['A', 'Height A', (s) => (s.forced ? [20, 200, 5] : s.unit === 'V' ? [6, 48, 1] : [0.5, 3, 0.1])],
    ['T', 'Pushes repeat every (s)', [0.2, 2, 0.01], CSS.gold],
    ['c', 'Damping c (N s/m)', [80, 3200, 20], CSS.green],
  ],
  get: (s, key) => (key === 'T' ? 2 * s.L : s[key]),
  set(s, key, v) {
    if (key !== 'T') { s[key] = v; return; }
    s.t *= v / (2 * s.L); // stay at the same place in the cycle
    s.L = v / 2;
  },
  hidden: (s, key) => (key === 'T' || key === 'c') && !s.forced,
  note: 'Every blue line is one frequency. Yellow is their sum.',
  end,
  pace(s) {
    s.t0 = start(s);
    time.pace(s);
  },
  tick(dt, s) {
    if (!s.run.playing) return false;
    advance(s, dt);
    if (s.t >= end(s)) s.t -= 4 * s.L; // a whole number of periods, so nothing jumps
    return true;
  },
  compute(s) {
    const first = waveCoefficients(s.kind, s.A, 1);
    const [peakAt, peak] = top(s);
    const out = { t: s.t, sum: fourierSum(s.kind, s.A, s.L, s.N, s.t), target: periodicWave(s.kind, s.A, s.L, s.t), coeff: first.b || first.a, last: size(s, s.N), peak, peakAt, w1: PI / s.L };
    if (!s.forced) return Object.assign(out, { y: out.sum });
    const r = periodicResponse(s.kind, s.A, s.L, s.N, s.m, s.c, s.k, s.t);
    const big = r.parts.reduce((a, b) => (b.size > a.size ? b : a));
    const w0 = Math.sqrt(s.k / s.m);
    return Object.assign(out, { y: r.x, v: r.v, output: r.x, leader: big.n, leaderSize: big.size, first: r.parts.find((p) => p.n === 1).size, w0 });
  },
  verify(s, c) {
    let gap = 0;
    for (let n = 1; n <= min(s.N, 5); n++) {
      const q = waveCoefficients(s.kind, s.A, n);
      gap = max(gap, abs(q.a - coefficientIntegral(s.kind, s.A, s.L, n, 'a')) / s.A, abs(q.b - coefficientIntegral(s.kind, s.A, s.L, n, 'b')) / s.A);
    }
    if (!s.forced) return gap;
    const f = (t) => fourierSum(s.kind, s.A, s.L, s.N, t);
    const go = (y, a, b) => integrate((t, [x, v]) => [v, (f(t) - s.c * v - s.k * x) / s.m], a, y, b, 4096).end;
    const from = periodicResponse(s.kind, s.A, s.L, s.N, s.m, s.c, s.k, 0);
    const w = c.w0;
    const off = ([x, v], r) => max(abs(x - r.x), abs(v - r.v) / w) / c.leaderSize;
    // The steady motion has to come back to itself, and be where the closed form says on the way.
    return max(gap, off(go([from.x, from.v], 0, 2 * s.L), from), off(go([from.x, from.v], 0, ((s.t % (2 * s.L)) + 2 * s.L) % (2 * s.L)), { x: c.y, v: c.v }));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags, strip } = h;
    const k = times(s);
    const f1 = scale(s);
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      h.key = '';
      const plain = !s.unit;
      win.label({
        x: { name: plain ? 't' : 'time', unit: s.time, times: s.time === 'ms' ? 1000 : 1 },
        y: { name: plain ? 'f' : s.of, unit: s.unit, times: k },
        z: { name: s.unit && !s.forced ? 'frequency' : 'ω', unit: s.unit && !s.forced ? 'Hz' : plain ? '' : 'rad/s' },
      });
      h.seen = false;
    }
    if (s.run.sized !== s.L) { s.run.sized = s.L; s.t0 = start(s); time.pace(s); }
    const sized = [s.kind, s.A, s.L, s.N, s.forced, s.c].join();
    if (sized !== h.sized) {
      h.sized = sized;
      let R = s.forced ? 0 : s.kind === 'triangle' ? s.A : 1.32 * s.A;
      let lo = s.kind === 'triangle' ? -0.52 * s.A : -R;
      if (s.forced) {
        for (let n = 1; n <= MOST; n++) R = max(R, hypot(...harmonic(s, n)));
        R = 1.12 * max(c.peak, R);
        lo = -R;
      }
      const u = niceStep((R - lo) / 24);
      win.fit({ x: [start(s), end(s)], y: [Math.floor(lo / u) * u, ceil((s.kind === 'triangle' ? 1.12 : 1) * R / u) * u], z: [-3 * f1, (MOST + 1) * f1] }, !h.seen);
      strip.scale(s.A * 1.1);
      h.seen = true;
      h.key = '';
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const [x0, x1] = win.at.x;
    const t0 = start(s);
    const long = 4 * s.L;
    const key = [sized, seen.moved].join();
    if (key !== h.key || seen.moved) {
      h.key = key;
      h.rows.forEach(({ line }, i) => {
        const n = i + 1;
        const [a, b] = harmonic(s, n);
        if (n <= s.N) updateFatLine(line, new Float32Array(Array.from({ length: PTS }, (_, j) => { const t = t0 + (j / (PTS - 1)) * long; const q = (n * PI * t) / s.L; return [X(t), Y(a * cos(q) + b * sin(q)), Z(n * f1)]; }).flat()));
      });
      // The wave being built, with its jumps upright.
      const pts = [];
      const say = (t, v) => pts.push(X(t), Y(v), FRONT);
      if (s.kind === 'square') for (const [i, v] of [[-0.5, -1], [0, -1], [0, 1], [1, 1], [1, -1], [2, -1], [2, 1], [3, 1], [3, -1], [3.5, -1]]) say(i * s.L, v * s.A);
      else if (s.kind === 'saw') for (const [i, v] of [[-0.5, -0.5], [1, 1], [1, -1], [3, 1], [3, -1], [3.5, -0.5]]) say(i * s.L, v * s.A);
      else for (const [i, v] of [[-0.5, 0.5], [0, 0], [1, 1], [2, 0], [3, 1], [3.5, 0.5]]) say(i * s.L, v * s.A);
      while (pts.length < 36) pts.push(...pts.slice(-3));
      updateFatLine(h.target, pts);
      // Seen from the end each sinusoid is an upright line, so its size reads as a bar.
      const bars = [];
      const still = [];
      for (let n = 1; n <= s.N; n++) {
        const amp = hypot(...harmonic(s, n));
        const z = Z(n * f1);
        if (amp > 1e-12) bars.push(x1, Y(0), z, x1, Y(amp), z);
        if (s.forced && amp > 1e-12) still.push(x1, Y(0), z + 0.12, x1, Y(abs(size(s, n)) / s.k), z + 0.12);
      }
      setFatSegments(h.bars, bars);
      setFatSegments(h.still, still);
      if (s.forced) {
        // How much the mount enlarges each frequency, on its own scale.
        const most = max(1.05, s.k / (s.c * c.w0));
        updateFatLine(h.gain, new Float32Array(Array.from({ length: 200 }, (_, i) => { const q = (i / 199) * (MOST + 1) * f1; const g = s.k / hypot(s.k - s.m * q * q, s.c * q); return [x1, Y(0) + (g / most) * 0.94 * (win.at.y[1] - Y(0)), Z(q)]; }).flat()));
      }
    }
    h.target.visible = !s.forced && !seen.end;
    h.gain.visible = s.forced && !seen.front;
    h.still.visible = s.forced && !seen.front;
    h.bars.visible = !seen.front;
    strip.draw(s.forced ? [[-0.5, -1], [0, -1], [0, 1], [1, 1], [1, -1], [2, -1], [2, 1], [3, 1], [3, -1], [3.5, -1]].map(([i, v]) => [i * s.L, v * s.A]) : [[0, 0]], s.forced && !seen.end);

    const now = h.run.draw(t0, ctx.t, end(s), (t) => [X(t), Y(sum(s, t)), FRONT]);
    for (const o of [h.run.dot, ...h.run.lines.flatMap((q) => [q.past.line, q.ahead.line])]) o.visible = !seen.end;
    h.rows.forEach(({ line, dot }, i) => {
      line.visible = !seen.end && i < s.N && abs(size(s, i + 1)) > 1e-12;
      line.material.opacity = seen.front ? 0.32 : 0.8;
      dot.visible = line.visible;
      const [a, b] = harmonic(s, i + 1);
      const q = ((i + 1) * PI * now) / s.L;
      dot.position.set(X(now), Y(a * cos(q) + b * sin(q)), Z((i + 1) * f1));
    });
    const y = sum(s, now);
    const step = niceStep((win.goal.y[1] - win.goal.y[0]) / 40) * k;
    const unit = s.unit ? ` ${s.unit}` : '';
    const right = seen.right;
    stage.say(tags.now, `${steady(y * k, step)}${unit}`);
    tags.now.position.set(X(now), Y(y) + (y > sum(s, now + 0.02 * s.L) ? 0.42 : -0.42), FRONT).addScaledVector(right, 0.55);
    stage.show(tags.now, !seen.end);
    const jumps = s.kind !== 'triangle' && !s.forced;
    const over = s.kind === 'square' ? c.peakAt % (2 * s.L) : c.peakAt;
    h.peak.visible = !seen.end && (jumps || s.forced);
    h.peak.position.set(X(over), Y(c.peak), FRONT);
    stage.say(tags.top, `top ${signed(Number((c.peak * k).toPrecision(3)))}${unit}`);
    tags.top.position.set(X(over), Y(c.peak) + 0.34, FRONT);
    stage.show(tags.top, h.peak.visible);
    stage.say(strip.name, s.forced ? `push ±${signed(s.A)} N` : '');
    strip.name.position.set(x0 + 1.1, strip.Y(s.A) + 0.28, FRONT);

    h.cut.position.set(x1, win.at.y[0], Z(s.N * f1));
    h.cut.visible = !seen.front;
    stage.say(tags.cut, `up to n = ${s.N}`);
    tags.cut.position.copy(h.cut.position).add(new THREE.Vector3(0, 0.42, 0)).addScaledVector(right, 0.5);
    stage.show(tags.cut, !seen.front);
    const order = Array.from({ length: s.N }, (_, i) => [i + 1, hypot(...harmonic(s, i + 1))]).filter(([, v]) => v > 1e-12).sort((a, b) => b[1] - a[1]);
    tags.sizes.forEach((o, i) => {
      const got = order[i];
      if (got) {
        stage.say(o, `${signed(Number((got[1] * k).toPrecision(3)))}${unit}`);
        o.position.set(x1, Y(got[1]) + 0.26, Z(got[0] * f1)).addScaledVector(right, seen.end ? 0.3 : 0.45);
      }
      stage.show(o, !!got && !seen.front);
    });
    stage.say(tags.gain, s.forced ? `the mount answers most at ${signed(Number(c.w0.toPrecision(3)))} rad/s` : '');
    tags.gain.position.set(x1, win.at.y[1] + 0.02, Z(c.w0 ?? 0)).addScaledVector(right, 2.1);
    stage.show(tags.gain, s.forced && seen.end);
    h.hint.position.copy(h.cut.position).add(new THREE.Vector3(0, -0.55, 0)).addScaledVector(right, 0.9);
    stage.show(h.hint, h.offered && h.cut.visible && !ctx.blind);
    return h.cut.visible ? [{ object: h.cut, r: 0.16 }] : [];
  },
  law: (s) => (s.forced
    ? [String.raw`mx''+cx'+kx=\textcolor{#f0ac5f}{\sum b_n\sin n\omega_1t}`, String.raw`\textcolor{#58c4dd}{X_n}=\dfrac{b_n}{\sqrt{(k-m\omega_n^2)^2+c^2\omega_n^2}},\quad \omega_n=n\omega_1`]
    : [String.raw`f\approx\tfrac{a_0}2+\sum_{n=1}^{N}\textcolor{#58c4dd}{a_n\cos\tfrac{n\pi t}L+b_n\sin\tfrac{n\pi t}L}`, { square: String.raw`b_n=\dfrac{4A}{n\pi}\ (n\text{ odd})`, saw: String.raw`b_n=\dfrac{2A(-1)^{n+1}}{n\pi}`, triangle: String.raw`a_n=-\dfrac{4A}{n^2\pi^2}\ (n\text{ odd})` }[s.kind]]),
  liveRows(s, c) {
    const u = s.unit ? ` ${s.unit}` : '';
    const n = (v) => `${signed(Number((v * times(s)).toPrecision(3)))}${u}`;
    if (s.forced) return term('pushes repeat at ω₁', `${signed(Number(c.w1.toPrecision(3)))} rad/s`, CSS.gold) + term('mount’s own ω₀', `${signed(Number(c.w0.toPrecision(3)))} rad/s`) + term('harmonic 1 moves it', n(c.first), CSS.blue) + term(`largest: harmonic ${c.leader}`, n(c.leaderSize), CSS.blue) + total('x now', n(c.y));
    const odd = s.kind !== 'saw';
    return (s.kind === 'triangle' ? term('mean a₀/2', n(mean(s))) : '') + [1, 2, 3].filter((i) => !odd || i % 2).map((i) => term(`harmonic ${i}`, n(size(s, i)), CSS.blue)).join('') + total('sum now', n(c.sum)) + term('wave now', n(c.target)) + (s.kind === 'triangle' ? '' : term('top of the sum', n(c.peak)));
  },
  coach: (s, c) => (s.forced
    ? c.leader > 1 ? { title: 'A harmonic you did not aim at', body: `The pushes turn at ω₁ = ${signed(Number(c.w1.toPrecision(3)))} rad/s, far below the mount’s own ${signed(Number(c.w0.toPrecision(3)))}. But the square wave carries harmonic ${c.leader}, and that one lands near it. Look at the spectrum.` }
      : { title: 'The first harmonic leads again', body: 'No harmonic of any size lands near the mount’s own rate now. Slow the pushes and watch harmonic 3 climb into the peak.' }
    : s.kind === 'triangle' ? { title: 'A corner is easier than a jump', body: 'The current cannot jump, so its harmonics fall as 1/n². Five of them already look like the real thing, and there is no overshoot.' }
      : { title: 'The overshoot does not go away', body: 'Keep more harmonics and the ripple squeezes toward the jump. Its height stays about 9% of the jump, however many you keep.' }),
});

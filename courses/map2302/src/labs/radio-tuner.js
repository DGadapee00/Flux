/** Shows a transfer function as a landscape: poles are peaks, and the cut along the imaginary axis is
 * the tuning curve. NIST's WWVB carrier at 60 kHz is real; L, R and the signal are chosen. verify()
 * checks the poles in the polynomial, the gain by RK4 round one cycle, and a switched carrier by RK4
 * with 256 steps a cycle. */
import { carrierResponse, transferSize } from '@flux/subjects/math/causal-response.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { forcedOscillator } from '@flux/subjects/math/oscillator.js';
import { defineScene, term, total } from '../scene/lab.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { CSS, M, THREE, createStage, fatLine, fatSegments, grip, updateFatLine } from '../scene/stage.js';
import { createRun, createWindow } from '../scene/window.js';
import { createStrip } from '../scene/strip.js';
import { signed, steady } from '../scene/phase.js';
import { advance, niceStep } from '../scene/run.js';

const { PI, abs, ceil, exp, hypot, max, min, round, sqrt } = Math;
export const WWVB = { frequency: 60000, url: 'https://www.nist.gov/pml/time-and-frequency-division/time-distribution/radio-station-wwvb' };
const wc = 2 * PI * WWVB.frequency;
const L0 = 0.01;
const radio = { about: 'radio', mode: 'map', L: L0, R: (wc * L0) / 20, C: 1 / (wc * wc * L0), V: 0.001, T: 0.0005, other: 66000, t: 0.25, t0: 0 };
const scenarios = [
  { id: 'tuned', short: 'Tuned', name: 'A radio clock tuned to 60 kHz', ...radio },
  { id: 'sharp', short: 'Sharper', name: 'The same tuner with a quarter of the resistance', ...radio, R: radio.R / 4 },
  { id: 'ring', short: 'On, then off', name: 'The signal comes on, then stops', ...radio, mode: 'time', t: 0.0003 },
  { id: 'mount', short: 'The mount', name: 'The machine on its mount, as a landscape', ...radio, about: 'mount', L: 64, R: 320, C: 1 / 40000, V: 80, other: null, t: 0.75 },
  { id: 'detuned', name: 'The same capacitor with a larger coil', ...radio, L: L0 * 1.2 },
];
const isRadio = (s) => s.about === 'radio';
const map = (s) => s.mode === 'map';
/** The part of the plane on show: the signal's angular frequency across, the real part of s behind. */
const across = (s) => (isRadio(s) ? [2 * PI * 45000, 2 * PI * 75000] : [-50, 50]);
const deep = (s) => (isRadio(s) ? 40000 : 24);
/** A signal that sweeps up and down once every unit of t, and the t at which it passes w. */
const signal = (s) => { const [a, b] = across(s); const u = s.t % 1; return a + (b - a) * (0.03 + 0.94 * (1 - abs(1 - 2 * u))); };
const when = (s, w) => { const [a, b] = across(s); return min(0.5, max(0, ((w - a) / (b - a) - 0.03) / 1.88)); };
export function poles(s) {
  const half = -s.R / (2 * s.L);
  const d = half * half - 1 / (s.L * s.C);
  if (d < 0) return [[half, sqrt(-d)], [half, -sqrt(-d)]];
  const big = half - sqrt(d);
  return [[1 / (s.L * s.C) / big, 0], [big, 0]];
}
/** Output over input: capacitor voltage over signal, or movement over the still push. */
const gain = (s, sigma, w) => transferSize(s.L, s.R, 1 / s.C, sigma, w) / s.C;
/** The highest point of the tuning curve. */
function crest(s) {
  const w2 = 1 / (s.L * s.C) - s.R ** 2 / (2 * s.L ** 2);
  const w = sqrt(max(0, w2));
  return { w, size: gain(s, 0, w) };
}
/** Level lines of the landscape, for the view from above: each is 1.4 times as high as the last. */
function rings(s, X, Y, Z) {
  const [nx, nz] = [96, 56];
  const [a, b] = across(s);
  const P = (i, j) => [a + (i / nx) * (b - a), (-j / nz) * deep(s)];
  const g = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => { const [w, sigma] = P(i, j); return Math.log(min(1e6, gain(s, sigma, w))) / Math.log(1.4); }));
  const out = [];
  const tri = (list) => {
    const lo = min(...list.map((q) => q[2]));
    const hi = max(...list.map((q) => q[2]));
    for (let l = ceil(lo); l <= hi && l < 14; l++) {
      const cut = [];
      for (let i = 0; i < 3; i++) {
        const [p, q] = [list[i], list[(i + 1) % 3]];
        if (p[2] < l !== q[2] < l) { const f = (l - p[2]) / (q[2] - p[2]); cut.push([X(p[0] + f * (q[0] - p[0])), Y(0), Z(p[1] + f * (q[1] - p[1]))]); }
      }
      if (cut.length === 2) out.push(...cut[0], ...cut[1]);
    }
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const at = (u, v) => [...P(u, v), g[u][v]];
    tri([at(i, j), at(i + 1, j), at(i + 1, j + 1)]);
    tri([at(i, j), at(i + 1, j + 1), at(i, j + 1)]);
  }
  return out.slice(0, LINES * ACROSS * 6);
}
const response = (s, t) => carrierResponse(s.L, s.R, s.C, s.V, wc, t, s.T);
const LONG = 0.001;
const LINES = 21;
const ACROSS = 240;
const CURVE = 420;
const WAVE = 1500;

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'frequency', unit: 'kHz', n: 6, at: [-5.4, 5.4] },
    y: { name: 'gain', unit: '', color: CSS.yellow, n: 5, at: [-2.6, 2.8] },
    z: { name: 'real part of s', unit: 'per ms', color: CSS.green, n: 4, at: [3.4, -3.4] },
  });
  const line = (n, color, width, opacity = 1, answer = true) => stage.add(fatLine(new Array(n * 3).fill(0), { color, width, opacity }), answer);
  const ball = (color, r = 0.17) => stage.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color })), true);
  const peaks = [ball(M.green), ball(M.green)];
  const stop = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), new THREE.MeshBasicMaterial({ color: M.gold })));
  return {
    stage, win, peaks, stop,
    land: stage.add(fatSegments(new Array(LINES * ACROSS * 6).fill(0), { color: M.blueD, width: 1.7, opacity: 0.75 }), true),
    curve: line(CURVE, M.yellow, 4.4),
    posts: peaks.map(() => line(2, M.green, 1.8, 0.8)),
    dot: stage.bead(0.13),
    drop: line(2, M.white, 1.4, 0.5),
    marks: [line(2, M.gold, 2.4), line(2, M.red, 2.4)],
    run: createRun(stage, { n: WAVE }),
    env: [line(300, M.white, 1.6, 0.7), line(300, M.white, 1.6, 0.7)],
    strip: createStrip(stage, win, { base: 3.7, height: 0.7 }),
    grips: peaks.map((o) => grip(o, 0.95)),
    stopGrip: grip(stop, 0.85),
    tags: {
      signal: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      marks: [stage.tag('', { color: CSS.gold, rank: 7, answer: true }), stage.tag('', { color: CSS.red, rank: 7, answer: true })],
      pole: stage.tag('', { color: CSS.green, rank: 6, answer: true }),
      env: stage.tag('', { cls: 'part', rank: 5, answer: true }),
    },
    hint: stage.tag('', { cls: 'hint', rank: 9 }),
    offered: true,
  };
}
const MAP = {
  space: { label: '3D', dir: [0.42, 0.52, 0.76], at: [-0.35, -0.1, 0], w: 7.2, h: 4.9 },
  curve: { label: 'Tuning curve', flat: true, dir: [0, 0, 1], at: [-0.1, -0.1, 0], w: 6.4, h: 4.2 },
  above: { label: 'Poles from above', flat: true, dir: [0, 1, 0.001], at: [0, 0, 0.3], w: 6.5, h: 4.7 },
};
const TIME = { graph: { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [-0.1, 0.4, 0], w: 6.4, h: 4.6 } };

export default defineScene({
  id: 'radio-tuner', exam: 'u3', title: 'Radio tuner', app: true, hint: 'Drag a pole and watch the tuning curve along the front edge.', gapLimit: 2e-5, scenarios,
  scene: {
    views: (s) => (map(s) ? MAP : TIME),
    hand: {
      parts: (h) => [...h.grips.map((o, i) => ({ grip: o, axis: 'xz', i })).filter((p) => h.peaks[p.i].visible), ...(h.stop.visible ? [{ grip: h.stopGrip, axis: 'x', stop: true }] : [])],
      down(s, h, part) {
        h.offered = false;
        s.run.touched = true;
        if (part.stop) s.run.playing = false;
        h.pair = poles(s);
      },
      move(s, h, value, part) {
        if (part.stop) {
          s.T = round(min(max(h.win.inv('x', value), 5e-5), 0.8 * LONG) / 1e-5) * 1e-5;
          s.t = s.T;
          return;
        }
        const [a, b] = across(s);
        let w = min(max(h.win.inv('x', value.x), a), b);
        let sigma = min(max(h.win.inv('z', value.z), -deep(s) * 0.96), -deep(s) * (isRadio(s) ? 0.04 : 0.03));
        const [p, q] = h.pair;
        if (p[1] === 0 && p[0] - q[0] > 1e-9 * abs(p[0])) {
          // Two separate poles on the real axis: one moves, the other stays.
          const other = h.pair[1 - part.i][0];
          s.R = -s.L * (sigma + other);
          s.C = 1 / (s.L * sigma * other);
          return;
        }
        if (part.i) w = -w;
        if (!isRadio(s)) {
          w = abs(w) < 1.5 ? 0 : max(0, w);
          // Nearer the origin than this, the spring would be too weak to stand a machine on.
          const far = hypot(sigma, w);
          if (far < 8) { sigma *= 8 / far; w *= 8 / far; }
        }
        s.R = -2 * s.L * sigma;
        s.C = 1 / (s.L * (sigma * sigma + w * w));
      },
      up(s, h, part) { if (part.stop) { s.t = 0; s.run.playing = true; } },
    },
  },
  sliders: [
    ['R', 'Resistance R (Ω)', [20, 500, 1], CSS.green],
    ['Cp', 'Capacitance C (pF)', [400, 1300, 1], CSS.blue],
    ['Lm', 'Inductance L (mH)', [5, 20, 0.1]],
    ['c', 'Damping c (N s/m)', [80, 4500, 10], CSS.green],
    ['k', 'Stiffness k (N/m)', [4000, 90000, 500], CSS.blue],
    ['sig', 'Signal', (s) => (isRadio(s) ? [46, 74, 0.1] : [-46, 46, 0.5]), CSS.yellow],
  ],
  get: (s, key) => ({ R: s.R, Cp: s.C * 1e12, Lm: s.L * 1000, c: round(s.R), k: round(1 / s.C), sig: isRadio(s) ? signal(s) / 2000 / PI : signal(s) })[key],
  set(s, key, v) {
    if (key === 'R' || key === 'c') s.R = v;
    if (key === 'Cp') s.C = v / 1e12;
    if (key === 'Lm') s.L = v / 1000;
    if (key === 'k') s.C = 1 / v;
    if (key === 'sig') { s.t = when(s, isRadio(s) ? v * 2000 * PI : v); s.run.playing = false; }
  },
  hidden: (s, key) => (key === 'sig' ? !map(s) : isRadio(s) === (key === 'c' || key === 'k')),
  note: `The carrier is real: <a href="${WWVB.url}" target="_blank" rel="noreferrer">NIST’s WWVB at 60 kHz</a>. L, R and the signal are chosen.`,
  pace(s) {
    s.run.speed = map(s) ? 1 / 16 : LONG / 14;
  },
  tick(dt, s) {
    if (!s.run.playing) return false;
    advance(s, dt);
    if (map(s)) s.t %= 1;
    else if (s.t >= LONG) { s.t = LONG; s.run.playing = false; }
    return true;
  },
  replay(s) {
    if (!map(s) && s.t >= LONG * (1 - 1e-9)) s.t = 0;
  },
  compute(s) {
    const w0 = 1 / sqrt(s.L * s.C);
    const Q = (w0 * s.L) / s.R;
    const [[sigma, wd]] = poles(s);
    const top = crest(s);
    const out = { t: s.t, f0: w0 / (2 * PI), w0, Q, tau: (2 * s.L) / s.R, sigma, wd, width: s.R / s.L, crest: top.size };
    if (isRadio(s)) Object.assign(out, { here: gain(s, 0, wc), there: s.other ? gain(s, 0, 2 * PI * s.other) : 0 });
    if (map(s)) { const w = signal(s); return Object.assign(out, { signal: isRadio(s) ? w / (2 * PI) : w, gain: gain(s, 0, w) }); }
    const r = response(s, s.t);
    return Object.assign(out, { VC: r.q / s.C, I: r.I });
  },
  verify(s, c) {
    let gap = 0;
    for (const [re, im] of poles(s)) {
      const e = [s.L * (re * re - im * im) + s.R * re + 1 / s.C, 2 * s.L * re * im + s.R * im];
      gap = max(gap, hypot(...e) * s.C);
    }
    if (map(s)) {
      // At this frequency the steady motion must come back to itself after one cycle, at the size the landscape gives.
      const w = abs(signal(s)) || 1;
      const steadyAt = (t) => { const r = forcedOscillator(s.L, s.R, 1 / s.C, s.V, 0, w, 0, 0, t); return r; };
      const amp = steadyAt(0).amplitude;
      const [x0, v0] = [steadyAt(0).steady, -w * steadyAt(PI / (2 * w)).steady * -1];
      const { end, ys } = integrate((t, [q, i]) => [i, (s.V * Math.cos(w * t) - s.R * i - q / s.C) / s.L], 0, [x0, v0], (2 * PI) / w, 4096);
      const most = max(...ys.map((y) => abs(y[0])));
      return max(gap, abs(end[0] - x0) / amp, abs(end[1] - v0) / (amp * w), abs(most / (s.V * s.C) - gain(s, 0, w)) / gain(s, 0, w));
    }
    let y = [0, 0];
    let from = 0;
    for (const to of [...new Set([min(s.t, s.T), s.t])]) {
      const on = (from + to) / 2 < s.T;
      y = integrate((t, [q, i]) => [i, ((on ? s.V * Math.cos(wc * t) : 0) - s.R * i - q / s.C) / s.L], from, y, to, max(512, ceil((to - from) * WWVB.frequency * 256))).end;
      from = to;
    }
    return max(gap, abs(y[0] / s.C - c.VC) / s.V, abs(y[1] - c.I) / (s.V * s.C * wc));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, strip, tags } = h;
    const land = map(s);
    const air = isRadio(s);
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      h.key = '';
      h.seen = false;
      win.flat(!land);
      win.label(!land ? { x: { name: 'time', unit: 'ms', times: 1000 }, y: { name: 'on the capacitor', unit: 'mV', times: 1000 } }
        : air ? { x: { name: 'frequency', unit: 'kHz', times: 1 / 2000 / PI }, y: { name: 'gain', unit: '', times: 1 }, z: { name: 'real part of s', unit: 'per ms', times: 1e-3 } }
          : { x: { name: 'imaginary part of s', unit: 'rad/s', times: 1 }, y: { name: 'gain', unit: '', times: 1 }, z: { name: 'real part of s', unit: 'per s', times: 1 } });
    }
    const key = [s.L, s.R, s.C, s.T, s.mode].join();
    const fresh = key !== h.key;
    if (fresh) {
      h.key = key;
      if (land) {
        const want = max(1.6, 1.9 * c.crest);
        const u = niceStep(want / 4);
        s.cap = ceil(want / u) * u;
        // Ticks fall on round kilohertz, so the axis is asked for in the unit it shows.
        win.fit({ x: across(s), y: [0, s.cap], z: [0, -deep(s)] }, !h.seen);
      } else {
        const R = s.V * max(1, c.here, 1.2 * c.here);
        win.fit({ x: [0, LONG], y: [-R, R] }, !h.seen);
        strip.scale(1);
      }
      h.seen = true;
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    const [a, b] = across(s);
    const right = seen.right;
    const redraw = fresh || seen.moved || h.up !== seen.above;
    h.up = seen.above;
    h.land.visible = land && !seen.front;
    h.curve.visible = land;
    h.dot.visible = land;
    h.drop.visible = land && !seen.above;
    h.env.forEach((o) => { o.visible = !land; });
    for (const o of [h.run.dot, ...h.run.lines.flatMap((q) => [q.past.line, q.ahead.line])]) o.visible = !land;
    h.stop.visible = !land;
    strip.draw([[0, 1], [s.T, 1], [s.T, 0], [LONG, 0]], !land);
    const ps = poles(s);
    const inside = ([re, im]) => land && im >= a && im <= b && -re <= deep(s);
    const show = (o, on) => stage.show(o, on);

    if (land) {
      const cap = s.cap;
      if (redraw) {
        // Slices at a fixed real part. Where a slice would leave through the top it stops there.
        const seg = seen.above ? rings(s, X, Y, Z) : [];
        for (let i = 0; i < LINES && !seen.above; i++) {
          const sigma = -deep(s) * ((i + 0.35) / LINES);
          let last = null;
          for (let j = 0; j <= ACROSS; j++) {
            const w = a + (j / ACROSS) * (b - a);
            const g = gain(s, sigma, w);
            const p = [X(w), Y(min(g, cap)), Z(sigma)];
            if (last && !(g >= cap && last[3] >= cap)) seg.push(...last.slice(0, 3), ...p);
            last = [...p, g];
          }
        }
        setFatSegments(h.land, seg);
        updateFatLine(h.curve, new Float32Array(Array.from({ length: CURVE }, (_, i) => { const w = a + (i / (CURVE - 1)) * (b - a); return [X(w), Y(gain(s, 0, w)), Z(0)]; }).flat()));
      }
      const w = signal(s);
      const g = gain(s, 0, w);
      h.dot.position.set(X(w), Y(g), Z(0));
      updateFatLine(h.drop, [X(w), Y(0), Z(0), X(w), Y(g), Z(0)]);
      stage.say(tags.signal, `${air ? `${(w / 2000 / PI).toFixed(1)} kHz` : `${w.toFixed(1).replace('-', '−')} rad/s`}: ×${steady(g, max(0.05, c.crest / 60))}`);
      tags.signal.position.set(X(w), Y(g) + (seen.above ? 0 : 0.36), Z(0) + (seen.above ? 0.42 : 0)).addScaledVector(right, 0.5);
    } else {
      const now = h.run.draw(0, ctx.t, LONG, (t) => [X(t), Y(response(s, t).q / s.C), 0]);
      // The swing's outline: it closes in on its steady size with the same time constant that it dies away with.
      const size = s.V * c.here;
      const env = (t) => (t < s.T ? size * (1 - exp(-t / c.tau)) : size * (1 - exp(-s.T / c.tau)) * exp(-(t - s.T) / c.tau));
      const on = abs(c.f0 - WWVB.frequency) < 0.02 * WWVB.frequency;
      h.env.forEach((o, i) => { o.visible = on; if (on) updateFatLine(o, new Float32Array(Array.from({ length: 300 }, (_, j) => { const t = (j / 299) * LONG; return [X(t), Y((i ? -1 : 1) * env(t)), 0.02]; }).flat())); });
      h.stop.position.set(X(s.T), strip.Y(1), 0);
      stage.say(strip.name, '60 kHz signal on');
      strip.name.position.set(X(s.T / 2), strip.Y(1) + 0.28, 0);
      stage.say(tags.env, `${(c.tau * 1000).toPrecision(3)} ms to lose 63%`);
      tags.env.position.set(X(min(0.8 * LONG, s.T + 1.2 * c.tau)) + 1.2, Y(env(s.T + 0.9 * c.tau)) + 0.4, 0);
      stage.say(tags.signal, `swing ${(env(now) * 1000).toPrecision(3)} mV`);
      tags.signal.position.set(min(X(now), 4.2), Y(-size) - 0.25, 0);
    }
    show(tags.signal, land || abs(c.f0 - WWVB.frequency) < 0.02 * WWVB.frequency);
    show(tags.env, !land && h.env[0].visible && ctx.t > s.T);

    // The station wanted and its neighbour, on the tuning curve.
    [[wc, c.here], [2 * PI * (s.other || 0), c.there]].forEach(([w, g], i) => {
      const on = land && air && !!s.other && !seen.above;
      h.marks[i].visible = on;
      show(tags.marks[i], on);
      if (!on) return;
      updateFatLine(h.marks[i], [X(w), Y(0), Z(0), X(w), Y(g), Z(0)]);
      stage.say(tags.marks[i], `${Number((w / 2000 / PI).toPrecision(4))} kHz: ×${Number(g.toPrecision(3))}`);
      tags.marks[i].position.set(X(w), Y(g) + (i ? 0.62 : 0.36), Z(0)).addScaledVector(right, i ? 0.9 : -1);
    });
    ps.forEach((p, i) => {
      const on = inside(p) && !seen.front;
      h.peaks[i].visible = on;
      h.posts[i].visible = on && !seen.above;
      if (!on) return;
      h.peaks[i].position.set(X(p[1]), Y(0), Z(p[0]));
      updateFatLine(h.posts[i], [X(p[1]), Y(0), Z(p[0]), X(p[1]), Y(s.cap), Z(p[0])]);
    });
    const main = h.peaks[0].visible ? 0 : 1;
    stage.say(tags.pole, h.peaks[main].visible ? `pole: fades in ${signed(Number((-1000 / ps[main][0]).toPrecision(3)))} ms` : '');
    tags.pole.position.copy(h.peaks[main].position).add(new THREE.Vector3(0, seen.above ? 0 : s.cap ? Y(s.cap) - Y(0) + 0.28 : 0, seen.above ? -0.45 : 0)).addScaledVector(right, seen.above ? 0.4 : 0);
    show(tags.pole, h.peaks[main].visible);
    stage.say(h.hint, land ? 'Drag the pole' : 'Drag when it stops');
    if (land) h.hint.position.copy(h.peaks[main].position).add(new THREE.Vector3(0, seen.above ? 0 : 0.1, seen.above ? 0.5 : 0)).addScaledVector(right, 1.35);
    else h.hint.position.set(X(s.T) + 1.4, strip.Y(1) + 0.1, 0);
    show(h.hint, h.offered && !ctx.blind && (land ? h.peaks[main].visible : true));
    return h.peaks.filter((o) => o.visible).map((object) => ({ object, r: 0.16 })).concat(h.stop.visible ? [{ object: h.stop, r: 0.16 }] : []);
  },
  law: (s) => (!map(s) ? [String.raw`Lq''+Rq'+\dfrac qC=V\cos\omega t`, String.raw`\text{swing}\propto 1-e^{-t/\tau},\quad \tau=\dfrac{2L}{R}`]
    : isRadio(s) ? [String.raw`H(s)=\dfrac{V_C}{V}=\dfrac1{LCs^2+RCs+1}`, String.raw`\textcolor{#83c167}{s=-\dfrac R{2L}\pm i\,\omega_d},\quad \textcolor{#ffff00}{|H(i\omega)|}`]
      : [String.raw`H(s)=\dfrac{kX}{F}=\dfrac k{ms^2+cs+k}`, String.raw`\textcolor{#83c167}{ms^2+cs+k=0},\quad \textcolor{#ffff00}{|H(i\omega)|}`]),
  liveRows(s, c) {
    const n = (v, d = 3) => signed(Number(v.toPrecision(d)));
    if (!isRadio(s)) {
      const ps = poles(s);
      return term('poles', ps[0][1] ? `${n(ps[0][0])} ± ${n(ps[0][1])}i` : `${n(ps[0][0])} and ${n(ps[1][0])}`, CSS.green) + term('ω₀', `${n(c.w0)} rad/s`) + term('damping ratio ζ', n(1 / (2 * c.Q))) + total('gain at the signal', `×${n(c.gain)}`) + term('highest gain', `×${n(c.crest)}`, CSS.yellow);
    }
    return term('tuned to f₀', `${n(c.f0 / 1000)} kHz`) + term('Q = ω₀L/R', n(c.Q)) + term('width f₀/Q', `${n(c.f0 / c.Q / 1000)} kHz`) + (map(s) ? total('60 kHz over 66 kHz', n(c.here / c.there)) : total('on the capacitor', `${steady(c.VC * 1000, max(0.01, c.here * s.V * 20))} mV`)) + term('fades in 2L/R', `${n(c.tau * 1000)} ms`, CSS.green);
  },
  coach: (s, c) => (!map(s) ? { title: 'The price of being choosy', body: 'The swing takes several time constants to build, and as long again to die away. A sharper tuner picks its station better and answers more slowly.' }
    : !isRadio(s) ? poles(s)[0][1] ? { title: 'Two peaks, one mirror of the other', body: 'The poles are the roots you found in Unit 2. The curve along the front edge is the mount’s response to a drive. Pull the poles back and its peak sinks.' }
      : { title: 'The poles have met on the real axis', body: 'With this much damping there is no frequency left to favour. The curve is highest at zero and only falls.' }
      : c.f0 < 58500 || c.f0 > 61500 ? { title: 'Tuned to nothing in particular', body: 'The pole has moved sideways, so the peak of the curve has left 60 kHz. Change C to bring it back.' }
        : { title: 'How close the pole stands', body: 'The front edge is where real signals live. A pole close to it gives a tall, narrow peak. Drag it back and the tuner hears its neighbours too.' }),
});

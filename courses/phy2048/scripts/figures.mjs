#!/usr/bin/env node
/**
 * Draws the notes' figures and writes them between `<!-- fig:name -->` and `<!-- /fig -->`. Each one is drawn to
 * scale from the numbers its section uses. Run it after a change here: `npm run figures`. `--check` only compares.
 */
import fs from 'node:fs';
import { bankedCurve, hangingIncline, incline } from '@flux/subjects/mechanics/dynamics.js';
import { dragConstant, quadraticFall, terminalSpeed } from '@flux/subjects/mechanics/drag.js';

const G = 9.81;
const DEG = Math.PI / 180;
const { sin, cos, atan2, hypot, sqrt, PI, max } = Math;
const HUE = { red: 'var(--red)', blue: 'var(--blue)', green: 'var(--green)', yellow: 'var(--yellow)', gold: 'var(--gold)', purple: 'var(--purple)', text: 'var(--text)', muted: 'var(--text-muted)' };
const n1 = (v) => String(Math.round(v * 10) / 10 || 0);
const pol = (r, deg, [x, y] = [0, 0]) => [x + r * cos(deg * DEG), y + r * sin(deg * DEG)];
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1]];
const range = (a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** `*v*` sets a letter in italics, and `_c` or `_{12}` after it drops a subscript. */
const rich = (s) => s
  .replace(/\*([^*]+)\*/g, '<tspan font-style="italic">$1</tspan>')
  .replace(/_\{([^}]+)\}|_(\w)/g, (_, a, b) => `<tspan dy="3" font-size="9">${a || b}</tspan><tspan dy="-3">&#8203;</tspan>`);

/** A picture `h` pixels tall and 360 wide. A point (x, y) lands `k` pixels a unit from `o`, with y up. */
function draw(h, k, o = [40, h - 30]) {
  const [kx, ky] = Array.isArray(k) ? k : [k, k];
  const P = ([x, y]) => [o[0] + kx * x, o[1] - ky * y];
  const s = ([x, y]) => `${n1(x)},${n1(y)}`;
  const out = [];
  const c = {
    text(t, p, hue = 'text', dx = 0, dy = 0, at = 'middle') { const [x, y] = P(p); out.push(`<text x="${n1(x + dx)}" y="${n1(y + dy + 4)}" fill="${HUE[hue]}" text-anchor="${at}">${rich(t)}</text>`); return c; },
    line(l, hue = 'text', w = 1.8, dash = '') { out.push(`<polyline points="${l.map((p) => s(P(p))).join(' ')}" fill="none" stroke="${HUE[hue]}" stroke-width="${w}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`); return c; },
    area(l, hue, f = 0.16) { out.push(`<polygon points="${l.map((p) => s(P(p))).join(' ')}" fill="${HUE[hue]}" fill-opacity="${f}"/>`); return c; },
    dot(p, hue = 'text', r = 4) { const [x, y] = P(p); out.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${HUE[hue]}"/>`); return c; },
    ring(p, r, hue = 'muted', w = 1.4) { const [x, y] = P(p); out.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * kx)}" fill="none" stroke="${HUE[hue]}" stroke-width="${w}"/>`); return c; },
    /** The arc from angle a to b (degrees), with r in units. */
    arc(p, r, a, b, hue = 'muted') { return c.line(range(a, b, 24).map((d) => pol(r, d, p)), hue, 1.2); },
    arrow(a, b, hue, label, dx = 0, dy = 0, at = 'middle') {
      const [p, q] = [P(a), P(b)];
      const len = hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 1) return c;
      const u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
      const head = Math.min(9, len * 0.5);
      const m = [q[0] - head * u[0], q[1] - head * u[1]];
      out.push(`<path d="M${s(p)}L${s([m[0] + u[0], m[1] + u[1]])}" stroke="${HUE[hue]}" stroke-width="2.4" fill="none"/><polygon points="${s(q)} ${s([m[0] - 4 * u[1], m[1] + 4 * u[0]])} ${s([m[0] + 4 * u[1], m[1] - 4 * u[0]])}" fill="${HUE[hue]}"/>`);
      if (label) out.push(`<text x="${n1((p[0] + q[0]) / 2 + dx)}" y="${n1((p[1] + q[1]) / 2 + dy + 4)}" fill="${HUE[hue]}" text-anchor="${at}">${rich(label)}</text>`);
      return c;
    },
    /** A box w by h pixels, centred on p and turned by deg. */
    box(p, w, hh, deg = 0, label = '') {
      const [x, y] = P(p);
      out.push(`<rect x="${n1(x - w / 2)}" y="${n1(y - hh / 2)}" width="${w}" height="${hh}" rx="2" fill="var(--text-muted)" fill-opacity="0.22" stroke="${HUE.muted}"${deg ? ` transform="rotate(${n1(-deg)} ${n1(x)} ${n1(y)})"` : ''}/>`);
      if (label) c.text(label, p);
      return c;
    },
    axes([a, b], [lo, hi], x, y, xt = [], yt = []) {
      const base = max(lo, 0);
      c.line([[a, lo], [a, hi]], 'muted', 1.2).line([[a, base], [b, base]], 'muted', 1.2);
      for (const v of xt) c.text(String(v), [v, base], 'muted', 0, 15);
      for (const v of yt) c.text(String(v).replace('-', '−'), [a, v], 'muted', -6, 0, 'end');
      c.text(x, [b, base], 'muted', 0, 15, 'end').text(y, [a, hi], 'muted', 6, -2, 'start');
      return c;
    },
    done: (label) => `<svg viewBox="0 0 360 ${h}" role="img" aria-label="${label}">${out.join('')}</svg>`,
  };
  return c;
}

const F = {
  // Unit 1
  components() {
    const A = pol(5, 37);
    return draw(180, 34, [80, 145]).line([[-0.6, 0], [5.6, 0]], 'muted', 1.2).line([[0, -0.4], [0, 3.8]], 'muted', 1.2).text('*x*', [5.6, 0], 'muted', 10).text('*y*', [0, 3.8], 'muted', 0, -8)
      .arrow([0, 0], [A[0], 0], 'red', '*A_x* = *A* cos *θ*', 6, 15).arrow([A[0], 0], A, 'green', '*A_y* = *A* sin *θ*', 8, 0, 'start').arrow([0, 0], A, 'text', '*A*', -8, -10)
      .arc([0, 0], 1, 0, 37).text('*θ*', pol(1.35, 18)).done('A vector A at an angle theta above the x axis, with its components along x and y as the sides of a right triangle');
  },
  tail() {
    const [A, B] = [[3.9, 1.6], [1.7, 1.9]];
    const R = add(A, B);
    return draw(190, 38, [50, 160]).line([[0, 0], [6.2, 0]], 'muted', 1.2).line([A, [A[0], 0]], 'muted', 1, '4 4').line([R, [R[0], 0]], 'muted', 1, '4 4').line([[0, 0], B, R], 'muted', 1, '4 4')
      .arrow([0, 0], A, 'blue', '*A*', 6, 14).arrow(A, R, 'red', '*B*', 14, 2).arrow([0, 0], R, 'text', '*R* = *A* + *B*', -62, -34)
      .text('*A_x*', [A[0] / 2, 0], 'blue', 0, 13).text('*B_x*', [A[0] + B[0] / 2, 0], 'red', 0, 13).done('Vector B starts at the tip of vector A, and the sum R runs from the start of A to the tip of B. Along x the two shadows add');
  },
  dogs() {
    const f = [[160, -55, 'blue', 'Astro 160 N'], [200, 30, 'green', 'Balto 200 N'], [140, 145, 'red', 'Clifford 140 N']];
    const pulls = f.map(([F0, d]) => pol(F0, d));
    const R = pulls.reduce((a, b) => add(a, b), [0, 0]);
    const c = draw(230, 0.62, [170, 100]);
    c.arrow([0, 0], pulls[0], 'blue', f[0][3], 58, 12).arrow([0, 0], pulls[1], 'green', f[1][3], 0, -30).arrow([0, 0], pulls[2], 'red', f[2][3], -62, 4);
    c.arrow([0, 0], R, 'text', `their sum ${hypot(...R).toFixed(0)} N`, 98, 10).arrow([0, 0], add([0, 0], R, -1), 'gold', 'the fourth dog', -40, 22);
    return c.dot([0, 0], 'muted', 5).done('Three pulls on a toy, their sum of 158 newtons a little above east, and the fourth pull, equal and opposite');
  },
  products() {
    const c = draw(170, 26, [24, 140]);
    const [A, B] = [[5, 0], pol(4, 50)];
    c.arrow([0, 0], A, 'blue', '*A*', 52, -10).arrow([0, 0], B, 'red', '*B*', -10, -8).line([B, [B[0], 0]], 'muted', 1.2, '4 4').line([[0, -0.35], [B[0], -0.35]], 'yellow', 4).text('*B* cos *φ*', [B[0] / 2, -0.35], 'yellow', 0, 14).arc([0, 0], 0.8, 0, 50).text('*φ*', pol(1.15, 25));
    const O = [6.7, 0];
    const [C, D] = [add(O, [3.6, 0]), add(O, B)];
    c.area([O, C, add(D, [3.6, 0]), D], 'green', 0.25).line([C, add(D, [3.6, 0]), D], 'muted', 1.2, '4 4').arrow(O, C, 'blue', '*A*', 0, 14).arrow(O, D, 'red', '*B*', -10, -8).text('*AB* sin *φ*', add(O, [3.05, 1.4]), 'green');
    return c.done('On the left, the shadow of B on A, of length B cos phi. On the right, the parallelogram that A and B span, of area A B sin phi');
  },
  chord() {
    const x = (t) => 14.7 * t - 0.5 * G * t * t;
    const c = draw(230, [88, 13], [46, 190]).axes([0, 3.4], [0, 13], '*t* (s)', '*x* (m)', [1, 2], [5, 10]);
    c.line(range(0, 3).map((t) => [t, x(t)]), 'blue', 2.4);
    const v = 14.7 - G;
    c.line([[0.25, x(1) - 0.75 * v], [1.62, x(1) + 0.62 * v]], 'yellow', 2).line([[0.7, x(1) - 0.3 * (x(2) - x(1))], [2.4, x(2)]], 'red', 2, '6 4').dot([1, x(1)], 'yellow').dot([2, x(2)], 'red');
    return c.text('tangent, 4.89 m/s', [1.66, 12.9], 'yellow', 4, -2, 'start').text('chord, −0.015 m/s', [1.5, x(2)], 'red', 0, 14).done('Position of the tossed ball against time. The tangent at 1 second is steep. The chord from 1 to 2 seconds is almost level');
  },
  trapezoid() {
    const [v0, v, t] = [2, 6, 5];
    const c = draw(200, [52, 21], [50, 165]).axes([0, 5.8], [0, 7], '*t*', '*v*', []);
    c.area([[0, 0], [t, 0], [t, v0], [0, v0]], 'blue', 0.28).area([[0, v0], [t, v0], [t, v]], 'red', 0.25).line([[0, v0], [t, v]], 'text', 2.4).line([[0, v0], [t, v0]], 'muted', 1, '4 4').line([[t, 0], [t, v]], 'muted', 1, '4 4');
    return c.text('*v*_0', [0, v0], 'text', -14).text('*v*', [t, v], 'text', 10, -4).text('*v*_0*t*', [t / 2, 1], 'blue').text('½*at*²', [3.6, 3.1], 'red').text('*at*', [t, 4], 'text', 14).done('The area under a straight velocity line from v zero to v. It is a rectangle, v zero times t, and a triangle, half a t squared');
  },
  popup() {
    const v0 = G * 2.5;
    const c = draw(250, [56, 2.6], [50, 116]);
    c.axes([0, 5.4], [0, 34], '', '*y* (m)', [], [0, 30]).line(range(0, 5).map((t) => [t, v0 * t - 0.5 * G * t * t]), 'blue', 2.4).dot([2.5, 30.7], 'yellow').text('top: *v* = 0', [2.5, 30.7], 'yellow', 0, -12);
    const k = 0.5;
    const o = -28;
    const V = (v) => o + k * v;
    c.line([[0, V(-26)], [0, V(28)]], 'muted', 1.2).line([[0, o], [5.4, o]], 'muted', 1.2).line([[2.5, V(-3)], [2.5, 30]], 'muted', 1, '4 4').line([[0, V(v0)], [5, V(-v0)]], 'red', 2.4).dot([2.5, o], 'yellow');
    c.text('*v* (m/s)', [0, V(28)], 'muted', 6, -2, 'start').text('24.5', [0, V(v0)], 'muted', -6, 0, 'end').text('0', [0, o], 'muted', -6, 0, 'end').text('−24.5', [0, V(-v0)], 'muted', -6, 0, 'end');
    return c.text('slope −9.81 m/s²', [3.0, V(12)], 'red', 0, -4, 'start').text('5 s', [5, o], 'muted', 0, -8).done('Height and velocity of the pop-up over 5 seconds. The height peaks at 30.7 metres. The velocity falls on one straight line through zero');
  },
  // Unit 2
  position() {
    const p = (u) => [0.7 + 5.6 * u, 1 + 5 * u - 3.6 * u * u + 0.4 * sin(5 * u)];
    const [a, b] = [p(0.22), p(0.72)];
    const c = draw(190, 42, [44, 165]).line([[0, 0], [6.6, 0]], 'muted', 1.2).line([[0, 0], [0, 3.6]], 'muted', 1.2).line(range(0.05, 1).map(p), 'muted', 1.8);
    const t = add(p(0.225), p(0.215), -1);
    const L = hypot(...t);
    return c.arrow([0, 0], a, 'blue', '*r*(*t*)', -16, -4).arrow([0, 0], b, 'blue', '*r*(*t* + Δ*t*)', 34, 12).arrow(a, b, 'red', 'Δ*r*', 4, 16).arrow(a, add(a, t, 1.5 / L), 'yellow', '*v*', -10, -6).text('path', p(0.96), 'muted', 14, -8).done('Two position vectors from the origin to a curved path. The displacement joins their tips. The velocity lies along the path');
  },
  projectile() {
    const [v0, th] = [20, 60 * DEG];
    const [vx, vy] = [v0 * cos(th), v0 * sin(th)];
    const T = (2 * vy) / G;
    const at = (t) => [vx * t, vy * t - 0.5 * G * t * t];
    const c = draw(210, 7.6, [36, 170]).line([[-1, 0], [40, 0]], 'muted', 1.2).line(range(0, T).map(at), 'muted', 1.8);
    for (const f of [0.03, 0.25, 0.5, 0.75, 0.97]) {
      const t = f * T;
      const p = at(t);
      const w = vy - G * t;
      c.arrow(p, add(p, [vx, 0], 0.42), 'red', f === 0.5 ? '*v_x*' : '', 0, -10);
      if (Math.abs(w) > 0.5) c.arrow(p, add(p, [0, w], 0.42), 'green', f === 0.25 || f === 0.75 ? '*v_y*' : '', f < 0.5 ? -13 : -13, 2);
      c.dot(p, 'text', 3.5);
    }
    return c.text('*v_y* = 0 at the top', [vx * T * 0.5, 15.3], 'muted', 0, 40).done('A projectile path with the parts of its velocity at five moments. The horizontal part keeps one length. The vertical part shrinks to zero at the top and grows downward');
  },
  ranges() {
    const v0 = 20;
    const c = draw(190, 7.2, [36, 160]).line([[-1, 0], [43, 0]], 'muted', 1.2);
    for (const [d, hue, dx, dy] of [[30, 'blue', 0, 13], [45, 'yellow', 26, -4], [60, 'red', 6, -9]]) {
      const [x, y] = [cos(d * DEG) * v0, sin(d * DEG) * v0];
      const T = (2 * y) / G;
      c.line(range(0, T).map((t) => [x * t, y * t - 0.5 * G * t * t]), hue, 2.4).text(`${d}°`, [(x * T) / 2, (y * y) / 2 / G], hue, dx, dy);
      if (d !== 60) c.dot([x * T, 0], hue === 'blue' ? 'text' : hue).text(`${(x * T).toFixed(1)} m`, [x * T, 0], hue === 'blue' ? 'text' : hue, d === 30 ? -8 : 10, 15);
    }
    return c.done('Three shots at 20 metres a second. The 30 and 60 degree shots land together at 35.3 metres. The 45 degree shot lands at 40.8 metres');
  },
  roots() {
    const u = 30 * sin(PI / 4);
    const at = (t) => [u * t, u * t - 0.5 * G * t * t];
    const c = draw(180, 3.3, [30, 150]).line([[0, 0], [97, 0]], 'muted', 1.2).line(range(0, 2 * u / G).map(at), 'blue', 2.4).line([[0, 10], [97, 10]], 'yellow', 1.4, '6 4');
    const r = sqrt(u * u - 2 * G * 10);
    const [a, b] = [(u - r) / G, (u + r) / G];
    return c.dot(at(a), 'muted', 5).dot(at(b), 'yellow', 5).text(`${a.toFixed(2)} s, going up`, at(a), 'muted', 10, 14, 'start').text(`${b.toFixed(2)} s, the catch`, at(b), 'yellow', -10, 14, 'end').text('10 m above the court', [46, 10], 'yellow', 0, -9).done('The tennis ball passes 10 metres twice, at 0.54 seconds going up and at 3.79 seconds coming down');
  },
  turning() {
    const c = draw(210, 1, [92, 110]);
    const [r, v] = [78, 62];
    const [a, b] = [70, 25];
    const [p, q] = [pol(r, a), pol(r, b)];
    c.ring([0, 0], r).dot([0, 0], 'muted', 3).arrow([0, 0], p, 'blue', '*r*', -9, 0).arrow([0, 0], q, 'blue', '*r*′', 4, 12).arrow(p, q, 'red', 'Δ*r*', -11, 10);
    c.arrow(p, add(p, pol(v, a - 90)), 'yellow', '*v*', 2, -11).arrow(q, add(q, pol(v, b - 90)), 'yellow', '*v*′', 14, 0).arc([0, 0], 24, b, a).text('Δ*θ*', pol(38, 47));
    const O = [146, 26];
    const [s, t] = [add(O, pol(95, a - 90)), add(O, pol(95, b - 90))];
    c.arrow(O, s, 'yellow', '*v*', 4, -11).arrow(O, t, 'yellow', '*v*′', -14, 6).arrow(s, t, 'purple', 'Δ*v*', 16, 0).arc(O, 26, b - 90, a - 90).text('Δ*θ*', add(O, pol(42, -42)));
    return c.done('Left, a point on a circle at two moments, with its position and velocity. Right, the two velocities drawn from one point. Both triangles have the same angle between equal sides');
  },
  twoparts() {
    const c = draw(210, 1, [180, 190]);
    const r = 130;
    const P = pol(r, 90);
    const k = 17;
    c.line(range(20, 160).map((d) => pol(r, d)), 'muted', 1.6).dot([0, 0], 'muted', 3).text('center', [0, 0], 'muted', 0, 13);
    c.arrow(P, add(P, [70, 0]), 'yellow', '*v* 10 m/s', 26, -13).arrow(P, add(P, [0, -5 * k]), 'red', '*a_c* 5.0', 22, 12).arrow(P, add(P, [-3 * k, 0]), 'gold', '*a_T* 3.0', -6, -13).arrow(P, add(P, [-3 * k, -5 * k]), 'purple', '*a* 5.83', -50, 14);
    c.line([add(P, [-3 * k, 0]), add(P, [-3 * k, -5 * k]), add(P, [0, -5 * k])], 'muted', 1, '4 4');
    return c.dot(P, 'text').done('The car on the roundabout. Its velocity points right. Its acceleration has a part of 5 toward the center and a part of 3 backward, and their sum leans back');
  },
  boat() {
    const k = 30;
    const c = draw(200, k, [60, 178]);
    c.line([[-1, 0], [9, 0]], 'muted', 1.6).line([[-1, 5.3], [9, 5.3]], 'muted', 1.6);
    c.arrow([0, 0], [0, 4.5], 'green', '4.5', -13).arrow([0, 4.5], [3, 4.5], 'blue', '3.0', 0, -10).arrow([0, 0], [3, 4.5], 'yellow', '5.41', 18, 6);
    const y = sqrt(4.5 ** 2 - 9);
    c.arrow([7, 0], [4, y], 'green', '4.5', -14, 6).arrow([4, y], [7, y], 'blue', '3.0', 0, -10).arrow([7, 0], [7, y], 'yellow', y.toFixed(2), 18, 0);
    return c.text('pointed across', [1.3, 0], 'muted', 0, 13).text('aimed upstream', [6.4, 0], 'muted', 0, 13).done('Two velocity triangles for the boat, in metres a second. Pointed straight across, it goes 5.41 and drifts. Aimed upstream, it goes 3.35 straight across');
  },
  wind() {
    const k = 0.62;
    const w = pol(90, 225);
    const al = Math.asin(-w[0] / 300);
    const air = [300 * sin(al), 300 * cos(al)];
    const g = air[1] + w[1];
    const c = draw(230, k, [150, 212]);
    c.line([[0, 0], [0, 312]], 'muted', 1.2, '5 4').text('north', [0, 312], 'muted', 0, -9);
    return c.arrow([0, 0], air, 'green', 'through the air 300', 72, 20).arrow(air, add(air, w), 'blue', '').text('wind 90', air, 'blue', 10, 6, 'start').arrow([0, 0], [0, g], 'yellow', `over the ground ${g.toFixed(1)}`, -74, 10).arc([0, 0], 95, 90 - al / DEG, 90).text('12.2°', pol(95, 80), 'text', 12, 4, 'start').done('The wind triangle in kilometres an hour. The airspeed of 300 points 12.2 degrees east of north, the wind of 90 blows to the southwest, and the ground velocity of 229.5 is due north');
  },
  // Unit 3
  cart() {
    const c = draw(190, 1, [0, 170]);
    c.line([[20, 40], [340, 40]], 'muted', 1.6).box([80, 80], 56, 78, 0, 'she').box([230, 70], 96, 58, 0, 'cart');
    c.arrow([52, 42], [128, 42], 'green', '').text('floor 150 N', [90, 42], 'green', 0, 14).arrow([232, 42], [200, 42], 'red', '').text('friction 24 N', [218, 42], 'red', 0, 14);
    c.arrow([182, 88], [230, 88], 'blue', '').text('52.5 N on the cart', [206, 88], 'blue', 20, -28).arrow([108, 88], [60, 88], 'blue', '').text('52.5 N on her', [84, 88], 'blue', -4, -42);
    c.line([[34, 10], [34, 150], [296, 150], [296, 10], [34, 10]], 'yellow', 1.2, '6 4').text('one system', [165, 150], 'yellow', 0, -9);
    return c.done('The professor and the cart inside one dashed system. The floor pushes 150 newtons forward and friction 24 back. The pair of 52.5 newton pushes between them is inside');
  },
  slope() {
    const th = 25;
    const { N } = incline({ mass: 1, thetaDeg: th, mu: 0, g: 1, motion: 'down' });
    const c = draw(230, 1, [30, 200]);
    const foot = [300, 0];
    const top = add(foot, pol(300, 180 - th));
    c.line([[top[0], 0], foot, top], 'muted', 1.8).arc(foot, 52, 180 - th, 180).text('*θ*', add(foot, pol(66, 180 - th / 2)));
    const P = add(add(foot, pol(200, 180 - th)), pol(15, 90 - th));
    const W = 100;
    c.box(P, 44, 30, -th).arrow(P, add(P, [0, -W]), 'blue', '*mg*', -16, 14).arrow(P, add(P, pol(W * N, 90 - th)), 'green', '*N*', 14, -4);
    const a = add(P, pol(W * sin(th * DEG), -th));
    c.arrow(P, a, 'red', '').text('*mg* sin *θ*', a, 'red', 8, -9, 'start').arrow(a, add(P, [0, -W]), 'red', '').text('*mg* cos *θ*', add(a, add(P, [0, -W])).map((v) => v / 2), 'red', 8, 8, 'start').arc(P, 40, -90, -90 + th).text('*θ*', add(P, pol(54, -90 + th / 2)));
    return c.done('A block on a slope. Its weight splits into a part down the slope and a part into it. The normal force balances the part into the slope');
  },
  light() {
    const W = 15 * G;
    const [a, b] = [30, 45];
    const T2 = W / (sin(b * DEG) + (cos(b * DEG) * sin(a * DEG)) / cos(a * DEG));
    const T1 = (T2 * cos(b * DEG)) / cos(a * DEG);
    const c = draw(215, 1, [165, 100]);
    const k = 0.62;
    c.line([[-140, 82], [100, 82]], 'muted', 2).line([[0, 0], pol(164, 180 - a)], 'muted', 1).line([[0, 0], pol(116, b)], 'muted', 1).line([[-60, 0], [60, 0]], 'muted', 1, '4 4');
    c.arrow([0, 0], pol(T1 * k, 180 - a), 'gold', `*T*_1 ${T1.toFixed(1)} N`, -62, 2).arrow([0, 0], pol(T2 * k, b), 'gold', `*T*_2 ${T2.toFixed(1)} N`, 50, 10).arrow([0, 0], [0, -W * k], 'blue', '147.2 N', 34);
    return c.text('30°', pol(46, 180 - a / 2), 'text').text('45°', pol(38, b / 2), 'text').dot([0, 0], 'text').done('A traffic light on two wires, at 30 and 45 degrees. The tensions are 107.7 and 131.9 newtons, and the weight is 147.2 newtons');
  },
  stack() {
    const th = 25;
    const c = draw(250, 1, [0, 250]);
    const u = (d, r, p) => pol(r, d - th, p);
    const A = [88, 135];
    const B = [255, 135];
    c.text('block A', [88, 232], 'text').text('block B', [255, 232], 'text');
    c.box(A, 34, 24, -th).box(B, 34, 24, -th);
    c.arrow(A, add(A, [0, -62]), 'blue', '').text('weight', add(A, [0, -62]), 'blue', 0, 12).arrow(A, u(180, 78, A), 'gold', '').text('rope', u(180, 78, A), 'gold', 4, -12).arrow(A, u(90, 56, A), 'green', '').text('*N* from B', u(90, 56, A), 'green', 14, -10).arrow(A, u(0, 38, A), 'red', '').text('from B', u(0, 38, A), 'red', 6, 3, 'start');
    c.arrow(B, add(B, [0, -80]), 'blue', '').text('weight', add(B, [0, -80]), 'blue', -30, 0).arrow(B, u(90, 78, B), 'green', '').text('*N* from ramp', u(90, 78, B), 'green', -6, -11).arrow(add(B, [6, 0]), u(-90, 56, add(B, [6, 0])), 'green', '').text('*N* from A', u(-90, 56, B), 'green', -26, 14, 'end');
    c.arrow(u(90, 13, B), u(180, 40, u(90, 13, B)), 'red', '').text('from A', u(180, 40, u(90, 13, B)), 'red', -6, -11).arrow(u(-90, 13, B), u(180, 62, u(-90, 13, B)), 'red', '').text('from ramp', u(180, 62, u(-90, 13, B)), 'red', -14, 15);
    return c.done('Free-body diagrams of the two blocks. Block A has its weight, the rope, a normal force and friction down the ramp. Block B has its weight, two normal forces and two frictions up the ramp');
  },
  hanging() {
    const { a, T } = hangingIncline({ block: 5, hang: 3, thetaDeg: 0, g: G });
    const c = draw(228, 1, [0, 228]);
    const k = 1.7;
    const A = [95, 118];
    const B = [262, 118];
    c.box(A, 46, 34, 0).box(B, 36, 34, 0).arrow(A, add(A, [0, 5 * G * k]), 'green', '').text('*N* 49.1 N', add(A, [0, 5 * G * k]), 'green', 0, -9).arrow(A, add(A, [0, -5 * G * k]), 'blue', '').text('49.1 N', add(A, [0, -5 * G * k]), 'blue', 0, 12).arrow(A, add(A, [T * k, 0]), 'gold', '').text(`*T* ${T.toFixed(1)} N`, add(A, [T * k, 0]), 'gold', 5, 0, 'start');
    c.arrow(B, add(B, [0, T * k]), 'gold', '').text(`*T* ${T.toFixed(1)} N`, add(B, [0, T * k]), 'gold', 0, -9).arrow(B, add(B, [0, -3 * G * k]), 'blue', '').text('29.4 N', add(B, [0, -3 * G * k]), 'blue', 0, 12);
    c.text('5 kg', [40, 118]).text('3 kg', [222, 118]).arrow([150, 60], [150 + a * 9, 60], 'purple', '').text('*a* 3.68', [167, 60], 'purple', 0, -12).arrow([318, 130], [318, 130 - a * 9], 'purple', '').text('*a* 3.68', [318, 130], 'purple', 0, -11);
    return c.done('Free-body diagrams of the block on the table and the hanging block. One tension of 18.4 newtons pulls on both, less than the hanging weight of 29.4 newtons');
  },
  friction() {
    const [lim, kin] = [0.4 * 50 * G, 0.3 * 50 * G];
    const c = draw(220, [0.72, 0.75], [48, 182]).axes([0, 400], [0, 225], 'force needed (N)', 'friction (N)', [100, 200], [100]);
    c.line([[0, 0], [lim, lim]], 'green', 2.6).line([[lim, lim], [lim, kin]], 'muted', 1.4, '4 4').line([[lim, kin], [400, kin]], 'red', 2.6).dot([100, 100], 'yellow').dot([250, kin], 'yellow');
    return c.text('static: as much as needed', [60, 60], 'green', 34, 16, 'start').text('limit *μ_sN* = 196', [lim, lim], 'text', 0, -11).text('kinetic: *μ_kN* = 147', [310, kin], 'red', 0, -11).text('2 m/s²', [100, 100], 'yellow', -26, -4).text('5 m/s²', [250, kin], 'yellow', 6, 16).done('Friction on the crate against the force it needs to keep up with the truck. It rises to 196 newtons, then drops to a steady 147 once the crate slips');
  },
  bank() {
    const th = 31;
    const { N } = bankedCurve({ mass: 1, radius: 100, thetaDeg: th, speed: sqrt(100 * G * Math.tan(th * DEG)), mu: 0, g: G });
    const c = draw(230, 1, [40, 190]);
    c.line([[0, 0], [240, 0]], 'muted', 1.2).line([[0, 0], pol(250, th)], 'text', 2.6).arc([0, 0], 50, 0, th).text('*θ*', pol(64, th / 2));
    const P = add(pol(140, th), pol(12, 90 + th));
    const k = 78 / G;
    const tip = add(P, pol(N * k, 90 + th));
    c.box(P, 46, 20, th).arrow(P, tip, 'green', '*N*', 12, -8).arrow(P, add(P, [0, -78]), 'blue', '*mg*', 17, 16).line([P, [tip[0], P[1]], tip], 'green', 1.4, '4 4').text('*N* sin *θ* = *mv*²/*r*', [tip[0], P[1]], 'green', -6, 13, 'end').text('*N* cos *θ* = *mg*', [tip[0], (P[1] + tip[1]) / 2], 'green', -6, 0, 'end');
    return c.text('← center', [0, 160], 'muted', -30, 0, 'start').done('A car on a banked road at its design speed. The normal force leans toward the center. Its level part turns the car and its upright part holds up the weight');
  },
  terminal() {
    const k = dragConstant({ rho: 1.21, C: 1, A: 0.7 });
    const at = (v0) => (t) => [t, quadraticFall({ m: 85, k, g: G, v0, t }).v];
    const vt = terminalSpeed({ m: 85, k, g: G });
    const c = draw(220, [15.5, 2.3], [44, 185]).axes([0, 19.5], [0, 72], '*t* (s)', '*v* (m/s)', [5, 10, 15], [20, 40, 60]);
    c.line([[0, vt], [19, vt]], 'green', 1.4, '6 4').line([[0, 0], [7, 7 * G]], 'muted', 1.4, '4 4').line(range(0, 19).map(at(0)), 'yellow', 2.6).line(range(0, 19).map(at(70)), 'red', 2.6);
    return c.text('no drag', [6.9, 66], 'muted', 8, 0, 'start').text('out of a dive at 70 m/s', [7.3, 55], 'red', 0, 0, 'start').text('from rest', [5.3, 33], 'yellow', 12, 6, 'start').text(`*v_t* = ${vt.toFixed(1)} m/s`, [15, vt], 'green', 0, 15).done('Speed against time for the skydiver. From rest and from a 70 metre a second dive, the speed settles at 44.4 metres a second');
  },
  // Unit 4
  mower() {
    const c = draw(190, 1, [0, 190]);
    const P = [92, 62];
    const F = pol(110, -35);
    c.line([[16, 30], [344, 30]], 'muted', 1.8).box(P, 52, 24).ring([74, 38], 8).ring([110, 38], 8).line([[66, 74], [30, 126]], 'muted', 3);
    const Q = [120, 150];
    c.arrow(Q, add(Q, F), 'gold', '*F* 75 N', -26, 12).arrow(Q, add(Q, [F[0], 0]), 'green', '*F* cos 35° = 61.4 N, along the motion', 58, -13).arrow(add(Q, [F[0], 0]), add(Q, F), 'red', '43 N, no work', 8, 0, 'start');
    c.arc(Q, 34, -35, 0).text('35°', add(Q, pol(48, -17)), 'text');
    return c.arrow([140, 46], [330, 46], 'text', '*d* = 25 m', 0, -12).done('A push of 75 newtons at 35 degrees below the horizontal. Its level part of 61.4 newtons does the work over 25 metres. Its downward part does none');
  },
  forcearea() {
    const c = draw(190, [48, 11], [44, 155]).axes([0, 6.4], [0, 12], '*x* (m)', '*F* (N)', [2, 5], [10]);
    c.area([[0, 0], [2, 10], [2, 0]], 'blue', 0.3).area([[2, 0], [2, 10], [5, 10], [5, 0]], 'green', 0.25).line([[0, 0], [2, 10], [5, 10]], 'gold', 2.6).line([[2, 0], [2, 10]], 'muted', 1, '4 4').line([[5, 0], [5, 10]], 'muted', 1, '4 4');
    return c.text('10 J', [1.35, 2.6], 'blue').text('30 J', [3.5, 5], 'green').done('Force against position. It rises to 10 newtons over 2 metres, an area of 10 joules, and holds for 3 metres, an area of 30 joules');
  },
  springarea() {
    const k = 3;
    const c = draw(200, [17.5, 3.7], [48, 165]).axes([0, 17.4], [0, 38], 'stretch (cm)', '*F* (N)', [6, 12], [18, 36]);
    c.area([[0, 0], [6, 6 * k], [6, 0]], 'blue', 0.3).area([[6, 0], [6, 6 * k], [12, 12 * k], [12, 0]], 'red', 0.22).line([[0, 0], [12, 12 * k]], 'gold', 2.6).line([[6, 0], [6, 6 * k]], 'muted', 1, '4 4').line([[12, 0], [12, 12 * k]], 'muted', 1, '4 4');
    return c.text('0.54 J', [4.2, 5], 'blue').text('1.62 J', [9.2, 11], 'red').done('Pull against stretch for a spring of 3 newtons per centimetre. The first 6 centimetres take 0.54 joules and the next 6 take three times as much');
  },
  hills() {
    const [m, f, s] = [400, 200, 11.03];
    const E0 = 0.5 * m + m * G * 5;
    const [U1, Q] = [m * G * 3, f * s];
    const K1 = E0 - U1 - Q;
    const c = draw(205, [1, 6.6 / 1000], [0, 172]).line([[24, 0], [340, 0]], 'muted', 1.4).line([[24, E0], [340, E0]], 'yellow', 1.2, '6 4').text('19.82 kJ in all', [184, E0], 'yellow', 0, -10);
    const bar = (x, a, b, hue, t) => { c.area([[x, a], [x + 58, a], [x + 58, b], [x, b]], hue, 0.42); if (t) c.text(t, [x + 66, (a + b) / 2], hue, 0, 0, 'start'); };
    bar(40, 0, m * G * 5, 'blue', '*U* 19.62'); bar(40, m * G * 5, E0, 'text', ''); c.text('*K* 0.20', [106, E0], 'text', 0, 9, 'start');
    bar(214, 0, U1, 'blue', '*U* 11.77'); bar(214, U1, U1 + K1, 'text', `*K* ${(K1 / 1000).toFixed(2)}`); bar(214, U1 + K1, E0, 'red', `heat ${(Q / 1000).toFixed(2)}`);
    return c.text('at the first crest', [69, 0], 'muted', 8, 15).text('at the second top', [243, 0], 'muted', 8, 15).done('The cart’s energy in kilojoules at the first crest and at the second top. The total stays at 19.82. Friction has turned 2.21 of it into heat');
  },
  loop() {
    const c = draw(235, 28, [30, 205]);
    const O = [7.6, 2];
    const y = (x) => 6 * (1 - x / 4.6) ** 2;
    c.line([...range(0, 4.6, 40).map((x) => [x, y(x)]), [11.4, 0]], 'text', 2.2).ring(O, 2, 'text', 2.2).dot([0, 6], 'yellow', 5).text('released from rest', [0, 6], 'yellow', 10, -8, 'start');
    const T = add(O, [0, 2]);
    c.arrow(add(T, [-0.12, -0.1]), add(T, [-0.12, -1.6]), 'blue', '*mg*', -14, 0).arrow(add(T, [0.14, -0.1]), add(T, [0.14, -1.6]), 'green', '*N*', 12, 0).dot(T, 'yellow', 5).text('top: *v*² = 2*g*(*h* − 2*R*)', T, 'yellow', 0, -13);
    c.line([[-0.3, 6], [11.2, 6]], 'muted', 1, '4 4').arrow([10.9, 0], [10.9, 6], 'muted', '*h*', 11, 0).arrow([4.95, 0], [4.95, 4], 'muted', '2*R*', -14, -8).line([[4.75, 4], [7.6, 4]], 'muted', 1, '4 4');
    return c.done('A cart released from height h runs down into a loop of radius R. At the top of the loop its weight and the push of the track both point down, toward the center');
  },
  doublewell() {
    const U = (x) => 2 * (x ** 4 - x ** 2);
    const E = -0.25;
    const c = draw(230, [128, 150], [180, 100]);
    const c1 = range(-1.12, 1.12, 90).map((x) => [x, U(x)]);
    const [a, b] = [0.383, 0.924];
    for (const s of [-1, 1]) c.area([...range(a, b, 30).map((x) => [s * x, U(x)]), [s * b, E], [s * a, E]], 'text', 0.14);
    c.line([[-1.3, 0], [1.3, 0]], 'muted', 1.2).text('*x*', [1.3, 0], 'muted', 0, 13).line(c1, 'blue', 2.6).text('*U*', c1.at(-1), 'blue', 14, 0).line([[-1.25, E], [1.25, E]], 'yellow', 1.8, '6 4').text('*E*', [1.25, E], 'yellow', 11, 0);
    for (const s of [-1, 1]) { c.dot([s * a, E], 'yellow').dot([s * b, E], 'yellow').dot([s * 0.7071, -0.5], 'green'); }
    c.dot([0, 0], 'red').text('unstable', [0, 0], 'red', 0, -13).text('stable', [0.7071, -0.5], 'green', 0, 14).text('stable', [-0.7071, -0.5], 'green', 0, 14).text('*K*', [0.68, -0.37], 'text').text('*K*', [-0.68, -0.37], 'text');
    return c.text('0.383', [a, E], 'yellow', -21, 13).text('0.924', [b, E], 'yellow', 26, 13).done('The double well with the energy line at minus 0.25 joules. The body is held between the turning points at 0.383 and 0.924 metres. The gap between the line and the curve is the kinetic energy');
  },
  // Unit 5
  pulses() {
    const c = draw(165, 1, [0, 132]);
    const shape = (x0, l, hue, t, name) => { const q = l.map(([u, w]) => [x0 + 92 * u, 88 * w]); c.area([[x0, 0], ...q, [x0 + 92, 0]], hue, 0.24).line([[x0, 0], ...q, [x0 + 92, 0]], hue, 2.4).line([[x0 - 8, 0], [x0 + 100, 0]], 'muted', 1.2).text(t, [x0 + 46, 34], hue).text(name, [x0 + 46, 0], 'muted', 0, 17); };
    c.line([[14, 88], [350, 88]], 'muted', 1, '4 4').text('*F*', [14, 88], 'muted', -6, 0);
    shape(24, [[0, 1], [1, 1]], 'blue', '*FT*', 'rectangle'); shape(138, [[0.5, 1]], 'red', '½*FT*', 'triangle'); shape(252, range(0, 1, 40).map((u) => [u, sin(PI * u)]), 'green', '2*FT*/*π*', 'half-sine');
    return c.done('Three pulses with one peak and one duration. The rectangle has area F T, the triangle half of that, and the half-sine 2 F T over pi');
  },
  stick() {
    const c = draw(190, 1, [0, 190]);
    const v = (0.5 * 1.33 + 0.675 * 0.75) / 1.175;
    const row = (y, t) => c.line([[20, y], [340, y]], 'muted', 1.6).text(t, [20, y], 'muted', 0, 14, 'start');
    row(108, 'before'); row(28, 'after');
    c.box([70, 122], 46, 22, 0, '0.500').box([208, 122], 58, 22, 0, '0.675').arrow([95, 122], [95 + 60 * 1.33, 122], 'blue', '1.33 m/s', 0, -13).arrow([239, 122], [239 + 45, 122], 'gold', '0.750 m/s', 12, -13);
    c.box([150, 42], 46, 22, 0, '0.500').box([202, 42], 58, 22, 0, '0.675').arrow([233, 42], [233 + 60 * v, 42], 'green', `${v.toFixed(3)} m/s`, 14, -13);
    return c.done('Before, a 0.500 kilogram cart at 1.33 metres a second catches a 0.675 kilogram cart at 0.750. After, they move as one at 0.997');
  },
  approach() {
    const [m1, m2, u] = [12, 15, 2.5];
    const [v1, v2] = [((m1 - m2) * u) / (m1 + m2), (2 * m1 * u) / (m1 + m2)];
    const c = draw(190, 1, [0, 190]);
    const row = (y, t, end) => c.line([[20, y - 16], [340, y - 16]], 'muted', 1.4).text(t, [20, y - 16], 'muted', 0, 14, 'start').text(end, [340, y - 16], 'text', 0, 14, 'end');
    row(134, 'before', 'the gap closes at 2.50 m/s'); row(48, 'after', 'the gap opens at 2.50 m/s');
    c.ring([80, 134], 14, 'blue', 2).text('12 g', [80, 134]).ring([230, 134], 16, 'gold', 2).text('15 g', [230, 134]).arrow([97, 134], [97 + 40 * u, 134], 'blue', '2.50 m/s', 0, -13).text('at rest', [230, 134], 'gold', 0, -25);
    c.ring([130, 48], 14, 'blue', 2).text('12 g', [130, 48]).ring([200, 48], 16, 'gold', 2).text('15 g', [200, 48]).arrow([114, 48], [114 + 40 * v1, 48], 'blue', '').text(`${v1.toFixed(3).replace('-', '−')} m/s`, [108, 48], 'blue', -36, -13).arrow([219, 48], [219 + 40 * v2, 48], 'gold', `${v2.toFixed(2)} m/s`, 4, -13);
    return c.done('An elastic hit. Before, the 12 gram puck closes on the 15 gram puck at 2.50 metres a second. After, one goes back at 0.278 and the other on at 2.22, so the gap opens at 2.50');
  },
  crossing() {
    const [p1, p2] = [1200 * 16.67, 3000 * 11.1];
    const k = 1 / 215;
    const c = draw(220, k, [120, 185]);
    c.arrow([0, 0], [p1, 0], 'blue', '*p*_1 = 20 004', 0, 15).arrow([p1, 0], [p1, p2], 'gold', '*p*_2 = 33 300', 8, 0, 'start').arrow([0, 0], [p1, p2], 'green', `*P* = ${Math.round(hypot(p1, p2)).toLocaleString('en-US').replace(',', ' ')}`, -46, -4);
    c.arc([0, 0], 5400, 0, atan2(p2, p1) / DEG).text('59°', pol(8400, 26), 'text');
    return c.done('The two momenta in kilogram metres a second, tip to tail. The car’s 20 004 along x and the truck’s 33 300 along y add to 38 846 at 59 degrees');
  },
  glance() {
    const c = draw(215, 1, [150, 105]);
    const R = 24;
    const n = 40;
    const B = pol(2 * R, n);
    const k = 58;
    c.ring([0, 0], R, 'blue', 2).ring(B, R, 'gold', 2).arrow([-26 - 2 * k * 0.8, 0], [-26, 0], 'blue', '2.0 m/s', 0, -13).line([pol(-66, n), pol(182, n)], 'muted', 1, '4 4').line([[0, 0], [150, 0]], 'muted', 1, '4 4').arc([0, 0], 64, 0, n).text('40°', pol(78, 17));
    const [v2, v1] = [2 * cos(n * DEG), 2 * sin(n * DEG)];
    c.arrow(add(B, pol(R, n)), add(B, pol(R + v2 * k, n)), 'gold', `${v2.toFixed(2)} m/s`, 38, 14).arrow(pol(R, n - 90), pol(R + v1 * k * 0.8, n - 90), 'blue', `${v1.toFixed(2)} m/s`, 48, 0);
    return c.done('An elastic glancing hit of equal discs, with the contact normal at 40 degrees. The struck disc leaves along the normal at 1.53 metres a second. The other leaves at right angles to it at 1.29');
  },
  balance() {
    const c = draw(165, 130, [50, 85]);
    c.line([[0, 0], [2, 0]], 'text', 6).dot([2, 0], 'gold', 11).text('1 kg', [2, 0], 'gold', 0, -20).text('rod, 3 kg', [0.35, 0], 'text', 0, -14);
    c.arrow([1, 0], [1, -0.42], 'blue', '3*g*', -14, 6).arrow([2, -0.08], [2, -0.22], 'blue', '*g*', 12, 4).dot([1, 0], 'muted');
    const P = [1.25, 0];
    c.line([P, [1.17, -0.2], [1.33, -0.2], P], 'green', 2).text('1.25 m', [1.25, -0.2], 'green', 0, 12);
    return c.text('0', [0, 0], 'muted', 0, 16).text('rod’s middle, 1 m', [1, 0], 'muted', 0, -14).done('A 3 kilogram rod 2 metres long with a 1 kilogram mass on its far end. It balances at 1.25 metres, where 3 g at 0.25 metres on one side matches g at 0.75 metres on the other');
  },
  puff() {
    const c = draw(200, 1, [0, 200]);
    const ship = (x, y, w) => c.line([[x - w, y - 15], [x + w - 16, y - 15], [x + w + 8, y], [x + w - 16, y + 15], [x - w, y + 15], [x - w, y - 15]], 'text', 1.8);
    ship(150, 148, 46); c.text('*m*', [146, 148]).arrow([206, 148], [266, 148], 'blue', '*v*', 0, -12).text('before', [20, 148], 'muted', 0, 0, 'start');
    ship(196, 58, 38); c.text('*m* − *δ*', [190, 58]).arrow([244, 58], [322, 58], 'blue', '*v* + *dv*', 0, -12).ring([104, 58], 12, 'gold', 2).text('*δ*', [104, 58], 'gold').arrow([104, 38], [150, 38], 'gold', '').text('*v* − *v_e* over the ground', [104, 38], 'gold', 18, 14).text('after', [20, 58], 'muted', 0, 0, 'start');
    return c.done('Before, a rocket of mass m at speed v. After, a rocket of mass m minus delta at v plus d v, and a puff of mass delta behind it that moves at v minus the exhaust speed');
  },
  // Unit 6
  turbine() {
    const w = (t) => (t - 30) ** 2 / 100;
    const c = draw(215, [8.3, 16], [44, 180]).axes([0, 37], [0, 10], '*t* (s)', '*ω* (rad/s)', [15], [9]);
    c.line([[0, 9], [30, 0]], 'red', 1.8, '6 4').line([[0, 9], [13.5, 0.9]], 'gold', 1.8).line([[7.5, 4.5], [22.5, 0]], 'green', 1.8).line(range(0, 30).map((t) => [t, w(t)]), 'blue', 2.6).dot([0, 9], 'gold').dot([15, 2.25], 'green');
    return c.text('average slope −0.300', [14, 5.7], 'red', 0, 0, 'start').text('slope −0.600 at the start', [2.6, 7.6], 'gold', 26, -14, 'start').text('−0.300 at 15 s', [23, 3.2], 'green', 0, 0, 'start').text('30', [30, 0], 'muted', -6, 15).done('The turbine’s spin against time falls as a square. The tangent at the start is twice as steep as the average line. The tangent at 15 seconds is parallel to it');
  },
  rim() {
    const c = draw(215, 1, [160, 120]);
    const r = 82;
    const P = pol(r, 35);
    const u = pol(1, 125);
    c.ring([0, 0], r, 'text', 1.8).dot([0, 0], 'muted', 3).line([[0, 0], P], 'muted', 1.2).text('*r*', pol(16, 35), 'muted', 5, 9);
    const [at, ac] = [add([0, 0], u, -34), pol(-56, 35)];
    c.arrow(P, add(P, u, 74), 'text', '*v* = *rω*', 34, -8).arrow(P, add(P, at), 'gold', '*a_t* = *rα*', 38, 6).arrow(P, add(P, ac), 'red', '*a_c* = *rω*²', -40, -14).arrow(P, add(add(P, at), ac), 'purple', '*a*', 15, -4).line([add(P, at), add(add(P, at), ac), add(P, ac)], 'muted', 1, '4 4').dot(P, 'text');
    return c.arc([0, 0], 98, 150, 200, 'blue').text('*ω*, slowing', [-106, -54], 'blue').done('A point on the rim of a wheel that is slowing. Its velocity runs along the rim. Its acceleration has a part toward the axis and a part backward along the rim');
  },
  shapes() {
    const c = draw(185, 1, [0, 185]);
    const name = (x, a, b) => c.text(a, [x, 66], 'muted').text(b, [x, 44], 'text');
    c.ring([50, 128], 38, 'blue', 4).dot([50, 128], 'gold', 3); name(50, 'hoop', '*mR*²');
    c.area(range(0, 360, 60).map((d) => pol(38, d, [140, 128])), 'blue', 0.35).ring([140, 128], 38, 'blue', 1.6).dot([140, 128], 'gold', 3); name(140, 'disk', '½ *mR*²');
    c.area(range(0, 360, 60).map((d) => pol(38, d, [230, 128])), 'blue', 0.35).ring([230, 128], 38, 'blue', 1.6).line(range(180, 360, 30).map((d) => [230 + 38 * cos(d * DEG), 128 + 11 * sin(d * DEG)]), 'muted', 1).dot([230, 128], 'gold', 3); name(230, 'solid sphere', '⅖ *mR*²');
    c.line([[290, 146], [350, 146]], 'blue', 5).dot([320, 146], 'gold', 4).text('*mL*²/12', [320, 146], 'text', 0, -15).line([[290, 96], [350, 96]], 'blue', 5).dot([290, 96], 'gold', 4).text('*mL*²/3', [320, 96], 'text', 0, -15).text('rod', [320, 66], 'muted');
    return c.text('gold marks the axis, seen end on', [180, 14], 'gold').done('Moments of inertia about the marked axes. A hoop has m R squared, a disk a half of that, a solid sphere two fifths, a rod m L squared over 12 about its middle and over 3 about its end');
  },
  parallel() {
    const c = draw(190, 1, [165, 98]);
    const blob = range(0, 360, 60).map((d) => pol(66 + 9 * sin(2 * d * DEG) + 5 * cos(3 * d * DEG), d));
    c.area(blob, 'blue', 0.22).line(blob, 'blue', 1.6);
    const [A, P] = [[-52, -8], [34, 34]];
    c.line([A, [0, 0]], 'gold', 2).text('*d*', [-26, -4], 'gold', 2, 13).arrow([0, 0], P, 'muted', '').arrow(A, P, 'green', '*r*', -6, -11).dot([0, 0], 'text').text('center of mass: *I*_{cm}', [0, 0], 'text', 104, 66).line([[3, -4], [58, -54]], 'muted', 1).dot(A, 'gold').text('new axis: *I*_{cm} + *md*²', [-52, -8], 'gold', -14, 76).line([[-54, -14], [-62, -68]], 'muted', 1).dot(P, 'green', 4).text('*dm*', P, 'green', 15, -4);
    return c.done('A flat body with two parallel axes seen end on, one through its center of mass and one a distance d away. A piece of mass d m sits at distance r from the new axis');
  },
  leverarm() {
    const c = draw(236, 1, [78, 112]);
    const [r, phi] = [170, 53];
    const P = [r, 0];
    const foot = add(P, pol(r * cos(phi * DEG), phi), -1);
    c.line([[0, 0], P], 'text', 5).text('*r*', [r * 0.55, 0], 'text', 0, 14).arrow(P, add(P, pol(118, phi)), 'gold', '*F*', 14, 4).arrow(P, add(P, [0, 118 * sin(phi * DEG)]), 'red', '*F* sin *φ*', -32, -14);
    c.line([P, add(foot, pol(30, phi), -1)], 'muted', 1, '4 4').line([[0, 0], foot], 'green', 2.6).text('lever arm *r* sin *φ*', add([0, 0], foot, 0.5), 'green', -12, 12, 'end').line([P, add(P, [52, 0])], 'muted', 1, '4 4').arc(P, 32, 0, phi).text('*φ*', add(P, pol(44, phi / 2)));
    const e = add(foot, pol(10, phi));
    const q = pol(10, phi + 90);
    c.line([e, add(e, q), add(foot, q)], 'muted', 1);
    return c.dot([0, 0], 'yellow', 5).text('axis', [0, 0], 'yellow', -8, -13).text('line of the force', add(foot, pol(12, phi), -1), 'muted', 10, 14, 'start').done('A force F at angle phi to the radius r. The part of it across the radius is F sine phi. The lever arm, from the axis square to the line of the force, is r sine phi');
  },
  fourforces() {
    const c = draw(225, 27, [176, 112]);
    const one = (r, dir, off, F, hue, label, dx, dy) => {
      const P = pol(r, dir);
      const tip = add(P, pol(F / 21, dir + off));
      c.line([[0, 0], P], 'muted', 1.6).arrow(P, tip, hue, '').text(label, tip, hue, dx, dy).text(`${r} m`, pol(r * 0.62, dir), 'muted', dir === 90 || dir > 180 ? 18 : 0, dir === 0 ? 12 : dir === 90 ? 0 : -9);
    };
    one(4, 0, 90, 40, 'green', '40 N: +160', 0, -11);
    one(3, 90, -90, 20, 'red', '20 N: −60', 40, 0);
    one(5, 180, 53, 30, 'green', '30 N at 53°: +119.8', 58, 13);
    one(1, 270, 30, 20, 'green', '20 N at 30°: +10', 8, 12);
    c.dot([0, 0], 'yellow', 5);
    return c.done('Four forces on one body and their torques in newton metres. 160 counterclockwise at 4 metres, 60 clockwise at 3 metres, 119.8 at 5 metres and 10 at 1 metre add to 229.8');
  },
  pulley() {
    const a = (2 * G) / 5;
    const [T1, T2] = [G + a, 3 * (G - a)];
    const c = draw(235, 1, [0, 235]);
    const k = 2.6;
    const [A, W, B] = [[62, 110], [180, 130], [298, 128]];
    c.box(A, 30, 26, 0, '1 kg').box(B, 40, 30, 0, '3 kg').ring(W, 38, 'text', 2).dot(W, 'muted', 3).text('*α*', W, 'purple', 0, -12).line(range(130, 56, 16).map((d) => pol(26, d, W)), 'purple', 2.4).arrow(pol(26, 62, W), pol(27, 32, W), 'purple', '');
    c.arrow(add(A, [0, 13]), add(A, [0, 13 + T1 * k]), 'gold', '').text(`*T*_1 ${T1.toFixed(1)} N`, add(A, [0, 13 + T1 * k]), 'gold', 0, -9).arrow(add(A, [0, -13]), add(A, [0, -13 - G * k]), 'blue', '').text('9.8 N', add(A, [0, -13 - G * k]), 'blue', 0, 12);
    c.arrow(add(B, [0, 15]), add(B, [0, 15 + T2 * k]), 'gold', '').text(`*T*_2 ${T2.toFixed(1)} N`, add(B, [0, 15 + T2 * k]), 'gold', 0, -9).arrow(add(B, [0, -15]), add(B, [0, -15 - 3 * G * k]), 'blue', '').text('29.4 N', add(B, [0, -15 - 3 * G * k]), 'blue', 0, 12);
    c.arrow(add(W, [-38, 0]), add(W, [-38, -T1 * k]), 'gold', '').text(`${T1.toFixed(1)} N`, add(W, [-38, -T1 * k]), 'gold', 0, 12).arrow(add(W, [38, 0]), add(W, [38, -T2 * k]), 'gold', '').text(`${T2.toFixed(1)} N`, add(W, [38, -T2 * k]), 'gold', 0, 12);
    c.arrow([22, 98], [22, 98 + a * 9], 'purple', '').text('*a* 3.92', [22, 98 + a * 9], 'purple', 0, -9).arrow([338, 146], [338, 146 - a * 9], 'purple', '').text('*a* 3.92', [338, 146 - a * 9], 'purple', 0, 12);
    return c.done('Free-body diagrams of the two hanging masses and the pulley. The rope pulls 13.7 newtons on one side and 17.7 on the other, and the difference turns the pulley');
  },
  // Unit 7
  contact() {
    const c = draw(205, 1, [0, 205]);
    const [C, R, v] = [[165, 100], 66, 52];
    const Q = add(C, [0, -R]);
    c.line([[50, C[1] - R], [320, C[1] - R]], 'text', 2.4).ring(C, R, 'text', 2);
    for (const d of [0, 90, 180]) c.line([Q, pol(R, d, C)], 'muted', 1, '4 4');
    const at = (d) => [v * (1 + sin(d * DEG)), -v * cos(d * DEG)];
    const top = pol(R, 90, C);
    c.arrow(top, add(top, at(90)), 'text', '2*v*', 0, -12).arrow(C, add(C, [v, 0]), 'text', '*v*', 8, -11);
    const [f, b] = [pol(R, 0, C), pol(R, 180, C)];
    c.arrow(f, add(f, at(0)), 'text', '√2 *v*', 20, -8).arrow(b, add(b, at(180)), 'text', '√2 *v*', -44, -8);
    return c.dot(C, 'muted', 3).dot(Q, 'yellow', 5).text('at rest', Q, 'yellow', 0, 16).arc(C, 24, 250, 130, 'purple').text('*ω*', pol(34, 190, C), 'purple')
      .done('The velocity of five points on a rolling wheel. The top moves at twice v, the center at v, the front and back at root two v, and the point of contact is at rest. Each velocity is square to the line from the contact');
  },
  rollforces() {
    const th = 35;
    const c = draw(225, 1, [30, 200]);
    const Q = pol(165, th);
    const [R, mg] = [36, 112];
    const C = add(Q, pol(R, 90 + th));
    c.line([[0, 0], [270, 0]], 'muted', 1.2).line([[0, 0], pol(265, th)], 'text', 2.6).arc([0, 0], 44, 0, th).text('*θ*', pol(57, th / 2)).ring(C, R, 'text', 2);
    c.arrow(C, add(C, [0, -mg]), 'blue', '*mg*', -16, 26).arrow(Q, add(Q, pol(mg * cos(th * DEG), 90 + th)), 'green', '').text('*N*', add(Q, pol(mg * cos(th * DEG), 90 + th)), 'green', -12, -2);
    const f = (mg * sin(th * DEG)) / 3;
    c.arrow(Q, add(Q, pol(f, th)), 'red', '').text('*f*', add(Q, pol(f, th)), 'red', 6, 12);
    const A = add(C, pol(62, 90 + th));
    return c.arrow(add(C, pol(R + 14, 180 + th)), add(C, pol(R + 54, 180 + th)), 'purple', '*a*', -4, -13).arc(C, 24, 60, 160, 'purple').text('*α*', pol(15, 100, C), 'purple').dot(Q, 'red', 4).dot(C, 'muted', 3).text('friction turns it', add(Q, [22, -6]), 'red', 18, 16, 'start')
      .done('The forces on a solid cylinder rolling down a hill. The weight acts at the center, the normal force and the friction at the contact. Only the friction has a lever arm about the center');
  },
  skid() {
    const [v0, mu] = [7, 0.12];
    const a = mu * G;
    const T = v0 / (3.5 * a);
    const vf = (5 / 7) * v0;
    const c = draw(205, [100, 20], [44, 172]).axes([0, 2.9], [0, 7.6], '*t* (s)', 'm/s', [1, 2], [0, 5, 7]);
    c.area([[0, 0], [0, v0], [T, vf]], 'red', 0.12).line([[0, v0], [T, vf], [2.8, vf]], 'text', 2.4).line([[0, 0], [T, vf], [2.8, vf]], 'purple', 2.4, '7 4').line([[T, 0], [T, vf]], 'muted', 1, '4 4').dot([T, vf], 'yellow', 5);
    return c.text('*v*', [0.8, 6.1], 'text', 4, -12).text('*Rω*', [0.8, 2.35], 'purple', 20, 6).text('skids', [0.33, 3.9], 'red').text('rolls', [2.3, vf], 'yellow', 0, -13).text('1.70 s', [T, 0], 'yellow', 0, 15).text('*f* = 0 from here', [2.3, 3.9], 'muted')
      .done('Speed of the center and speed of the rim for a ball that lands skidding at 7 metres a second. Friction slows one and raises the other until they meet at 5 metres a second after 1.70 seconds. Then it rolls');
  },
  shares() {
    const c = draw(170, 1, [0, 170]);
    const rows = [['slide', 0], ['solid sphere', 0.4], ['solid disk', 0.5], ['thin hoop', 1]];
    c.text('moving along', [96, 154], 'text', 0, 0, 'start').text('spinning', [276, 154], 'purple', 0, 0, 'end').text('speed', [318, 154], 'muted');
    rows.forEach(([name, k], i) => {
      const y = 126 - 33 * i;
      const x = 96 + 180 / (1 + k);
      const rect = (a, b) => [[a, y - 10], [b, y - 10], [b, y + 10], [a, y + 10]];
      c.text(name, [88, y], 'text', 0, 0, 'end').area(rect(96, x), 'text', 0.55);
      if (k) c.area(rect(x + 1, 276), 'purple', 0.8);
      c.text(`${sqrt((2 * 3.71 * 25) / (1 + k)).toFixed(1)} m/s`, [318, y]);
    });
    return c.done('How the energy of the same 25 metre drop on Mars is shared. A slide puts all of it into moving, at 13.6 metres a second. A hoop puts half into spin and arrives at 9.6');
  },
  missarm() {
    const c = draw(185, 1, [0, 185]);
    const [O, y] = [[70, 30], 140];
    const x = [40, 88, 196, 244];
    c.line([[14, y], [346, y]], 'muted', 1.2, '4 4').area([O, [x[0], y], [x[1], y]], 'yellow', 0.35).area([O, [x[2], y], [x[3], y]], 'yellow', 0.35);
    c.line([O, [O[0], y]], 'red', 2).text('*b*', [O[0], 96], 'red', -9);
    const P = [x[3], y];
    c.arrow(O, P, 'blue', '*r*', 12, 12).arrow(P, [P[0] + 66, y], 'text', '*m v*', 6, 14).line([P, pol(46, 32.3, P)], 'muted', 1, '4 4').arc(P, 26, 0, 32.3).text('*φ*', pol(37, 16, P));
    return c.dot(P, 'yellow', 5).dot(O, 'muted', 4).text('origin', O, 'muted', 0, 15).text('equal areas in equal times', [x[1] + 4, 128], 'yellow', 14, -34, 'start')
      .done('A particle on a straight line that misses the origin by b. The position vector sweeps the same area in each equal time, wherever the particle is');
  },
  threeparticles() {
    const c = draw(205, 29, [120, 105]);
    c.line([[-3.6, 0], [7, 0]], 'muted', 1.2).line([[0, -3.2], [0, 3.2]], 'muted', 1.2).text('*x*', [7, 0], 'muted', 8).text('*y*', [0, 3.2], 'muted', 10);
    const one = (P, p, F, L, tau, dx, dy) => c.line([[0, 0], P], 'muted', 1, '4 4').arrow(P, add(P, p, 0.115), 'text', '').arrow(P, add(P, F, 0.14), 'gold', '').dot(P, 'yellow', 5).text(`*L* ${L}`, P, 'text', dx, dy).text(`*τ* ${tau}`, P, 'gold', dx, dy + 14);
    one([-2, 1], [0, 8], [-6, 0], '−16', '+6', -40, -34);
    one([4, 1], [20, 0], [0, 10], '−20', '+40', 44, -36);
    one([2, -2], [3, 0], [0, -8], '+6', '−16', 38, 6);
    return c.text('white: momentum', [-3.9, -2.4], 'text', 0, 0, 'start').text('gold: force', [-3.9, -2.9], 'gold', 0, 0, 'start').done('Three particles with their momenta and forces. Their angular momenta about the origin are minus 16, minus 20 and plus 6. Their torques are plus 6, plus 40 and minus 16');
  },
  spinenergy() {
    const c = draw(215, [66, 36], [44, 184]).axes([0, 4.6], [0, 4.8], '*I* / *I*_0', '*K* / *K*_0', [1, 2, 3, 4], [1, 2, 3, 4]);
    c.line(range(0.24, 4.5, 90).map((x) => [x, 1 / x]), 'purple', 2.4).dot([1, 1], 'muted', 5).text('the start', [1, 1], 'muted', 10, -9, 'start').dot([0.25, 4], 'yellow', 5).text('the tuck: *I* ÷ 4, *K* × 4', [0.25, 4], 'yellow', 12, 0, 'start').dot([4, 0.25], 'yellow', 5).text('the flywheels: *I* × 4, *K* ÷ 4', [4.45, 0.25], 'yellow', 0, -18, 'end');
    return c.text('one *L* all along the curve', [1.5, 2.1], 'purple', 0, 0, 'start').done('Kinetic energy against moment of inertia at one fixed angular momentum. Pulling in moves up the curve and coupling a second wheel moves down it');
  },
  gyrotop() {
    const c = draw(200, 1, [0, 200]);
    const [P, D] = [[36, 100], [104, 100]];
    c.line([[36, 30], P], 'muted', 5).line([[14, 30], [58, 30]], 'muted', 2).line([P, D], 'text', 3).line([[104, 66], [104, 134]], 'text', 8).arrow([108, 100], [158, 100], 'purple', '*L*', 4, -12).arrow([104, 66], [104, 24], 'blue', '*mg*', 17, 6);
    c.line([[36, 146], [104, 146]], 'muted', 1.2).text('*d*', [70, 146], 'muted', 0, -8).dot(P, 'yellow', 4).text('from the side', [84, 184], 'muted');
    const [O, r, d] = [[262, 96], 72, 28];
    c.ring(O, r, 'muted', 1.2).arrow(O, pol(r, 12, O), 'purple', '*L*', -6, 14).arrow(O, pol(r, 12 + d, O), 'purple', '').arrow(pol(r, 12, O), pol(r, 12 + d, O), 'gold', '').text('*τ dt*', pol(r + 20, 12 + d / 2, O), 'gold', 0, 0).arc(O, 32, 12, 12 + d).text('*dφ*', pol(43, 12 + d / 2, O)).arc(O, r + 9, 95, 150, 'purple').text('*Ω*', pol(r + 20, 122, O), 'purple');
    return c.dot(O, 'yellow', 4).text('from above', [262, 184], 'muted', 0, -4).done('A spinning disk held at one end of its shaft, from the side and from above. The torque of the weight is level and square to the angular momentum, so it turns the vector without changing its length');
  },
  // Unit 8
  carload() {
    const c = draw(230, 1, [0, 230]);
    const [y, m, k] = [78, 88, 0.0065];
    const [A, B] = [[70, y], [70 + 2.5 * m, y]];
    const O = [70 + 1.3 * m, y + 0.55 * m];
    c.line([[20, y], [340, y]], 'muted', 1.4).ring(add(A, [0, 20]), 20, 'text', 2).ring(add(B, [0, 20]), 20, 'text', 2);
    c.line([[34, 104], [34, 132], [92, 138], [122, 166], [206, 166], [242, 136], [326, 128], [326, 104]], 'text', 1.8);
    c.arrow(A, add(A, [0, 5087 * k]), 'green', '').text('5087 N', A, 'green', 0, 14).arrow(B, add(B, [0, 6913 * k]), 'green', '').text('6913 N', B, 'green', 0, 14);
    c.arrow(O, add(O, [0, -12000 * k]), 'blue', '').text('12 000 N', add(O, [0, -12000 * k]), 'blue', 34, -10).arrow(O, add(O, [3058 * k, 0]), 'purple', '').text('*Wa*/*g*', add(O, [3058 * k, 0]), 'purple', 22);
    c.line([[70, 38], [O[0], 38]], 'muted', 1.2).text('1.30 m', [70 + 0.65 * m, 38], 'muted', 0, 12).line([[70, 14], [B[0], 14]], 'muted', 1.2).text('2.5 m', [B[0] - 30, 14], 'muted', 0, -8).text('0.55 m', [O[0], y + 24], 'muted', -26);
    return c.dot(O, 'yellow', 5).arrow([254, 200], [318, 200], 'text', 'braking, moving this way', -50, -13).done('A braking car in its own frame. The weight and a forward push act at the center of mass. The front axle carries 6913 newtons and the rear 5087');
  },
  scaffold() {
    const c = draw(195, 1, [0, 195]);
    const [x0, m, k, y] = [48, 44, 0.1, 100];
    const x = (d) => x0 + m * d;
    c.box([x(3), y], 6 * m, 10);
    c.arrow([x(0), y + 5], [x(0), y + 5 + 711.2 * k], 'gold', '').text('711.2 N', [x(0), y + 5 + 711.2 * k], 'gold', 4, -9).arrow([x(6), y + 5], [x(6), y + 5 + 466 * k], 'gold', '').text('466.0 N', [x(6), y + 5 + 466 * k], 'gold', 0, -9);
    c.arrow([x(1.5), y + 5], [x(1.5), y + 5 - 490.5 * k - 10], 'blue', '').text('490.5 N', [x(1.5), y - 55], 'blue', 0, 12).arrow([x(3), y], [x(3), y - 68.7], 'blue', '').text('686.7 N', [x(3), y - 68.7], 'blue', 0, 10);
    c.dot([x(1.5), y + 12], 'text', 5).line([[x(1.5), y + 16], [x(1.5), y + 42]], 'text', 4).ring([x(1.5), y + 50], 7, 'text', 2);
    return c.text('1.5 m', [x(0.75), y], 'muted', 0, 16).text('3.0 m', [x(2.25), y], 'muted', 0, 16).text('torques here', [x(0), y], 'yellow', -14, 34, 'start').dot([x(0), y], 'yellow', 5)
      .done('A scaffold hung from a rope at each end. The person stands nearer the left rope, so it carries 711 newtons and the right one 466');
  },
  ladderforces() {
    const c = draw(230, 1, [0, 230]);
    const [th, L, k] = [53, 190, 0.2];
    const A = [120, 40];
    const T = add(A, pol(L, th));
    const M = add(A, pol(L / 2, th));
    c.line([[40, A[1]], [T[0], A[1]], [T[0], 222]], 'text', 2.4).line([A, T], 'text', 4).arc(A, 34, 0, th).text('*θ*', pol(46, 28, A));
    c.arrow(A, add(A, [0, 400 * k]), 'green', '').text('*N* 400 N', add(A, [0, 400 * k]), 'green', -8, 4, 'end').arrow([A[0] - 150.7 * k - 4, A[1] + 5], [A[0] - 4, A[1] + 5], 'red', '').text('*f* 150.7 N', [A[0] - 34, A[1] + 5], 'red', -4, -12);
    c.arrow(T, add(T, [-150.7 * k, 0]), 'green', '').text('*P* 150.7 N', add(T, [-150.7 * k, 0]), 'green', -8, 0, 'end').arrow(M, add(M, [0, -400 * k]), 'blue', '').text('*W*', M, 'blue', 14, 24);
    c.line([[T[0] + 16, A[1]], [T[0] + 16, T[1]]], 'muted', 1.2).text('*L* sin *θ*', [T[0] + 16, (A[1] + T[1]) / 2], 'muted', 8, 0, 'start').line([[A[0], 18], [M[0], 18]], 'muted', 1.2).text('(*L*/2) cos *θ*', [M[0], 18], 'muted', 10, 0, 'start');
    return c.dot(A, 'yellow', 5).done('The forces on a ladder at 53 degrees against a smooth wall. About the foot, the wall push has the lever arm L sine theta and the weight has half L cosine theta');
  },
  knot() {
    const c = draw(245, 37, [160, 122]);
    const s5 = sqrt(5);
    const [a, b] = [[-2.8 / s5, 5.6 / s5], [2.8 / s5, 1.4 / s5]];
    c.arrow([0, 0], a, 'gold', '2.80 N', -28, 0).arrow([0, 0], b, 'gold', '1.40 N', 30, -30).arrow([0, 0], [0, -7 / s5], 'blue', '3.13 N', 28, 24);
    c.line([a, [0, a[1]], [0, 0]], 'muted', 1, '4 4').text('1', [a[0] / 2, a[1]], 'muted', 0, -9).text('2', [0, a[1] / 2], 'muted', 9, -14).line([[0, 0], [b[0], 0], b], 'muted', 1, '4 4').text('2', [b[0] / 2, 0], 'muted', 6, 11).text('1', [b[0], b[1] / 2], 'muted', 9);
    return c.line([a, add(a, [-0.32, 0.64])], 'text', 1.6).line([b, add(b, [2, 1])], 'text', 1.6).dot([0, 0], 'yellow', 5).done('Two strings hold a knot. The steep one rises two for one across and carries 2.80 newtons. The shallow one rises one for two across and carries 1.40. Together they hold 3.13');
  },
  meterstick() {
    const c = draw(215, 1, [0, 215]);
    const x = (cm) => 34 + 2.9 * cm;
    const y = 104;
    const k = 16 * G;
    c.box([x(50), y], 290, 8);
    for (const [cm, m, t, dx] of [[0, 0.05, '50 g', 0], [30, 0.075, '75 g', 0], [50, 0.15, 'stick 150 g', 0], [100, 0.3167, '317 g', -4]]) c.arrow([x(cm), y - 4], [x(cm), y - 4 - m * k], 'blue', '').text(t, [x(cm), y - 4 - m * k], 'blue', dx, 11);
    c.arrow([x(70), y + 4], [x(70), y + 4 + 0.5917 * k], 'green', '').text('5.804 N', [x(70), y + 4 + 0.5917 * k], 'green', 32, 8).area([[x(70), y - 4], [x(70) - 11, y - 24], [x(70) + 11, y - 24]], 'muted', 0.7).dot([x(70), y], 'yellow', 5);
    [[0, 0.7, 72], [30, 0.4, 50], [50, 0.2, 28]].forEach(([cm, r, h]) => c.line([[x(cm), y + h - 6], [x(cm), y + h], [x(70), y + h]], 'muted', 1.1).text(`${r.toFixed(2)} m`, [(x(cm) + x(70)) / 2, y + h], 'muted', cm === 0 ? -30 : 0, -8));
    c.line([[x(100), y + 22], [x(100), y + 28], [x(70), y + 28]], 'muted', 1.1).text('0.30 m', [x(85), y + 28], 'muted', 0, -8);
    return c.done('A meter stick on a fulcrum at 70 centimetres. Three weights on the left balance one of 317 grams at the right end. The arms run from the fulcrum');
  },
  forearm() {
    const c = draw(230, 1, [0, 230]);
    const [E, k, u] = [[56, 112], 0.05, 16];
    const at = (inch) => add(E, pol(inch * u, 30));
    const [M, H] = [at(1.5), at(13)];
    c.line([E, [E[0], 224]], 'muted', 9).line([E, at(13.6)], 'text', 7).arrow(M, add(M, [0, 1927 * k]), 'gold', '').text('muscle 1927 N', add(M, [0, 1927 * k]), 'gold', 8, 0, 'start').arrow(E, add(E, [0, -1705 * k]), 'green', '').text('elbow 1705 N', add(E, [0, -1705 * k]), 'green', 10, -2, 'start');
    c.box(add(H, [0, -24]), 30, 22).line([H, add(H, [0, -13])], 'muted', 1.4).arrow(add(H, [0, -35]), add(H, [0, -35 - 222.4 * k * 1.6]), 'blue', '').text('load 222.4 N', add(H, [0, -53]), 'blue', 0, 12).arc(E, 48, 30, 90).text('60°', pol(62, 50, E), 'muted');
    const b = 84;
    c.line([[E[0], b], [H[0], b]], 'muted', 1.1).text('13.0 in × sin 60°', [(E[0] + H[0]) / 2 + 10, b], 'muted', 0, 12).line([[E[0], 98], [M[0], 98]], 'muted', 1.1).text('1.50 in × sin 60°', [M[0], 98], 'muted', 6, 0, 'start');
    return c.dot(E, 'yellow', 5).done('A forearm at 60 degrees to the upper arm. The muscle pulls up close to the elbow, the load pulls down at the hand, and the elbow pushes down with 1705 newtons');
  },
  strut() {
    const c = draw(235, 1, [0, 235]);
    const [H, m, k] = [[60, 66], 50, 0.07];
    const [E, W] = [add(H, [4 * m, 0]), add(H, [0, 3 * m])];
    c.line([[60, 20], [60, 226]], 'text', 3).line([W, E], 'muted', 1.6).box(add(H, [2 * m, 0]), 200, 9);
    c.arrow(E, add(E, [-0.8 * 1167 * k, 0.6 * 1167 * k]), 'gold', '').text('*T* 1167 N', add(E, [-30, 26]), 'gold', 12, -8, 'start').arrow(E, add(E, [0, -400 * k]), 'blue', '').text('400 N', add(E, [0, -400 * k]), 'blue', 0, 11).arrow(add(H, [2 * m, 0]), add(H, [2 * m, -600 * k]), 'blue', '').text('600 N', add(H, [2 * m, -600 * k]), 'blue', 0, 11);
    c.arrow(H, add(H, [933.3 * k, 0]), 'green', '').text('*H_x* 933.3 N', add(H, [36, 0]), 'green', 2, 15).arrow(H, add(H, [0, 300 * k]), 'green', '').text('*H_y* 300 N', add(H, [0, 300 * k]), 'green', 8, -2, 'start');
    return c.text('3.0 m', add(H, [0, 90]), 'muted', -6, 0, 'end').text('4.0 m', add(H, [130, 0]), 'muted', 0, -12).text('5.0 m', add(H, [92, 82]), 'muted', 12, -8, 'start').dot(H, 'yellow', 5).done('A strut hinged to a wall with a sign at its end, held by a cable. The cable pulls with 1167 newtons. The hinge pushes out with 933 and up with 300');
  },
  doorhinge() {
    const c = draw(275, 1, [0, 275]);
    const [x, y, m, k] = [120, 16, 96, 0.2];
    c.line([[x, 8], [x, 268]], 'muted', 4).area([[x, y], [x + m, y], [x + m, y + 216], [x, y + 216]], 'muted', 0.16).line([[x, y], [x + m, y], [x + m, y + 216], [x, y + 216], [x, y]], 'text', 1.6);
    const [lo, hi, G0] = [[x, y + 12], [x, y + 12 + 2 * m], [x + m / 2, y + 128]];
    c.arrow(hi, add(hi, [-200 * k * 0.5, 0]), 'gold', '').text('100 N', add(hi, [-20, 0]), 'gold', -6, 0, 'end').arrow(lo, add(lo, [20, 0]), 'gold', '').text('100 N', add(lo, [20, 0]), 'gold', 6, 0, 'start');
    for (const p of [lo, hi]) c.arrow(p, add(p, [0, 200 * k]), 'green', '');
    c.text('200 N', add(lo, [0, 30]), 'green', -8, 0, 'end').text('200 N', add(hi, [0, 24]), 'green', -8, 0, 'end').arrow(G0, add(G0, [0, -400 * k]), 'blue', '').text('400 N', add(G0, [0, -40]), 'blue', 7, 0, 'start');
    c.line([[x + m + 18, lo[1]], [x + m + 18, hi[1]]], 'muted', 1.1).text('2.00 m', [x + m + 24, (lo[1] + hi[1]) / 2], 'muted', 0, 0, 'start').line([[x, G0[1] + 14], [G0[0], G0[1] + 14]], 'muted', 1.1).text('0.50 m', [x + m / 4, G0[1] + 14], 'muted', 4, -9);
    return c.dot(lo, 'yellow', 5).dot(hi, 'muted', 4).dot(G0, 'yellow', 4).done('A door on two hinges two metres apart. The top hinge pulls toward the wall with 100 newtons, the bottom one pushes away with 100, and each holds up 200');
  },
  threestress() {
    const c = draw(210, 1, [0, 210]);
    const box = ([x, y], w, h, s = 0) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2 + s, y + h / 2], [x - w / 2 + s, y + h / 2], [x - w / 2, y - h / 2]];
    const cell = (x, title, f1, f2) => c.text(title, [x, 194], 'text').text(f1, [x, 34], 'text').text(f2, [x, 12], 'text');
    const y = 116;
    cell(62, 'stretch', 'stress *F*/*A*', 'strain Δ*L*/*L*_0');
    c.line(box([62, y], 34, 60), 'muted', 1.2, '4 4').line(box([62, y], 30, 82), 'text', 2).arrow([62, y + 41], [62, y + 66], 'gold', '').arrow([62, y - 41], [62, y - 66], 'gold', '');
    cell(180, 'shear', 'stress *F*/*A*', 'strain Δ*x*/*L*_0');
    c.line(box([172, y], 52, 60), 'muted', 1.2, '4 4').line(box([172, y], 52, 60, 16), 'text', 2).arrow([168, y + 38], [216, y + 38], 'gold', '').arrow([192, y - 38], [144, y - 38], 'gold', '').text('Δ*x*', [208, y + 18], 'red', 14, 0);
    cell(300, 'squeeze', 'stress Δ*p*', 'strain Δ*V*/*V*');
    c.line(box([300, y], 60, 60), 'muted', 1.2, '4 4').line(box([300, y], 46, 46), 'text', 2);
    for (const d of [0, 90, 180, 270]) c.arrow(pol(54, d, [300, y]), pol(27, d, [300, y]), 'gold', '');
    return c.done('Three ways to deform a block. A pull along it changes its length, a force along one face shifts the face, and a pressure on every side changes its volume');
  },
  loadcurve() {
    const c = draw(215, [27, 0.44], [48, 182]).axes([0, 11], [0, 385], 'strain (10⁻³)', 'MPa', [2, 4, 6], [0, 250]);
    const [E, set] = [[10, 337.5], [8.3125, 0]];
    return c.line([[0, 0], [1.25, 250]], 'green', 2.4).line([[1.25, 250], E], 'text', 2.4).line([E, set], 'red', 2.4, '7 4').line([[0, 250], [1.25, 250]], 'muted', 1, '4 4').dot([1.25, 250], 'yellow', 5).text('yield', [1.25, 250], 'yellow', 4, -14).dot(E, 'yellow', 5).text('337.5', E, 'yellow', 0, -13).dot(set, 'red', 5).text('the set, 8.31', set, 'red', -10, -11, 'end').text('slope *Y*', [0.9, 130], 'green', 12, 0, 'start').text('slope *Y_t*', [5.4, 291], 'text', 0, -13).text('unload along *Y*', [8.9, 160], 'red', -8, 0, 'end')
      .done('Stress against strain for a wire pulled past its yield at 250 megapascals to a strain of 0.010. It unloads along a line parallel to the first one and keeps a strain of 0.0083');
  },
  // Unit 9
  ginout() {
    const c = draw(205, [76, 14.5], [40, 172]).axes([0, 4.05], [0, 10.6], '*r* / *R*', 'm/s²', [1, 2, 3], [0, 9.8]);
    const g = (r) => (r < 1 ? 9.8 * r : 9.8 / (r * r));
    c.line([[1, 0], [1, 9.8]], 'muted', 1, '4 4').line([0, ...range(1, 4, 80)].map((r) => [r, g(r)]), 'blue', 2.6).dot([1, 9.8], 'yellow', 5).text('the surface', [1, 9.8], 'yellow', 10, -6, 'start').dot([1.0628, g(1.0628)], 'text', 4).text('400 km up: 8.68', [1.0628, g(1.0628)], 'text', 10, 4, 'start').dot([2, 2.45], 'text', 4).text('one radius up: 2.45', [2, 2.45], 'text', 6, -12, 'start');
    return c.text('grows as *r*', [0.55, 1.2], 'blue').text('falls as 1/*r*²', [3.2, g(3.2)], 'blue', 0, -13).done('The gravitational field against distance from the center of a uniform Earth. It grows in proportion to r inside and falls as one over r squared outside');
  },
  wells() {
    const U = (r) => -62.45 / r;
    const c = draw(225, [49, 2.15], [12, 58]).axes([1, 7], [-66, 18], '*r* / *R*', 'MJ/kg', [2, 3, 4, 5, 6], []);
    c.line(range(1, 7, 90).map((r) => [r, U(r)]), 'blue', 2.6).text('*U* = −*GMm*/*r*', [1.75, U(1.75)], 'blue', 12, 14, 'start');
    c.line([[1, -20], [62.45 / 20, -20]], 'yellow', 2.2).dot([62.45 / 20, -20], 'yellow', 5).text('*E* < 0: turns back here', [62.45 / 20, -20], 'yellow', 8, 9, 'start').line([[1, 0], [7, 0]], 'green', 2.2).line([[1, 10], [7, 10]], 'red', 2.2).text('*E* > 0: speed to spare', [7, 10], 'red', 0, -10, 'end').text('*E* = 0: escape', [1, 0], 'green', 8, -10, 'start');
    return c.line([[1.35, U(1.35)], [1.35, -20]], 'text', 2).text('*K*', [1.35, -33], 'text', 9).done('Potential energy against distance, with three total energies. A negative one meets the curve, so the body turns back. Zero is escape, and a positive one leaves speed to spare');
  },
  launchers() {
    const c = draw(230, 1, [238, 115]);
    const r0 = 46;
    const path = (f, a, b) => range(a, b, 120).map((d) => pol((r0 * f * f) / (1 + (f * f - 1) * cos(d * DEG)), d));
    c.area(range(0, 360, 60).map((d) => pol(27, d)), 'blue', 0.35);
    c.line(path(0.9, 0, 360), 'red', 2).line(path(1, 0, 360), 'text', 2.2).line(path(1.2, 0, 360), 'yellow', 2).line(path(sqrt(2), 0, 98), 'green', 2.2).line(path(1.6, 0, 74), 'purple', 2.2);
    c.dot([r0, 0], 'yellow', 5).arrow([r0, 0], [r0, 44], 'text', '').text('launch', [r0, 0], 'text', 10, 8, 'start').text('1.2 *v_c*', [-118, 0], 'yellow', -6, 0, 'end').text('*v_c*', [-r0, 0], 'text', -6, -4, 'end').text('0.9 *v_c*', [54, -60], 'red', 0, 0, 'start').text('1.41 *v_c*', path(sqrt(2), 98, 98)[0], 'green', -8, 6, 'end').text('1.6 *v_c*', path(1.6, 70, 70)[0], 'purple', 8, 4, 'start');
    return c.done('Five launches from one point above Earth, square to the radius. Below the circular speed the path dips in. Above it the path is a longer ellipse. At 1.41 times that speed it no longer closes');
  },
  sweeps() {
    const [a, e] = [120, 0.6];
    const b = a * sqrt(1 - e * e);
    const at = (M) => {
      let E = M + e * sin(M);
      for (let i = 0; i < 40; i += 1) E -= (E - e * sin(E) - M) / (1 - e * cos(E));
      return [a * (cos(E) - e), b * sin(E)];
    };
    const c = draw(225, 1, [180 + a * e, 114]);
    const wedge = (M0) => [[0, 0], ...range(M0, M0 + 0.16 * PI, 40).map(at)];
    c.line(range(0, 2 * PI, 120).map((E) => [a * (cos(E) - e), b * sin(E)]), 'muted', 1.6).area(wedge(0), 'yellow', 0.45).area(wedge(PI), 'yellow', 0.45).line(wedge(0).slice(1), 'text', 3).line(wedge(PI).slice(1), 'text', 3);
    return c.dot([0, 0], 'gold', 8).text('star', [0, 0], 'gold', -2, -16).text('near end', [a * (1 - e), 0], 'text', 6, 12, 'start').text('fast', [40, 72], 'text', 14, -4, 'start').text('far end', [-a * (1 + e), 0], 'text', -6, -10, 'end').text('slow', [-a * (1 + e), 0], 'text', -10, 14, 'end').text('the same area', [-90, -30], 'yellow', 10, 14).done('An ellipse with two wedges that take the same time. The one near the star is short and wide, with a long arc. The far one is long and thin, with a short arc. Their areas are equal');
  },
  transfer() {
    const [r1, r2] = [1, 1.524];
    const [a, e] = [(r1 + r2) / 2, (r2 - r1) / (r1 + r2)];
    const c = draw(235, 64, [180, 117]);
    c.ring([0, 0], r1, 'muted', 1.4).ring([0, 0], r2, 'muted', 1.4).line(range(0, 180, 80).map((d) => pol((a * (1 - e * e)) / (1 + e * cos(d * DEG)), d)), 'yellow', 2.6).line(range(180, 360, 80).map((d) => pol((a * (1 - e * e)) / (1 + e * cos(d * DEG)), d)), 'yellow', 1.2, '4 4');
    c.dot([0, 0], 'gold', 8).dot([r1, 0], 'text', 5).dot([-r2, 0], 'text', 5).arrow([r1, 0], [r1, 0.55], 'green', '').text('boost 1', [1.6, 0.4], 'green', 0, 0, 'start').arrow([-r2, 0], [-r2, -0.5], 'green', '').text('boost 2', [-1.62, -0.35], 'green', 0, 0, 'end');
    return c.line([[0, 0], [r1, 0]], 'muted', 1, '4 4').text('*r*_1', [0.55, 0], 'muted', 0, 11).line([[0, 0], [-r2, 0]], 'muted', 1, '4 4').text('*r*_2', [-0.7, 0], 'muted', 0, 11).text('half the ellipse', [0, 0.5], 'yellow').done('A transfer between two circular orbits. Half an ellipse touches the inner circle at its near end and the outer circle at its far end, with a boost at each');
  },
  // Unit 10
  dampush() {
    const c = draw(215, [1, 2], [225, 32]);
    c.area([[-190, 0], [0, 0], [0, -80], [-190, -80]], 'blue', 0.14).line([[-190, 0], [0, 0]], 'blue', 1.6).area([[0, 6], [16, 6], [52, -80], [0, -80]], 'muted', 0.35).line([[-190, -80], [70, -80]], 'muted', 1.4);
    for (const y of [10, 20, 30, 40, 50, 60, 70, 80]) c.arrow([-1.4 * y, -y], [0, -y], y === 40 ? 'yellow' : 'blue', '');
    c.line([[0, 0], [-112, -80]], 'muted', 1, '4 4').text('392 kPa, the average', [-58, -40], 'yellow', -6, 0, 'end').text('785 kPa', [-114, -80], 'blue', -4, -6, 'end').text('0', [-6, 0], 'blue', 0, -10);
    return c.text('80 m', [60, -40], 'muted', 8, 0, 'start').done('Water behind a dam 80 meters deep. The arrows on the wall grow in proportion to depth, from zero at the surface to 785 kilopascals at the bottom, and the average sits at half depth');
  },
  utube() {
    const c = draw(210, [1, 640], [180, 150]);
    c.area([[-95, 0.16], [-61, 0.16], [-61, -0.01], [61, -0.01], [61, 0], [95, 0], [95, -0.055], [-95, -0.055]], 'blue', 0.4).area([[61, 0.2], [95, 0.2], [95, 0], [61, 0]], 'gold', 0.45);
    for (const s of [-1, 1]) c.line([[95 * s, 0.215], [95 * s, -0.055], [0, -0.055]], 'text', 1.8).line([[61 * s, 0.215], [61 * s, -0.01], [0, -0.01]], 'text', 1.8);
    c.line([[-150, 0], [150, 0]], 'muted', 1.2, '5 4').text('same pressure', [0, 0], 'muted', 0, -9);
    c.arrow([-115, 0], [-115, 0.16], 'blue', '0.160 m', -8, 0, 'end').arrow([115, 0], [115, 0.2], 'gold', '0.200 m', 8, 0, 'start');
    return c.text('water', [-78, 0.05], 'text').text('oil', [78, 0.05], 'text').done('A U-tube with water on the left and a lighter liquid on the right. Measured from the interface, the water stands 0.160 meters high and the lighter liquid 0.200');
  },
  jack() {
    const c = draw(205, 1, [180, 175]);
    c.area([[-120, 0], [120, 0], [120, 62], [40, 62], [40, 22], [-80, 22], [-80, 62], [-120, 62]], 'blue', 0.3).line([[-120, 130], [-120, 0], [120, 0], [120, 130]], 'text', 2).line([[-80, 130], [-80, 22], [40, 22], [40, 130]], 'text', 2);
    c.box([-100, 68], 38, 12).box([80, 68], 78, 12);
    c.arrow([-100, 101], [-100, 76], 'red', '*F*', 11, 0).arrow([80, 76], [80, 174], 'green', '4*F*', 16, 0);
    c.arrow([-145, 68], [-145, 28], 'yellow', '4*x*', -14, 0).arrow([142, 60], [142, 70], 'yellow', '*x*', 12, 0);
    return c.text('*d*', [-100, 48], 'text').text('2*d*', [80, 48], 'text').text('one pressure', [-20, 10], 'blue').done('A hydraulic jack. The large piston has twice the diameter of the small one, so it feels four times the force and moves a quarter as far');
  },
  waterline() {
    const c = draw(220, 1, [180, 60]);
    c.area([[-170, 0], [170, 0], [170, -135], [-170, -135]], 'blue', 0.13).line([[-170, 0], [170, 0]], 'blue', 1.6);
    c.box([-90, -12], 62, 70).box([85, -65], 62, 70);
    for (const x of [-110, -90, -70]) c.arrow([x, -47 - 38], [x, -47], 'green', '');
    for (const x of [65, 85, 105]) c.arrow([x, -100 - 34], [x, -100], 'green', '').arrow([x, -30 + 17], [x, -30], 'red', '');
    c.text('floating', [-90, 36], 'text', 0, -8).text('sunk', [90, 36], 'text', 0, -8);
    return c.text('draft *d*', [-130, -23], 'muted', -4, 0, 'end').text('*H*', [124, -65], 'muted', 6).done('A floating block, pushed up only on its bottom, and a sunk block, pushed up on the bottom harder than it is pushed down on the top');
  },
  pipeflow() {
    const c = draw(190, 1, [180, 90]);
    c.area([[-105, 40], [-75, 40], [-75, -40], [-105, -40]], 'yellow', 0.4).area([[30, 20], [150, 20], [150, -20], [30, -20]], 'yellow', 0.4);
    for (const s of [-1, 1]) c.line([[-170, 40 * s], [-45, 40 * s], [5, 20 * s], [172, 20 * s]], 'text', 2.2);
    c.arrow([-75, 0], [-45, 0], 'text', '*v*_1', 0, 14).arrow([30, 0], [150, 0], 'text', '*v*_2 = 4*v*_1', 0, 12);
    return c.text('*A*_1', [-90, 52], 'yellow').text('*A*_2 = *A*_1/4', [90, 34], 'yellow').text('the same volume passes each place in one second', [0, -72], 'yellow').done('A pipe that narrows to a quarter of its area. In one second a short fat slug passes the wide part and a slug four times as long passes the narrow part');
  },
  pressbars() {
    const c = draw(230, [1, 0.095], [40, 195]).line([[0, 0], [310, 0]], 'muted', 1.2);
    const cols = [[40, 'in the hose', [['pressure', 1620, 'blue'], ['speed, ½*ρv*²', 77, 'text']]], [190, 'at the nozzle, 10 m up', [['speed, ½*ρv*²', 1601, 'text'], ['height, *ρgh*', 98, 'purple']]]];
    for (const [x, name, parts] of cols) {
      let y = 0;
      for (const [label, v, hue] of parts) { c.area([[x, y], [x + 115, y], [x + 115, y + v], [x, y + v]], hue, 0.5); c.text(`${label}: ${v}`, [x + 57, v > 300 ? y + v / 2 : y + v], v > 300 ? 'text' : hue, 0, v > 300 ? 0 : -11); y += v; }
      c.text(name, [x + 57, 0], 'muted', 0, 14);
    }
    return c.line([[0, 1697], [315, 1697]], 'muted', 1, '4 4').text('kPa', [0, 1697], 'muted', 0, -11).done('Two stacks of the same height, 1697 kilopascals. In the hose it is almost all pressure. At the nozzle it is almost all speed, with a little height');
  },
  profile() {
    const c = draw(180, 1, [70, 90]).line([[-40, 60], [270, 60]], 'text', 2.4).line([[-40, -60], [270, -60]], 'text', 2.4).line([[-40, 0], [270, 0]], 'muted', 1, '6 5');
    for (const y of [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50]) c.arrow([0, y], [170 * (1 - (y / 60) ** 2), y], y ? 'blue' : 'yellow', '');
    c.line(range(-60, 60, 40).map((y) => [170 * (1 - (y / 60) ** 2), y]), 'blue', 1.8);
    return c.text('fastest', [190, 0], 'yellow', 4, -12, 'start').text('at rest at the wall', [60, 60], 'blue', 30, -10).done('Laminar flow in a pipe. The speeds make a parabola, zero at the walls and largest on the center line');
  },
  // Unit 11
  xva() {
    const c = draw(270, [195, 1], [50, 48]);
    const T = PI / 2;
    [[0, 0.02, (t) => 0.02 * cos(4 * t), '*x* (m)', 'yellow'], [-85, 0.08, (t) => -0.08 * sin(4 * t), '*v* (m/s)', 'text'], [-170, 0.32, (t) => -0.32 * cos(4 * t), '*a* (m/s²)', 'red']].forEach(([y0, top, g, name, hue]) => {
      c.line([[0, y0], [1.5, y0]], 'muted', 1).line([[0, y0 - 32], [0, y0 + 32]], 'muted', 1.2).line(range(0, 1.5, 90).map((t) => [t, y0 + (28 * g(t)) / top]), hue, 2.4);
      c.text(String(top), [0, y0 + 28], 'muted', -6, 0, 'end').text(`−${top}`, [0, y0 - 28], 'muted', -6, 0, 'end').text(name, [0, y0 + 32], hue, 6, -6, 'start');
    });
    for (const [f, k] of [[T / 4, '¼*T*'], [T / 2, '½*T*'], [(3 * T) / 4, '¾*T*']]) c.line([[f, 34], [f, -204]], 'muted', 1, '3 5').text(k, [f, -204], 'muted', 0, 9);
    return c.done('Position, velocity and acceleration of the block over one cycle. The speed is greatest where the position is zero, and the acceleration is opposite to the position');
  },
  shadow() {
    const c = draw(230, 82, [150, 105]);
    const p = pol(1, 50);
    c.ring([0, 0], 1).line([[-1.25, 0], [1.25, 0]], 'muted', 1.2).line([[0, 0], p], 'text', 1.8).line([p, [p[0], -1.2]], 'muted', 1.2, '4 4').dot(p, 'text', 5).arc([0, 0], 0.28, 0, 50).text('*ωt*', pol(0.42, 24), 'text', 4);
    c.line([[-1, -1.2], [1, -1.2]], 'muted', 1.2).dot([p[0], -1.2], 'yellow', 6).text('*x* = *A* cos *ωt*', [p[0], -1.2], 'yellow', 12, 14).text('−*A*', [-1, -1.2], 'muted', -10).text('*A*', [1, -1.2], 'muted', 10).text('*A*', [p[0] / 2, p[1] / 2], 'text', -8, -8);
    return c.arrow(p, add(p, pol(0.55, 140)), 'green', '*Aω*', 26, -2).done('A point going around a circle at a steady rate. Its shadow on a line below moves back and forth as A cosine omega t');
  },
  springwell() {
    const c = draw(220, [68, 21], [180, 178]);
    const U = (x) => 1.6 * x * x;
    c.line([[-2.3, 0], [2.4, 0]], 'muted', 1.2).line(range(-2.12, 2.12, 60).map((x) => [x, U(x)]), 'blue', 2.6).line([[-2, 6.4], [2, 6.4]], 'yellow', 2.2).dot([-2, 6.4], 'yellow', 5).dot([2, 6.4], 'yellow', 5);
    c.line([[1, 0], [1, U(1)]], 'blue', 3).line([[1, U(1)], [1, 6.4]], 'text', 3).text('*U* = 1.6 mJ', [1, 0.8], 'blue', 6, 0, 'start').text('*K* = 4.8 mJ', [1, 4.3], 'text', -6, 0, 'end').text('*E* = 6.4 mJ', [0, 6.4], 'yellow', 0, -11);
    for (const x of [-2, -1, 1, 2]) c.text(String(x).replace('-', '−'), [x, 0], 'muted', 0, 14);
    return c.text('*x* (cm)', [0, 0], 'muted', 0, 14).done('The energy of the block and spring. The potential energy is a parabola. The total is a level line at 6.4 millijoules, and the gap between them is the kinetic energy');
  },
  bobforces() {
    const c = draw(235, 1, [150, 22]);
    const [L, th] = [150, 32];
    const p = pol(L, th - 90);
    const W = 62;
    c.line([[-46, 0], [46, 0]], 'muted', 3).line([[0, 0], [0, -190]], 'muted', 1, '4 4').line([[0, 0], p], 'text', 1.8).arc([0, 0], 46, -90, th - 90).text('*θ*', pol(60, th / 2 - 90)).line(range(-90 - th, th - 90, 30).map((d) => pol(L, d)), 'muted', 1, '3 5');
    const along = add(p, pol(W * sin(th * DEG), th - 180));
    const out = add(p, pol(W * cos(th * DEG), th - 90));
    c.arrow(p, add(p, [0, -W]), 'blue', '*mg*', 0, 40).arrow(p, add(p, pol(-W * cos(th * DEG) * 1.15, th - 90)), 'green', '*F_T*', 16, 4).arrow(p, along, 'yellow', '*mg* sin *θ*', -48, -12).line([along, add(p, [0, -W]), out], 'muted', 1, '3 4').line([p, out], 'blue', 1.4, '3 3');
    return c.dot(p, 'text', 8).text('*L*', pol(L * 0.62, th - 90), 'text', 10, -4).done('A pendulum bob at an angle. The string cancels the part of the weight along it. The part across it, m g sine theta, pulls the bob back to the middle');
  },
  bigangle() {
    const agm = (a, b) => { for (let i = 0; i < 30; i += 1) [a, b] = [(a + b) / 2, sqrt(a * b)]; return a; };
    const T = (d) => 1 / agm(1, cos((d * DEG) / 2));
    const c = draw(215, [1.9, 380], [48, 178 + 380]).axes([0, 155], [1, 1.4], '', '*T* / *T*_0', [], []);
    c.line([[0, 1], [155, 1]], 'muted', 1.2);
    for (const d of [30, 60, 90, 120]) c.text(`${d}°`, [d, 1], 'muted', 0, 15);
    for (const v of [1, 1.1, 1.2, 1.3]) c.text(String(v), [0, v], 'muted', -6, 0, 'end');
    c.line(range(0, 124, 80).map((d) => [d, T(d)]), 'yellow', 2.6).line(range(0, 144, 60).map((d) => [d, 1 + (d * DEG) ** 2 / 16]), 'red', 1.8, '5 4').dot([60, T(60)], 'yellow', 5).text('60°: 7% longer', [60, T(60)], 'yellow', -10, -8, 'end').text('exact', [118, T(118)], 'yellow', -14, -8, 'end').text('1 + *θ*²/16', [132, 1.25], 'red', 6, 8, 'start');
    return c.text('starting angle', [155, 1], 'muted', 0, 28, 'end').done('The period of a pendulum against its starting angle. It is flat for small swings, 7 percent longer at 60 degrees, and the first correction falls behind past about 90');
  },
  ringing() {
    const c = draw(230, [140, 18], [42, 105]).line([[0, 0], [2.1, 0]], 'muted', 1.2).line([[0, -5.2], [0, 5.4]], 'muted', 1.2);
    const w = sqrt(99);
    const [p, q] = [-30 + sqrt(800), -30 - sqrt(800)];
    const t = range(0, 2.05, 150);
    c.line(t.map((s) => [s, 5 * Math.exp(-s)]), 'muted', 1.2, '5 4').line(t.map((s) => [s, -5 * Math.exp(-s)]), 'muted', 1.2, '5 4').line(t.map((s) => [s, 5 * Math.exp(-s) * (cos(w * s) + sin(w * s) / w)]), 'yellow', 2.4);
    c.line(t.map((s) => [s, 5 * (1 + 10 * s) * Math.exp(-10 * s)]), 'green', 2.4).line(t.map((s) => [s, (5 * (q * Math.exp(p * s) - p * Math.exp(q * s))) / (q - p)]), 'red', 2.4);
    c.text('*b* = 2: rings', [1.1, 4.6], 'yellow', 0, 0, 'start').text('*b* = 20: back soonest', [1.1, 3.7], 'green', 0, 0, 'start').text('*b* = 60: creeps back', [1.1, 2.8], 'red', 0, 0, 'start').text('5', [0, 5], 'muted', -8).text('*x* (cm)', [0, 5.4], 'muted', 8, -4, 'start');
    for (const s of [0.5, 1, 1.5]) c.text(String(s), [s, -5.2], 'muted', 0, 10);
    return c.text('*t* (s)', [2.1, -5.2], 'muted', 6, 10, 'end').done('The same mass and spring let go with three amounts of damping. The lightest rings inside a falling envelope, the critical one returns fastest without crossing, and the heaviest creeps back');
  },
  peaks() {
    const A = (w, b) => 200 / sqrt((100 - w * w) ** 2 + (b * w) ** 2);
    const c = draw(220, [14.5, 3.9], [44, 182]).axes([0, 20], [0, 42], '*ω* (rad/s)', '*A* (cm)', [5, 10, 15], [10, 20, 30, 40]);
    for (const [b, hue] of [[0.5, 'yellow'], [1, 'gold'], [2, 'red']]) c.line([...range(0, 9, 40), ...range(9.05, 11, 60), ...range(11.1, 20, 40)].map((w) => [w, A(w, b)]), hue, 2.2);
    c.text('*b* = 0.5', [10, 40], 'yellow', 10, 4, 'start').text('*b* = 1', [10.35, 20], 'gold', 10, 0, 'start').text('*b* = 2', [11, 10], 'red', 8, 0, 'start').dot([0, 2], 'text', 4).text('*F*_0/*k* = 2', [0, 2], 'text', 10, -12, 'start');
    return c.done('Steady amplitude against drive frequency for three amounts of damping. All three peak at the natural frequency, 10 radians a second, and halving the damping doubles the peak');
  },
  towersway() {
    const c = draw(235, 1, [180, 212]);
    const lean = (x, y) => [x + 0.0011 * y * y, y];
    const wall = (x) => range(0, 178, 24).map((y) => lean(x, y));
    c.line([[-120, 0], [120, 0]], 'muted', 2).line([[-26, 0], [-26, 178], [26, 178], [26, 0]], 'muted', 1, '4 4').area([...wall(-26), ...wall(26).reverse()], 'blue', 0.16).line(wall(-26), 'blue', 2).line(wall(26), 'blue', 2).line([lean(-26, 178), lean(26, 178)], 'blue', 2);
    const top = lean(0, 168);
    const end = add(top, pol(70, -122));
    c.line([top, end], 'yellow', 8).dot(top, 'text', 5).arrow([64, 190], [112, 190], 'blue', 'the tower sways right', 0, -12).arrow(add(end, [-8, 0]), add(end, [-50, 4]), 'yellow', 'the beam swings left', -74, 18);
    return c.text('the lean is drawn larger', [0, 0], 'muted', 0, 12).done('A tower leaning to the right while the beam hung inside its top swings to the left');
  },
  // Unit 12
  snaps() {
    const c = draw(190, [44, 44], [30, 92]);
    const y = (x, t) => sin((2 * PI * x) / 3 - t);
    c.line([[0, 0], [7.2, 0]], 'muted', 1).line(range(0, 7.2, 120).map((x) => [x, y(x, 0)]), 'muted', 2, '5 4').line(range(0, 7.2, 120).map((x) => [x, y(x, PI / 3)]), 'blue', 2.6);
    c.arrow([0.75, 1], [1.25, 1], 'text', '*v* Δ*t*', 0, -12).dot([5, y(5, 0)], 'muted', 4).dot([5, y(5, PI / 3)], 'yellow', 5).arrow([5, y(5, 0)], [5, y(5, PI / 3) + 0.1], 'yellow', '');
    c.arrow([5.25, -1.42], [2.25, -1.42], 'text', '').arrow([2.25, -1.42], [5.25, -1.42], 'text', '*λ*', 0, 12);
    return c.text('this piece only moves up or down', [5, 1], 'yellow', 6, -14).done('Two snapshots of one wave, a sixth of a period apart. The crest has moved to the right. One marked piece of rope has moved only up or down');
  },
  twoviews() {
    const c = draw(262, [1, 180], [46, 56]);
    [[0, 100, '*x* (m)', '1.00 m', '*λ*', 'the whole rope at one time', [], 'blue'], [-0.76, 60, '*t* (s)', '4.00 s', '*T*', 'one place on the rope, over time', [2, 4], 'yellow']].forEach(([y0, kx, xn, , sym, title, ticks, hue], i) => {
      const [k, end] = i ? [2 * PI / 4, 4.8] : [2 * PI, 2.85];
      const s = i ? 60 : 100;
      const g = (x) => 0.2 * sin(k * x) * (i ? -1 : 1);
      c.line([[0, y0], [s * end, y0]], 'muted', 1.2).line([[0, y0 - 0.23], [0, y0 + 0.23]], 'muted', 1.2).line(range(0, end, 110).map((x) => [s * x, y0 + g(x)]), hue, 2.4);
      for (const v of ticks) c.text(String(v), [s * v, y0], 'muted', 0, 14);
      c.text(xn, [s * end, y0], 'muted', 0, -11, 'end').text('0.2', [0, y0 + 0.2], 'muted', -6, 0, 'end').text(title, [0, y0 + 0.23], hue, 8, -8, 'start');
      const a = i ? 3 : 0.75;
      const w = i ? 1.8 : 1;
      if (i) c.arrow([0, y0 - 0.27], [s * 4, y0 - 0.27], 'text', '').arrow([s * 4, y0 - 0.27], [0, y0 - 0.27], 'text', `*T* = 4.00 s`, 0, 13); else c.arrow([s * a, y0 - 0.26], [s * (a + w), y0 - 0.26], 'text', '').arrow([s * (a + w), y0 - 0.26], [s * a, y0 - 0.26], 'text', `${sym} = 1.00 m`, 0, 13);
    });
    return c.done('The same wave drawn two ways. Against position, one cycle is the wavelength, 1.00 meter. Against time at one place, one cycle is the period, 4.00 seconds');
  },
  stringbit() {
    const c = draw(175, 1, [180, 60]);
    const y = (x) => -0.0035 * x * x;
    c.line(range(-160, 160, 60).map((x) => [x, y(x)]), 'muted', 2).line(range(-62, 62, 30).map((x) => [x, y(x)]), 'yellow', 5);
    for (const s of [-1, 1]) {
      const p = [62 * s, y(62)];
      const u = [1, -0.007 * 62];
      const n = 74 / hypot(...u);
      const q = [p[0] + s * n, p[1] + n * u[1]];
      c.arrow(p, q, 'green', '*F*', 8 * s, -10).line([[p[0], p[1]], [p[0], q[1]], q], 'muted', 1, '3 4').arrow(p, [p[0], q[1]], 'red', '', 0, 0);
    }
    c.arrow([0, -4], [0, -66], 'red', 'net force', 32, 14);
    return c.text('*μ* d*x*', [0, 0], 'yellow', 0, -14).text('the sideways parts cancel', [0, -96], 'muted').done('A short curved piece of string with a tension along the string at each end. The horizontal parts cancel and both ends pull down, toward the inside of the curve');
  },
  passpulses() {
    const c = draw(265, [44, 13], [180, 52]);
    const g = (x) => Math.exp(-((x / 0.55) ** 2));
    [[-2, 'before'], [-0.35, 'add the heights'], [2, 'after']].forEach(([s, name], i) => {
      const y0 = -6.6 * i;
      const one = (x) => 3 * g(x - s);
      const two = (x) => -2 * g(x + s);
      const xs = range(-3.9, 3.9, 130);
      if (i === 1) c.line(xs.map((x) => [x, y0 + one(x)]), 'blue', 1.6, '4 3').line(xs.map((x) => [x, y0 + two(x)]), 'gold', 1.6, '4 3').line(xs.map((x) => [x, y0 + one(x) + two(x)]), 'yellow', 3);
      else c.line(xs.filter((x) => x * s >= 0).map((x) => [x, y0 + one(x)]), 'blue', 2.8).line(xs.filter((x) => x * s <= 0).map((x) => [x, y0 + two(x)]), 'gold', 2.8).arrow([s + 0.45, y0 + 1.7], [s + 1.15, y0 + 1.7], 'blue', '').arrow([-s - 0.45, y0 - 1.3], [-s - 1.15, y0 - 1.3], 'gold', '');
      c.text(name, [-3.9, y0], i === 1 ? 'yellow' : 'muted', 0, 14, 'start');
    });
    return c.done('A tall upright pulse and a smaller upside-down pulse move toward each other, add as they cross, and leave with their own shapes');
  },
  addthree() {
    const c = draw(290, [34, 17], [96, 48]);
    [[0, 'in step', '2*A*'], [2 * PI / 3, '120° apart', '*A*'], [PI, 'half a cycle', '0']].forEach(([p, name, sum], i) => {
      const y0 = -5.4 * i;
      const xs = range(0, 7.4, 110);
      const f = (x, q) => sin((2 * PI * x) / 3.4 + q);
      c.line([[0, y0], [7.4, y0]], 'muted', 1).line(xs.map((x) => [x, y0 + f(x, 0) + (i ? 0 : 0.05)]), 'blue', 1.8).line(xs.map((x) => [x, y0 + f(x, p) - (i ? 0 : 0.05)]), 'gold', 1.8, i ? '' : '6 5').line(xs.map((x) => [x, y0 + f(x, 0) + f(x, p)]), 'yellow', 3);
      c.text(name, [0, y0], 'text', -10, -8, 'end').text(`sum: ${sum}`, [0, y0], 'yellow', -10, 8, 'end');
    });
    return c.done('Two equal waves and their sum at three phases. In step the sum is twice as tall. A third of a cycle apart it is as tall as one wave. Half a cycle apart it is flat');
  },
  phasecurve() {
    const c = draw(195, [0.8, 68], [44, 160]).axes([0, 370], [0, 2.1], '', '*A*_{sum} / *A*', [], [1, 2]);
    for (const d of [90, 180, 270, 360]) c.text(`${d}°`, [d, 0], 'muted', 0, 14);
    c.line([[0, 1], [370, 1]], 'muted', 1, '4 4').line(range(0, 360, 120).map((d) => [d, 2 * Math.abs(cos((d * DEG) / 2))]), 'yellow', 2.6);
    for (const d of [120, 240]) c.dot([d, 1], 'text', 5);
    return c.dot([180, 0], 'text', 5).text('one wave alone', [372, 1], 'muted', 0, 12, 'end').text('120°', [120, 1], 'text', 8, -10, 'start').text('phase difference', [370, 0], 'muted', 0, 28, 'end').done('The amplitude of the sum against the phase difference. It is 2A at zero, A at 120 degrees, zero at 180, and back to 2A at 360');
  },
  modes() {
    const c = draw(252, [230, 26], [32, 38]);
    [1, 2, 3].forEach((n, i) => {
      const y0 = -2.9 * i;
      for (const s of [1, -1]) c.line(range(0, 1, 80).map((x) => [x, y0 + s * sin(n * PI * x)]), 'yellow', s > 0 ? 2.6 : 1.4, s > 0 ? '' : '4 4');
      for (let k = 0; k <= n; k += 1) c.dot([k / n, y0], 'text', 5);
      c.text(`*λ* = ${['2*L*', '*L*', '2*L*/3'][i]}`, [1, y0], 'text', 18, -8, 'start').text(['*f*_1', '2*f*_1', '3*f*_1'][i], [1, y0], 'yellow', 18, 10, 'start');
    });
    return c.text('nodes are the white dots', [0.5, -7.2], 'muted', 0, 8).done('The first three standing waves on a string tied at both ends. One, two and three half wavelengths fit, with a node at each end');
  },
  // Unit 13
  squeeze() {
    const c = draw(222, [1, 1], [24, 52]);
    const k = (2 * PI) / 130;
    const s = (x) => 9 * sin(k * x);
    for (let x = 0; x <= 312; x += 6.5) if (x + s(x) < 317) c.line([[x + s(x), 24], [x + s(x), -24]], 'text', 1.4);
    c.line([[-6, 27], [318, 27]], 'muted', 2).line([[-6, -27], [318, -27]], 'muted', 2).line([[0, -110], [312, -110]], 'muted', 1.2).line(range(0, 312, 120).map((x) => [x, -110 - 34 * cos(k * x)]), 'blue', 2.6);
    for (const x of [65, 195]) c.line([[x, -30], [x, -76]], 'muted', 1, '3 4');
    return c.text('squeezed', [65, 27], 'blue', 0, -9).text('thinned', [130, 27], 'muted', 0, -9).text('pressure above the background', [130, -152], 'blue', 0, 8).arrow([238, 38], [298, 38], 'text', '*v*', 0, -10).done('Slices of air in a tube, crowded in some places and thinned in others. The pressure below is high where the slices crowd');
  },
  spread() {
    const c = draw(205, 1, [40, 108]);
    const face = (x, h) => [[x - h * 0.42, -h * 0.78], [x - h * 0.42, h * 1.22], [x + h * 0.42, h * 0.78], [x + h * 0.42, -h * 1.22]];
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const [one, four] = [face(120, 34), face(240, 68)];
    for (const p of four) c.line([[0, 0], p], 'muted', 1, '4 4');
    c.area(four, 'yellow', 0.2).line([...four, four[0]], 'yellow', 2).line([mix(four[0], four[1], 0.5), mix(four[3], four[2], 0.5)], 'yellow', 1.4).line([mix(four[1], four[2], 0.5), mix(four[0], four[3], 0.5)], 'yellow', 1.4).area(one, 'yellow', 0.5).line([...one, one[0]], 'yellow', 2);
    return c.dot([0, 0], 'text', 7).text('source', [0, 0], 'text', 0, 18).text('*r*', [120, 0], 'text', 0, 60).text('one square: *I*', [105, 0], 'yellow', -22, -58).text('2*r*', [240, 0], 'text', 52, 74).text('four squares: *I*/4', [300, 90], 'yellow', 8, -6, 'end').done('Sound from a point fills one square at distance r and four such squares at twice the distance, so its intensity there is a quarter');
  },
  pipes() {
    const c = draw(265, [120, 1], [28, 48]);
    [[0, true, [1, 3, 5], 'one end closed'], [1.6, false, [1, 2, 3], 'both ends open']].forEach(([x0, shut, list, title]) => {
      c.text(title, [x0 + 0.5, 34], 'text', 0, -4);
      list.forEach((n, i) => {
        const y0 = -76 * i;
        c.line([[x0, y0 + 22], [x0 + 1, y0 + 22]], 'muted', 2).line([[x0, y0 - 22], [x0 + 1, y0 - 22]], 'muted', 2);
        if (shut) c.line([[x0 + 1, y0 + 24], [x0 + 1, y0 - 24]], 'text', 5);
        const k = (n * PI) / (shut ? 2 : 1);
        for (const s of [1, -1]) c.line(range(0, 1, 60).map((u) => [x0 + u, y0 + 18 * s * cos(k * u)]), 'yellow', s > 0 ? 2.4 : 1.3, s > 0 ? '' : '4 4');
        c.text(shut ? `${n === 1 ? '' : n}*f*_1 = ${n === 1 ? '' : n}*v*/4*L*` : `${n === 1 ? '' : n}*f*_1 = ${n === 1 ? '' : n}*v*/2*L*`, [x0 + 0.5, y0 - 22], 'yellow', 0, 13);
      });
    });
    return c.done('The first three patterns in a pipe closed at one end, with 1, 3 and 5 quarter waves, and in a pipe open at both ends, with 1, 2 and 3 half waves. The curves show how far the air swings');
  },
  quiet() {
    const c = draw(230, 40, [58, 96]);
    const P = [6, 0];
    c.line([[0, 0], P], 'muted', 1, '5 4').line([[0, 2.2], [0, -3.2]], 'muted', 1).line([[0, 2], P], 'blue', 2.2).line([[0, -3], P], 'gold', 2.2).box([0, 2], 14, 18).box([0, -3], 14, 18).dot(P, 'yellow', 6);
    return c.text('2.00 m', [0, 1], 'muted', -10, 0, 'end').text('3.00 m', [0, -1.5], 'muted', -10, 0, 'end').text('6.325 m', [2.4, 1.2], 'blue', 20, -16).text('6.708 m', [3, -1.5], 'gold', 32, 14).text('first quiet point', P, 'yellow', -4, -30).text('6.00 m', [2.4, 0], 'muted', 0, 12).done('Two speakers and the first quiet point on the line between them. The two paths are 6.325 and 6.708 meters, half a wavelength apart');
  },
  beatsum() {
    const c = draw(205, [300, 32], [36, 96]);
    const [f1, f2] = [20, 24];
    c.line([[0, 0], [1.03, 0]], 'muted', 1).line(range(0, 1, 420).map((t) => [t, sin(2 * PI * f1 * t) + sin(2 * PI * f2 * t)]), 'yellow', 1.5);
    for (const s of [1, -1]) c.line(range(0, 1, 160).map((t) => [t, 2 * s * Math.abs(cos(PI * (f2 - f1) * t))]), 'text', 1.6, '5 3');
    c.arrow([0.25, 2.35], [0.5, 2.35], 'blue', '').arrow([0.5, 2.35], [0.25, 2.35], 'blue', '1/|*f*_2 − *f*_1|', 0, -11);
    for (const t of [0.25, 0.5, 0.75, 1]) c.text(String(t), [t, -2], 'muted', 0, 14);
    return c.text('*t* (s)', [1.03, -2], 'muted', 0, 28, 'end').text('20 Hz and 24 Hz: four beats a second', [0, -2], 'text', 0, 28, 'start').done('The sum of a 20 hertz and a 24 hertz tone. It swells and fades four times a second inside its envelope');
  },
  crests() {
    const c = draw(240, 20, [220, 106]);
    for (let i = 1; i <= 5; i += 1) c.ring([-0.5 * i, 0], i, 'blue', 1.6).dot([-0.5 * i, 0], 'muted', 2.5);
    c.arrow([0, 0], [1.4, 0], 'text', '').dot([0, 0], 'yellow', 6);
    return c.text('far apart', [-7.5, 0], 'gold', -6, 0, 'end').text('close together', [2.5, 0], 'green', 6, 0, 'start').text('the source moves at half the speed of sound', [-2, 0], 'text', 0, 118).done('Crests sent out by a source that moves right at half the speed of sound. They crowd together ahead of it and spread apart behind it');
  },
  machcone() {
    const c = draw(246, 22, [308, 102]);
    const l = 8.6;
    for (let i = 1; i <= 4; i += 1) c.ring([-2 * i, 0], i, 'blue', 1.5).dot([-2 * i, 0], 'muted', 2.5);
    for (const s of [-1, 1]) c.line([[0, 0], pol(l, 180 + 30 * s)], 'red', 2.6);
    const t = pol(2 * 3 * cos(30 * DEG), 150);
    c.line([[-6, 0], [0, 0]], 'muted', 1.2, '4 4').line([[-6, 0], t], 'text', 2).arc([0, 0], 1.5, 150, 180).text('*θ*', pol(2, 165)).text('*vt*', [(-6 + t[0]) / 2, t[1] / 2], 'text', -12, 0).arrow([-3, -5.1], [-6, -5.1], 'text', '').arrow([-3, -5.1], [0, -5.1], 'text', '').text('*v_s t*', [-3, -5.1], 'text', 0, 15);
    return c.arrow([0, 0], [1.5, 0], 'text', '').dot([0, 0], 'yellow', 6).done('A source at twice the speed of sound. It is ahead of all its crests, which touch a cone with a half-angle of 30 degrees');
  },
};

const dir = new URL('../src/notes/content/', import.meta.url);
const check = process.argv.includes('--check');
const seen = new Set();
let stale = 0;
for (const file of fs.readdirSync(dir)) {
  const before = fs.readFileSync(new URL(file, dir), 'utf8');
  const after = before.replace(/<!-- fig:([\w-]+) -->[\s\S]*?<!-- \/fig -->/g, (_, name) => {
    if (!F[name]) throw new Error(`${file}: no figure "${name}"`);
    seen.add(name);
    return `<!-- fig:${name} -->${F[name]()}<!-- /fig -->`;
  });
  if (after === before) continue;
  stale++;
  if (check) console.error(`${file}: a figure is out of date. Run npm run figures.`);
  else fs.writeFileSync(new URL(file, dir), after);
}
const unused = Object.keys(F).filter((name) => !seen.has(name));
if (unused.length) console.error(`figures: not in the notes: ${unused.join(', ')}`);
console.log(`figures: ${seen.size} drawn, ${stale} file${stale === 1 ? '' : 's'} ${check ? 'stale' : 'written'}`);
if (unused.length || (check && stale)) process.exit(1);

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

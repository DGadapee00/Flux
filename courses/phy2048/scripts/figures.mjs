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

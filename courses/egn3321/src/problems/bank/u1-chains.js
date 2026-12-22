/**
 * Unit 1, problems that join two ideas: a train held to a speed limit, a kick over a bar, a throw aimed at a
 * mark, how sharply a flight bends, braking into a bend, one car passing another, two ships, and an aircraft
 * in a wind. Then four questions with no sums. The second method of each steps or searches; none solves the
 * same equation again.
 */
import { integrate } from '@flux/subjects/math/ode.js';
import { radiusOfCurvature } from '@flux/subjects/mechanics/path.js';
import { createRoad } from '@flux/subjects/mechanics/road.js';
import { G, choice, kase, num, problem, range } from '../kit.js';

const { abs, atan2, cos, hypot, max, sin, sqrt, tan, PI } = Math;
const DEG = PI / 180;
const BAR = 3.048;

/** A choice part whose options each carry a `why`. */
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
/** The least of f on [a, b]: a coarse search, then a finer one round the best point. */
function least(f, a, b) {
  let best = a;
  for (let pass = 0; pass < 4; pass++) {
    const step = (b - a) / 2000;
    for (let i = 0; i <= 2000; i++) if (f(a + i * step) < f(best)) best = a + i * step;
    [a, b] = [best - step, best + step];
  }
  return best;
}
/** Where g changes sign on [a, b], by halving. */
function root(g, a, b) {
  const s = Math.sign(g(a));
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (Math.sign(g(m)) === s) a = m; else b = m; }
  return (a + b) / 2;
}
const fly = (vx, vy, h, t) => { const [x, y, u, w] = integrate((_, [, , p, q]) => [p, q, 0, -G], 0, [0, h, vx, vy], t, 64).end; return { x, y, vx: u, vy: w }; };

/** Speed up at a1, hold the limit if it is reached, brake at a2. */
function hop({ a1, a2, D, lim }) {
  const need = ((lim * lim) / 2) * (1 / a1 + 1 / a2);
  const vTop = need <= D ? lim : sqrt((2 * D) / (1 / a1 + 1 / a2));
  const hold = need <= D ? (D - need) / lim : 0;
  return { vTop, hold, time: vTop / a1 + hold + vTop / a2 };
}
/** The car gains L on the truck: from the same speed, or w faster to begin with. */
const gain = ($) => ({ w: $.first === 'faster' ? $.w : 0 });
function pass($) {
  const { w } = gain($);
  const t = (-w + sqrt(w * w + 2 * $.a * $.L)) / $.a;
  return { t, road: $.L + $.v * t };
}
/** Two ships: A goes east from the origin. B starts D away, north and steaming south, or east and steaming north. */
const ships = ($) => ($.where === 'north'
  ? { r: { x: 0, y: $.D }, v: { x: -$.va, y: -$.vb } }
  : { r: { x: $.D, y: 0 }, v: { x: -$.va, y: $.vb } });
/** Wind from the west has no part along the track. From the north-west it also pushes the aircraft back. */
const wind = ($) => ($.from === 'west' ? { x: $.w, y: 0 } : { x: $.w * sin(45 * DEG), y: -$.w * cos(45 * DEG) });
function track($) {
  const { x, y } = wind($);
  const beta = Math.asin(x / $.u);
  return { beta, ground: $.u * cos(beta) + y };
}
/** Flight at the instant asked: the top, or t seconds after launch. */
function flightAt($) {
  const [vx, vy] = [$.v0 * cos($.th * DEG), $.v0 * sin($.th * DEG)];
  const t = $.when === 'top' ? vy / G : $.t;
  const w = vy - G * t;
  const v = hypot(vx, w);
  return { t, vx, vy: w, v, rho: v ** 3 / (G * vx) };
}
const approach = ($) => { const v = sqrt($.v0 ** 2 - 2 * $.b * $.d); return { v, an: v * v / $.R, a: hypot($.b, (v * v) / $.R) }; };
const bendRoad = (R) => createRoad({ y: (x) => (x * x) / (2 * R), yp: (x) => x / R, ypp: () => 1 / R, x0: -1.6 * R, x1: 1.6 * R });

const WAYS = { level: 0, up: 30, down: -30 };
const landAt = (way) => { const vy = 12 * sin(WAYS[way] * DEG); return (vy + sqrt(vy * vy + 2 * G * 20)) / G; };
const SEEN = {
  thrown: { ax: 0, ay: 2, bx: 6, by: 5, vax: 5, vay: 6, vbx: -2, vby: 3, aax: 0, aay: -G, abx: 0, aby: -G, T: 1.2, names: { a: 'ball A', b: 'ball B' } },
  late: { ax: 0, ay: 20, bx: 2, by: 15.1, vax: 0, vay: 0, vbx: 0, vby: -G, aax: 0, aay: -G, abx: 0, aby: -G, T: 1, names: { a: 'stone A', b: 'stone B' } },
  runner: { ax: 0, ay: 0, bx: 0, by: 1.5, vax: 6, vay: 0, vbx: 2, vby: 9, aax: 0, aay: 0, abx: 0, aby: -G, T: 1.8, names: { a: 'runner', b: 'ball' } },
  pull: { ax: 0, ay: 0, bx: 20, by: 0, vax: 20, vay: 0, vbx: 20, vby: 0, aax: 0, aay: 0, abx: 2, aby: 0, T: 6, names: { a: 'you', b: 'the car ahead' } },
};
/** How B moves for someone riding with A, from three places along the relative path. */
function seenAs({ v, a }) {
  if (hypot(a.x, a.y) < 1e-6) return 'steady';
  return abs(v.x * a.y - v.y * a.x) < 1e-6 ? 'faster' : 'curve';
}
const S = { c: 9, k: 0.05, speed: 14 };
const SPOT = { tight: { x: PI / 2 / S.k, at: 0 }, middle: { x: 0, at: 0 }, brake: { x: 0, at: -2 } };
function pushOf(an, at) {
  if (an < 1e-3) return abs(at) < 1e-3 ? 'none' : 'back';
  return abs(at) < 1e-3 ? 'across' : 'both';
}
const LOOK = { far: 5, slant: 45, beside: 90 };
const share = (x) => (x > 0.98 ? 'true' : x < 0.02 ? 'zero' : 'low');

const chains = [
  problem({
    id: 'u1.12.limit',
    title: 'Two stations and a speed limit',
    exam: 'u1', ch: '12', lab: 'rectilinear', src: 'Hibbeler §12.3', topics: ['erratic', 'rectilinear'], principles: ['rect-kin'],
    // Structure: the stations are too close to reach the limit, or far enough to hold it.
    vars: {
      gap: choice(['near', 'close together'], ['far', 'far apart']),
      a1: range(0.8, 1.3, 0.1, 'm/s²'), a2: range(0.7, 1.2, 0.1, 'm/s²'), lim: range(18, 26, 2, 'm/s'),
      f: range(0.4, 0.8, 0.1), F: range(1.4, 2.6, 0.2),
    },
    derive($) {
      const need = (($.lim ** 2) / 2) * (1 / $.a1 + 1 / $.a2);
      const D = 10 * Math.round((need * ($.gap === 'near' ? $.f : $.F)) / 10);
      return { D, ...hop({ ...$, D }) };
    },
    text: (T, $) => String.raw`Two stations are ${$.D} m apart. A train can speed up at ${T.a1} m/s² and brake at ${T.a2} m/s², and the line limit is ${T.lim} m/s. Find the top speed it reaches and the shortest time from rest at one station to rest at the next.`,
    parts: [
      num('vTop', ($) => $.vTop, 'm/s', { label: 'top speed', traps: [[($) => sqrt(2 * $.a1 * $.D), 'That speeds up over the whole distance. The train must leave room to brake, and it may not pass the limit.']] }),
      num('time', ($) => $.time, 's', { label: 'shortest time', traps: [[($) => $.D / $.vTop, 'That does the whole trip at top speed. It starts and ends at rest.'], [($) => $.vTop / $.a1, 'That is only the time to reach top speed.']] }),
    ],
    level: 3,
    hints: [
      'Sketch v against t. The area under it is the distance between the stations.',
      'First suppose the train reaches the limit. Find the distance it needs to speed up to it and brake from it, and compare that with the distance there is.',
      'If there is room, the graph is a trapezoid with the limit as its flat top. If not, it is a triangle whose area is the whole distance.',
    ],
    steps: ($, sig) => [
      String.raw`Up to the limit and down again needs $\frac{v^2}{2a_1}+\frac{v^2}{2a_2} = ${sig((($.lim ** 2) / 2) * (1 / $.a1 + 1 / $.a2))}$ m.`,
      $.gap === 'near'
        ? String.raw`There are only ${$.D} m, so the graph is a triangle: $\frac{v^2}{2}\left(\frac1{a_1}+\frac1{a_2}\right) = ${$.D}$ gives $v = ${sig($.vTop)}$ m/s, under the limit.`
        : String.raw`There are ${$.D} m, so the train reaches ${sig($.lim)} m/s and holds it over the rest, for ${sig($.hold)} s.`,
      String.raw`$t = \frac{v}{a_1} + \frac{v}{a_2}${$.gap === 'near' ? '' : String.raw` + ${sig($.hold)}`} = ${sig($.time)}$ s.`,
    ],
    // Second: from every place, the fastest speed allowed by the start, the brakes and the limit; then sum ds/v.
    second($) {
      const v = (x) => Math.min($.lim, sqrt(2 * $.a1 * x), sqrt(2 * $.a2 * ($.D - x)));
      const top = v(least((x) => -v(x), 0, $.D));
      // x = D sin²u takes away the 1/√x at both ends.
      let time = 0;
      const n = 20000;
      for (let i = 0; i < n; i++) { const u = ((i + 0.5) * PI) / 2 / n; time += (2 * $.D * sin(u) * cos(u)) / v($.D * sin(u) ** 2); }
      return { vTop: top, time: (time * PI) / 2 / n };
    },
    sim: {
      scenario: 'cruise',
      setup(s, $) {
        const cuts = [[$.vTop / $.a1, $.a1], ...($.hold > 0 ? [[$.hold, 0]] : []), [$.vTop / $.a2, -$.a2]];
        let t = 0;
        s.pieces = cuts.map(([dt, a]) => { const p = { t0: t, t1: t + dt, coeff: [a] }; t += dt; return p; });
        s.t = t;
      },
      read: (c) => ({ vTop: c.vTop, time: c.t }),
    },
    cases: [kase('Hibbeler §12.3', { gap: 'near', a1: 1, a2: 1, lim: 20, f: 0.5, F: 2 }, { vTop: sqrt(200), time: 2 * sqrt(200) })],
  }),

  problem({
    id: 'u1.12.bar',
    title: 'Does the kick clear the bar?',
    exam: 'u1', ch: '12', lab: 'projectile', src: 'Hibbeler §12.6', topics: ['projectile'], principles: ['curv-kin'],
    vars: { v0: range(19, 27, 1, 'm/s'), th: range(25, 55, 5, '°'), x: range(30, 48, 2, 'm') },
    derive($) {
      const t = $.x / ($.v0 * cos($.th * DEG));
      return { t, y: $.x * tan($.th * DEG) - (G * t * t) / 2, vy: $.v0 * sin($.th * DEG) - G * t };
    },
    valid: ($) => $.y > 0.2 && abs($.y - BAR) > 0.3 && abs($.vy) > 0.5,
    text: (T) => String.raw`A football is kicked from the ground at ${T.v0} m/s, ${T.th}° above level, straight at the posts ${T.x} m away. The crossbar is 3.048 m high. Ignore the air. Find the ball's height and its upward velocity as it reaches the posts, and say whether it goes over.`,
    parts: [
      num('y', ($) => $.y, 'm', { label: 'height at the posts', traps: [[($) => $.x * tan($.th * DEG), 'That is the straight line it was aimed along. It falls ½gt² below that line.'], [($) => $.x * tan($.th * DEG) - (G * $.x ** 2) / (2 * $.v0 ** 2), 'The time to the posts comes from the across speed, v₀ cos θ, and not from v₀.']] }),
      num('vy', ($) => $.vy, 'm/s', { label: 'upward velocity there (negative if falling)', traps: [[($) => $.v0 * sin($.th * DEG), 'That is the upward velocity at the kick. Gravity has been taking 9.81 m/s from it every second since.']] }),
      pick('over', 'the kick', [
        ['over', 'goes over the bar', 'It does when the height at the posts is more than 3.048 m.'],
        ['under', 'passes under the bar', 'It does when the height at the posts is less than 3.048 m.'],
      ], ($) => ($.y > BAR ? 'over' : 'under')),
    ],
    level: 2,
    hints: ['The posts are a distance away, so the across motion tells you when the ball gets there.', String.raw`$t = x/(v_0\cos\theta)$. Put that time into $y = v_0\sin\theta\,t - \tfrac12gt^2$ and $v_y = v_0\sin\theta - gt$.`],
    steps: ($, sig) => [
      String.raw`Across: $t = ${sig($.x)}/(${sig($.v0)}\cos ${$.th}^\circ) = ${sig($.t)}$ s.`,
      String.raw`Up: $y = ${sig($.v0 * sin($.th * DEG))}(${sig($.t)}) - 4.905(${sig($.t)})^2 = ${sig($.y)}$ m and $v_y = ${sig($.vy)}$ m/s.`,
      `The bar is at 3.048 m, so the ball goes ${$.y > BAR ? 'over' : 'under'}.`,
    ],
    second($) {
      const f = fly($.v0 * cos($.th * DEG), $.v0 * sin($.th * DEG), 0, $.x / ($.v0 * cos($.th * DEG)));
      return { y: f.y, vy: f.vy, over: f.y > BAR ? 'over' : 'under' };
    },
    sim: {
      scenario: 'kick',
      setup(s, $) { Object.assign(s, { v0: $.v0, th: $.th, bar: { x: $.x, y: BAR }, t: $.t }); },
      read: (c) => ({ y: c.atBar, vy: c.vy, over: c.clear > 0 ? 'over' : 'under' }),
    },
    cases: [kase('Hibbeler §12.6', { v0: 20, th: 45, x: 30 }, { y: 30 - (G * 900) / 400, vy: 20 * Math.SQRT1_2 - (G * 30) / (20 * Math.SQRT1_2), over: 'over' })],
  }),

  problem({
    id: 'u1.12.aim',
    title: 'How hard to throw',
    exam: 'u1', ch: '12', lab: null, src: 'Hibbeler §12.6', topics: ['projectile'], principles: ['curv-kin'],
    // Structure: the mark is level with the throw, or a drop below it.
    vars: { from: choice(['level', 'level with'], ['roof', 'below']), D: range(15, 50, 5, 'm'), th: range(20, 60, 5, '°'), h0: range(6, 24, 3, 'm') },
    derive($) {
      const h = $.from === 'roof' ? $.h0 : 0;
      const t = sqrt((2 * ($.D * tan($.th * DEG) + h)) / G);
      return { h, t, v0: $.D / (t * cos($.th * DEG)) };
    },
    text: (T, $) => ($.from === 'roof'
      ? String.raw`A supply bag is launched from a roof at ${T.th}° above level. It must land on a mark ${T.D} m out and ${T.h0} m below the launch point. Ignore the air. Find the launch speed it needs and its time in the air.`
      : String.raw`A supply bag is launched at ${T.th}° above level. It must land on a mark ${T.D} m away, level with the launch point. Ignore the air. Find the launch speed it needs and its time in the air.`),
    parts: [
      num('v0', ($) => $.v0, 'm/s', { label: 'launch speed', traps: [[($) => ($.from === 'roof' ? sqrt((G * $.D) / sin(2 * $.th * DEG)) : sqrt((G * $.D) / sin($.th * DEG))), ($) => ($.from === 'roof' ? 'That is the speed for a mark level with the throw. The drop gives the bag longer in the air.' : 'The level range is v₀² sin 2θ / g, with 2θ and not θ.')]] }),
      num('t', ($) => $.t, 's', { label: 'time in the air', traps: [[($) => $.D / $.v0, 'Divide the distance by the across speed, v₀ cos θ, and not by the whole launch speed.']] }),
    ],
    level: 3,
    hints: ['You know where it lands, so write both motions at the landing instant. The unknowns are v₀ and t.', String.raw`Across, $v_0 t = D/\cos\theta$. Put that whole product into $y = v_0 t\sin\theta - \tfrac12gt^2$. Only $t$ is left.`],
    steps: ($, sig) => [
      String.raw`At landing $v_0t\cos\theta = ${sig($.D)}$ and $v_0t\sin\theta - 4.905t^2 = ${$.h ? `-${sig($.h)}` : 0}$.`,
      String.raw`Divide out $v_0t$: $${sig($.D)}\tan ${$.th}^\circ - 4.905t^2 = ${$.h ? `-${sig($.h)}` : 0}$, so $t = ${sig($.t)}$ s.`,
      String.raw`$v_0 = ${sig($.D)}/(${sig($.t)}\cos ${$.th}^\circ) = ${sig($.v0)}$ m/s.`,
    ],
    // Second: try launch speeds until one lands on the mark.
    second($) {
      const [c, s] = [cos($.th * DEG), sin($.th * DEG)];
      const time = (v) => (v * s + sqrt((v * s) ** 2 + 2 * G * $.h)) / G;
      const v0 = root((v) => v * c * time(v) - $.D, 0.5, 80);
      return { v0, t: time(v0) };
    },
    cases: [kase('Hibbeler §12.6', { from: 'level', D: 40, th: 45, h0: 6 }, { v0: sqrt(40 * G), t: sqrt(80 / G) })],
  }),

  problem({
    id: 'u1.12.flight-rho',
    title: 'How sharply a flight bends',
    exam: 'u1', ch: '12', lab: 'projectile', src: 'Hibbeler §12.7', topics: ['projectile', 'normal-tangential'], principles: ['curv-kin'],
    // Structure: at the top, where g is all across the path, or at another instant, where only part of it is.
    vars: { when: choice(['top', 'at the top of its flight'], ['later', 'some time after launch']), v0: range(16, 34, 2, 'm/s'), th: range(30, 65, 5, '°'), t: range(0.4, 1.2, 0.2, 's') },
    valid: ($) => $.when === 'top' || abs($.v0 * sin($.th * DEG) - G * $.t) > 2,
    text: (T, $) => String.raw`A ball leaves level ground at ${T.v0} m/s, ${T.th}° above level. Ignore the air. Find its speed and the radius of curvature of its path ${$.when === 'top' ? 'at the top of its flight' : String.raw`${T.t} s after launch`}.`,
    parts: [
      num('v', ($) => flightAt($).v, 'm/s', { label: 'speed', traps: [[($) => ($.when === 'top' ? $.v0 * sin($.th * DEG) : $.v0 - G * $.t), ($) => ($.when === 'top' ? 'That is the part that vanishes at the top. The across part, v₀ cos θ, is what is left.' : 'Gravity takes gt from the upward part only. Split the velocity first.')]] }),
      num('rho', ($) => flightAt($).rho, 'm', { label: 'radius of curvature', traps: [[($) => ($.when === 'top' ? $.v0 ** 2 / G : flightAt($).v ** 2 / G), ($) => ($.when === 'top' ? 'Use the speed at the top, and not the launch speed.' : 'Only the part of g square to the path bends it: a_n = g cos φ, where φ is the slope of the path there.')]] }),
    ],
    level: 3,
    hints: ['The only acceleration is g, straight down. The part of it square to the velocity is a_n = v²/ρ.', String.raw`If the path slopes at $\varphi$, then $a_n = g\cos\varphi = g\,v_x/v$.`],
    steps: ($, sig) => {
      const f = flightAt($);
      return [
        String.raw`$v_x = ${sig(f.vx)}$ m/s all the way. $v_y = ${$.when === 'top' ? 0 : sig(f.vy)}$ m/s, so $v = ${sig(f.v)}$ m/s.`,
        String.raw`$a_n = g\,v_x/v = ${sig((G * f.vx) / f.v)}$ m/s².`,
        String.raw`$\rho = v^2/a_n = ${sig(f.rho)}$ m.`,
      ];
    },
    // Second: y as a function of x, and the curvature formula.
    second($) {
      const [vx, vy] = [$.v0 * cos($.th * DEG), $.v0 * sin($.th * DEG)];
      const t = $.when === 'top' ? least((u) => -fly(vx, vy, 0, u).y, 0, 5) : $.t;
      const f = fly(vx, vy, 0, t);
      return { v: hypot(f.vx, f.vy), rho: radiusOfCurvature(tan($.th * DEG) - (G * f.x) / vx ** 2, -G / vx ** 2) };
    },
    sim: {
      scenario: 'level',
      setup(s, $) { Object.assign(s, { v0: $.v0, th: $.th, t: flightAt($).t }); },
      read: (c) => ({ v: c.speed, rho: c.rho }),
    },
    cases: [kase('Hibbeler §12.7', { when: 'top', v0: 20, th: 60, t: 1 }, { v: 10, rho: 100 / G })],
  }),

  problem({
    id: 'u1.12.bend-brake',
    title: 'Braking into a bend',
    exam: 'u1', ch: '12', lab: 'path-nt', src: 'Hibbeler §12.7', topics: ['normal-tangential'], principles: ['curv-kin', 'rect-kin'],
    // Structure: the driver brakes, or speeds up, on the way to the sharpest point.
    vars: { pedal: choice(['brake', 'brakes'], ['gas', 'speeds up']), v0: range(16, 26, 1, 'm/s'), b0: range(1.5, 3.5, 0.5, 'm/s²'), d: range(20, 40, 5, 'm'), R: range(50, 110, 10, 'm') },
    derive: ($) => ({ b: ($.pedal === 'brake' ? 1 : -1) * $.b0, ...approach({ ...$, b: ($.pedal === 'brake' ? 1 : -1) * $.b0 }) }),
    valid: ($) => $.v > 8 && $.an > 0.8 && $.an < 12,
    text: (T) => String.raw`A car is ${T.d} m, measured along the road, before the sharpest point of a bend. It is doing ${T.v0} m/s and ${T.pedal} at a steady ${T.b0} m/s² from there. The road's radius at the sharpest point is ${T.R} m. Find the car's speed at that point and the size of its acceleration there.`,
    parts: [
      num('v', ($) => $.v, 'm/s', { label: 'speed at the sharpest point', traps: [[($) => sqrt($.v0 ** 2 - $.b * $.d), 'The factor of 2 is missing: v² = v₀² + 2a_t d.'], [($) => sqrt($.v0 ** 2 + 2 * $.b * $.d), 'Check the sign of the acceleration along the road.']] }),
      num('a', ($) => $.a, 'm/s²', { label: 'size of the acceleration', traps: [[($) => $.v ** 2 / $.R, 'That is only the part across the road. The pedal still gives a part along it.'], [($) => $.v ** 2 / $.R + $.b0, 'The two parts are square to each other. Add their squares and take the root.']] }),
    ],
    level: 2,
    hints: ['Along the road this is straight-line motion with a steady acceleration, whatever the road does.', String.raw`$v^2 = v_0^2 + 2a_td$, then $a_n = v^2/\rho$, then $a = \sqrt{a_t^2+a_n^2}$.`],
    steps: ($, sig) => [
      String.raw`$v^2 = ${sig($.v0)}^2 ${$.b > 0 ? '-' : '+'} 2(${sig($.b0)})(${sig($.d)})$, so $v = ${sig($.v)}$ m/s.`,
      String.raw`Across the road, $a_n = v^2/\rho = ${sig($.an)}$ m/s². Along it, $${sig($.b0)}$ m/s².`,
      String.raw`$a = \sqrt{${sig($.b0)}^2 + ${sig($.an)}^2} = ${sig($.a)}$ m/s².`,
    ],
    // Second: step the drive in time until d metres have gone.
    second($) {
      const at = (t) => integrate((_, [, v]) => [v, -$.b], 0, [0, $.v0], t, 32).end;
      const t = root((u) => at(u)[0] - $.d, 1e-6, $.b > 0 ? $.v0 / $.b : 10);
      const v = at(t)[1];
      return { v, a: hypot($.b, (v * v) / $.R) };
    },
    sim: {
      scenario: 'parabola',
      setup(s, $) {
        const road = bendRoad($.R);
        Object.assign(s, { c: 1 / $.R, x: road.xAt(road.sAt(0) - $.d), speed: $.v0, at: -$.b, t: ($.v0 - $.v) / $.b });
      },
      read: (c) => ({ v: c.v, a: c.magA }),
    },
    cases: [kase('Hibbeler §12.7', { pedal: 'brake', v0: 25, b0: 2.5, d: 45, R: 100 }, { v: 20, a: hypot(2.5, 4) })],
  }),

  problem({
    id: 'u1.12.passing',
    title: 'Room to pass',
    exam: 'u1', ch: '12', lab: 'relative', src: 'Hibbeler §12.10', topics: ['relative', 'rectilinear'], principles: ['rel-motion', 'rect-kin'],
    // Structure: the car starts at the truck's speed, or already faster.
    vars: { first: choice(['same', 'at the same speed'], ['faster', 'already faster']), v: range(20, 30, 1, 'm/s'), a: range(0.8, 2, 0.2, 'm/s²'), L: range(40, 70, 5, 'm'), w: range(2, 6, 1, 'm/s') },
    text: (T, $) => String.raw`A truck holds ${T.v} m/s. A car behind it is ${$.first === 'faster' ? String.raw`${T.w} m/s faster` : 'at the same speed'} when it pulls out and speeds up at ${T.a} m/s². To pass and pull back in it must gain ${T.L} m on the truck. Find the time this takes and the length of road the car uses.`,
    parts: [
      num('t', ($) => pass($).t, 's', { label: 'time to pass', traps: [[($) => sqrt($.L / $.a), 'The gain is ½at², so the factor of 2 belongs in the root.'], [($) => $.L / $.v, 'Dividing by the truck’s speed treats the truck as parked. Use the car’s motion seen from the truck.']] }),
      num('road', ($) => pass($).road, 'm', { label: 'road the car uses', traps: [[($) => $.L, 'That is what the car gains on the truck. The road also carries the truck’s own travel in that time.'], [($) => $.v * pass($).t, 'That is how far the truck goes. The car goes further by the distance it gains.']] }),
    ],
    level: 2,
    hints: ['Ride with the truck. How does the car move, seen from there?', String.raw`Seen from the truck the car starts at $v_{rel}$ and speeds up at $a$, so it gains $v_{rel}t+\tfrac12at^2$. Then add the truck's own $vt$ for the road.`],
    steps: ($, sig) => {
      const p = pass($);
      return [
        String.raw`Seen from the truck: $${$.first === 'faster' ? `${sig($.w)}t + ` : ''}\tfrac12(${sig($.a)})t^2 = ${sig($.L)}$, so $t = ${sig(p.t)}$ s.`,
        String.raw`The truck goes $${sig($.v)}(${sig(p.t)}) = ${sig($.v * p.t)}$ m in that time.`,
        String.raw`The car goes ${sig($.L)} m more: ${sig(p.road)} m.`,
      ];
    },
    // Second: both cars on the road, stepped until the gap has closed.
    second($) {
      const go = (t) => integrate((_, [, v]) => [v, $.a], 0, [0, $.v + gain($).w], t, 32).end[0];
      const t = root((u) => go(u) - $.v * u - $.L, 1e-6, 60);
      return { t, road: go(t) };
    },
    sim: {
      scenario: 'chase',
      setup(s, $) {
        const t = pass($).t;
        Object.assign(s, { ax: -$.L, bx: 0, vax: $.v + gain($).w, vbx: $.v, aax: $.a, T: 5 * Math.ceil((1.25 * t) / 5), t });
      },
      read: (c) => ({ t: c.nearT, road: c.goneA }),
    },
    cases: [kase('Hibbeler §12.10', { first: 'same', v: 25, a: 1.5, L: 48, w: 2 }, { t: 8, road: 248 })],
  }),

  problem({
    id: 'u1.12.closest',
    title: 'Two ships: how close?',
    exam: 'u1', ch: '12', lab: 'relative', src: 'Hibbeler §12.10', topics: ['relative'], principles: ['rel-motion'],
    // Structure: B starts north of A and comes south, or starts east of A and goes north.
    vars: { where: choice(['north', 'north'], ['east', 'east']), D: range(1500, 5000, 500, 'm'), va: range(4, 10, 1, 'm/s'), vb: range(4, 10, 1, 'm/s') },
    valid: ($) => abs($.va - $.vb) >= 1,
    derive: ($) => { const V = hypot($.va, $.vb); const [close, side] = $.where === 'north' ? [$.vb, $.va] : [$.va, $.vb]; return { V, t: ($.D * close) / V ** 2, d: ($.D * side) / V, close, side }; },
    text: (T, $) => String.raw`Ship A steams due east at ${T.va} m/s. Ship B is ${T.D} m due ${T.where} of A and steams due ${$.where === 'north' ? 'south' : 'north'} at ${T.vb} m/s. Both hold their course. Find the time until they are closest and how far apart they are then.`,
    parts: [
      num('t', ($) => $.t, 's', { label: 'time to the closest approach', traps: [[($) => $.D / $.close, 'That is when one ship crosses the other’s line. The gap was already growing again by then.'], [($) => $.D / $.V, 'That covers the whole of D at the relative speed. B only has to reach the foot of the perpendicular.']] }),
      num('d', ($) => $.d, 'm', { label: 'closest distance', traps: [[($) => ($.D * $.close) / $.V, 'That is the other side of the triangle: how far B goes, seen from A, to reach the closest point.']] }),
    ],
    level: 3,
    hints: ['Ride with A. Then A stands still and B moves along one straight line.', 'The closest point is the foot of the perpendicular from A to that line.', String.raw`With $\vec r$ from A to B, that is where $\vec r\cdot\vec v_{B/A} = 0$.`],
    steps: ($, sig) => {
      const { v } = ships($);
      return [
        String.raw`$\vec v_{B/A} = (${sig(v.x)},\ ${sig(v.y)})$ m/s, a relative speed of ${sig($.V)} m/s.`,
        String.raw`B closes on A at ${sig($.close)} m/s along the line between them, and that is $${sig($.close)}/${sig($.V)}$ of its relative speed.`,
        String.raw`$t = ${sig($.D)}(${sig($.close)})/${sig($.V)}^2 = ${sig($.t)}$ s.`,
        String.raw`$d = ${sig($.D)}(${sig($.side)})/${sig($.V)} = ${sig($.d)}$ m.`,
      ];
    },
    second($) {
      const { r, v } = ships($);
      const gap = (t) => hypot(r.x + v.x * t, r.y + v.y * t);
      const t = least((u) => gap(u) ** 2, 0, 3000);
      return { t, d: gap(t) };
    },
    sim: {
      scenario: 'ships',
      setup(s, $) {
        const { r } = ships($);
        Object.assign(s, { bx: r.x, by: r.y, vax: $.va, vay: 0, vbx: 0, vby: $.where === 'north' ? -$.vb : $.vb, T: 100 * Math.ceil((1.6 * $.t) / 100), t: $.t });
      },
      read: (c) => ({ t: c.nearT, d: c.nearD }),
    },
    cases: [kase('Hibbeler §12.10', { where: 'north', D: 5000, va: 6, vb: 8 }, { t: 400, d: 3000 })],
  }),

  problem({
    id: 'u1.12.wind',
    title: 'Holding a track in a wind',
    exam: 'u1', ch: '12', lab: null, src: 'Hibbeler §12.10', topics: ['relative'], principles: ['rel-motion'],
    // Structure: the wind blows square across the track, or partly against it.
    vars: { from: choice(['west', 'west'], ['northwest', 'north-west']), u: range(55, 95, 5, 'm/s'), w: range(12, 24, 2, 'm/s') },
    text: (T) => String.raw`A small aircraft flies at ${T.u} m/s through the air. The wind blows from the ${T.from} at ${T.w} m/s. The pilot must travel due north over the ground. Find how many degrees west of north to point the aircraft, and its speed over the ground.`,
    parts: [
      num('beta', ($) => track($).beta, 'deg', { label: 'heading, west of north', traps: [[($) => PI / 2 - track($).beta, 'That is measured from the east–west line. The question asks from north.'], [($) => ($.from === 'west' ? 0.5 : 1) * Math.asin($.w / $.u), ($) => ($.from === 'west' ? 'Check the triangle: the whole wind is across the track, so sin β = w/u.' : 'Only the part of the wind across the track has to be cancelled, w sin 45°.')]] }),
      num('ground', ($) => track($).ground, 'm/s', { label: 'speed over the ground', traps: [[($) => hypot($.u, $.w), 'The aircraft’s velocity through the air is not square to the wind here. The ground velocity is, or is not, one side of the triangle: draw it.'], [($) => $.u + $.w, 'Velocities add as vectors, and these two do not point the same way.']] }),
    ],
    level: 2,
    hints: ['Velocity over the ground = velocity through the air + velocity of the wind. Draw the triangle.', 'The ground velocity has no eastward part. So the aircraft’s own westward part must cancel the wind’s eastward part.'],
    steps: ($, sig) => {
      const { x, y } = wind($);
      const k = track($);
      return [
        String.raw`East is x and north is y. The wind is $(${sig(x)},\ ${sig(y)})$ m/s.`,
        String.raw`No eastward travel: $${sig($.u)}\sin\beta = ${sig(x)}$, so $\beta = ${sig(k.beta / DEG)}^\circ$.`,
        String.raw`Northward: $${sig($.u)}\cos\beta ${y < 0 ? `- ${sig(-y)}` : ''} = ${sig(k.ground)}$ m/s.`,
      ];
    },
    // Second: turn the nose until the track points north.
    second($) {
      const { x, y } = wind($);
      const beta = root((b) => x - $.u * sin(b), 0, 1.2);
      return { beta, ground: hypot(x - $.u * sin(beta), y + $.u * cos(beta)) };
    },
    cases: [kase('Hibbeler §12.10', { from: 'west', u: 50, w: 30 }, { beta: Math.asin(0.6), ground: 40 })],
  }),

  problem({
    id: 'u1.12.drop-throw',
    title: 'Dropped or thrown: which lands first?',
    exam: 'u1', ch: '12', kind: 'conceptual', lab: 'projectile', src: 'Hibbeler §12.6', topics: ['projectile'], principles: ['curv-kin'],
    vars: { way: choice(['level', 'level'], ['up', 'at 30° above level'], ['down', 'at 30° below level']) },
    text: (T) => `From the edge of a cliff you drop one stone. At the same instant a friend throws another ${T.way}, at 12 m/s, from the same height. The ground below is flat. Ignore the air. Which stone lands first?`,
    parts: [pick('first', 'first to land', [
      ['same', 'they land together', 'Only the up and down motion decides the time. Two stones that start with no vertical velocity fall the same way.'],
      ['drop', 'the dropped stone', 'It lands first when the thrown one starts upward. That one must come back to its own height before it starts to gain.'],
      ['throw', 'the thrown stone', 'It lands first when it starts downward. A faster across speed alone does not bring it down sooner.'],
    ], ($) => { const d = landAt($.way) - sqrt(40 / G); return abs(d) < 1e-9 ? 'same' : d > 0 ? 'drop' : 'throw'; })],
    level: 1,
    hints: ['Split the throw into an across part and a vertical part. Which part has to do with reaching the ground?', 'Compare the vertical velocity of the two stones at the start.'],
    steps: ($) => ['The across velocity does not enter the fall. Compare the vertical velocities at the start.', { level: 'Both are zero, so both fall the same height in the same time.', up: 'The thrown stone starts upward, so it lands later.', down: 'The thrown stone already moves down, so it lands sooner.' }[$.way]],
    second($) {
      const late = (vy) => root((t) => fly(1, vy, 20, t).y, 0.01, 6);
      const d = late(12 * sin(WAYS[$.way] * DEG)) - late(0);
      return { first: abs(d) < 1e-6 ? 'same' : d > 0 ? 'drop' : 'throw' };
    },
    sim: {
      scenario: 'cliff',
      setup(s, $) { Object.assign(s, { v0: 12, th: WAYS[$.way], h: 20 }); },
      read: (c) => { const d = c.tFlight - sqrt(40 / G); return { first: abs(d) < 1e-9 ? 'same' : d > 0 ? 'drop' : 'throw' }; },
    },
    cases: [kase('Hibbeler §12.6', { way: 'level' }, { first: 'same' })],
  }),

  problem({
    id: 'u1.12.seen-from',
    title: 'What the other one sees',
    exam: 'u1', ch: '12', kind: 'conceptual', lab: 'relative', src: 'Hibbeler §12.10', topics: ['relative'], principles: ['rel-motion'],
    vars: {
      scene: choice(
        ['thrown', 'Two balls are in the air at once, thrown in different directions. How does ball B move, seen from ball A?'],
        ['late', 'You drop stone B down a well and stone A one second later. While both fall, how does B move, seen from A?'],
        ['runner', 'A ball is in the air. A runner goes past below it at a steady speed. How does the ball move, seen by the runner?'],
        ['pull', 'You drive at a steady speed. The car ahead, at your speed until now, starts to speed up. How does it move, seen by you?'],
      ),
    },
    text: (T) => `${T.scene} Ignore the air.`,
    parts: [pick('path', 'the motion seen', [
      ['steady', 'in a straight line at a steady speed', 'This needs both to have the same acceleration, so that the difference is zero. Then the relative velocity never changes.'],
      ['faster', 'in a straight line, faster and faster', 'This needs a relative acceleration that points along the relative velocity.'],
      ['curve', 'along a curve', 'This needs a relative acceleration that points off to the side of the relative velocity.'],
      ['rest', 'it stays where it is', 'This needs the same velocity as well as the same acceleration.'],
    ], ($) => ({ thrown: 'steady', late: 'steady', runner: 'curve', pull: 'faster' })[$.scene])],
    level: 2,
    hints: ['Subtract the accelerations first. What is left?', 'With no relative acceleration the relative velocity is steady. With some, ask whether it points along the relative velocity or to its side.'],
    steps: ($) => [{
      thrown: 'Both accelerate at g, so the relative acceleration is zero. The relative velocity is the difference of the two throws, for good.',
      late: 'Both accelerate at g. B always has one more second of falling, so it moves away at a steady 9.81 m/s.',
      runner: 'The runner has no acceleration, so the ball still accelerates at g, seen from there. Its sideways velocity changes but does not vanish, so the path is still a curve.',
      pull: 'The relative velocity starts at zero and the relative acceleration points straight ahead. So the car draws away along a line, faster and faster.',
    }[$.scene]],
    // Second: B's place seen from A at four times, and whether the steps match, line up or bend.
    second($) {
      const q = SEEN[$.scene];
      const at = (t) => [q.bx - q.ax + (q.vbx - q.vax) * t + ((q.abx - q.aax) * t * t) / 2, q.by - q.ay + (q.vby - q.vay) * t + ((q.aby - q.aay) * t * t) / 2];
      const step = [0, 1].map((i) => at((i + 1) * 0.5).map((x, k) => x - at(i * 0.5)[k]));
      const [[a, b], [c, d]] = step;
      if (hypot(a, b, c, d) < 1e-9) return { path: 'rest' };
      if (hypot(a - c, b - d) < 1e-9) return { path: 'steady' };
      return { path: abs(a * d - b * c) < 1e-9 ? 'faster' : 'curve' };
    },
    sim: {
      scenario: 'fall',
      setup(s, $) { Object.assign(s, SEEN[$.scene], { t: SEEN[$.scene].T / 2 }); },
      read: (c) => ({ path: seenAs({ v: { x: c.vx, y: c.vy }, a: { x: c.ax, y: c.ay } }) }),
    },
    cases: [kase('Hibbeler §12.10', { scene: 'thrown' }, { path: 'steady' })],
  }),

  problem({
    id: 'u1.12.s-bend',
    title: 'Through an S-bend',
    exam: 'u1', ch: '12', kind: 'conceptual', lab: 'path-nt', src: 'Hibbeler §12.7', topics: ['normal-tangential'], principles: ['curv-kin'],
    vars: { spot: choice(['tight', 'at the sharpest point of the first bend, at a steady speed'], ['middle', 'at the point where the road stops bending left and starts bending right, at a steady speed'], ['brake', 'at the point where the road stops bending left and starts bending right, with the brakes on']) },
    text: (T) => `A car drives through an S-bend. Think of the instant it is ${T.spot}. Which way does it accelerate?`,
    parts: [pick('dir', 'the acceleration', [
      ['none', 'it has none', 'This needs a straight road and a steady speed at that instant. The road is straight for an instant only where it swaps sides.'],
      ['across', 'across the road, into the bend', 'This is a_n = v²/ρ alone: a bend at a steady speed.'],
      ['back', 'straight back along the road', 'This is a_t alone: braking where the road is straight for an instant.'],
      ['both', 'partly back and partly into the bend', 'This needs braking and bending at once.'],
    ], ($) => ({ tight: 'across', middle: 'none', brake: 'back' })[$.spot])],
    level: 1,
    hints: ['There are two parts: a_t from a changing speed, and v²/ρ from a bending road. Ask about each.', 'Where the bend swaps sides, y″ = 0 and ρ is infinite.'],
    steps: ($) => [{ tight: 'The speed is steady, so a_t = 0. The road bends, so v²/ρ points into the bend.', middle: 'The speed is steady, so a_t = 0. The road is straight for an instant, so v²/ρ = 0 too.', brake: 'The road is straight for an instant, so v²/ρ = 0. The brakes give a_t, back along the road.' }[$.spot]],
    // Second: the bend measured from three nearby places on the road.
    second($) {
      const { x, at } = SPOT[$.spot];
      const y = (q) => S.c * sin(S.k * q);
      const h = 1e-2;
      const an = (S.speed ** 2) * abs(y(x + h) - 2 * y(x) + y(x - h)) / h ** 2;
      return { dir: pushOf(an, at) };
    },
    sim: {
      scenario: 'sine',
      setup(s, $) { Object.assign(s, SPOT[$.spot]); },
      read: (c) => ({ dir: pushOf(c.an, c.at) }),
    },
    cases: [kase('Hibbeler §12.7', { spot: 'middle' }, { dir: 'none' })],
  }),

  problem({
    id: 'u1.12.gun-true',
    title: 'When a radar gun tells the truth',
    exam: 'u1', ch: '12', kind: 'conceptual', lab: 'polar', src: 'Hibbeler §12.8', topics: ['polar'], principles: ['polar-kin'],
    vars: { look: choice(['far', 'far down the road, so the gun looks almost along it'], ['slant', 'where the gun looks across the road at 45°'], ['beside', 'straight across from the gun, at right angles to the road']) },
    text: (T) => `A car drives along a straight road at a steady speed. A radar gun beside it reads only how fast its distance to the car changes. The car is ${T.look}. What does the gun read?`,
    parts: [pick('reads', 'the reading', [
      ['true', 'very nearly the car’s speed', 'This is when almost all of the velocity lies along the line of sight.'],
      ['low', 'clearly less than the car’s speed, but not zero', 'This is when the velocity has a part along the line of sight and a part across it. The gun misses the part across.'],
      ['zero', 'zero', 'This is when the car moves square to the line of sight, so the distance is not changing.'],
      ['high', 'more than the car’s speed', 'A part of the velocity is never larger than the whole, so the gun cannot read high.'],
    ], ($) => share(cos(LOOK[$.look] * DEG)))],
    level: 1,
    hints: ['Split the car’s velocity into a part along the line of sight and a part across it. Which part does the gun see?', 'The part along the line of sight is ṙ = v cos φ, where φ is the angle between the road and the line of sight.'],
    steps: ($) => ['The gun reads ṙ, which is v cos φ.', { far: 'φ is close to 0°, so cos φ is close to 1.', slant: 'cos 45° is 0.71, so it reads 71% of the speed.', beside: 'cos 90° is 0: the distance is at its least and is not changing.' }[$.look]],
    // Second: the distance a moment before and after.
    second($) {
      const x = 40 / tan(LOOK[$.look] * DEG);
      const r = (q) => hypot(x + q, 40);
      return { reads: share(abs(r(0.01) - r(-0.01)) / 0.02) };
    },
    sim: {
      scenario: 'radar',
      setup(s, $) { const x = -20 / tan(LOOK[$.look] * DEG); Object.assign(s, { d: 20, u: 25, x0: $.look === 'beside' ? -60 : x, t: $.look === 'beside' ? 60 / 25 : 0, tEnd: max(5, (2 * abs(x)) / 25) }); },
      read: (c) => ({ reads: share(abs(c.rd) / c.v) }),
    },
    cases: [kase('Hibbeler §12.8', { look: 'beside' }, { reads: 'zero' })],
  }),
];

export default chains;

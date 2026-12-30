/**
 * Short questions with four choices. Sixteen of them, one from each chapter after the first, make the
 * FE-style set: three minutes each. They are Flux's own. They imitate the form of a timed multiple-choice
 * exam and copy no question from one.
 *
 * Each wrong choice is the number that one slip gives, and says which slip. The choices stand in order of
 * size, so the place gives nothing away. `scripts/exams.test.mjs` checks that, and compares each worked
 * case with a number worked out away from this file.
 */
import { G } from '@flux/subjects/mechanics/constants.js';
import { circularOrbitPeriod, gravityField, massFromPeriod, massFromSurface } from '@flux/subjects/mechanics/gravitation.js';
import { collide1D } from '@flux/subjects/mechanics/momentum.js';
import { springPeriod } from '@flux/subjects/mechanics/oscillation.js';
import { spinAfter } from '@flux/subjects/mechanics/rotation.js';
import { decibels, dopplerFromArrivals, intensityFromDecibels, modeFrequency } from '@flux/subjects/mechanics/waves.js';
import { unitForChapter } from '../../catalog.js';
import { choice, kase, mc, problem, range, texNum } from '../kit.js';

const { PI, abs, acos, atan2, cos, hypot, log10, max, min, sin, sqrt } = Math;
const DEG = PI / 180;
const KM = 1e3;
const WATER = 1000;
const SOUND = 343;
const EARTH = 6.37e6;
const PLACES = ['a', 'b', 'c', 'd'];

/** Three figures, as an exam prints its choices. */
export const show = (v) => String(Number(v.toPrecision(3))).replace('-', '−');
/** Adds f over [a, b] in thin slices, at the middle of each. */
const slices = (f, a, b, n = 2000) => { let s = 0; for (let i = 0; i < n; i++) s += f(a + ((b - a) * (i + 0.5)) / n); return (s * (b - a)) / n; };

/**
 * `right` and each `[fn, why]` of `wrong` give a value in the unit shown. There are four slips, and each version
 * leaves one out: half the time one below the answer, and half the time one above it. So a question met twice does
 * not keep its answer in one place. `check` finds the right one another way. A set of numbers is used only when
 * neighboring choices differ by the share `gap` or more.
 */
function fe({ at, right, wrong, why, unit = '', check, ask, vars, hints, steps, worked, ans, gap = 0.05, valid = () => true, ...spec }) {
  const list = ($) => {
    const r = right($);
    const slips = wrong.map(([fn, w]) => [fn($), w, false]);
    const below = slips.filter((s) => s[0] < r);
    const above = slips.filter((s) => s[0] >= r);
    const side = ($.leave < 3 && below.length) || !above.length ? below : above;
    const out = side[$.leave % side.length];
    return [[r, why, true], ...slips.filter((s) => s !== out)].sort((a, b) => a[0] - b[0]);
  };
  const ch = at.split('.')[0];
  const src = `OpenStax University Physics Vol. 1 §${at}`;
  return problem({
    exam: unitForChapter(ch).id, ch, src, set: 'fe', level: 2, variety: ['configuration'],
    ...spec,
    title: `FE-style: ${spec.title}`,
    vars: { ...vars, leave: choice(...[0, 1, 2, 3, 4, 5].map((i) => [i, ''])) },
    valid: ($) => {
      if (!valid($)) return false;
      const v = list($).map((o) => o[0]);
      return v.every((x, i) => Number.isFinite(x) && x > 0 && (!i || x - v[i - 1] > gap * max(x, v[i - 1])));
    },
    parts: [mc('ans', PLACES.map((id, i) => [id, (_, $) => `${show(list($)[i][0])} ${unit}`.trim().replace(' °', '°'), ($) => list($)[i][1]]), ($) => PLACES[list($).findIndex((o) => o[2])], { label: ask })],
    second: ($) => { const got = check($); const far = list($).map((o) => abs(o[0] - got)); return { ans: PLACES[far.indexOf(min(...far))] }; },
    hints,
    steps: ($) => steps($, texNum(right($), 3)),
    cases: [kase(src, { ...worked[0], leave: worked[0].leave ?? 3 }, { ans }, { note: 'The numbers are our own.' })],
    key: worked[1],
  });
}

export default [
  // ------------------------------------------------------------------ 2 · Vectors
  fe({
    id: 'fe.resultant', at: '2.3', topics: ['resultant', 'components'], title: 'two cables on one ring',
    vars: { a: range(100, 400, 20, 'N'), b: range(100, 400, 20, 'N'), th: range(25, 75, 5, '°', DEG) },
    text: (T) => `Two cables pull on a ring. One pulls with ${T.a} N toward the east. The other pulls with ${T.b} N at ${T.th}° north of east. The size of the resultant is most nearly:`,
    ask: 'resultant', unit: 'N',
    right: ($) => hypot($.a + $.b * cos($.th), $.b * sin($.th)),
    why: 'Add the components first. Then find the size of the sum.',
    wrong: [
      [($) => $.a + $.b, 'That adds the sizes. It holds only when both pull the same way.'],
      [($) => hypot($.a, $.b), 'That is for two pulls at a right angle.'],
      [($) => sqrt($.a ** 2 + $.b ** 2 - 2 * $.a * $.b * cos($.th)), 'That is the size of the difference of the two pulls, not of their sum.'],
      [($) => $.a + $.b * cos($.th), 'That is the east component alone. The sum has a north component too.'],
    ],
    hints: ['Split the second pull into an east part and a north part.', String.raw`$R_x = F_1 + F_2\cos\theta$, $R_y = F_2\sin\theta$, and $R = \sqrt{R_x^2 + R_y^2}$.`],
    steps: ($, r) => [String.raw`$R_x = ${texNum($.a + $.b * cos($.th))}$ N and $R_y = ${texNum($.b * sin($.th))}$ N.`, String.raw`$R = \sqrt{R_x^2 + R_y^2} = ${r}$ N.`],
    // The law of cosines on the triangle of the two pulls.
    check: ($) => sqrt($.a ** 2 + $.b ** 2 - 2 * $.a * $.b * cos(PI - $.th)),
    worked: [{ a: 300, b: 200, th: 60 }, 435.89], ans: 'd',
  }),
  fe({
    id: 'fe.angle', at: '2.4', topics: ['dot-product'], title: 'the angle between two pipes',
    vars: { ax: range(1, 8, 1, 'm'), ay: range(1, 8, 1, 'm'), bx: range(1, 8, 1, 'm'), by: range(-8, 0, 1, 'm') },
    text: (T, $) => String.raw`Two pipes leave the same joint in one plane. One runs along $\vec A = ${$.ax}\hat\imath + ${$.ay}\hat\jmath$ and the other along $\vec B = ${$.bx}\hat\imath ${$.by < 0 ? `- ${-$.by}` : '+ 0'}\hat\jmath$, in meters. The angle between them is most nearly:`,
    ask: 'angle between them', unit: '°',
    derive: ($) => ({ dot: $.ax * $.bx + $.ay * $.by, A: hypot($.ax, $.ay), B: hypot($.bx, $.by) }),
    valid: ($) => $.dot > 0.15 * $.A * $.B && $.dot < 0.95 * $.A * $.B,
    right: ($) => acos($.dot / ($.A * $.B)) / DEG,
    why: 'The dot product is AB cos θ, so divide by both lengths and take the inverse cosine.',
    wrong: [
      [($) => 90 - acos($.dot / ($.A * $.B)) / DEG, 'That takes the inverse sine. The dot product goes with the cosine.'],
      [($) => 180 - acos($.dot / ($.A * $.B)) / DEG, 'That turns one of the pipes around. The dot product here is positive, so the angle is below 90°.'],
      [($) => atan2($.ay, $.ax) / DEG, 'That is the angle of the first pipe from the x axis.'],
      [($) => acos(($.ax * $.bx - $.ay * $.by) / ($.A * $.B)) / DEG, 'That dropped the minus sign on the y component of the second pipe.'],
    ],
    hints: ['Multiply matching components and add. Keep the signs.', String.raw`$\cos\theta = \vec A\cdot\vec B/(AB)$.`],
    steps: ($, r) => [String.raw`$\vec A\cdot\vec B = ${$.dot}$ m², $A = ${texNum($.A)}$ m and $B = ${texNum($.B)}$ m.`, String.raw`$\theta = \cos^{-1}(${texNum($.dot / ($.A * $.B))}) = ${r}^\circ$.`],
    // The direction of each pipe from the x axis, and the difference.
    check: ($) => (atan2($.ay, $.ax) - atan2($.by, $.bx)) / DEG,
    worked: [{ ax: 4, ay: 3, bx: 5, by: -2 }, 58.671], ans: 'd',
  }),

  // ------------------------------------------------------------------ 3 · Motion along a line
  fe({
    id: 'fe.brake', at: '3.4', topics: ['constant-acceleration', 'kinematics'], title: 'room to stop',
    vars: { v: range(15, 35, 1, 'm/s'), a: range(5, 8, 0.5, 'm/s²'), t: range(0.8, 2, 0.1, 's') },
    text: (T) => `A driver at ${T.v} m/s sees a stopped truck. The brakes come on ${T.t} s later and slow the car at ${T.a} m/s². The distance the car covers before it stops is most nearly:`,
    ask: 'distance covered', unit: 'm',
    right: ($) => $.v * $.t + $.v ** 2 / (2 * $.a),
    why: 'The car keeps its speed until the brakes come on, and then slows to rest.',
    wrong: [
      [($) => $.v ** 2 / (2 * $.a), 'That is the braking alone. The car also moves before the brakes come on.'],
      [($) => $.v * $.t + $.v ** 2 / $.a, 'That left out the 2. While the car slows, its average speed is half of what it had.'],
      [($) => $.v * $.t, 'That is the distance before the brakes come on.'],
      [($) => $.v ** 2 / (2 * $.a) - $.v * $.t, 'The two distances add. The car moves forward in both parts.'],
    ],
    hints: ['Split the motion in two: steady speed, then slowing.', String.raw`$d = vt + v^2/(2a)$.`],
    steps: ($, r) => [String.raw`Before the brakes: $${texNum($.v)}\times ${texNum($.t)} = ${texNum($.v * $.t)}$ m.`, String.raw`Braking: $v^2/(2a) = ${texNum($.v ** 2 / (2 * $.a))}$ m. Together: $${r}$ m.`],
    // The area under the graph of speed against time.
    check: ($) => $.v * $.t + slices((t) => $.v - $.a * t, 0, $.v / $.a),
    worked: [{ v: 25, a: 6, t: 1.5 }, 89.583], ans: 'd',
  }),
  fe({
    id: 'fe.throw', at: '3.5', topics: ['free-fall'], title: 'a stone from a roof',
    vars: { v: range(6, 20, 1, 'm/s'), h: range(10, 60, 5, 'm') },
    text: (T) => `A stone is thrown straight up at ${T.v} m/s from the edge of a roof ${T.h} m above the ground. It misses the roof on the way down. With no air drag, the time until it reaches the ground is most nearly:`,
    ask: 'time in the air', unit: 's',
    right: ($) => ($.v + sqrt($.v ** 2 + 2 * G * $.h)) / G,
    why: 'One equation covers the whole flight: up, over and down past the roof.',
    wrong: [
      [($) => (2 * $.v) / G, 'That is when the stone is back at the height of the roof.'],
      [($) => sqrt((2 * $.h) / G), 'That is for a stone dropped from rest.'],
      [($) => (2 * $.v) / G + sqrt((2 * $.h) / G), 'That drops the stone from rest when it is back at the roof. It passes the roof at the speed it was thrown.'],
      [($) => $.v / G + sqrt((2 * $.h) / G), 'That lets it fall from the height of the roof. It falls from higher, the top of its flight.'],
    ],
    hints: ['Take up as positive. The stone ends below where it started.', String.raw`$-h = vt - \tfrac12 gt^2$. Take the positive root.`],
    steps: ($, r) => [String.raw`$\tfrac12 gt^2 - vt - h = 0$, so $t = \left(v + \sqrt{v^2 + 2gh}\right)/g$.`, String.raw`$t = ${r}$ s.`],
    // Up to the top, and then a fall from the top.
    check: ($) => $.v / G + sqrt((2 * ($.h + $.v ** 2 / (2 * G))) / G),
    worked: [{ v: 12, h: 30, leave: 0 }, 3.9823], ans: 'c',
  }),

  // ------------------------------------------------------------------ 4 · Motion in a plane
  fe({
    id: 'fe.chute', at: '4.3', topics: ['projectile'], title: 'off the end of a belt',
    vars: { v: range(2, 9, 0.5, 'm/s'), h: range(1, 8, 0.5, 'm') },
    text: (T) => `Gravel leaves the end of a level conveyor belt at ${T.v} m/s, ${T.h} m above the ground. With no air drag, it lands at a distance from the end of the belt, measured along the ground, that is most nearly:`,
    ask: 'distance along the ground', unit: 'm',
    right: ($) => $.v * sqrt((2 * $.h) / G),
    why: 'The fall sets the time. The level speed does not change.',
    wrong: [
      [($) => $.v * sqrt($.h / G), 'That left the 2 out of the time to fall. From h = ½gt², t = √(2h/g).'],
      [($) => ($.v * 2 * $.h) / G, 'That left out the square root. 2h/g is the time squared.'],
      [($) => 2 * $.h, 'That uses the speed gained in the fall in place of the speed of the belt.'],
      [($) => $.v ** 2 / G, 'That is the range on level ground for a launch at 45°.'],
    ],
    hints: ['Find the time from the fall alone.', String.raw`$h = \tfrac12 gt^2$ and $x = vt$.`],
    steps: ($, r) => [String.raw`$t = \sqrt{2h/g} = ${texNum(sqrt((2 * $.h) / G))}$ s.`, String.raw`$x = vt = ${r}$ m.`],
    // The time from the speed gained in the fall.
    check: ($) => ($.v * sqrt(2 * G * $.h)) / G,
    worked: [{ v: 6, h: 3, leave: 1 }, 4.6924], ans: 'c',
  }),
  fe({
    id: 'fe.ramp-curve', at: '4.4', topics: ['nonuniform-circular'], title: 'speeding up on a curve',
    vars: { v: range(10, 25, 1, 'm/s'), r: range(60, 200, 10, 'm'), a: range(1, 4, 0.2, 'm/s²') },
    text: (T) => `A car rounds a flat curve of radius ${T.r} m. At one moment it is moving at ${T.v} m/s and gaining speed at ${T.a} m/s². The size of its acceleration at that moment is most nearly:`,
    ask: 'acceleration', unit: 'm/s²',
    derive: ($) => ({ ac: $.v ** 2 / $.r }),
    right: ($) => hypot($.ac, $.a),
    why: 'One part points to the center and one points along the road. They are at a right angle.',
    wrong: [
      [($) => $.ac, 'That is the part toward the center. The car is also gaining speed.'],
      [($) => $.ac + $.a, 'The two parts are at a right angle, so their sizes do not add.'],
      [($) => $.a, 'That is the part along the road. The car is also turning.'],
      [($) => abs($.ac - $.a), 'The two parts are at a right angle, so neither takes from the other.'],
    ],
    hints: ['Find the part that turns the car. The other part is given.', String.raw`$a_c = v^2/r$, and $a = \sqrt{a_c^2 + a_t^2}$.`],
    steps: ($, r) => [String.raw`$a_c = v^2/r = ${texNum($.ac)}$ m/s².`, String.raw`$a = \sqrt{a_c^2 + a_t^2} = ${r}$ m/s².`],
    // The change in the velocity over a short time, around the curve.
    check: ($) => { const d = 1e-4; const u = $.v + $.a * d; const turn = ($.v * d + ($.a * d * d) / 2) / $.r; return hypot(u * cos(turn) - $.v, u * sin(turn)) / d; },
    worked: [{ v: 18, r: 120, a: 2 }, 3.3601], ans: 'd',
  }),

  // ------------------------------------------------------------------ 5 · Newton's laws
  fe({
    id: 'fe.crane', at: '5.3', topics: ['second-law'], title: 'the cable of a crane',
    vars: { m: range(200, 900, 50, 'kg'), h: range(3, 12, 1, 'm'), t: range(1.4, 3, 0.2, 's') },
    text: (T) => `A crane lifts a ${T.m} kg load from rest at a steady acceleration. The load rises ${T.h} m in the first ${T.t} s. The tension in the cable is most nearly:`,
    ask: 'tension', unit: 'kN',
    derive: ($) => ({ a: (2 * $.h) / $.t ** 2 }),
    valid: ($) => $.a < 7,
    right: ($) => ($.m * (G + $.a)) / 1e3,
    why: 'The cable holds the weight and also speeds the load up.',
    wrong: [
      [($) => ($.m * G) / 1e3, 'That is the weight. The load is also gaining speed.'],
      [($) => ($.m * $.a) / 1e3, 'That is the net force. The cable has to hold the weight as well.'],
      [($) => ($.m * (G + (2 * $.h) / $.t)) / 1e3, 'That divided by the time once. From h = ½at², a = 2h/t².'],
      [($) => ($.m * (G + $.a / 2)) / 1e3, 'That took a = h/t². From rest, h = ½at².'],
    ],
    hints: ['Find the acceleration from the motion first.', String.raw`$h = \tfrac12 at^2$, and $T - mg = ma$.`],
    steps: ($, r) => [String.raw`$a = 2h/t^2 = ${texNum($.a)}$ m/s².`, String.raw`$T = m(g + a) = ${r}$ kN.`],
    // The work of the cable over the lift is the gain in both energies.
    check: ($) => { const u = (2 * $.h) / $.t; return ($.m * G * $.h + ($.m * u * u) / 2) / $.h / 1e3; },
    worked: [{ m: 500, h: 6, t: 2 }, 6.405], ans: 'd',
  }),
  fe({
    id: 'fe.sign', at: '5.6', topics: ['tension', 'equilibrium'], title: 'a sign on two wires',
    vars: { W: range(100, 900, 20, 'N'), th: range(20, 65, 5, '°', DEG) },
    text: (T) => `A sign that weighs ${T.W} N hangs from two wires. Each wire makes an angle of ${T.th}° with the horizontal. The tension in each wire is most nearly:`,
    ask: 'tension in each wire', unit: 'N',
    right: ($) => $.W / (2 * sin($.th)),
    why: 'The vertical part of each tension carries half of the weight.',
    wrong: [
      [($) => $.W / 2, 'That is for two vertical wires. These pull sideways as well.'],
      [($) => $.W / (2 * cos($.th)), 'The angle is measured from the horizontal, so the vertical part goes with the sine.'],
      [($) => $.W / sin($.th), 'That gives one wire the whole weight.'],
      [($) => ($.W * sin($.th)) / 2, 'The vertical part is smaller than the tension. Divide by the sine.'],
    ],
    hints: ['Add the vertical parts of the forces on the sign.', String.raw`$2T\sin\theta = W$.`],
    steps: ($, r) => [String.raw`$2T\sin\theta = W$.`, String.raw`$T = ${$.W}/(2\sin ${texNum($.th / DEG)}^\circ) = ${r}$ N.`],
    // The closed triangle of the three forces, by the law of sines.
    check: ($) => ($.W * sin(PI / 2 - $.th)) / sin(2 * $.th),
    worked: [{ W: 400, th: 40 }, 311.14], ans: 'd',
  }),

  // ------------------------------------------------------------------ 6 · Uses of Newton's laws
  fe({
    id: 'fe.slide', at: '6.2', topics: ['friction', 'incline'], title: 'a crate on a ramp',
    vars: { m: range(10, 90, 5, 'kg'), th: range(20, 45, 1, '°', DEG), mu: range(0.1, 0.35, 0.05) },
    text: (T) => `A ${T.m} kg crate slides down a ramp that slopes at ${T.th}°. The coefficient of kinetic friction is ${T.mu}. Its acceleration is most nearly:`,
    ask: 'acceleration', unit: 'm/s²',
    right: ($) => G * (sin($.th) - $.mu * cos($.th)),
    why: 'Gravity along the ramp drives the crate. Friction, μ times the normal force, holds it back.',
    wrong: [
      [($) => G * sin($.th), 'That leaves out friction.'],
      [($) => G * (sin($.th) + $.mu * cos($.th)), 'Friction points up the ramp here, against the motion.'],
      [($) => G * (sin($.th) - $.mu), 'On a slope the normal force is mg cos θ, not mg.'],
      [($) => $.mu * G * cos($.th), 'That is the share taken by friction alone.'],
    ],
    gap: 0.03,
    hints: ['The mass cancels.', String.raw`$a = g(\sin\theta - \mu_k\cos\theta)$.`],
    steps: ($, r) => [String.raw`Along the ramp: $mg\sin\theta - \mu_k mg\cos\theta = ma$.`, String.raw`$a = 9.81(${texNum(sin($.th))} - ${texNum($.mu * cos($.th))}) = ${r}$ m/s².`],
    // Energy over the first 5 m of ramp, and the speed that is left.
    check: ($) => { const s = 5; const K = $.m * G * s * sin($.th) - $.mu * $.m * G * cos($.th) * s; return (2 * K) / $.m / (2 * s); },
    worked: [{ m: 40, th: 30, mu: 0.25 }, 2.7811], ans: 'c',
  }),
  fe({
    id: 'fe.flat-curve', at: '6.3', topics: ['centripetal-force', 'friction'], title: 'the fastest way around a curve',
    vars: { m: range(900, 2400, 100, 'kg'), r: range(30, 150, 10, 'm'), mu: range(0.3, 0.9, 0.05) },
    text: (T) => `A ${T.m} kg car rounds a flat curve of radius ${T.r} m. The coefficient of static friction between tires and road is ${T.mu}. The greatest speed at which it does not slide is most nearly:`,
    ask: 'greatest speed', unit: 'm/s',
    right: ($) => sqrt($.mu * G * $.r),
    why: 'Friction supplies the whole force toward the center. The mass cancels.',
    wrong: [
      [($) => sqrt(G * $.r), 'That leaves out the coefficient of friction.'],
      [($) => $.mu * G * $.r, 'That is the speed squared. Take the root.'],
      [($) => sqrt($.mu * $.r), 'That leaves out g. The normal force is mg.'],
      [($) => sqrt(2 * $.mu * G * $.r), 'There is no 2 here. The force needed is mv²/r.'],
    ],
    hints: ['What force points toward the center?', String.raw`$\mu_s mg = mv^2/r$.`],
    steps: ($, r) => [String.raw`$v = \sqrt{\mu_s gr} = \sqrt{${texNum($.mu)}\times 9.81\times ${$.r}} = ${r}$ m/s.`],
    // The shortest time once around, and the distance around.
    check: ($) => (2 * PI * $.r) / (2 * PI * sqrt($.r / ($.mu * G))),
    worked: [{ m: 1400, r: 80, mu: 0.6 }, 21.7], ans: 'b',
  }),

  // ------------------------------------------------------------------ 7 · Work and kinetic energy
  fe({
    id: 'fe.skid', at: '7.3', topics: ['work', 'kinetic'], title: 'friction from a skid mark',
    vars: { m: range(900, 2400, 100, 'kg'), v: range(10, 30, 1, 'm/s'), d: range(15, 80, 5, 'm') },
    text: (T) => `A ${T.m} kg car moving at ${T.v} m/s locks its wheels and slides ${T.d} m to rest on a level road. The coefficient of kinetic friction is most nearly:`,
    ask: 'coefficient of friction',
    valid: ($) => { const mu = $.v ** 2 / (2 * G * $.d); return mu > 0.25 && mu < 0.95; },
    right: ($) => $.v ** 2 / (2 * G * $.d),
    why: 'The work done by friction takes all of the kinetic energy.',
    wrong: [
      [($) => $.v ** 2 / (G * $.d), 'That left out the one half in the kinetic energy.'],
      [($) => $.v ** 2 / (2 * $.d), 'That is the deceleration in m/s². Divide it by g.'],
      [($) => (2 * G * $.d) / $.v ** 2, 'That is upside down.'],
      [($) => $.v / (2 * G * $.d), 'The speed has to be squared.'],
    ],
    hints: ['Set the work of friction equal to the kinetic energy.', String.raw`$\mu_k mgd = \tfrac12 mv^2$.`],
    steps: ($, r) => [String.raw`The mass cancels: $\mu_k = v^2/(2gd) = ${r}$.`],
    // The deceleration from the time of the slide, over g.
    check: ($) => { const t = (2 * $.d) / $.v; return $.v / t / G; },
    worked: [{ m: 1500, v: 20, d: 35 }, 0.58249], ans: 'b',
  }),
  fe({
    id: 'fe.grade', at: '7.4', topics: ['power'], title: 'the power to climb a grade',
    vars: { m: range(1000, 3000, 100, 'kg'), v: range(12, 30, 1, 'm/s'), p: range(3, 9, 1, 'm'), F: range(300, 900, 50, 'N') },
    text: (T) => `A ${T.m} kg van climbs a road at a steady ${T.v} m/s. The road rises ${T.p} m for every 100 m along it. Air drag and rolling resistance together are ${T.F} N. The power delivered to the wheels is most nearly:`,
    ask: 'power at the wheels', unit: 'kW',
    derive: ($) => ({ up: ($.m * G * $.p) / 100 }),
    right: ($) => (($.up + $.F) * $.v) / 1e3,
    why: 'The wheels push against the part of the weight along the road and against the drag.',
    wrong: [
      [($) => ($.up * $.v) / 1e3, 'That leaves out the drag and the rolling resistance.'],
      [($) => ($.F * $.v) / 1e3, 'That leaves out the climb.'],
      [($) => (abs($.up - $.F) * $.v) / 1e3, 'On a climb both forces hold the van back, so they add.'],
      [($) => (($.m * G + $.F) * $.v) / 1e3, 'That lifts the whole weight at the speed of the van. It rises more slowly than it drives.'],
    ],
    hints: ['Find the force along the road first. The speed is steady.', String.raw`$P = (mg\sin\theta + F)v$, with $\sin\theta$ the rise over the distance along the road.`],
    steps: ($, r) => [String.raw`$mg\sin\theta = ${texNum($.up)}$ N, so the wheels push with $${texNum($.up + $.F)}$ N.`, String.raw`$P = Fv = ${r}$ kW.`],
    // The energy gained and lost in one minute.
    check: ($) => { const d = $.v * 60; return ($.m * G * d * ($.p / 100) + $.F * d) / 60 / 1e3; },
    worked: [{ m: 2000, v: 20, p: 5, F: 600 }, 31.62], ans: 'd',
  }),

  // ------------------------------------------------------------------ 8 · Conservation of energy
  fe({
    id: 'fe.spring-ramp', at: '8.3', topics: ['conservation', 'spring'], title: 'a spring and a ramp',
    vars: { k: range(400, 2000, 100, 'N/m'), x: range(8, 25, 1, 'cm', 0.01), m: range(0.5, 4, 0.5, 'kg') },
    text: (T) => `A spring of constant ${T.k} N/m is pressed in by ${T.x} cm and pushes a ${T.m} kg block along a smooth floor. The block then slides up a smooth ramp. The height it reaches is most nearly:`,
    ask: 'height', unit: 'm',
    valid: ($) => { const h = ($.k * $.x ** 2) / (2 * $.m * G); return h > 0.2 && h < 8; },
    right: ($) => ($.k * $.x ** 2) / (2 * $.m * G),
    why: 'All of the energy of the spring ends as energy of height.',
    wrong: [
      [($) => ($.k * $.x ** 2) / ($.m * G), 'That left out the one half in ½kx².'],
      [($) => ($.k * $.x) / ($.m * G), 'That compares forces. The spring’s energy is ½kx².'],
      [($) => ($.k * $.x ** 2) / (2 * $.m), 'That leaves out g. The energy of height is mgh.'],
      [($) => ($.k * $.x ** 2) / (2 * $.m * G ** 2), 'That divides by g twice.'],
    ],
    hints: ['Compare the start with the top. The block is at rest at both.', String.raw`$\tfrac12 kx^2 = mgh$, with $x$ in meters.`],
    steps: ($, r) => [String.raw`$\tfrac12 kx^2 = ${texNum(($.k * $.x ** 2) / 2)}$ J.`, String.raw`$h = kx^2/(2mg) = ${r}$ m.`],
    // The work of the spring added slice by slice, over the weight.
    check: ($) => slices((x) => $.k * x, 0, $.x) / ($.m * G),
    worked: [{ k: 800, x: 15, m: 2 }, 0.45872], ans: 'b',
  }),
  fe({
    id: 'fe.sled', at: '8.3', topics: ['conservation', 'friction'], title: 'a sled on a rough hill',
    vars: { m: range(30, 90, 5, 'kg'), h: range(8, 30, 1, 'm'), L: range(40, 120, 10, 'm'), f: range(30, 120, 10, 'N') },
    text: (T) => `A ${T.m} kg sled starts from rest and slides ${T.L} m along a hill that drops ${T.h} m. Friction holds it back with a steady ${T.f} N. Its speed at the bottom is most nearly:`,
    ask: 'speed at the bottom', unit: 'm/s',
    derive: ($) => ({ lost: ($.f * $.L) / $.m }),
    valid: ($) => $.lost < 0.75 * G * $.h && $.lost > 0.2 * G * $.h && $.h < 0.6 * $.L,
    right: ($) => sqrt(2 * (G * $.h - $.lost)),
    why: 'Friction takes the force times the distance slid. The rest is kinetic energy.',
    wrong: [
      [($) => sqrt(2 * G * $.h), 'That is for a smooth hill.'],
      [($) => sqrt(2 * (G * $.h + $.lost)), 'Friction takes energy from the sled. It does not add any.'],
      [($) => sqrt(G * $.h - $.lost), 'That left out the one half in ½mv².'],
      [($) => sqrt(2 * $.lost), 'That turns the energy lost to friction into speed.'],
    ],
    hints: ['Take the work of friction from the energy at the top.', String.raw`$\tfrac12 mv^2 = mgh - fL$.`],
    steps: ($, r) => [String.raw`$mgh = ${texNum($.m * G * $.h)}$ J and $fL = ${texNum($.f * $.L)}$ J.`, String.raw`$v = \sqrt{2(mgh - fL)/m} = ${r}$ m/s.`],
    // A steady acceleration along a straight hill of the same length and drop.
    check: ($) => { const a = (G * $.h) / $.L - $.f / $.m; return a * sqrt((2 * $.L) / a); },
    worked: [{ m: 60, h: 15, L: 80, f: 60 }, 11.589], ans: 'b',
  }),

  // ------------------------------------------------------------------ 9 · Momentum
  fe({
    id: 'fe.couple', at: '9.4', topics: ['inelastic', 'collision'], title: 'two rail cars couple',
    vars: { a: range(10, 40, 2, 't', 1e3), b: range(10, 40, 2, 't', 1e3), u: range(3, 9, 0.5, 'm/s'), w: range(1, 4, 0.5, 'm/s') },
    text: (T) => `A rail car of ${T.a} t (1 t is 1000 kg) rolls at ${T.u} m/s and catches one of ${T.b} t that rolls the same way at ${T.w} m/s. They couple. Their speed together is most nearly:`,
    ask: 'speed together', unit: 'm/s',
    valid: ($) => $.u > $.w + 1,
    right: ($) => ($.a * $.u + $.b * $.w) / ($.a + $.b),
    why: 'The total momentum stays the same, and the two masses share one speed.',
    wrong: [
      [($) => ($.a * $.u) / ($.a + $.b), 'That is for a second car at rest. It brings momentum too.'],
      [($) => ($.u + $.w) / 2, 'That is the plain average. The heavier car counts for more.'],
      [($) => sqrt(($.a * $.u ** 2 + $.b * $.w ** 2) / ($.a + $.b)), 'That keeps the kinetic energy. Coupling loses some of it.'],
      [($) => abs($.a * $.u - $.b * $.w) / ($.a + $.b), 'That is for two cars that meet head on. These roll the same way.'],
    ],
    gap: 0.03,
    hints: ['Momentum before equals momentum after.', String.raw`$m_1v_1 + m_2v_2 = (m_1 + m_2)v$.`],
    steps: ($, r) => [String.raw`$v = (${texNum($.a / 1e3)}\times ${texNum($.u)} + ${texNum($.b / 1e3)}\times ${texNum($.w)})/${texNum(($.a + $.b) / 1e3)} = ${r}$ m/s.`],
    check: ($) => collide1D($.a, $.b, $.u, $.w, 0).v1,
    worked: [{ a: 30, b: 20, u: 6, w: 2 }, 4.4], ans: 'd',
  }),
  fe({
    id: 'fe.wall', at: '9.2', topics: ['impulse'], title: 'a ball off a wall',
    vars: { m: range(100, 600, 20, 'g', 1e-3), v: range(10, 30, 1, 'm/s'), u: range(5, 25, 1, 'm/s'), t: range(5, 30, 1, 'ms', 1e-3) },
    text: (T) => `A ${T.m} g ball hits a wall straight on at ${T.v} m/s and comes back at ${T.u} m/s. It touches the wall for ${T.t} ms. The average force of the wall on the ball is most nearly:`,
    ask: 'average force', unit: 'N',
    valid: ($) => $.u < 0.9 * $.v,
    right: ($) => ($.m * ($.v + $.u)) / $.t,
    why: 'The velocity turns around, so the change is the sum of the two speeds.',
    wrong: [
      [($) => ($.m * ($.v - $.u)) / $.t, 'The velocity changes sign. The change is the sum of the speeds, not the difference.'],
      [($) => ($.m * $.v) / $.t, 'That brings the ball to rest. The wall also sends it back.'],
      [($) => (2 * $.m * ($.v + $.u)) / $.t, 'That is the peak of a push that rises and falls evenly. The question asks for the average.'],
      [($) => ($.m * ($.v + $.u)) / (2 * $.t), 'That averages the two speeds. The change in velocity is their sum.'],
    ],
    hints: ['Give the two velocities opposite signs.', String.raw`$F = m\,\Delta v/\Delta t$.`],
    steps: ($, r) => [String.raw`$\Delta v = ${texNum($.v)} + ${texNum($.u)} = ${texNum($.v + $.u)}$ m/s.`, String.raw`$F = m\,\Delta v/\Delta t = ${r}$ N.`],
    // A push shaped like half a sine that turns the ball around: its peak, and then its mean.
    check: ($) => { const peak = ($.m * $.u + $.m * $.v) / slices((t) => sin((PI * t) / $.t), 0, $.t); return (peak * 2) / PI; },
    worked: [{ m: 400, v: 20, u: 15, t: 10 }, 1400], ans: 'd',
  }),

  // ------------------------------------------------------------------ 10 · Rotation
  fe({
    id: 'fe.flywheel', at: '10.4', topics: ['rotational-energy', 'inertia'], title: 'the energy in a flywheel',
    vars: { m: range(20, 120, 5, 'kg'), d: range(0.4, 1.2, 0.1, 'm'), n: range(600, 3000, 100, 'rev/min', (2 * PI) / 60) },
    text: (T) => String.raw`A flywheel is a solid disk of ${T.m} kg and diameter ${T.d} m. It turns at ${T.n} rev/min. For a solid disk $I = \tfrac12 mr^2$. Its kinetic energy is most nearly:`,
    ask: 'kinetic energy', unit: 'kJ',
    right: ($) => ($.m * ($.d / 2) ** 2 * $.n ** 2) / 4 / 1e3,
    why: 'Take half the diameter, turn rev/min into rad/s, and use ½Iω².',
    wrong: [
      [($) => ($.m * ($.d / 2) ** 2 * $.n ** 2) / 2 / 1e3, 'That is for a hoop, or it left out one of the two halves.'],
      [($) => ($.m * $.d ** 2 * $.n ** 2) / 4 / 1e3, 'That used the diameter as the radius.'],
      [($) => ($.m * ($.d / 2) ** 2 * ($.n / (2 * PI)) ** 2) / 4 / 1e3, 'That used revolutions per second. The formula needs rad/s.'],
      [($) => ($.m * ($.d / 2) ** 2 * $.n) / 2 / 1e3, 'That is the angular momentum, Iω. The energy is ½Iω².'],
    ],
    hints: ['The formula needs the radius and the speed in rad/s.', String.raw`$K = \tfrac12 I\omega^2$, with $\omega = 2\pi n/60$.`],
    steps: ($, r) => [String.raw`$I = \tfrac12 mr^2 = ${texNum(($.m * ($.d / 2) ** 2) / 2)}$ kg·m² and $\omega = ${texNum($.n)}$ rad/s.`, String.raw`$K = \tfrac12 I\omega^2 = ${r}$ kJ.`],
    // Ring by ring: each ring moves at its own speed.
    check: ($) => { const R = $.d / 2; return slices((r) => 0.5 * (r * $.n) ** 2 * (($.m * 2 * r) / R ** 2), 0, R) / 1e3; },
    worked: [{ m: 50, d: 0.8, n: 1200 }, 31.583], ans: 'c',
  }),
  fe({
    id: 'fe.drum', at: '10.7', topics: ['torque', 'newton'], title: 'a bucket on a free drum',
    vars: { m: range(5, 40, 1, 'kg'), I: range(0.2, 3, 0.1, 'kg·m²'), r: range(0.15, 0.4, 0.05, 'm') },
    text: (T) => `A rope is wound around a drum of radius ${T.r} m that turns freely about its axle. The drum’s moment of inertia is ${T.I} kg·m². A ${T.m} kg bucket on the rope is let go. The bucket’s acceleration is most nearly:`,
    ask: 'acceleration', unit: 'm/s²',
    right: ($) => ($.m * G) / ($.m + $.I / $.r ** 2),
    why: 'The weight has to speed up both the bucket and the drum. The rope pulls with less than mg.',
    wrong: [
      [($) => G, 'That is free fall. The drum holds the rope back.'],
      [($) => ($.m * G * $.r ** 2) / $.I, 'That takes the tension to be mg. The bucket speeds up, so the tension is less.'],
      [($) => G - ($.m * G) / ($.m + $.I / $.r ** 2), 'That is how much the rope takes away from g.'],
      [($) => ($.m * G) / ($.m + $.I), 'A moment of inertia is not a mass. Divide it by r² first.'],
    ],
    hints: ['Write one equation for the bucket and one for the drum.', String.raw`$mg - T = ma$ and $Tr = I(a/r)$.`],
    steps: ($, r) => [String.raw`From the drum, $T = Ia/r^2$. Then $mg = (m + I/r^2)a$.`, String.raw`$I/r^2 = ${texNum($.I / $.r ** 2)}$ kg, so $a = ${r}$ m/s².`],
    // Energy after a fall of 2 m, and the speed it gives.
    check: ($) => { const h = 2; const v2 = ($.m * G * h) / ($.m / 2 + $.I / (2 * $.r ** 2)); return v2 / (2 * h); },
    worked: [{ m: 20, I: 1.5, r: 0.25 }, 4.4591], ans: 'a',
  }),

  // ------------------------------------------------------------------ 11 · Rolling and angular momentum
  fe({
    id: 'fe.roll', at: '11.1', topics: ['rolling'], title: 'a roll down a ramp',
    vars: { c: choice([0.4, 'solid ball'], [0.5, 'solid cylinder']), m: range(1, 9, 0.5, 'kg'), h: range(0.5, 4, 0.1, 'm') },
    text: (T, $) => String.raw`A ${T.m} kg ${T.c} starts from rest and rolls without slipping down a ramp that drops ${T.h} m. For this shape $I = ${$.c === 0.4 ? '\\tfrac25' : '\\tfrac12'} mr^2$. Its speed at the bottom is most nearly:`,
    ask: 'speed at the bottom', unit: 'm/s',
    right: ($) => sqrt((2 * G * $.h) / (1 + $.c)),
    why: 'The energy of height is shared between moving along and turning.',
    wrong: [
      [($) => sqrt(2 * G * $.h), 'That is for sliding without friction. Here part of the energy goes into turning.'],
      [($) => sqrt(G * $.h), 'That is for a hoop, whose mass is all at the rim.'],
      [($) => sqrt((2 * G * $.h * $.c) / (1 + $.c)), 'That uses only the share of the energy that is in the turning.'],
      [($) => sqrt(2 * G * $.h * (1 + $.c)), 'Turning takes a share of the energy, so the speed drops. Divide by 1 + c.'],
    ],
    hints: ['Add the two kinetic energies. Rolling ties them together.', String.raw`$mgh = \tfrac12 mv^2 + \tfrac12 I(v/r)^2$.`],
    steps: ($, r) => [String.raw`$mgh = \tfrac12 mv^2(1 + ${texNum($.c)})$. The mass and the radius cancel.`, String.raw`$v = \sqrt{2gh/${texNum(1 + $.c)}} = ${r}$ m/s.`],
    // Forces on a slope of 30°: friction f = c·ma turns the body, and the length is 2h.
    check: ($) => { const a = (G * sin(30 * DEG)) / (1 + $.c); return a * sqrt((4 * $.h) / a); },
    worked: [{ c: 0.5, m: 2, h: 1.5 }, 4.4294], ans: 'c',
  }),
  fe({
    id: 'fe.clutch', at: '11.3', topics: ['angular-conservation'], title: 'a clutch closes',
    vars: { a: range(0.5, 5, 0.1, 'kg·m²'), b: range(0.5, 5, 0.1, 'kg·m²'), n: range(300, 1800, 50, 'rev/min') },
    text: (T) => `A disk with a moment of inertia of ${T.a} kg·m² turns freely at ${T.n} rev/min. A second disk of ${T.b} kg·m², at rest on the same axle, is pressed against it until the two turn together. Their speed is then most nearly:`,
    ask: 'speed together', unit: 'rev/min',
    right: ($) => ($.a * $.n) / ($.a + $.b),
    why: 'No outside torque acts, so the angular momentum stays the same.',
    wrong: [
      [($) => $.n * sqrt($.a / ($.a + $.b)), 'That keeps the kinetic energy. The rubbing of the disks loses some of it.'],
      [($) => ($.a * $.n) / $.b, 'That gives all of the angular momentum to the second disk. Both are turning.'],
      [($) => $.n, 'The second disk has to be brought up to speed, so the first one slows.'],
      [($) => ($.b * $.n) / ($.a + $.b), 'That is the speed the first disk loses.'],
    ],
    hints: ['Compare the angular momentum before and after.', String.raw`$I_1\omega_1 = (I_1 + I_2)\omega$. The unit of speed can stay in rev/min.`],
    steps: ($, r) => [String.raw`$n = ${texNum($.a)}\times ${$.n}/${texNum($.a + $.b)} = ${r}$ rev/min.`],
    // March the rubbing torque until the speeds meet.
    check: ($) => { const T = 1; const t = $.n / (T / $.a + T / $.b); return $.n - (T * t) / $.a; },
    worked: [{ a: 3, b: 2, n: 900 }, 540], ans: 'b',
  }),

  // ------------------------------------------------------------------ 12 · Equilibrium and elasticity
  fe({
    id: 'fe.beam', at: '12.2', topics: ['beam', 'equilibrium'], title: 'the load on a support',
    vars: { L: range(4, 12, 1, 'm'), a: range(1, 9, 0.5, 'm'), W: range(400, 2400, 100, 'N'), P: range(600, 5000, 200, 'N') },
    text: (T) => `A uniform beam ${T.L} m long weighs ${T.W} N. It rests on a support at each end. A load of ${T.P} N sits on it ${T.a} m from the left end. The force of the right support is most nearly:`,
    ask: 'force of the right support', unit: 'N',
    valid: ($) => $.a <= $.L - 1,
    right: ($) => $.W / 2 + ($.P * $.a) / $.L,
    why: 'Torques about the left end: the beam’s weight acts at the middle, the load at its own distance.',
    wrong: [
      [($) => ($.P * $.a) / $.L, 'That leaves out the weight of the beam.'],
      [($) => $.W / 2 + ($.P * ($.L - $.a)) / $.L, 'That is the force of the left support.'],
      [($) => ($.W + $.P) / 2, 'That holds only with the load at the middle.'],
      [($) => $.W + ($.P * $.a) / $.L, 'The beam’s weight acts at its middle. Each support carries half of it.'],
    ],
    hints: ['Take torques about the left end. That support then drops out.', String.raw`$R L = W(L/2) + Pa$.`],
    steps: ($, r) => [String.raw`$R = W/2 + Pa/L = ${texNum($.W / 2)} + ${texNum(($.P * $.a) / $.L)}$ N.`, String.raw`$R = ${r}$ N.`],
    // The left support from torques about the right end. The two supports carry everything.
    check: ($) => $.W + $.P - ($.W * ($.L / 2) + $.P * ($.L - $.a)) / $.L,
    worked: [{ L: 8, a: 6, W: 1200, P: 2000 }, 2100], ans: 'd',
  }),
  fe({
    id: 'fe.rod', at: '12.3', topics: ['stress', 'strain', 'elasticity'], title: 'the stretch of a rod',
    vars: { F: range(5, 60, 5, 'kN', 1e3), L: range(1.5, 5, 0.5, 'm'), d: range(10, 30, 2, 'mm', 1e-3) },
    text: (T) => `A round steel rod ${T.L} m long and ${T.d} mm in diameter carries a pull of ${T.F} kN. Young’s modulus of steel is 200 GPa. The rod stretches by an amount that is most nearly:`,
    ask: 'stretch', unit: 'mm',
    derive: ($) => ({ A: (PI * $.d ** 2) / 4 }),
    valid: ($) => $.F / $.A < 250e6 && $.F / $.A > 20e6,
    right: ($) => (($.F * $.L) / ($.A * 200e9)) * 1e3,
    why: 'The stretch is the strain times the length, and the strain is the stress over the modulus.',
    wrong: [
      [($) => (($.F * $.L) / (4 * $.A * 200e9)) * 1e3, 'That used the diameter as the radius. The area is πd²/4.'],
      [($) => (($.F * $.L) / ($.d ** 2 * 200e9)) * 1e3, 'That is a square rod. The area of a round one is πd²/4.'],
      [($) => ($.F / ($.A * 200e9)) * 1e3, 'That is the stretch of each meter. Multiply by the length.'],
      [($) => (($.F * $.L) / (($.d / 2) ** 2 * 200e9)) * 1e3, 'That left π out of the area.'],
    ],
    hints: ['Find the area, then the stress, then the strain.', String.raw`$\Delta L = FL/(AY)$.`],
    steps: ($, r) => [String.raw`$A = \pi d^2/4 = ${texNum($.A * 1e6)}$ mm², so the stress is $${texNum($.F / $.A / 1e6)}$ MPa.`, String.raw`$\Delta L = FL/(AY) = ${r}$ mm.`],
    // The energy stored, by slices of the pull, is half of the pull times the stretch.
    check: ($) => { const U = slices((s) => ((s / 200e9) * $.A * $.L), 0, $.F / $.A); return ((2 * U) / $.F) * 1e3; },
    worked: [{ F: 30, L: 3, d: 20 }, 1.4324], ans: 'd',
  }),

  // ------------------------------------------------------------------ 13 · Gravitation
  fe({
    id: 'fe.altitude', at: '13.2', topics: ['gravity', 'field'], title: 'gravity high above Earth',
    vars: { h: range(1000, 12000, 500, 'km', KM) },
    text: (T) => `Take Earth’s radius as 6370 km and g at the surface as 9.81 m/s². At a height of ${T.h} km above the surface, g is most nearly:`,
    ask: 'g at that height', unit: 'm/s²',
    right: ($) => G * (EARTH / (EARTH + $.h)) ** 2,
    why: 'Gravity falls with the square of the distance from the center, and the center is one Earth radius below the surface.',
    wrong: [
      [($) => (G * EARTH) / (EARTH + $.h), 'That left out the square.'],
      [($) => G * (EARTH / $.h) ** 2, 'That measures from the surface. The distance counts from the center.'],
      [($) => (G * $.h) / (EARTH + $.h), 'That grows with height. Gravity gets weaker.'],
      [($) => G * (EARTH / (EARTH + $.h)) ** 3, 'That is one power too many. The law has the square of the distance.'],
    ],
    hints: ['How far is the place from the center of Earth?', String.raw`$g = g_0\left(R/(R + h)\right)^2$.`],
    steps: ($, r) => [String.raw`$r = 6370 + ${texNum($.h / KM)} = ${texNum((EARTH + $.h) / KM)}$ km.`, String.raw`$g = 9.81(6370/${texNum((EARTH + $.h) / KM)})^2 = ${r}$ m/s².`],
    // Earth's mass from g at the surface, and then Newton's law.
    check: ($) => gravityField(massFromSurface(G, EARTH), EARTH + $.h),
    worked: [{ h: 2000 }, 5.6819], ans: 'c',
  }),
  fe({
    id: 'fe.period', at: '13.5', topics: ['kepler'], title: 'a moon farther out',
    vars: { r: range(100, 400, 20, 'Mm', 1e6), q: choice([1.5, '1.5 times'], [2, 'twice'], [2.5, '2.5 times'], [3, 'three times'], [4, 'four times']), T: range(10, 60, 5, 'h') },
    text: (T) => `A moon goes around a planet once every ${T.T} h, on a circle of radius ${T.r} Mm (1 Mm is 1000 km). A second moon’s circle is ${T.q} as wide. The second moon’s period is most nearly:`,
    ask: 'period of the second moon', unit: 'h',
    right: ($) => $.T * $.q ** 1.5,
    why: 'The square of the period goes as the cube of the radius.',
    wrong: [
      [($) => $.T * $.q, 'That takes the period to grow with the radius. The outer moon also moves more slowly.'],
      [($) => $.T * $.q ** 2, 'The power is 3/2, not 2.'],
      [($) => $.T * $.q ** (2 / 3), 'That has the power upside down. T goes as r to the 3/2.'],
      [($) => $.T * $.q ** 3, 'That is the square of the ratio of the periods. Take the root.'],
    ],
    hints: ['Both moons go around the same planet, so compare them by a ratio.', String.raw`$(T_2/T_1)^2 = (r_2/r_1)^3$.`],
    steps: ($, r) => [String.raw`$T_2 = ${$.T}\times ${texNum($.q)}^{3/2} = ${r}$ h.`],
    // The mass of the planet from the first moon, and the second moon's period from that mass.
    check: ($) => circularOrbitPeriod(massFromPeriod($.T * 3600, $.r), $.q * $.r) / 3600,
    worked: [{ r: 200, q: 3, T: 20 }, 103.92], ans: 'c',
  }),

  // ------------------------------------------------------------------ 14 · Fluids
  fe({
    id: 'fe.tether', at: '14.4', topics: ['buoyancy'], title: 'a float held under water',
    vars: { V: range(0.02, 0.4, 0.02, 'm³'), rho: range(150, 850, 50, 'kg/m³') },
    text: (T) => `A solid float of ${T.V} m³ and density ${T.rho} kg/m³ is held fully under fresh water by a vertical cable to the bottom. Water’s density is 1000 kg/m³. The tension in the cable is most nearly:`,
    ask: 'tension', unit: 'N',
    right: ($) => (WATER - $.rho) * $.V * G,
    why: 'The push of the water carries the weight, and the cable holds down what is left.',
    wrong: [
      [($) => WATER * $.V * G, 'That is the push of the water. The float’s own weight takes up part of it.'],
      [($) => $.rho * $.V * G, 'That is the weight of the float.'],
      [($) => (WATER + $.rho) * $.V * G, 'The weight and the cable both pull down against the water. T = B − W.'],
      [($) => (WATER - $.rho) * $.V, 'That is a mass in kilograms. Multiply by g.'],
    ],
    hints: ['Three forces act on the float. It is at rest.', String.raw`$T = \rho_w Vg - \rho Vg$.`],
    steps: ($, r) => [String.raw`$B = \rho_w Vg = ${texNum(WATER * $.V * G)}$ N and $W = ${texNum($.rho * $.V * G)}$ N.`, String.raw`$T = B - W = ${r}$ N.`],
    // A cube of this volume, 3 m down: the pressure below less the pressure above.
    check: ($) => { const s = Math.cbrt($.V); const p = (y) => WATER * G * y; return (p(3 + s) - p(3)) * s * s - $.rho * $.V * G; },
    worked: [{ V: 0.1, rho: 600 }, 392.4], ans: 'b',
  }),
  fe({
    id: 'fe.reducer', at: '14.6', topics: ['bernoulli', 'continuity'], title: 'the pressure drop at a narrowing',
    vars: { D: range(60, 150, 10, 'mm', 1e-3), d: range(30, 100, 10, 'mm', 1e-3), v: range(1, 4, 0.5, 'm/s') },
    text: (T) => `Water flows at ${T.v} m/s in a level pipe ${T.D} mm across. The pipe narrows to ${T.d} mm. With no losses, the pressure drops by an amount that is most nearly:`,
    ask: 'drop in pressure', unit: 'kPa',
    derive: ($) => ({ w: $.v * ($.D / $.d) ** 2 }),
    valid: ($) => $.D / $.d >= 1.25 && $.D / $.d <= 3,
    right: ($) => (WATER * ($.w ** 2 - $.v ** 2)) / 2 / 1e3,
    why: 'The speed goes up by the ratio of the areas, and the pressure pays for the kinetic energy gained.',
    wrong: [
      [($) => (WATER * (($.v * $.D) / $.d) ** 2 - WATER * $.v ** 2) / 2 / 1e3, 'That took the speed to go with the diameter. It goes with the area, the diameter squared.'],
      [($) => (WATER * $.w ** 2) / 2 / 1e3, 'That leaves out the speed the water already had.'],
      [($) => (WATER * ($.w ** 2 - $.v ** 2)) / 1e3, 'That left out the one half in ½ρv².'],
      [($) => (WATER * ($.w - $.v) ** 2) / 2 / 1e3, 'Square each speed first, and then subtract.'],
    ],
    gap: 0.03,
    hints: ['Find the speed in the narrow part from the flow.', String.raw`$v_2 = v_1(D/d)^2$, and $\Delta p = \tfrac12\rho(v_2^2 - v_1^2)$.`],
    steps: ($, r) => [String.raw`$v_2 = ${texNum($.v)}(${texNum($.D * 1e3)}/${texNum($.d * 1e3)})^2 = ${texNum($.w)}$ m/s.`, String.raw`$\Delta p = \tfrac12\rho(v_2^2 - v_1^2) = ${r}$ kPa.`],
    // Along the narrowing, dp = −ρv dv, added in slices.
    check: ($) => slices((u) => WATER * u, $.v, $.w) / 1e3,
    worked: [{ D: 100, d: 50, v: 2 }, 30], ans: 'c',
  }),

  // ------------------------------------------------------------------ 15 · Oscillations
  fe({
    id: 'fe.sag', at: '15.1', topics: ['shm'], title: 'a period from a sag',
    vars: { m: range(1, 9, 0.5, 'kg'), d: range(2, 20, 1, 'cm', 0.01) },
    text: (T) => `A ${T.m} kg mass hangs at rest from a spring and stretches it by ${T.d} cm. It is then pulled down a little and let go. The period of its motion is most nearly:`,
    ask: 'period', unit: 's',
    right: ($) => 2 * PI * sqrt($.d / G),
    why: 'At rest kd = mg, so m/k is d/g. The mass itself is not needed.',
    wrong: [
      [($) => sqrt($.d / G), 'That left out the 2π.'],
      [($) => 1 / (2 * PI * sqrt($.d / G)), 'That is the frequency in hertz. The period is one over it.'],
      [($) => 2 * PI * sqrt($.d / (2 * G)), 'That found k from energy, ½kd² = mgd. At rest the forces balance: kd = mg.'],
      [($) => PI * sqrt($.d / G), 'That is half a cycle, from the bottom to the top.'],
    ],
    hints: ['The stretch at rest gives the spring constant.', String.raw`$kd = mg$ and $T = 2\pi\sqrt{m/k}$.`],
    steps: ($, r) => [String.raw`$k = mg/d = ${texNum(($.m * G) / $.d)}$ N/m.`, String.raw`$T = 2\pi\sqrt{m/k} = ${r}$ s.`],
    check: ($) => springPeriod($.m, ($.m * G) / $.d),
    worked: [{ m: 3, d: 8 }, 0.56739], ans: 'd',
  }),
  fe({
    id: 'fe.probe', at: '15.4', topics: ['pendulum'], title: 'g from a pendulum',
    vars: { L: range(0.4, 1.6, 0.1, 'm'), n: range(10, 30, 5), g0: range(1.6, 12, 0.2) },
    derive: ($) => { const t = Number(($.n * 2 * PI * sqrt($.L / $.g0)).toFixed(1)); return { t, T1: t / $.n }; },
    text: (T, $) => `On another world, a small-angle pendulum ${T.L} m long takes ${$.t} s for ${T.n} full swings. The acceleration of gravity there is most nearly:`,
    ask: 'acceleration of gravity', unit: 'm/s²',
    right: ($) => (4 * PI ** 2 * $.L) / $.T1 ** 2,
    why: 'Divide by the number of swings to get the period. Then solve the period formula for g.',
    wrong: [
      [($) => (2 * PI * $.L) / $.T1 ** 2, 'The 2π has to be squared along with the rest.'],
      [($) => (4 * PI ** 2 * $.L) / $.T1, 'The period has to be squared.'],
      [($) => $.L / $.T1 ** 2, 'That left out 4π².'],
      [($) => (PI ** 2 * $.L) / $.T1 ** 2, 'That counts each full swing as two periods. A full swing goes there and back, and is one period.'],
    ],
    hints: ['Find the time of one full swing first.', String.raw`$T = 2\pi\sqrt{L/g}$, so $g = 4\pi^2L/T^2$.`],
    steps: ($, r) => [String.raw`$T = ${$.t}/${$.n} = ${texNum($.T1)}$ s.`, String.raw`$g = 4\pi^2L/T^2 = ${r}$ m/s².`],
    // The angular frequency from the count, and g = ω²L.
    check: ($) => { const w = (2 * PI * $.n) / $.t; return w * w * $.L; },
    worked: [{ L: 1, n: 20, g0: 3.8 }, 3.7958], ans: 'd',
  }),

  // ------------------------------------------------------------------ 16 · Waves
  fe({
    id: 'fe.wire', at: '16.3', topics: ['wave-speed'], title: 'a pulse along a wire',
    vars: { L: range(5, 40, 1, 'm'), m: range(0.5, 6, 0.5, 'kg'), F: range(200, 3000, 100, 'N') },
    text: (T) => `A wire ${T.L} m long has a mass of ${T.m} kg and a tension of ${T.F} N. One end is tapped. The pulse reaches the other end in a time that is most nearly:`,
    ask: 'time to the other end', unit: 'ms',
    right: ($) => sqrt(($.m * $.L) / $.F) * 1e3,
    why: 'Find the mass per length, then the speed √(F/μ), then the time.',
    wrong: [
      [($) => $.L * sqrt($.m / $.F) * 1e3, 'That used the whole mass in place of the mass per length.'],
      [($) => 2 * sqrt(($.m * $.L) / $.F) * 1e3, 'That is the time there and back.'],
      [($) => sqrt($.m / $.L / $.F) * 1e3, 'That is the time for each meter. Multiply by the length.'],
      [($) => sqrt(($.m * $.L) / $.F) * 500, 'That is the time to the middle of the wire.'],
    ],
    hints: ['The speed needs the mass of each meter.', String.raw`$\mu = m/L$, $v = \sqrt{F/\mu}$, $t = L/v$.`],
    steps: ($, r) => [String.raw`$\mu = ${texNum($.m / $.L)}$ kg/m and $v = \sqrt{F/\mu} = ${texNum(sqrt(($.F * $.L) / $.m))}$ m/s.`, String.raw`$t = L/v = ${r}$ ms.`],
    check: ($) => 1e3 * slices(() => 1 / sqrt($.F / ($.m / $.L)), 0, $.L),
    worked: [{ L: 20, m: 2, F: 800 }, 223.61], ans: 'c',
  }),
  fe({
    id: 'fe.loops', at: '16.6', topics: ['standing'], title: 'loops on a string',
    vars: { L: range(0.6, 3, 0.1, 'm'), n: range(3, 6, 1), f: range(40, 300, 10, 'Hz') },
    text: (T) => `A string ${T.L} m long is fixed at both ends. Shaken at ${T.f} Hz, it stands in ${T.n} equal loops. The speed of waves on the string is most nearly:`,
    ask: 'wave speed', unit: 'm/s',
    right: ($) => (2 * $.L * $.f) / $.n,
    why: 'Each loop is half a wavelength, so λ = 2L/n. Then v = fλ.',
    wrong: [
      [($) => ($.L * $.f) / $.n, 'That took one loop as a wavelength. A loop is half of one.'],
      [($) => 2 * $.L * $.f, 'That took the string to hold one loop.'],
      [($) => $.L * $.f, 'That took the whole string as one wavelength.'],
      [($) => ($.n * $.L * $.f) / 2, 'That has the wavelength upside down. More loops mean a shorter wave.'],
    ],
    hints: ['How long is one loop? How many loops make a wave?', String.raw`$\lambda = 2L/n$ and $v = f\lambda$.`],
    steps: ($, r) => [String.raw`$\lambda = 2L/n = ${texNum((2 * $.L) / $.n)}$ m.`, String.raw`$v = f\lambda = ${r}$ m/s.`],
    // A trial speed gives a trial frequency for this mode. The frequency goes with the speed.
    check: ($) => (100 * $.f) / modeFrequency($.n, 100, $.L),
    worked: [{ L: 1.2, n: 4, f: 120 }, 72], ans: 'b',
  }),

  // ------------------------------------------------------------------ 17 · Sound
  fe({
    id: 'fe.distance', at: '17.3', topics: ['sound-level'], title: 'the level farther away',
    vars: { b: range(80, 110, 1, 'dB'), r: range(2, 8, 1, 'm'), q: choice([3, 'three'], [4, 'four'], [5, 'five'], [8, 'eight'], [10, 'ten']) },
    text: (T) => `A small machine in the open sends sound out equally in all directions. The level ${T.r} m from it is ${T.b} dB. At ${T.q} times that distance the level is most nearly:`,
    ask: 'sound level', unit: 'dB',
    right: ($) => $.b - 20 * log10($.q),
    why: 'The intensity falls with the square of the distance, and the level goes with its logarithm.',
    wrong: [
      [($) => $.b - 10 * log10($.q), 'That let the intensity fall with the distance. It falls with the distance squared.'],
      [($) => $.b / $.q, 'Decibels do not divide by the distance. Work with the intensity.'],
      [($) => $.b + 20 * log10($.q), 'The sound gets quieter farther away.'],
      [($) => $.b - 40 * log10($.q), 'That counts the square twice. 10 log of the ratio squared is 20 log of the ratio.'],
    ],
    gap: 0.02,
    hints: ['By what factor does the intensity fall?', String.raw`$\beta_2 = \beta_1 - 20\log_{10}(r_2/r_1)$.`],
    steps: ($, r) => [String.raw`The intensity falls by $${texNum($.q)}^2 = ${texNum($.q ** 2)}$, which is $${texNum(20 * log10($.q))}$ dB.`, String.raw`$\beta_2 = ${$.b} - ${texNum(20 * log10($.q))} = ${r}$ dB.`],
    // The power through a sphere at the first place, spread over the second sphere.
    check: ($) => { const P = intensityFromDecibels($.b) * 4 * PI * $.r ** 2; return decibels(P / (4 * PI * ($.q * $.r) ** 2)); },
    worked: [{ b: 94, r: 3, q: 4 }, 81.959], ans: 'c',
  }),
  fe({
    id: 'fe.train', at: '17.7', topics: ['doppler'], title: 'the horn of a fast train',
    vars: { f: range(200, 700, 20, 'Hz'), v: range(45, 85, 5, 'm/s') },
    text: (T) => `A train comes straight toward a person who stands still. It moves at ${T.v} m/s and sounds a ${T.f} Hz horn. The speed of sound is 343 m/s. The frequency the person hears is most nearly:`,
    ask: 'frequency heard', unit: 'Hz',
    right: ($) => ($.f * SOUND) / (SOUND - $.v),
    why: 'The source moves toward the person, so the crests are closer together: the speed goes in the denominator.',
    wrong: [
      [($) => ($.f * (SOUND + $.v)) / SOUND, 'That is for a person who moves toward a still horn.'],
      [($) => ($.f * SOUND) / (SOUND + $.v), 'That is for a train that moves away.'],
      [($) => ($.f * (SOUND - $.v)) / SOUND, 'That is for a person who moves away from a still horn.'],
      [($) => ($.f * (SOUND + $.v)) / (SOUND - $.v), 'That is for a person who also drives toward the train at this speed.'],
    ],
    gap: 0.014,
    hints: ['Is it the source that moves, or the listener?', String.raw`$f' = f\,v/(v - v_s)$ for a source that comes closer.`],
    steps: ($, r) => [String.raw`$f' = ${$.f}\times 343/(343 - ${$.v}) = ${r}$ Hz.`],
    // Follow the crests: when each one leaves, and when it arrives.
    check: ($) => dopplerFromArrivals({ f: $.f, v: SOUND, vs: $.v }),
    worked: [{ f: 400, v: 60 }, 484.81], ans: 'd',
  }),
];

/**
 * Unit 3, problems that join two ideas: a jump off a force plate, a ball's bounce, two crashes read from their
 * skid marks, a glancing shot, a bounce at a slant, a rocket that drops a tank, a lift-off and a puck on a string.
 * Then three questions with no sums. Each second method marches the motion, or solves the balance another way.
 */
import { impactLoss, rocketDeltaV } from '@flux/subjects/mechanics/momentum.js';
import { byMassCentre, puckRun } from '@flux/subjects/mechanics/pucks.js';
import { march } from '@flux/subjects/mechanics/pulse-run.js';
import { burnByMarch, rocketRun } from '@flux/subjects/mechanics/staging.js';
import { G, choice, kase, num, problem, range } from '../kit.js';

const { PI, abs, atan2, cos, hypot, sin, sqrt, tan } = Math;
const DEG = PI / 180;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
/** Where a rising g passes zero on [a, b], by halving. */
const root = (g, a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (g(m) < 0) a = m; else b = m; } return (a + b) / 2; };

const jump = ($) => { const v = ($.P / $.m - G) * $.t; return { v, h: v ** 2 / (2 * G) }; };
const bounce = ($) => { const [u, w] = [sqrt(2 * G * $.h1), sqrt(2 * G * $.h2)]; return { u, w, e: w / u, F: (($.m / 1000) * (u + w)) / ($.tau / 1000) + ($.m / 1000) * G }; };
const skid = ($) => { const v = sqrt(2 * $.mu * G * $.d); return { v, u: (($.m1 + $.m2) * v) / $.m1 }; };
const corner = ($) => { const v = sqrt(2 * $.mu * G * $.d); const M = $.m1 + $.m2; return { v, u1: (M * v * cos($.th * DEG)) / $.m1, u2: (M * v * sin($.th * DEG)) / $.m2 }; };
/** The rest that a skid of length d needs, by marching the slide. */
const slideFrom = (mu, d) => root((v) => { const t = v / (mu * G); return march(() => -mu * G, { v0: v, t1: t, steps: 50 }).x - d; }, 0.1, 80);
const glance = ($) => { const q = puckRun({ m1: 1, m2: 1, u1: $.u, e: $.e, theta: $.th }); return { v1: hypot(...q.a), angle: atan2(q.a[1], q.a[0]) / DEG }; };
const slant = ($) => { const [n, t] = [$.u * cos($.th * DEG), $.u * sin($.th * DEG)]; return { n, t, v: hypot($.e * n, t), phi: atan2(t, $.e * n) / DEG }; };
const staged = ($) => ({ m0: $.m0, mf: $.load + $.metal, load: $.load, split: $.split, ve: $.ve, mdot: 40, g: 0 });
const lift = ($) => { const T = $.mdot * $.ve; return { T, a0: T / $.m0 - G, a1: T / ($.m0 - $.mdot * $.t) - G }; };
const reel = ($) => { const v = ($.v1 * $.r1) / $.r2; return { v, T: ($.m * v * v) / $.r2 }; };

const chains = [
  problem({
    id: 'u4.15.jump',
    title: 'A jump off a force plate',
    exam: 'u4', ch: '15', lab: null, src: 'Hibbeler §15.1', topics: ['impulse'], principles: ['impulse', 'rect-kin'],
    vars: { m: range(50, 95, 5, 'kg'), P: range(1200, 2400, 50, 'N'), t: range(0.2, 0.35, 0.01, 's') },
    valid: ($) => jump($).v > 1.2 && jump($).v < 4.5,
    text: (T) => `A ${T.m} kg athlete stands still on a force plate, then jumps straight up. While the feet push off, the plate reads ${T.P} N on average for ${T.t} s. Find the speed as the feet leave, and how high the athlete rises from there.`,
    parts: [
      num('v', ($) => jump($).v, 'm/s', { label: 'speed leaving the plate', traps: [
        [($) => ($.P * $.t) / $.m, 'The weight acts for the whole push too. The net impulse is (P − mg)t.'],
      ] }),
      num('h', ($) => jump($).h, 'm', { label: 'rise after that', traps: [[($) => jump($).v ** 2 / G, 'The factor of 2 is missing: v² = 2gh.']] }),
    ],
    level: 2,
    hints: ['Draw the athlete alone. Two forces act while the feet push: the plate up and the weight down.', 'The net impulse is m v, starting from rest.', 'Off the plate only the weight acts, so v² = 2gh.'],
    steps: ($, sig) => {
      const r = jump($);
      return [
        String.raw`Net impulse: $(P - mg)t = (${sig($.P)} - ${sig($.m * G)})(${sig($.t)}) = ${sig(r.v * $.m)}$ N·s.`,
        String.raw`From rest that is $mv$, so $v = ${sig(r.v)}$ m/s.`,
        String.raw`Then $h = v^2/2g = ${sig(r.h)}$ m.`,
      ];
    },
    // Second: march the push, then the flight up to rest.
    second($) {
      const v = march(() => $.P / $.m - G, { t1: $.t, steps: 200 }).v;
      return { v, h: march(() => -G, { v0: v, t1: v / G, steps: 200 }).x };
    },
    cases: [kase('Hibbeler §15.1', { m: 80, P: 1600, t: 0.3 }, { v: (20 - G) * 0.3, h: ((20 - G) * 0.3) ** 2 / (2 * G) })],
  }),

  problem({
    id: 'u4.15.bounce',
    title: 'What one bounce tells you',
    exam: 'u4', ch: '15', lab: 'impulse', src: 'Hibbeler §15.4', topics: ['impact', 'impulse'], principles: ['restitution', 'impulse'],
    vars: { ball: choice([58, 'tennis ball'], [46, 'golf ball'], [160, 'hockey ball'], [600, 'basketball']), h1: range(1, 2.5, 0.1, 'm'), h2: range(0.4, 1.6, 0.05, 'm'), tau: range(3, 9, 0.5, 'ms') },
    derive: ($) => ({ m: Number($.ball) }),
    valid: ($) => $.h2 / $.h1 > 0.3 && $.h2 / $.h1 < 0.75,
    text: (T, $) => `A ${$.m} g ${T.ball} is dropped from ${T.h1} m and bounces back up to ${T.h2} m. It touches the floor for ${T.tau} ms. Find the coefficient of restitution, and the average force of the floor on the ball.`,
    parts: [
      num('e', ($) => bounce($).e, '', { label: 'coefficient of restitution', traps: [[($) => $.h2 / $.h1, 'Restitution compares speeds. Speeds go as the square root of the heights.']] }),
      num('F', ($) => bounce($).F, 'N', { label: 'average force of the floor', traps: [
        [($) => (($.m / 1000) * (bounce($).u - bounce($).w)) / ($.tau / 1000), 'The velocity turns round, so the change is the sum of the two speeds.'],
        [($) => (($.m / 1000) * bounce($).u) / ($.tau / 1000), 'That only stops the ball. The floor also sends it back up.'],
      ] }),
    ],
    level: 2,
    hints: ['Find the speed just before and just after the floor, each from its own height.', 'The floor does not move, so e is the speed after over the speed before.', 'Take up as positive. The momentum goes from down to up.'],
    steps: ($, sig) => {
      const r = bounce($);
      return [
        String.raw`Down: $\sqrt{2gh_1} = ${sig(r.u)}$ m/s. Up: $\sqrt{2gh_2} = ${sig(r.w)}$ m/s. So $e = ${sig(r.e)}$.`,
        String.raw`The change of momentum is $${sig($.m / 1000)}(${sig(r.u)} + ${sig(r.w)}) = ${sig(($.m / 1000) * (r.u + r.w))}$ N·s.`,
        String.raw`Over ${sig($.tau)} ms that is a net ${sig(r.F - ($.m / 1000) * G)} N. The weight adds ${sig(($.m / 1000) * G)} N, so $F = ${sig(r.F)}$ N.`,
      ];
    },
    // Second: search for the steady floor force that sends the ball back at the speed that reaches h2.
    second($) {
      const m = $.m / 1000;
      const u = root((v) => march(() => -G, { v0: v, t1: v / G, steps: 50 }).x - $.h1, 0.1, 20);
      const w = root((v) => march(() => -G, { v0: v, t1: v / G, steps: 50 }).x - $.h2, 0.1, 20);
      return { e: w / u, F: root((F) => march(() => F / m - G, { v0: -u, t1: $.tau / 1000, steps: 50 }).v - w, 0, 1e5) };
    },
    sim: {
      scenario: 'ball',
      setup(s, $) { Object.assign(s, { mass: $.m / 1000, h: $.h1, tau: $.tau, e: sqrt($.h2 / $.h1) }); },
      read: (c, s) => ({ e: s.e, F: c.Fmean }),
    },
    cases: [kase('Hibbeler §15.4', { ball: 58, h1: 2, h2: 1, tau: 5 }, { e: sqrt(0.5), F: (0.058 * (sqrt(4 * G) + sqrt(2 * G))) / 0.005 + 0.058 * G })],
  }),

  problem({
    id: 'u4.15.skid',
    title: 'The speed before the crash',
    exam: 'u4', ch: '15', lab: null, src: 'Hibbeler §15.3', topics: ['conservation'], principles: ['momentum-cons', 'rect-kin'],
    vars: { m1: range(1000, 2200, 100, 'kg'), m2: range(1000, 2200, 100, 'kg'), mu: range(0.5, 0.8, 0.05, ''), d: range(3, 14, 1, 'm') },
    text: (T) => String.raw`A ${T.m1} kg car runs into the back of a parked ${T.m2} kg car. They lock together and skid ${T.d} m to rest on a level road, with all wheels locked and $\mu_k = ${T.mu}$. Find their speed just after the crash, and the first car's speed just before it.`,
    parts: [
      num('v', ($) => skid($).v, 'm/s', { label: 'speed just after', traps: [[($) => sqrt($.mu * G * $.d), 'The factor of 2 is missing: v² = 2 a d, with a = μg.']] }),
      num('u', ($) => skid($).u, 'm/s', { label: 'speed just before', traps: [
        [($) => skid($).v * sqrt(($.m1 + $.m2) / $.m1), 'That keeps kinetic energy through the crash. A crash loses it. Momentum is what is kept.'],
        [($) => skid($).v, 'That is after the crash. The first car was carrying the momentum of both on its own.'],
      ] }),
    ],
    level: 2,
    hints: ['Work backward, in two stages. The skid comes last and it is what you can measure.', 'The skid slows both at μₖ g.', 'Across the crash the momentum is kept: m₁u = (m₁ + m₂)v.'],
    steps: ($, sig) => {
      const r = skid($);
      return [
        String.raw`The skid: $a = \mu_k g = ${sig($.mu * G)}$ m/s², so $v = \sqrt{2(${sig($.mu * G)})(${sig($.d)})} = ${sig(r.v)}$ m/s.`,
        String.raw`The crash: $${sig($.m1)}u = (${sig($.m1)} + ${sig($.m2)})(${sig(r.v)})$, so $u = ${sig(r.u)}$ m/s, or ${sig(r.u * 3.6)} km/h.`,
      ];
    },
    // Second: march the slide, and share momentum in the frame of the mass centre.
    second($) {
      const v = slideFrom($.mu, $.d);
      return { v, u: root((u) => byMassCentre({ m1: $.m1, m2: $.m2, u1: u, e: 0 }).a[0] - v, 0, 200) };
    },
    cases: [kase('Hibbeler §15.3', { m1: 1500, m2: 1500, mu: 0.7, d: 9 }, { v: sqrt(12.6 * G), u: 2 * sqrt(12.6 * G) })],
  }),

  problem({
    id: 'u4.15.corner',
    title: 'Two cars at a crossing',
    exam: 'u4', ch: '15', lab: null, src: 'Hibbeler §15.4', topics: ['conservation', 'oblique'], principles: ['momentum-cons', 'rect-kin'],
    vars: { m1: range(1000, 2200, 100, 'kg'), m2: range(1000, 2200, 100, 'kg'), th: range(20, 65, 1, 'deg'), mu: range(0.5, 0.8, 0.05, ''), d: range(4, 14, 1, 'm') },
    valid: ($) => abs($.th - 45) > 3 && corner($).u1 < 35 && corner($).u2 < 35,
    text: (T) => String.raw`A ${T.m1} kg car going east and a ${T.m2} kg car going north meet at a crossing and lock together. The wreck skids ${T.d} m, ${T.th}° north of east, on a level road with $\mu_k = ${T.mu}$. Find each car's speed just before they met.`,
    parts: [
      num('u1', ($) => corner($).u1, 'm/s', { label: 'the car going east', traps: [
        [($) => (($.m1 + $.m2) * corner($).v * sin($.th * DEG)) / $.m1, 'The angle is measured from east, so the east part takes the cosine.'],
        [($) => corner($).v * cos($.th * DEG), 'That is the wreck’s speed east. One car brought all of that momentum.'],
      ] }),
      num('u2', ($) => corner($).u2, 'm/s', { label: 'the car going north', traps: [
        [($) => (($.m1 + $.m2) * corner($).v * cos($.th * DEG)) / $.m2, 'The angle is measured from east, so the north part takes the sine.'],
      ] }),
    ],
    level: 3,
    hints: ['Start with the skid. It gives the speed of the wreck.', 'Momentum is a vector. Write it once going east and once going north.', 'All the momentum going east came from the first car.'],
    steps: ($, sig) => {
      const r = corner($);
      const M = $.m1 + $.m2;
      return [
        String.raw`The skid: $v = \sqrt{2\mu_k g d} = ${sig(r.v)}$ m/s. The wreck's momentum is $${sig(M)}(${sig(r.v)}) = ${sig(M * r.v)}$ kg·m/s.`,
        String.raw`East: $${sig($.m1)}u_1 = ${sig(M * r.v)}\cos ${$.th}^\circ$, so $u_1 = ${sig(r.u1)}$ m/s.`,
        String.raw`North: $${sig($.m2)}u_2 = ${sig(M * r.v)}\sin ${$.th}^\circ$, so $u_2 = ${sig(r.u2)}$ m/s.`,
      ];
    },
    // Second: energy. What the crash lost is ½μ times the square of the closing speed, and it must balance.
    second($) {
      const v = slideFrom($.mu, $.d);
      const M = $.m1 + $.m2;
      const ratio = (tan($.th * DEG) * $.m1) / $.m2;
      // With u2 = ratio·u1 the direction is right. Find the u1 whose energy, less the loss, is the wreck's.
      const left = (u) => 0.5 * $.m1 * u * u + 0.5 * $.m2 * (ratio * u) ** 2 - impactLoss($.m1, $.m2, u * hypot(1, ratio), 0, 0);
      const u1 = root((u) => left(u) - 0.5 * M * v * v, 0, 200);
      return { u1, u2: ratio * u1 };
    },
    cases: [kase('Hibbeler §15.4', { m1: 1000, m2: 2000, th: 30, mu: 0.5, d: 10 }, { u1: 3 * sqrt(10 * G) * cos(30 * DEG), u2: 0.75 * sqrt(10 * G) })],
  }),

  problem({
    id: 'u4.15.glance',
    title: 'Where the first puck goes',
    exam: 'u4', ch: '15', lab: 'impact', src: 'Hibbeler §15.4', topics: ['oblique', 'impact'], principles: ['restitution', 'momentum-cons'],
    vars: { u: range(2, 8, 0.5, 'm/s'), th: range(20, 45, 5, 'deg'), e: range(0.3, 0.7, 0.05, '') },
    text: (T) => String.raw`Two equal smooth pucks. The first slides at ${T.u} m/s and strikes the second, at rest, with its velocity ${T.th}° from the line of centres. $e = ${T.e}$. Find the first puck's speed after, and the angle its new path makes with the line of centres.`,
    parts: [
      num('v1', ($) => glance($).v1, 'm/s', { label: 'its speed after', traps: [
        [($) => $.u * sin($.th * DEG), 'That is what e = 1 would leave. With e below 1 it keeps some speed along the line too.'],
        [($) => $.e * $.u, 'Restitution acts only along the line of centres, and it sets the separation of the two pucks.'],
      ] }),
      num('angle', ($) => glance($).angle, 'deg', { label: 'angle from the line of centres', traps: [
        [() => 90, 'It leaves at a right angle to the line only when e = 1.'],
      ] }),
    ],
    level: 3,
    hints: ['Split the first puck’s velocity along the line of centres and across it.', 'Across the line nothing changes. Along it, use momentum and restitution.', 'For equal masses the first keeps (1 − e)/2 of its speed along the line.'],
    steps: ($, sig) => {
      const [n, t] = [$.u * cos($.th * DEG), $.u * sin($.th * DEG)];
      const r = glance($);
      return [
        String.raw`Along the line: $${sig($.u)}\cos ${$.th}^\circ = ${sig(n)}$ m/s. Across it: ${sig(t)} m/s.`,
        String.raw`Along the line, $v_1 + v_2 = ${sig(n)}$ and $v_2 - v_1 = ${sig($.e)}(${sig(n)})$. So $v_1 = ${sig((n * (1 - $.e)) / 2)}$ m/s.`,
        String.raw`Together: $\sqrt{${sig((n * (1 - $.e)) / 2)}^2 + ${sig(t)}^2} = ${sig(r.v1)}$ m/s, at $\tan^{-1}(${sig(t)}/${sig((n * (1 - $.e)) / 2)}) = ${sig(r.angle)}^\circ$.`,
      ];
    },
    second($) { const q = byMassCentre({ m1: 1, m2: 1, u1: $.u, e: $.e, theta: $.th }); return { v1: hypot(...q.a), angle: atan2(q.a[1], q.a[0]) / DEG }; },
    sim: {
      scenario: 'oblique',
      setup(s, $) { Object.assign(s, { m1: 2, m2: 2, u1: $.u, u2: 0, e: $.e, theta: $.th }); },
      read: (c) => ({ v1: c.speed1, angle: atan2(c.vt1, c.vn1) / DEG }),
    },
    cases: [kase('Hibbeler §15.4', { u: 3, th: 45, e: 0.5 }, { v1: hypot((3 / sqrt(2)) * 0.25, 3 / sqrt(2)), angle: atan2(1, 0.25) / DEG })],
  }),

  problem({
    id: 'u4.15.slant',
    title: 'A bounce at a slant',
    exam: 'u4', ch: '15', lab: null, src: 'Hibbeler §15.4', topics: ['oblique'], principles: ['restitution'],
    vars: { u: range(5, 20, 1, 'm/s'), th: range(20, 65, 1, 'deg'), e: range(0.4, 0.9, 0.05, '') },
    text: (T) => String.raw`A ball hits a smooth floor at ${T.u} m/s, moving ${T.th}° from the vertical. $e = ${T.e}$. Find its speed just after, and the angle its path then makes with the vertical.`,
    parts: [
      num('v', ($) => slant($).v, 'm/s', { label: 'speed after', traps: [
        [($) => $.e * $.u, 'Restitution scales only the part square to the floor. A smooth floor leaves the part along it alone.'],
        [($) => hypot($.u * cos($.th * DEG), $.e * $.u * sin($.th * DEG)), 'That scales the part along the floor. The part square to it is the one the floor pushes on.'],
      ] }),
      num('phi', ($) => slant($).phi, 'deg', { label: 'angle from the vertical', traps: [
        [($) => $.th, 'It leaves at the angle it came in only when e = 1.'],
        [($) => 90 - slant($).phi, 'That is the angle from the floor. The question measures from the vertical.'],
      ] }),
    ],
    level: 2,
    hints: ['Split the velocity square to the floor and along it.', 'Square to the floor it comes back at e times its speed. Along the floor nothing changes.'],
    steps: ($, sig) => {
      const r = slant($);
      return [
        String.raw`Square to the floor: ${sig(r.n)} m/s in, ${sig($.e * r.n)} m/s out. Along it: ${sig(r.t)} m/s both ways.`,
        String.raw`$v = \sqrt{${sig($.e * r.n)}^2 + ${sig(r.t)}^2} = ${sig(r.v)}$ m/s, at $\tan^{-1}(${sig(r.t)}/${sig($.e * r.n)}) = ${sig(r.phi)}^\circ$ from the vertical. It leaves flatter than it came.`,
      ];
    },
    // Second: the floor as a body of enormous mass, in the frame of the mass centre.
    second($) { const q = byMassCentre({ m1: 1, m2: 1e12, u1: $.u, e: $.e, theta: $.th }); return { v: hypot(...q.a), phi: atan2(q.a[1], -q.a[0]) / DEG }; },
    cases: [kase('Hibbeler §15.4', { u: 10, th: 30, e: 0.6 }, { v: sqrt(27 + 25), phi: atan2(5, 0.6 * 10 * cos(30 * DEG)) / DEG })],
  }),

  problem({
    id: 'u4.15.stages',
    title: 'Dropping the empty tank',
    exam: 'u4', ch: '15', lab: 'rocket', src: 'Hibbeler §15.9', topics: ['rocket'], principles: ['variable-mass'],
    vars: { m0: range(200, 600, 20, 'kg'), load: range(20, 40, 5, 'kg'), metal: range(30, 60, 5, 'kg'), split: choice([0.5, 'half'], [0.6, '60%'], [0.75, 'three quarters']), ve: range(1500, 3000, 100, 'm/s') },
    derive: ($) => ({ share: Number($.split) }),
    text: (T) => `A rocket in deep space has a mass of ${T.m0} kg at the start. ${T.load} kg of that is load and ${T.metal} kg is empty tanks. The rest is propellant. The first tank holds ${T.split} of the propellant and the same share of the tank metal, and is dropped as soon as it is empty. The exhaust leaves at ${T.ve} m/s. Find the speed gained in the first burn, and in the whole trip.`,
    parts: [
      num('dv1', ($) => rocketRun(staged({ ...$, split: $.share })).stages[0].gain, 'm/s', { label: 'gained in the first burn', traps: [
        [($) => { const r = rocketRun(staged({ ...$, split: $.share })); return $.ve * Math.log($.m0 / (r.stages[0].to - r.dropped)); }, 'The tank is dropped after the burn. While it burns, the rocket still carries it.'],
      ] }),
      num('dv', ($) => rocketRun(staged({ ...$, split: $.share })).dv, 'm/s', { label: 'gained in all', traps: [
        [($) => $.ve * Math.log($.m0 / ($.load + $.metal)), 'That carries the empty tank to the end. The second burn starts from the lighter rocket.'],
        [($) => $.ve * Math.log($.m0 / ($.load + $.metal * (1 - $.share))), 'That is the wrong ratio. Mass that is dropped, not burned, gives no thrust. Use one logarithm for each burn.'],
      ] }),
    ],
    level: 3,
    hints: ['List four masses: before and after the first burn, then before and after the second.', 'Between the burns the mass falls by the dropped tank, and the speed does not change.', 'Each burn adds vₑ ln(before/after).'],
    steps: ($, sig) => {
      const r = rocketRun(staged({ ...$, split: $.share }));
      const [a, b] = r.stages;
      return [
        String.raw`Propellant: ${sig(r.fuel)} kg, with ${sig(r.first)} kg in the first tank. The first tank's metal is ${sig(r.dropped)} kg.`,
        String.raw`First burn: ${sig(a.from)} kg to ${sig(a.to)} kg, $${sig($.ve)}\ln(${sig(a.from)}/${sig(a.to)}) = ${sig(a.gain)}$ m/s.`,
        String.raw`Drop the tank: ${sig(b.from)} kg. Second burn, to ${sig(b.to)} kg: ${sig(b.gain)} m/s.`,
        String.raw`In all: ${sig(r.dv)} m/s.`,
      ];
    },
    second($) {
      const s = staged({ ...$, split: $.share });
      const r = rocketRun(s);
      return { dv1: burnByMarch({ m0: $.m0, mf: $.m0 - r.first, ve: $.ve, mdot: 40 }), dv: burnByMarch(s) };
    },
    sim: {
      scenario: 'stage',
      setup(s, $) { Object.assign(s, staged({ ...$, split: $.share })); },
      read: (c) => ({ dv1: c.dv1, dv: c.dv }),
    },
    cases: [kase('Hibbeler §15.9', { m0: 200, load: 20, metal: 60, split: 0.5, ve: 1500 }, { dv1: 1500 * Math.log(200 / 140), dv: 1500 * (Math.log(200 / 140) + Math.log(110 / 50)) })],
  }),

  problem({
    id: 'u4.15.liftoff',
    title: 'Lift-off, then lighter',
    exam: 'u4', ch: '15', lab: null, src: 'Hibbeler §15.9', topics: ['rocket'], principles: ['variable-mass', 'newton'],
    vars: { m0: range(200, 800, 20, 'kg'), ve: range(1800, 2800, 100, 'm/s'), mdot: range(2, 10, 0.5, 'kg/s'), t: range(15, 60, 5, 's') },
    valid: ($) => lift($).a0 > 1.5 && lift($).a0 < 15 && $.mdot * $.t < 0.7 * $.m0 && $.mdot * $.t > 0.2 * $.m0,
    text: (T) => `A ${T.m0} kg rocket stands on its pad. It burns ${T.mdot} kg/s and the exhaust leaves at ${T.ve} m/s. Find its acceleration as it lifts off, and ${T.t} s later while it still climbs straight up. Leave out drag.`,
    parts: [
      num('a0', ($) => lift($).a0, 'm/s²', { label: 'at lift-off', traps: [[($) => lift($).T / $.m0, 'The weight pulls down the whole time. Take g off.']] }),
      num('a1', ($) => lift($).a1, 'm/s²', { label: 'later', traps: [
        [($) => lift($).a0, 'The thrust has not changed, but the rocket has burned propellant and is lighter.'],
        [($) => (lift($).T - $.m0 * G) / ($.m0 - $.mdot * $.t), 'The weight falls with the mass as well. Use the mass at that moment in both places.'],
      ] }),
    ],
    level: 2,
    hints: ['The thrust is the burn rate times the exhaust speed.', 'Find the mass at each moment. Then ΣF = ma with that mass.'],
    steps: ($, sig) => {
      const r = lift($);
      const m = $.m0 - $.mdot * $.t;
      return [
        String.raw`Thrust: $\dot m v_e = ${sig($.mdot)}(${sig($.ve)}) = ${sig(r.T)}$ N.`,
        String.raw`On the pad: $a = ${sig(r.T)}/${sig($.m0)} - g = ${sig(r.a0)}$ m/s².`,
        String.raw`After ${sig($.t)} s the mass is ${sig(m)} kg: $a = ${sig(r.T)}/${sig(m)} - g = ${sig(r.a1)}$ m/s².`,
      ];
    },
    // Second: the slope of the speed the rocket equation gives.
    second($) {
      const v = (t) => (t ? rocketDeltaV({ m0: $.m0, mf: $.m0 - $.mdot * t, ve: $.ve, mdot: $.mdot, g: G }).dv : 0);
      const d = 1e-3;
      return { a0: (-3 * v(0) + 4 * v(d) - v(2 * d)) / (2 * d), a1: (v($.t + d) - v($.t - d)) / (2 * d) };
    },
    cases: [kase('Hibbeler §15.9', { m0: 500, ve: 2000, mdot: 5, t: 50 }, { a0: 20 - G, a1: 40 - G })],
  }),

  problem({
    id: 'u4.15.reel',
    title: 'Reeling in a puck',
    exam: 'u4', ch: '15', lab: null, src: 'Hibbeler §15.7', topics: ['angular'], principles: ['angular-momentum', 'curv-kin'],
    vars: { m: range(0.1, 0.5, 0.05, 'kg'), r1: range(0.5, 1, 0.05, 'm'), r2: range(0.2, 0.45, 0.05, 'm'), v1: range(1, 3, 0.25, 'm/s') },
    text: (T) => `A ${T.m} kg puck circles on a smooth table at ${T.v1} m/s, on a string ${T.r1} m long that runs down through a hole at the centre. The string is pulled in until the circle has a radius of ${T.r2} m. Find the puck's speed then, and the pull in the string that holds it there.`,
    parts: [
      num('v', ($) => reel($).v, 'm/s', { label: 'speed', traps: [
        [($) => $.v1, 'The pull does work as the string comes in, so the speed grows. What stays is r v.'],
        [($) => ($.v1 * $.r2) / $.r1, 'That keeps the angular velocity. Angular momentum keeps r v, so a smaller circle is faster.'],
      ] }),
      num('T', ($) => reel($).T, 'N', { label: 'pull in the string', traps: [
        [($) => ($.m * $.v1 ** 2) / $.r2, 'Use the new speed. It has grown too.'],
        [($) => ($.m * $.v1 ** 2) / $.r1, 'That is the pull before the string came in.'],
      ] }),
    ],
    level: 2,
    hints: ['The string always pulls at the hole. What is its moment about the hole?', 'So r v is the same before and after.', 'On the new circle the string gives the whole m v²/r.'],
    steps: ($, sig) => {
      const r = reel($);
      return [
        String.raw`No moment about the hole: $r_1v_1 = r_2v_2$, so $v_2 = ${sig($.r1)}(${sig($.v1)})/${sig($.r2)} = ${sig(r.v)}$ m/s.`,
        String.raw`Then $T = mv_2^2/r_2 = ${sig($.m)}(${sig(r.v)})^2/${sig($.r2)} = ${sig(r.T)}$ N. It has grown ${sig(($.r1 / $.r2) ** 3)} times.`,
      ];
    },
    // Second: work. The pull m v²/r along the shrinking radius, stepped, is the kinetic energy gained.
    second($) {
      const n = 4000;
      const h = ($.r1 - $.r2) / n;
      // d(v²)/dr = −2v²/r, by RK4 on w = v².
      let [r, w] = [$.r1, $.v1 ** 2];
      const f = (x, y) => (2 * y) / x;
      for (let i = 0; i < n; i++) {
        const k1 = f(r, w); const k2 = f(r - h / 2, w + (h / 2) * k1); const k3 = f(r - h / 2, w + (h / 2) * k2); const k4 = f(r - h, w + h * k3);
        w += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        r -= h;
      }
      return { v: sqrt(w), T: ($.m * w) / $.r2 };
    },
    cases: [kase('Hibbeler §15.7', { m: 0.2, r1: 0.5, r2: 0.25, v1: 2 }, { v: 4, T: 12.8 })],
  }),

  problem({
    id: 'u4.15.centre-ask',
    title: 'What moves the mass centre?',
    exam: 'u4', ch: '15', kind: 'conceptual', lab: 'impact', src: 'Hibbeler §15.3', topics: ['conservation'], principles: ['momentum-cons'],
    vars: { event: choice(
      ['burst', 'A firework shell bursts into pieces at the top of its flight. Leave out the air. While every piece is still falling, their mass centre'],
      ['stick', 'Two pucks slide on an air table, collide and stick. After that their mass centre'],
      ['wall', 'Two pucks slide on an air table. One of them hits the edge of the table and comes back. After that the mass centre of the two pucks'],
    ) },
    text: (T) => `${T.event} does what?`,
    parts: [pick('c', 'the mass centre', [
      ['same', 'carries on as if nothing had happened', 'The pieces push only on each other. Those pushes come in equal and opposite pairs, so they cannot move the mass centre.'],
      ['stops', 'stops', 'The total momentum is not zero, and nothing outside has taken it away.'],
      ['changes', 'changes its motion', 'This needs a push from outside the system. Ask what touches the bodies.'],
    ], ($) => ($.event === 'wall' ? 'changes' : 'same'))],
    level: 1,
    hints: ['Choose the system. Which pushes are inside it, and which come from outside?', 'Only an outside push changes the total momentum, and the mass centre moves at the total momentum over the total mass.'],
    steps: ($) => [{ burst: 'The burst is inside the shell. The weight is the only outside force, as before, so the mass centre keeps to the same parabola.', stick: 'The push between the pucks is inside the pair. The total momentum, and so the speed of the mass centre, stays.', wall: 'The edge is outside the pair. Its impulse changes the total momentum, so the mass centre changes its motion.' }[$.event]],
    // Second: the momentum of a sample case, before and after.
    second($) {
      const [m1, m2] = [2, 3];
      const q = $.event === 'stick' ? byMassCentre({ m1, m2, u1: 4, u2: -1, e: 0 }) : null;
      const [before, after] = { burst: [5 * 6, m1 * 9 + m2 * 4], stick: [m1 * 4 - m2, q ? m1 * q.a[0] + m2 * q.b[0] : 0], wall: [m1 * 4 + m2 * 2, m1 * -3 + m2 * 2] }[$.event];
      return { c: abs(before - after) < 1e-9 ? 'same' : 'changes' };
    },
    cases: [kase('Hibbeler §15.3', { event: 'wall' }, { c: 'changes' })],
  }),

  problem({
    id: 'u4.15.share-ask',
    title: 'Who gets the energy?',
    exam: 'u4', ch: '15', kind: 'conceptual', lab: null, src: 'Hibbeler §15.3', topics: ['conservation'], principles: ['momentum-cons', 'energy'],
    vars: { k: choice([2, 'twice'], [3, 'three times'], [4, 'four times']) },
    text: (T) => `Two carts stand at rest on a level track with a squeezed spring between them. One is ${T.k} as heavy as the other. The spring pushes them apart. How does the light cart's kinetic energy compare with the heavy cart's?`,
    parts: [pick('ke', 'the light cart has', [
      ['same', 'the same energy', 'Their momenta are the same size. Energy is p²/2m, so it is not the same for two masses.'],
      ['times', 'more, by the ratio of the masses', 'With equal momenta the energy p²/2m goes as one over the mass.'],
      ['square', 'more, by the square of that ratio', 'The speeds are in the ratio of the masses and get squared, but the light cart also has less mass.'],
      ['less', 'less energy, because it is lighter', 'It is lighter and also faster. The speed counts twice.'],
    ], () => 'times')],
    level: 2,
    hints: ['Compare the two momenta first. The total was zero.', 'Write the kinetic energy with p and m: p²/2m.'],
    steps: ($) => ['The push is inside the pair, so the momenta are equal and opposite.', `The light cart moves ${$.k} times as fast.`, `With the same p, p²/2m is ${$.k} times as large for the light cart.`],
    // Second: march both carts through the same push.
    second($) {
      const push = (t) => 30 * sin((PI * t) / 0.2);
      const ke = (m) => 0.5 * m * march((t) => push(t) / m, { t1: 0.2, steps: 200 }).v ** 2;
      const r = ke(1) / ke(Number($.k));
      return { ke: abs(r - $.k) < 1e-6 ? 'times' : abs(r - 1) < 1e-6 ? 'same' : 'square' };
    },
    cases: [kase('Hibbeler §15.3', { k: 3 }, { ke: 'times' })],
  }),

  problem({
    id: 'u4.15.rocket-ask',
    title: 'What makes a rocket faster?',
    exam: 'u4', ch: '15', kind: 'conceptual', lab: 'rocket', src: 'Hibbeler §15.9', topics: ['rocket'], principles: ['variable-mass'],
    vars: { change: choice(['ve', 'The exhaust speed is doubled'], ['rate', 'The propellant is burned twice as fast'], ['scale', 'Everything about the rocket is doubled: its load, its tanks and its propellant']) },
    text: (T) => `A rocket burns all its propellant in deep space, far from any planet. ${T.change}, and nothing else changes. What happens to the speed it gains?`,
    parts: [pick('dv', 'the speed gained', [
      ['same', 'it stays the same', 'With no gravity Δv = vₑ ln(m₀/m_f). A faster burn or a bigger rocket changes neither the exhaust speed nor the ratio.'],
      ['double', 'it doubles', 'Δv is in proportion to the exhaust speed. Nothing else here gives a factor of two.'],
      ['more', 'it grows, but does not double', 'That is what more propellant alone would do, through the logarithm.'],
    ], ($) => ($.change === 've' ? 'double' : 'same'))],
    level: 1,
    hints: ['Write the speed gained with no gravity.', 'Which of vₑ and m₀/m_f has changed?'],
    steps: ($) => ['In space Δv = vₑ ln(m₀/m_f).', { ve: 'vₑ has doubled and the ratio has not changed, so Δv doubles.', rate: 'The burn rate is not in it. The thrust doubles and lasts half as long, so the impulse is the same.', scale: 'Both masses double, so the ratio is the same and Δv is too.' }[$.change]],
    second($) {
      const s = { m0: 300, mf: 100, ve: 2000, mdot: 20 };
      const k = burnByMarch({ ...s, ...{ ve: { ve: 4000 }, rate: { mdot: 40 }, scale: { m0: 600, mf: 200 } }[$.change] }) / burnByMarch(s);
      return { dv: abs(k - 2) < 1e-6 ? 'double' : abs(k - 1) < 1e-4 ? 'same' : 'more' };
    },
    cases: [kase('Hibbeler §15.9', { change: 'rate' }, { dv: 'same' })],
  }),
];

export default chains;

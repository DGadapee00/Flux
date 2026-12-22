/**
 * Unit 5, problems that join two ideas: a hoist through a gear pair, a pump at the instant its rod is square to its
 * crank, a train wheel's flange, a wheel that speeds up, a planetary set and a walk across a turntable. Then three
 * questions with no sums. Each second method writes the place of the point and differentiates it, or steps the motion.
 */
import { tableRun, trainOf } from '@flux/subjects/mechanics/rigid-runs.js';
import { choice, kase, num, problem, range } from '../kit.js';

const { PI, abs, atan, atan2, cos, hypot, sin, sqrt } = Math;
const DEG = PI / 180;
const RPM = PI / 30;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
/** Velocity and acceleration of a point from its place alone, by central differences. */
const differ = (at, h) => { const [a, m, b] = [at(-h), at(0), at(h)]; return { v: [0, 1].map((i) => (b[i] - a[i]) / (2 * h)), a: [0, 1].map((i) => (b[i] - 2 * m[i] + a[i]) / (h * h)) }; };

const hoist = ($) => { const w1 = $.al * $.t; const w2 = ($.N1 / $.N2) * w1; const v = w2 * $.rd; return { w1, w2, v, h: 0.5 * v * $.t }; };
const pump = ($) => { const w = $.n * RPM; return { w, th: atan($.l / $.r) / DEG, pin: $.r * w, v: $.r * w * sqrt(1 + ($.r / $.l) ** 2) }; };
const flange = ($) => { const w = $.v / $.R; const e = $.e / 1000; return { w, e, low: w * e, top: w * (2 * $.R + e) }; };
const speedUp = ($) => { const v = $.a * $.t; const n = (v * v) / $.R; return { v, n, top: hypot(2 * $.a, n) }; };
const planets = ($) => { const Nr = $.Ns + 2 * $.Np; return { Nr, planet: ($.arm * ($.Ns + $.Np)) / $.Np, ring: ($.arm * 2 * ($.Ns + $.Np)) / Nr }; };
const shove = ($) => { const W = $.n * RPM; const side = $.m * 2 * W * $.u; const pull = $.m * W * W * $.r; return { W, side, pull, all: hypot(side, pull) }; };

const chains = [
  problem({
    id: 'u5.16.hoist',
    title: 'A hoist from its motor',
    exam: 'u5', ch: '16', lab: null, src: 'Hibbeler §16.3', topics: ['gears'], principles: ['fixed-axis', 'constraint'],
    vars: { al: range(20, 60, 5, 'rad/s²'), t: range(1.5, 4, 0.5, 's'), N1: range(12, 20, 2, 'teeth'), N2: range(60, 100, 5, 'teeth'), rd: range(0.08, 0.2, 0.02, 'm') },
    text: (T) => `A hoist’s motor starts from rest and speeds up at a steady ${T.al} rad/s². Its ${T.N1}-tooth pinion meshes with a ${T.N2}-tooth gear. A drum of radius ${T.rd} m is fixed to the gear, and winds up the cable that lifts the load. Find the load’s speed after ${T.t} s, and how far it has risen.`,
    parts: [
      num('v', ($) => hoist($).v, 'm/s', { label: 'speed of the load', traps: [
        [($) => hoist($).w1 * $.rd, 'That puts the drum on the motor’s shaft. The drum turns with the big gear.'],
        [($) => ($.N2 / $.N1) * hoist($).w1 * $.rd, 'The ratio is upside down. The gear with more teeth turns more slowly.'],
      ] }),
      num('h', ($) => hoist($).h, 'm', { label: 'height risen', traps: [
        [($) => hoist($).v * $.t, 'It began at rest, so its average speed is half the final speed.'],
      ] }),
    ],
    level: 2,
    hints: ['Three steps: the motor’s speed, the gear’s speed, the drum’s rim.', 'The teeth share a speed, so ω₂ = (N₁/N₂)ω₁. The drum and the gear share one ω.', 'Every speed here grows steadily from zero.'],
    steps: ($, sig) => {
      const r = hoist($);
      return [
        String.raw`Motor: $\omega_1 = \alpha t = ${sig(r.w1)}$ rad/s.`,
        String.raw`Gear and drum: $\omega_2 = (${$.N1}/${$.N2})(${sig(r.w1)}) = ${sig(r.w2)}$ rad/s, so the cable moves at $r_d\omega_2 = ${sig(r.v)}$ m/s.`,
        String.raw`The speed grows steadily from zero: $h = \tfrac12vt = ${sig(r.h)}$ m.`,
      ];
    },
    // Second: count teeth. The motor's angle passes N1 teeth a turn, the gear turns by them, and the drum winds.
    second($) {
      const wound = (t) => { const turns = (0.5 * $.al * t * t) / (2 * PI); return ((turns * $.N1) / $.N2) * 2 * PI * $.rd; };
      const h = 1e-4;
      return { v: (wound($.t + h) - wound($.t - h)) / (2 * h), h: wound($.t) };
    },
    cases: [kase('Hibbeler §16.3', { al: 50, t: 2, N1: 20, N2: 100, rd: 0.1 }, { v: 2, h: 2 })],
  }),

  problem({
    id: 'u5.16.pump-square',
    title: 'A pump, with its rod square to its crank',
    exam: 'u5', ch: '16', lab: 'slider-crank', src: 'Hibbeler §16.5', topics: ['relative', 'absolute'], principles: ['rel-velocity', 'fixed-axis'],
    vars: { r: range(0.1, 0.3, 0.05, 'm'), l: range(0.4, 0.9, 0.05, 'm'), n: range(60, 180, 10, 'rpm') },
    valid: ($) => $.l > 1.3 * $.r && $.l < 3.2 * $.r,
    text: (T) => `A pump’s crank is ${T.r} m long and turns at ${T.n} rpm. A ${T.l} m rod joins it to a piston that slides along a line through the crank’s axle. At one instant in each stroke the rod is square to the crank. Find the crank’s angle from the piston’s line at that instant, and the piston’s speed.`,
    parts: [
      num('th', ($) => pump($).th, 'deg', { label: 'crank angle', traps: [
        [($) => 90 - pump($).th, 'That is the rod’s angle from the line. The crank’s is the other one: tan θ = ℓ/r.'],
        [($) => Math.acos($.r / $.l) / DEG, 'The rod is not the longest side. The right angle is at the crank’s pin, so the piston’s line is.'],
      ] }),
      num('v', ($) => pump($).v, 'm/s', { label: 'piston speed', tol: 0.01, traps: [
        [($) => pump($).pin, 'That is the crank pin’s speed. It points along the rod, and the piston moves at an angle to the rod.'],
        [($) => $.r * $.n, 'The rate must be in rad/s: multiply rpm by 2π/60.'],
      ] }),
    ],
    level: 3,
    hints: ['The crank, the rod and the piston’s line make a triangle with a right angle at the crank’s pin.', 'The pin moves square to the crank. Which way does that point, along the rod or across it?', 'The rod keeps its length, so both of its ends have the same velocity along it.'],
    steps: ($, sig) => {
      const r = pump($);
      return [
        String.raw`The right angle is at the pin, so $\tan\theta = \ell/r$ and $\theta = ${sig(r.th)}^\circ$.`,
        String.raw`The pin moves at $r\omega = ${sig($.r)}(${sig(r.w)}) = ${sig(r.pin)}$ m/s, straight along the rod.`,
        String.raw`The rod makes $\phi$ with the piston’s line, and $\tan\phi = r/\ell$. Along the rod both ends move alike: $v\cos\phi = r\omega$.`,
        String.raw`So $v = ${sig(r.pin)}/\cos\phi = ${sig(r.v)}$ m/s.`,
      ];
    },
    // Second: turn the crank until the triangle is square, and difference the piston's place there.
    second($) {
      const x = (th) => $.r * cos(th) + sqrt($.l ** 2 - ($.r * sin(th)) ** 2);
      let [lo, hi] = [0.01, PI / 2];
      const lean = (th) => $.r ** 2 + $.l ** 2 - x(th) ** 2;
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (lean(m) > 0) hi = m; else lo = m; }
      const h = 1e-5;
      return { th: lo / DEG, v: abs((x(lo + h) - x(lo - h)) / (2 * h)) * $.n * RPM };
    },
    sim: {
      scenario: 'mid',
      setup(s, $) { Object.assign(s, { r: $.r, l: $.l, theta: 0, omega: $.n * RPM, alpha: 0 }); s.t = (pump($).th * DEG) / s.omega; },
      read: (c) => ({ th: c.deg, v: abs(c.v) }),
    },
    cases: [kase('Hibbeler §16.5', { r: 0.3, l: 0.4, n: 30 }, { th: atan2(4, 3) / DEG, v: 0.375 * PI })],
  }),

  problem({
    id: 'u5.16.flange',
    title: 'The part of a train that goes backward',
    exam: 'u5', ch: '16', lab: 'rolling', src: 'Hibbeler §16.6', topics: ['rolling', 'ic'], principles: ['rolling', 'rel-velocity'],
    vars: { R: range(0.4, 0.52, 0.02, 'm'), e: range(26, 36, 1, 'mm'), v: range(10, 50, 2, 'm/s') },
    text: (T) => `A train runs at ${T.v} m/s. Its wheels roll without slip on the rail at a radius of ${T.R} m. A flange on each wheel reaches ${T.e} mm further out, so it hangs that far below the top of the rail. Find the speed of the flange’s lowest point, and of its highest point.`,
    parts: [
      num('low', ($) => flange($).low, 'm/s', { label: 'speed of the lowest point', traps: [
        [($) => flange($).w * ($.R + flange($).e), 'That is its speed about the axle. The axle is moving forward too.'],
        [($) => $.v, 'That is the axle’s speed. The lowest point is much nearer to the point at rest.'],
      ] }),
      num('top', ($) => flange($).top, 'm/s', { label: 'speed of the highest point', tol: 0.01, traps: [
        [($) => 2 * $.v, 'That is the top of the rolling circle. The flange reaches further out.'],
        [($) => flange($).w * ($.R + flange($).e), 'Measure from the point at rest, on the rail, not from the axle.'],
      ] }),
    ],
    level: 2,
    hints: ['The wheel is at rest where it touches the rail. That point is on the rolling circle, not on the flange.', 'Every speed is ω times the distance from that point.', 'The lowest point is e from it. The highest is 2R + e.'],
    steps: ($, sig) => {
      const r = flange($);
      return [
        String.raw`$\omega = v/R = ${sig(r.w)}$ rad/s.`,
        String.raw`The lowest point is $${sig(r.e)}$ m below the point at rest: $${sig(r.w)}(${sig(r.e)}) = ${sig(r.low)}$ m/s, and it moves backward.`,
        String.raw`The highest is $2R + e = ${sig(2 * $.R + r.e)}$ m above it: $${sig(r.top)}$ m/s.`,
      ];
    },
    second($) {
      const far = $.R + $.e / 1000;
      const at = (side) => (t) => { const q = ($.v * t) / $.R; return [$.v * t + side * far * sin(q), side * far * cos(q)]; };
      const h = 1e-4 * ($.R / $.v);
      return { low: hypot(...differ(at(-1), h).v), top: hypot(...differ(at(1), h).v) };
    },
    sim: {
      scenario: 'flange',
      setup(s, $) { Object.assign(s, { radius: $.R, speed: $.v, accel: 0, mark: 1 + $.e / 1000 / $.R, start: 0, t: 0 }); },
      read: (c, s) => ({ low: c.speed, top: c.vHub * (1 + s.mark) }),
    },
    cases: [kase('Hibbeler §16.6', { R: 0.4, e: 32, v: 20 }, { low: 1.6, top: 41.6 })],
  }),

  problem({
    id: 'u5.16.wheel-accel',
    title: 'The top of a wheel that speeds up',
    exam: 'u5', ch: '16', lab: 'rolling', src: 'Hibbeler §16.7', topics: ['rolling', 'acceleration'], principles: ['rolling', 'rel-accel'],
    vars: { R: range(0.25, 0.5, 0.05, 'm'), a: range(1, 5, 0.5, 'm/s²'), t: range(0.5, 1.4, 0.1, 's') },
    valid: ($) => { const r = speedUp($); return r.n > 0.7 * $.a && r.n < 6 * $.a; },
    text: (T) => `A car pulls away from rest at a steady ${T.a} m/s². Its wheels have a radius of ${T.R} m and do not slip. Find the acceleration of the lowest point of a tyre ${T.t} s later, as it touches the road, and of the highest point at that same moment.`,
    parts: [
      num('low', ($) => speedUp($).n, 'm/s²', { label: 'lowest point', traps: [
        [($) => hypot($.a, speedUp($).n), 'The axle’s a forward and αR backward cancel at the road. Only the part toward the axle is left.'],
        [($) => $.a, 'That is the axle’s. Add the two parts that come from the turning.'],
      ] }),
      num('top', ($) => speedUp($).top, 'm/s²', { label: 'highest point', traps: [
        [($) => hypot($.a, speedUp($).n), 'At the top αR points forward, the same way as the axle’s a. Together they are 2a.'],
        [($) => speedUp($).n, 'That holds at a steady speed. This wheel is speeding up.'],
      ] }),
    ],
    level: 3,
    hints: ['Start with the axle: a forward. Then add α × r and −ω²r for the point.', 'No slip gives ω = v/R and α = a/R.', 'α × r has the size a at the rim. It points back at the road and forward at the top.'],
    steps: ($, sig) => {
      const r = speedUp($);
      return [
        String.raw`$v = at = ${sig(r.v)}$ m/s, so $\omega^2R = v^2/R = ${sig(r.n)}$ m/s², toward the axle.`,
        String.raw`At the road $a - \alpha R = 0$, so the whole acceleration is $${sig(r.n)}$ m/s², straight up.`,
        String.raw`At the top $a + \alpha R = 2a = ${sig(2 * $.a)}$ m/s² forward, with $${sig(r.n)}$ m/s² down: $\sqrt{${sig(2 * $.a)}^2 + ${sig(r.n)}^2} = ${sig(r.top)}$ m/s².`,
      ];
    },
    second($) {
      const go = (t) => 0.5 * $.a * ($.t + t) ** 2 - 0.5 * $.a * $.t ** 2;
      const at = (side) => (t) => [go(t) + side * $.R * sin(go(t) / $.R), side * $.R * cos(go(t) / $.R)];
      return { low: hypot(...differ(at(-1), 1e-4).a), top: hypot(...differ(at(1), 1e-4).a) };
    },
    sim: {
      scenario: 'speedup',
      setup(s, $) { Object.assign(s, { radius: $.R, speed: $.a * $.t, accel: $.a, mark: 1, start: 180, t: 0 }); },
      read: (c, s) => ({ top: c.aMag, low: c.vHub ** 2 / s.radius }),
    },
    cases: [kase('Hibbeler §16.7', { R: 0.4, a: 2, t: 1 }, { low: 10, top: sqrt(116) })],
  }),

  problem({
    id: 'u5.16.planetary',
    title: 'A planetary set with its sun held',
    exam: 'u5', ch: '16', lab: 'rolling', src: 'Hibbeler §16.6', topics: ['gears', 'ic'], principles: ['rolling', 'rel-velocity'],
    vars: { Ns: range(20, 40, 2, 'teeth'), Np: range(12, 20, 2, 'teeth'), arm: range(60, 300, 20, 'rpm') },
    text: (T) => `In a planetary gear set the sun gear, ${T.Ns} teeth, is held still. An arm turning about the sun’s centre at ${T.arm} rpm carries a planet gear of ${T.Np} teeth, which rolls round the sun. The planet also meshes with a ring gear that goes round the outside of it all. Find how fast the planet turns, and how fast the ring turns.`,
    parts: [
      num('planet', ($) => planets($).planet, 'rpm', { label: 'planet', traps: [
        [($) => ($.arm * $.Ns) / $.Np, 'That is its rate as seen from the arm. The arm turns too: add it.'],
        [($) => $.arm, 'It rolls as well as going round with the arm. Its centre moves at (r_s + r_p)ω, and it is r_p from the point at rest.'],
      ] }),
      num('ring', ($) => planets($).ring, 'rpm', { label: 'ring', traps: [
        [($) => (($.arm * ($.Ns + $.Np)) / $.Np) * ($.Np / planets($).Nr), 'The planet is not on a fixed axle. Its outer tooth is a whole diameter from the point at rest, and moves at 2r_pω.'],
        [($) => ($.arm * $.Ns) / planets($).Nr, 'That is the ring as seen from the arm. Add the arm’s own rate.'],
      ] }),
    ],
    level: 3,
    hints: ['The planet’s tooth that touches the sun is at rest. That is the planet’s instantaneous centre.', 'Radii go as tooth counts. The planet’s centre is N_s + N_p from the middle, and N_p from the point at rest.', 'The ring has N_s + 2N_p teeth. It moves with the planet’s outer tooth, 2N_p from the point at rest.'],
    steps: ($, sig) => {
      const r = planets($);
      return [
        String.raw`The planet’s centre moves with the arm: $(N_s + N_p)\omega_{arm} = N_p\,\omega_p$.`,
        String.raw`$\omega_p = (${$.Ns + $.Np}/${$.Np})(${$.arm}) = ${sig(r.planet)}$ rpm.`,
        String.raw`Its outer tooth moves twice as fast as its centre. The ring has $${$.Ns} + 2(${$.Np}) = ${r.Nr}$ teeth: $${r.Nr}\,\omega_r = 2(${$.Ns + $.Np})(${$.arm})$.`,
        String.raw`$\omega_r = ${sig(r.ring)}$ rpm, the same way as the arm.`,
      ];
    },
    // Second: ride on the arm. There the sun turns backward, and the train is an ordinary one.
    second($) {
      const sun = -$.arm;
      const planet = (-sun * $.Ns) / $.Np;
      return { planet: planet + $.arm, ring: (planet * $.Np) / ($.Ns + 2 * $.Np) + $.arm };
    },
    sim: {
      scenario: 'planet',
      setup(s, $) { Object.assign(s, { sun: $.Ns / 200, planet: $.Np / 200, arm: $.arm * RPM, mark: 1, start: 180, t: 0 }); },
      read: (c, s) => ({ planet: c.omega / RPM, ring: c.speed / (s.sun + 2 * s.planet) / RPM }),
    },
    cases: [kase('Hibbeler §16.6', { Ns: 30, Np: 15, arm: 100 }, { planet: 300, ring: 150 })],
  }),

  problem({
    id: 'u5.16.shove',
    title: 'The push that keeps you on a radius',
    exam: 'u5', ch: '16', lab: 'coriolis', src: 'Hibbeler §16.8', topics: ['rotating'], principles: ['rotating-axes', 'newton'],
    vars: { m: range(25, 80, 5, 'kg'), n: range(6, 15, 1, 'rpm'), u: range(0.5, 1.5, 0.1, 'm/s'), r: range(0.8, 1.8, 0.1, 'm') },
    valid: ($) => { const r = shove($); return r.side > 0.45 * r.pull && r.side < 3 * r.pull; },
    text: (T) => `A roundabout turns at a steady ${T.n} rpm. A person of ${T.m} kg walks straight out along a painted line on it, at a steady ${T.u} m/s. When they are ${T.r} m from the middle, find the sideways force of the floor on their shoes, and the whole level force of the floor.`,
    parts: [
      num('side', ($) => shove($).side, 'N', { label: 'sideways force', traps: [
        [($) => shove($).side / 2, 'The factor of 2 is missing. Half comes from the line turning, and half from moving out to where the floor is faster.'],
        [($) => $.m * 2 * $.n * $.u, 'The rate must be in rad/s: multiply rpm by 2π/60.'],
      ] }),
      num('all', ($) => shove($).all, 'N', { label: 'whole level force', traps: [
        [($) => shove($).pull, 'That holds a person who stands still on it. This one is walking, so there is a sideways part too.'],
        [($) => shove($).side + shove($).pull, 'The two parts are square to each other. Add them as vectors.'],
      ] }),
    ],
    level: 2,
    hints: ['Find the acceleration first. Then F = ma.', 'The line on the floor sees no acceleration at all: a_rel = 0.', 'Ω²r points in, and 2Ωv points across.'],
    steps: ($, sig) => {
      const r = shove($);
      return [
        String.raw`$\Omega = ${sig(r.W)}$ rad/s. The walk is straight and steady on the floor, so $\vec a_{rel} = 0$.`,
        String.raw`Across the line: $2\Omega v_{rel} = ${sig(r.side / $.m)}$ m/s², so the floor pushes sideways with $${sig(r.side)}$ N.`,
        String.raw`Along it: $\Omega^2r = ${sig(r.pull / $.m)}$ m/s² inward, which takes $${sig(r.pull)}$ N.`,
        String.raw`Together $\sqrt{${sig(r.side)}^2 + ${sig(r.pull)}^2} = ${sig(r.all)}$ N.`,
      ];
    },
    // Second: the walk as the ground sees it, differenced twice.
    second($) {
      const W = $.n * RPM;
      const { a } = differ((t) => [($.r + $.u * t) * cos(W * t), ($.r + $.u * t) * sin(W * t)], 1e-4);
      return { side: $.m * abs(a[1]), all: $.m * hypot(...a) };
    },
    sim: {
      scenario: 'walk',
      setup(s, $) { Object.assign(s, { r0: $.r, u: $.u, W: $.n * RPM, t: 0 }); },
      read: (c, s, $) => ({ side: $.m * c.cor, all: $.m * c.ground }),
    },
    cases: [kase('Hibbeler §16.8', { m: 60, n: 30 / PI, u: 0.75, r: 2 }, { side: 90, all: 150 })],
  }),

  problem({
    id: 'u5.16.share-ask',
    title: 'What do they share?',
    exam: 'u5', ch: '16', kind: 'conceptual', lab: 'gearbox', src: 'Hibbeler §16.3', topics: ['gears', 'belt'], principles: ['fixed-axis'],
    vars: { pair: choice(
      ['shaft', 'two gears of different sizes, keyed to one shaft'],
      ['mesh', 'two gears of different sizes, in mesh'],
      ['belt', 'two pulleys of the same size, on one open belt'],
      ['bike', 'the front and back wheels of a bicycle with a small front wheel, rolling along a straight road'],
    ) },
    text: (T) => `Think of ${T.pair}. Compare how fast they turn, ω, and how fast their rims move about their own centres. What do the two share?`,
    parts: [pick('ans', 'they share', [
      ['omega', 'ω, but not the rim speed', 'That is true on one shaft: the two turn as one body, and the larger radius has the faster rim.'],
      ['rim', 'the rim speed, but not ω', 'That is true where two different sizes touch, or both roll on the same road. The smaller one turns faster.'],
      ['both', 'both', 'That needs one rim speed and one radius.'],
      ['neither', 'neither', 'A shaft, a mesh, a belt and a road each force one of the two to match.'],
    ], ($) => ({ shaft: 'omega', belt: 'both' })[$.pair] || 'rim')],
    level: 1,
    hints: ['Are they one body, or do they touch the same thing?', 'If they touch the same thing, their rims match. Then ω = v/r.'],
    steps: ($) => [{ shaft: 'One shaft is one body: one ω. The rim speed is rω, and the radii differ.', mesh: 'The teeth move together where they meet: one rim speed. The radii differ, so ω does.', belt: 'The belt gives both rims its own speed. The radii are equal, so ω is too.', bike: 'Both wheels roll at the bicycle’s speed, so v = rω is one number for both. The small wheel turns faster.' }[$.pair]],
    second($) {
      const t = trainOf({ N1: 20, N2: 40, N3: 20, N4: 40, rpm: 100, m: 2, idler: false });
      const [a, b] = { shaft: [[t.w2, t.r2], [t.w3, t.r3]], mesh: [[t.w1, t.r1], [t.w2, t.r2]], belt: [[5, 0.2], [5, 0.2]], bike: [[4 / 0.25, 0.25], [4 / 0.35, 0.35]] }[$.pair];
      const [w, v] = [abs(abs(a[0]) - abs(b[0])) < 1e-9, abs(abs(a[0] * a[1]) - abs(b[0] * b[1])) < 1e-9];
      return { ans: w && v ? 'both' : w ? 'omega' : v ? 'rim' : 'neither' };
    },
    cases: [kase('Hibbeler §16.3', { pair: 'shaft' }, { ans: 'omega' })],
  }),

  problem({
    id: 'u5.16.puck-ask',
    title: 'The path of a puck on a turning table',
    exam: 'u5', ch: '16', kind: 'conceptual', lab: 'coriolis', src: 'Hibbeler §16.8', topics: ['rotating'], principles: ['rotating-axes'],
    vars: { from: choice(['floor', 'standing on the floor beside it'], ['table', 'sitting on the table and turning with it']), way: choice([1, 'counterclockwise'], [-1, 'clockwise']) },
    text: (T) => `A smooth table turns ${T.way}, seen from above. A puck on it is let go so that it slides outward, and nothing pushes it along or sideways. What path is seen by someone ${T.from}?`,
    parts: [pick('ans', 'the puck’s path is', [
      ['straight', 'a straight line', 'No force acts along the table, so the puck does not accelerate. That is what the floor sees. The table turns under it.'],
      ['right', 'a curve that bends to the right of its motion', 'On a table that turns counterclockwise the marks on it run away to the left, so the puck falls behind them to the right.'],
      ['left', 'a curve that bends to the left of its motion', 'On a table that turns clockwise the marks on it run away to the right, so the puck falls behind them to the left.'],
      ['circle', 'a circle about the middle of the table', 'That needs a force toward the middle. The table is smooth.'],
    ], ($) => ($.from === 'floor' ? 'straight' : Number($.way) > 0 ? 'right' : 'left'))],
    level: 2,
    hints: ['Start on the floor. What force acts on the puck?', 'Then sit on the table. The puck’s path is straight, and your paper turns under it.'],
    steps: ($) => ['No level force acts, so from the floor the puck goes straight at a steady speed.', $.from === 'floor' ? 'That is the answer: the table’s turning does not reach the puck.' : `The table turns ${Number($.way) > 0 ? 'counterclockwise, so on it the path curls the other way, to the right' : 'clockwise, so on it the path curls the other way, to the left'}.`],
    // Second: follow the puck in both pictures and see which way the path turns.
    second($) {
      const run = tableRun({ kind: 'coast', r0: 0.8, u: 0.6, W: Number($.way), R: 2 });
      const [a, b, c] = [0.2, 0.5, 0.8].map((f) => run.at(f * run.T)[$.from === 'floor' ? 'ground' : 'rel']);
      const bend = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      return { ans: abs(bend) < 1e-9 ? 'straight' : bend < 0 ? 'right' : 'left' };
    },
    cases: [kase('Hibbeler §16.8', { from: 'floor', way: 1 }, { ans: 'straight' })],
  }),

  problem({
    id: 'u5.16.idler-ask',
    title: 'One change to a gear train',
    exam: 'u5', ch: '16', kind: 'conceptual', lab: 'gearbox', src: 'Hibbeler §16.3', topics: ['gears'], principles: ['fixed-axis'],
    vars: { change: choice(
      ['bigger', 'The middle gear is swapped for one with twice the teeth.'],
      ['second', 'A second middle gear is added in the row, the same as the first.'],
      ['last', 'The last gear is swapped for one with twice the teeth.'],
      ['module', 'All three are cut again with teeth twice as big, and the same number of them.'],
    ) },
    text: (T) => `A motor turns the first of three gears in a row. The middle gear is on its own axle and drives the last one. ${T.change} The motor is not changed. What happens to the last gear?`,
    parts: [pick('ans', 'the last gear now turns', [
      ['same', 'at the same speed, the same way', 'The teeth of a middle gear appear above and below in the ratio, and cancel. The size of a tooth cancels too.'],
      ['reversed', 'at the same speed, the other way', 'Each mesh reverses the turning once. Adding one more gear in the row adds one more mesh.'],
      ['slower', 'at half the speed, the same way', 'The ratio is the first gear’s teeth over the last gear’s. Only those two counts can slow it.'],
      ['faster', 'at twice the speed, the same way', 'Nothing here gives the first gear more teeth, or the last gear fewer.'],
    ], ($) => ({ second: 'reversed', last: 'slower' })[$.change] || 'same')],
    level: 1,
    hints: ['Every tooth in the row moves at one speed. Who sets it?', 'Count the meshes for the direction.'],
    steps: ($) => ['The first gear sets one speed for all the teeth in the row, and the middle gear passes it on.', { bigger: 'The middle gear turns half as fast. Its teeth move as before, so the last gear does not notice.', second: 'The speed is passed on again. There are now three meshes instead of two, so the direction is reversed.', last: 'The last gear’s teeth move as before, and it has twice as many to pass: half the speed.', module: 'Every radius doubles, so every tooth moves twice as fast on a gear twice as big. No rate changes.' }[$.change]],
    second($) {
      const row = (teeth, m) => { let w = 100; for (let i = 1; i < teeth.length; i++) w = -(w * (m * teeth[i - 1])) / (m * teeth[i]); return w; };
      const r = row({ bigger: [20, 80, 50], second: [20, 40, 40, 50], last: [20, 40, 100], module: [20, 40, 50] }[$.change], $.change === 'module' ? 4 : 2) / row([20, 40, 50], 2);
      return { ans: abs(r - 1) < 1e-9 ? 'same' : abs(r + 1) < 1e-9 ? 'reversed' : abs(r) < 1 ? 'slower' : 'faster' };
    },
    cases: [kase('Hibbeler §16.3', { change: 'bigger' }, { ans: 'same' })],
  }),
];

export default chains;

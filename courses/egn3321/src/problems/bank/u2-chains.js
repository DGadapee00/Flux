/**
 * Unit 2, problems that join two ideas: a crate shoved up a ramp and back, a load on a braking truck, a bank
 * chosen for a dry road and driven on a wet one, where a block leaves a loop, a car over a hill, a throw against
 * the air, a parachute, a tackle and a load that reaches the floor. Then four questions with no sums. Each second
 * method steps the motion, searches, or uses energy. None solves the same equation again.
 */
import { bankedCurve } from '@flux/subjects/mechanics/dynamics.js';
import { rk4Line, terminalSpeed } from '@flux/subjects/mechanics/drag.js';
import { coulombRun } from '@flux/subjects/mechanics/friction-run.js';
import { hillRide, loopRide } from '@flux/subjects/mechanics/track.js';
import { G, choice, kase, num, problem, range } from '../kit.js';

const { PI, abs, acos, atan, atanh, cos, log, max, sin, sqrt, tan } = Math;
const DEG = PI / 180;
const RHO = 1.225;

/** A choice part whose options each carry a `why`. */
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
/** Where a rising g passes zero on [a, b], by halving. */
const root = (g, a, b) => { for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (g(m) < 0) a = m; else b = m; } return (a + b) / 2; };

/** Up the ramp, then back to the foot if it does not stay. */
function shove($) {
  const [s, c] = [sin($.th * DEG), cos($.th * DEG)];
  const d = $.v0 ** 2 / (2 * G * (s + $.muk * c));
  const stays = tan($.th * DEG) <= $.mus;
  return { d, stays, back: stays ? 0 : sqrt(2 * G * (s - $.muk * c) * d) };
}
const HILL = { level: 0, down: -1, up: 1 };
function brake($) {
  const th = HILL[$.road] * $.slope * DEG;
  const a = G * ($.mu * cos(th) + sin(th));
  return { th, a, d: $.v ** 2 / (2 * a) };
}
const wet = ($) => { const th = atan($.vd ** 2 / ($.R * G)); return { th: th / DEG, ...bankedCurve({ mass: 1, radius: $.R, thetaDeg: th / DEG, mu: $.mu }) }; };
const off = ($) => { const c = -(2 / 3) * ($.h / $.R - 1); return { phi: acos(c) / DEG, v: sqrt(-c * G * $.R) }; };
const road = ($) => ({ N: $.m * (G + ($.spot === 'crest' ? -1 : 1) * ($.v ** 2 / $.R)), v2: sqrt(G * $.R) });
const ball = ($) => { const k = (0.5 * RHO * $.CA) / 1e4; const vt = terminalSpeed({ m: $.m / 1000, k }); return { k, vt, a: G * (1 + ($.v0 / vt) ** 2), h: (vt ** 2 / (2 * G)) * log(1 + ($.v0 / vt) ** 2) }; };
const chute = ($) => ({ jerk: ($.CA2 / $.CA1 - 1) * G, v2: sqrt((2 * $.m * G) / (RHO * $.CA2)) });
const hoist = ($) => { const a = ($.n * $.P) / $.m - G; return { a, rope: $.n * sqrt(2 * a * $.h) }; };
function landing($) {
  const a = (($.M - $.muk * $.m) * G) / ($.m + $.M);
  const v = sqrt(2 * a * $.h);
  return { a, v, more: v ** 2 / (2 * $.muk * G) };
}
const ratioOf = (x) => (abs(x - 1) < 1e-6 ? 'same' : x > 1 ? 'more' : 'less');

const TILT = {
  steeper: { a: { m: 20, th: 10, mus: 0.5 }, b: { m: 20, th: 20, mus: 0.5 } },
  rougher: { a: { m: 20, th: 20, mus: 0.5 }, b: { m: 20, th: 20, mus: 0.8 } },
  heavier: { a: { m: 20, th: 20, mus: 0.5 }, b: { m: 40, th: 20, mus: 0.5 } },
};
const holding = ({ m, th, mus }) => { const r = coulombRun({ drive: G * sin(th * DEG), hold: mus * G * cos(th * DEG), slide: 0.4 * G * cos(th * DEG) }); return abs(r.state(1).f) * m; };
const PACE = { slow: 9, right: sqrt(40 * G * tan(20 * DEG)), fast: 14 };
const wayOf = (f, W) => (abs(f) < 1e-6 * W ? 'none' : f > 0 ? 'down' : 'up');
const LOOPS = { heavy: 1, wide: 2, moon: 1 };
const nested = { 4: 2, 9: 3, 16: 4 };

const chains = [
  problem({
    id: 'u2.13.shove',
    title: 'Shoved up a ramp, and back',
    exam: 'u2', ch: '13', lab: 'fma', src: 'Hibbeler §13.4', topics: ['friction', 'incline'], principles: ['newton', 'rect-kin'],
    vars: { v0: range(2, 6, 0.5, 'm/s'), th: range(15, 35, 1, 'deg'), mus: range(0.3, 0.55, 0.05, ''), muk: range(0.15, 0.4, 0.05, '') },
    valid: ($) => $.muk < $.mus && abs(tan($.th * DEG) - $.mus) > 0.03 && (tan($.th * DEG) <= $.mus || tan($.th * DEG) - $.muk > 0.04),
    text: (T) => String.raw`A crate is shoved up a ramp and let go at ${T.v0} m/s. The ramp is at ${T.th}°, with $\mu_s = ${T.mus}$ and $\mu_k = ${T.muk}$. Find how far up the ramp it gets, and its speed when it is back where it was let go. Give 0 if it does not come back.`,
    parts: [
      num('d', ($) => shove($).d, 'm', { label: 'distance up the ramp', traps: [
        [($) => $.v0 ** 2 / (2 * G * sin($.th * DEG)), 'That leaves out friction. Going up, it pulls down the ramp along with the weight.'],
        [($) => $.v0 ** 2 / (2 * G * abs(sin($.th * DEG) - $.muk * cos($.th * DEG))), 'Friction opposes the sliding. Going up, it points down the ramp and adds to the weight’s pull.'],
      ] }),
      num('back', ($) => shove($).back, 'm/s', { label: 'speed back at the start', traps: [
        [($) => $.v0, 'Friction takes energy both ways. It cannot come back as fast as it left.'],
        [($) => (shove($).stays ? sqrt(2 * G * abs(sin($.th * DEG) - $.muk * cos($.th * DEG)) * shove($).d) : sqrt(2 * G * sin($.th * DEG) * shove($).d)), ($) => (shove($).stays ? 'At the top it is at rest, so test static friction first. Here tan θ is less than μₛ and it stays.' : 'That leaves out friction on the way back. It points up the ramp now.')],
      ] }),
    ],
    level: 3,
    hints: [
      'Two motions, two free-body diagrams. Friction points down the ramp on the way up and up the ramp on the way back.',
      'Going up it slows at g(sin θ + μₖ cos θ). At the top it is at rest for an instant: compare tan θ with μₛ.',
      'If it slides back, it speeds up at g(sin θ − μₖ cos θ) over the same distance.',
    ],
    steps: ($, sig) => {
      const r = shove($);
      return [
        String.raw`Going up: $a = g(\sin\theta + \mu_k\cos\theta) = ${sig(G * (sin($.th * DEG) + $.muk * cos($.th * DEG)))}$ m/s² down the ramp, so $d = v_0^2/2a = ${sig(r.d)}$ m.`,
        r.stays
          ? String.raw`At the top it is at rest. $\tan ${$.th}^\circ = ${sig(tan($.th * DEG))}$ is less than $\mu_s = ${sig($.mus)}$, so static friction holds it. It does not come back.`
          : String.raw`At the top $\tan ${$.th}^\circ = ${sig(tan($.th * DEG))}$ is more than $\mu_s = ${sig($.mus)}$, so it slides back at $g(\sin\theta - \mu_k\cos\theta) = ${sig(G * (sin($.th * DEG) - $.muk * cos($.th * DEG)))}$ m/s².`,
        ...(r.stays ? [] : [String.raw`Over the same ${sig(r.d)} m: $v = \sqrt{2ad} = ${sig(r.back)}$ m/s.`]),
      ];
    },
    // Second: energy. Friction takes μk N over each metre, up and back.
    second($) {
      const [s, c] = [sin($.th * DEG), cos($.th * DEG)];
      const d = root((x) => G * s * x + $.muk * G * c * x - $.v0 ** 2 / 2, 0, 100);
      const left = $.v0 ** 2 / 2 - 2 * $.muk * G * c * d;
      return { d, back: s <= $.mus * c ? 0 : sqrt(2 * left) };
    },
    sim: {
      scenario: 'launch',
      setup(s, $) { Object.assign(s, { theta: $.th, mus: $.mus, muk: $.muk, v0: -$.v0, hide: 'mass', t: 60 }); },
      read: (c) => ({ d: c.far, back: c.rests ? 0 : abs(c.v) }),
    },
    cases: [
      kase('Hibbeler §13.4', { v0: 4, th: 30, mus: 0.3, muk: 0.2 }, { d: 16 / (2 * G * (0.5 + 0.2 * cos(30 * DEG))), back: 4 * sqrt((0.5 - 0.2 * cos(30 * DEG)) / (0.5 + 0.2 * cos(30 * DEG))) }),
      kase('Hibbeler §13.4', { v0: 4, th: 20, mus: 0.5, muk: 0.3 }, { back: 0 }),
    ],
  }),

  problem({
    id: 'u2.13.truck',
    title: 'Stopping with a loose crate',
    exam: 'u2', ch: '13', lab: null, src: 'Hibbeler §13.4', topics: ['friction', 'newton'], principles: ['newton', 'rect-kin'],
    vars: {
      road: choice(['level', 'on a level road'], ['down', 'down a hill'], ['up', 'up a hill']),
      slope: range(3, 9, 1, 'deg'), v: range(12, 26, 1, 'm/s'), mu: range(0.3, 0.55, 0.05, ''),
    },
    text: (T, $) => String.raw`A crate stands loose on the flat bed of a truck, with $\mu_s = ${T.mu}$ between them. The truck is driving ${T.road}${$.road === 'level' ? '' : ` of slope ${T.slope}°`} at ${T.v} m/s when the driver brakes steadily. Find the hardest braking that does not make the crate slide, and the shortest distance to stop that way.`,
    parts: [
      num('a', ($) => brake($).a, 'm/s²', { label: 'hardest braking', traps: [
        [($) => ($.road === 'level' ? G : $.mu * G), ($) => ($.road === 'level' ? 'The only level force on the crate is friction, and the most it can be is μₛ N.' : 'That is the answer on a level road. On a hill the weight has a part along the bed, and N is less than mg.')],
      ] }),
      num('d', ($) => brake($).d, 'm', { label: 'shortest stopping distance', traps: [[($) => $.v ** 2 / brake($).a, 'The factor of 2 is missing: v² = 2 a d.']] }),
    ],
    level: 2,
    hints: ['Draw the crate alone. What force slows it down?', 'Only friction from the bed and the weight’s part along the road act along it. At the limit f = μₛ N, with N = mg cos θ.', 'Then it is constant acceleration to rest: v² = 2 a d.'],
    steps: ($, sig) => {
      const r = brake($);
      return [
        $.road === 'level' ? String.raw`Along the bed: $\mu_s m g = m a$, so $a = \mu_s g = ${sig(r.a)}$ m/s². The mass cancels.`
          : String.raw`Along the bed: $\mu_s m g\cos\theta ${$.road === 'down' ? '-' : '+'} m g\sin\theta = m a$, so $a = ${sig(r.a)}$ m/s². The mass cancels.`,
        String.raw`$d = v^2/2a = ${sig($.v)}^2/(2\cdot ${sig(r.a)}) = ${sig(r.d)}$ m.`,
      ];
    },
    // Second: raise the braking until a block with that drive along the bed lets go. Then step the stop.
    second($) {
      const { th } = brake($);
      const slips = (a) => !coulombRun({ drive: a - G * sin(th), hold: $.mu * G * cos(th), slide: 0 }).holds;
      let [lo, hi] = [0, 20];
      for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (slips(m)) hi = m; else lo = m; }
      return { a: lo, d: rk4Line(() => -lo, { v0: $.v, t1: $.v / lo, steps: 200 }).y };
    },
    cases: [kase('Hibbeler §13.4', { road: 'level', slope: 5, v: 20, mu: 0.4 }, { a: 3.924, d: 400 / 7.848 })],
  }),

  problem({
    id: 'u2.13.wet-bank',
    title: 'A bank for a dry day, driven in the wet',
    exam: 'u2', ch: '13', lab: 'curve', src: 'Hibbeler §13.5', topics: ['bank'], principles: ['newton', 'curv-kin'],
    vars: { R: range(40, 160, 10, 'm'), vd: range(10, 22, 1, 'm/s'), mu: range(0.1, 0.3, 0.05, '') },
    valid: ($) => { const e = $.vd ** 2 / ($.R * G); return e > 0.12 && e < 0.6; },
    text: (T) => String.raw`A ramp of radius ${T.R} m is banked so that a car at ${T.vd} m/s needs no friction. Find the angle of the bank. In the rain $\mu_s$ falls to ${T.mu}. Find the fastest speed that still holds the ramp.`,
    parts: [
      num('th', ($) => wet($).th, 'deg', { label: 'angle of the bank', traps: [[($) => 90 - wet($).th, 'The ratio is upside down. N sin θ gives the turn and N cos θ holds the weight, so tan θ = v²/Rg.']] }),
      num('v', ($) => wet($).vMax, 'm/s', { label: 'fastest speed in the rain', traps: [
        [($) => $.vd, 'That speed needs no friction at all. The friction left can hold a faster car.'],
        [($) => sqrt($.mu * G * $.R), 'That is the fastest speed on a flat road. The bank helps as well.'],
      ] }),
    ],
    level: 3,
    hints: ['With no friction only N and the weight act. Write one equation upright and one toward the centre.', String.raw`$\tan\theta = v^2/Rg$ gives the bank.`, 'At the fastest speed friction is μₛ N and points down the bank. Write the two equations again and divide.'],
    steps: ($, sig) => {
      const r = wet($);
      return [
        String.raw`No friction: $N\sin\theta = mv^2/R$ and $N\cos\theta = mg$, so $\tan\theta = ${sig($.vd)}^2/(${sig($.R)}\cdot 9.81) = ${sig(tan(r.th * DEG))}$ and $\theta = ${sig(r.th)}^\circ$.`,
        String.raw`In the rain, friction $\mu_s N$ points down the bank: $\dfrac{v^2}{Rg} = \dfrac{\tan\theta + \mu_s}{1 - \mu_s\tan\theta} = ${sig((tan(r.th * DEG) + $.mu) / (1 - $.mu * tan(r.th * DEG)))}$.`,
        String.raw`$v = ${sig(r.vMax)}$ m/s.`,
      ];
    },
    // Second: resolve along and across the road, and halve on the friction left over.
    second($) {
      const rest = (th, v) => (v * v * cos(th)) / $.R - G * sin(th);
      const th = root((q) => -rest(q, $.vd), 0, 1.4);
      return { th: th / DEG, v: root((v) => rest(th, v) - $.mu * ((v * v * sin(th)) / $.R + G * cos(th)), $.vd, 200) };
    },
    sim: {
      scenario: 'band',
      setup(s, $) { Object.assign(s, { radius: $.R, theta: wet($).th, mu: $.mu, hide: 'theta mass', t: 0 }); },
      read: (c, s) => ({ th: s.theta, v: c.vMax }),
    },
    cases: [kase('Hibbeler §13.5', { R: 50, vd: 15, mu: 0.2 }, { th: atan(225 / (50 * G)) / DEG, v: sqrt(50 * G * ((225 / (50 * G) + 0.2) / (1 - (0.2 * 225) / (50 * G)))) })],
  }),

  problem({
    id: 'u2.13.leaves',
    title: 'Where the block leaves the loop',
    exam: 'u2', ch: '13', lab: 'loop', src: 'Hibbeler §13.5', topics: ['loop'], principles: ['newton', 'curv-kin'],
    vars: { R: range(0.3, 1.2, 0.1, 'm'), q: range(1.2, 2.3, 0.1) },
    derive: ($) => ({ h: Math.round($.q * $.R * 100) / 100 }),
    valid: ($) => $.h > 1.1 * $.R && $.h < 2.4 * $.R,
    text: (T, $) => String.raw`A block is let go from rest ${$.h} m above the bottom of a smooth loop of radius ${T.R} m. That is not high enough to get round. Find the angle from the bottom at which it leaves the track, and its speed there.`,
    parts: [
      num('phi', ($) => off($).phi, 'deg', { label: 'angle from the bottom', traps: [
        [($) => acos(max(-1, 1 - $.h / $.R)) / DEG, 'That is where it would run out of speed. The track stops pushing before that, while it is still moving.'],
        [($) => 180 - off($).phi, 'That is the angle from the top. The question asks for the angle from the bottom.'],
      ] }),
      num('v', ($) => off($).v, 'm/s', { label: 'speed there', traps: [
        [($) => sqrt(2 * G * $.h), 'That is the speed at the bottom. It has climbed since.'],
        [($) => sqrt(G * $.R), 'That is the least speed at the top of the loop. It leaves lower down, where only part of the weight points to the centre.'],
      ] }),
    ],
    level: 3,
    hints: ['What is the track’s push at the instant the block leaves?', String.raw`With $N = 0$ the weight alone bends the path: $-mg\cos\varphi = mv^2/R$. $\varphi$ is past 90°, so $\cos\varphi$ is negative.`, String.raw`Energy gives the speed: $v^2 = 2g(h - R + R\cos\varphi)$. Put it into the first equation.`],
    steps: ($, sig) => {
      const r = off($);
      return [
        String.raw`Across the track with $N = 0$: $v^2 = -gR\cos\varphi$.`,
        String.raw`Energy from the start: $v^2 = 2g(h - R + R\cos\varphi)$.`,
        String.raw`Together $\cos\varphi = -\tfrac23(h/R - 1) = ${sig(cos(r.phi * DEG))}$, so $\varphi = ${sig(r.phi)}^\circ$ and $v = ${sig(r.v)}$ m/s.`,
      ];
    },
    // Second: ride the track step by step until it would have to pull.
    second($) {
      const q = loopRide({ radius: $.R, vb: sqrt(2 * G * $.h) });
      return { phi: q.phiLeaves / DEG, v: q.leaves.v };
    },
    sim: {
      scenario: 'low',
      setup(s, $) { const vb = sqrt(2 * G * $.h); Object.assign(s, { radius: $.R, vb, t: loopRide({ radius: $.R, vb }).leaves.t }); },
      read: (c) => ({ phi: c.phiLeaves, v: c.speed }),
    },
    cases: [kase('Hibbeler §13.5', { R: 0.5, q: 2 }, { phi: acos(-2 / 3) / DEG, v: sqrt((2 / 3) * G * 0.5) })],
  }),

  problem({
    id: 'u2.13.hill',
    title: 'Over a crest, or through a dip, with numbers',
    exam: 'u2', ch: '13', lab: 'loop', src: 'Hibbeler §13.5', topics: ['loop'], principles: ['newton', 'curv-kin'],
    vars: { spot: choice(['crest', 'the top of a crest'], ['dip', 'the foot of a dip']), m: range(900, 1800, 100, 'kg'), R: range(40, 90, 5, 'm'), v: range(10, 20, 1, 'm/s') },
    valid: ($) => $.v ** 2 < 0.85 * G * $.R,
    text: (T, $) => ($.spot === 'crest'
      ? String.raw`A ${T.m} kg car crosses ${T.spot} at ${T.v} m/s. The road there bends with a radius of ${T.R} m. Find the push of the road on the car, and the speed at which the car would leave the road there.`
      : String.raw`A ${T.m} kg car crosses ${T.spot} at ${T.v} m/s. The road there bends with a radius of ${T.R} m. Find the push of the road on the car, and the speed at which that push would be twice the weight.`),
    parts: [
      num('N', ($) => road($).N, 'N', { label: 'push of the road', traps: [
        [($) => $.m * G, 'That is the weight. The car’s path bends, so the two do not balance.'],
        [($) => $.m * (G + ($.spot === 'crest' ? 1 : -1) * ($.v ** 2 / $.R)), ($) => ($.spot === 'crest' ? 'On a crest the centre is below. The net force is down, so the push is less than the weight.' : 'In a dip the centre is above. The net force is up, so the push is more than the weight.')],
      ] }),
      num('v2', ($) => road($).v2, 'm/s', { label: ($) => ($.spot === 'crest' ? 'speed at which it leaves the road' : 'speed for twice the weight'), traps: [[($) => sqrt(2 * G * $.R), ($) => ($.spot === 'crest' ? 'With N = 0 the weight gives all of mv²/R, so v² = gR.' : 'N = 2mg leaves one weight to bend the path: mv²/R = mg.')]] }),
    ],
    level: 2,
    hints: ['Which side of the road is the centre of the bend on?', 'The net force toward the centre is mv²/R. Only the weight and the push lie on that line.'],
    steps: ($, sig) => [
      $.spot === 'crest' ? String.raw`Centre below: $mg - N = mv^2/R$, so $N = m(g - v^2/R) = ${sig(road($).N)}$ N.` : String.raw`Centre above: $N - mg = mv^2/R$, so $N = m(g + v^2/R) = ${sig(road($).N)}$ N.`,
      $.spot === 'crest' ? String.raw`It leaves when $N = 0$: $v = \sqrt{gR} = ${sig(road($).v2)}$ m/s. The mass has cancelled.` : String.raw`$N = 2mg$ needs $v^2/R = g$: $v = \sqrt{gR} = ${sig(road($).v2)}$ m/s. The mass has cancelled.`,
    ],
    // Second: the bend measured from three nearby points on the road, at a steady speed.
    second($) {
      const s = $.spot === 'crest' ? -1 : 1;
      const y = (x) => s * ($.R - sqrt($.R ** 2 - x * x));
      const h = 0.05;
      const up = (v) => (v * v * (y(h) - 2 * y(0) + y(-h))) / h ** 2;
      const want = s < 0 ? 0 : 2 * G;
      return { N: $.m * (G + up($.v)), v2: root((v) => s * (G + up(v) - want), 1, 100) };
    },
    sim: {
      scenario: 'hill',
      setup(s, $) { Object.assign(s, { mass: $.m, radius: $.R, vb: $.v, from: $.spot, t: 0 }); },
      read: (c) => ({ N: c.N, v2: c.leaveSpeed }),
    },
    cases: [kase('Hibbeler §13.5', { spot: 'crest', m: 1000, R: 50, v: 15 }, { N: 5310, v2: sqrt(490.5) })],
  }),

  problem({
    id: 'u2.13.throw',
    title: 'A ball thrown up through air',
    exam: 'u2', ch: '13', lab: 'drag', src: 'Hibbeler §13.4', topics: ['drag'], principles: ['drag', 'newton'],
    vars: { v0: range(15, 45, 5, 'm/s'), m: range(50, 250, 10, 'g'), CA: range(8, 24, 2, 'cm²') },
    text: (T) => String.raw`A ${T.m} g ball is thrown straight up at ${T.v0} m/s. Drag is $\tfrac12\rho C A v^2$, with $C\!\cdot\!A = ${T.CA}$ cm² and $\rho = 1.225$ kg/m³. Find the size of its acceleration as it leaves the hand, and the height it reaches.`,
    parts: [
      num('a', ($) => ball($).a, 'm/s²', { label: 'acceleration at the start', traps: [
        [() => G, 'That leaves out the air. On the way up drag points down, along with the weight.'],
        [($) => abs(G * (1 - ($.v0 / ball($).vt) ** 2)), 'Drag opposes the motion. The ball is going up, so drag points down and adds to the weight.'],
      ] }),
      num('h', ($) => ball($).h, 'm', { label: 'height reached', traps: [
        [($) => $.v0 ** 2 / (2 * G), 'That is the height with no air. Drag slows the ball sooner, so it stops lower.'],
        [($) => $.v0 ** 2 / (2 * ball($).a), 'That keeps the starting deceleration all the way. Drag fades as the ball slows, so it gets higher.'],
      ] }),
    ],
    level: 3,
    hints: ['Draw the ball on its way up. Which way does each force point?', 'With k = ½ρCA: m dv/dt = −mg − kv².', String.raw`For a height, swap time for distance: $a = v\,dv/dy$. Then separate: $dy = -\dfrac{m v\,dv}{mg + kv^2}$.`],
    steps: ($, sig) => {
      const r = ball($);
      return [
        String.raw`$k = \tfrac12\rho C A = ${sig(r.k)}$ kg/m. At the start both forces point down: $a = g + kv_0^2/m = ${sig(r.a)}$ m/s².`,
        String.raw`$v\,\dfrac{dv}{dy} = -\left(g + \dfrac{k}{m}v^2\right)$ integrates to $h = \dfrac{m}{2k}\ln\!\left(1 + \dfrac{kv_0^2}{mg}\right)$.`,
        String.raw`$h = ${sig(r.h)}$ m, against ${sig($.v0 ** 2 / (2 * G))} m with no air.`,
      ];
    },
    // Second: march the rise until the speed is gone.
    second($) {
      const { k } = ball($);
      const acc = (v) => -G - (k * v * abs(v)) / ($.m / 1000);
      const t = root((q) => -rk4Line(acc, { v0: $.v0, t1: q, steps: 400 }).v, 0, $.v0 / G);
      return { a: abs(rk4Line(acc, { v0: $.v0, t1: 1e-6, steps: 1 }).v - $.v0) / 1e-6, h: rk4Line(acc, { v0: $.v0, t1: t, steps: 2000 }).y };
    },
    sim: {
      scenario: 'throw',
      setup(s, $) { Object.assign(s, { m: $.m / 1000, CA: $.CA / 1e4, v0: $.v0, t: 0 }); },
      read: (c) => ({ a: c.a, h: c.high }),
    },
    cases: [kase('Hibbeler §13.4', { v0: 30, m: 150, CA: 16 }, { a: G + (0.5 * RHO * 0.0016 * 900) / 0.15, h: (0.15 / (RHO * 0.0016)) * log(1 + (0.5 * RHO * 0.0016 * 900) / (0.15 * G)) })],
  }),

  problem({
    id: 'u2.13.chute',
    title: 'The jolt when a parachute opens',
    exam: 'u2', ch: '13', lab: null, src: 'Hibbeler §13.4', topics: ['drag'], principles: ['drag', 'newton'],
    vars: { m: range(60, 110, 5, 'kg'), CA1: range(0.4, 0.8, 0.1, 'm²'), CA2: range(4, 12, 1, 'm²') },
    text: (T) => String.raw`A ${T.m} kg skydiver, kit included, falls at terminal speed with a drag area of ${T.CA1} m². A small first parachute then opens and the drag area becomes ${T.CA2} m², before the speed has had time to change. With $\rho = 1.225$ kg/m³, find the size of the acceleration at that instant, and the new terminal speed.`,
    parts: [
      num('jerk', ($) => chute($).jerk, 'm/s²', { label: 'acceleration as it opens', traps: [[($) => ($.CA2 / $.CA1) * G, 'That is the drag for each kilogram. The weight still pulls down, so take off g.'], [() => G, 'Drag was one weight before it opened. The area has grown many times, and so has the drag.']] }),
      num('v2', ($) => chute($).v2, 'm/s', { label: 'new terminal speed', traps: [[($) => (sqrt((2 * $.m * G) / (RHO * $.CA1)) * $.CA1) / $.CA2, 'Drag goes as v², so the terminal speed goes as one over the root of the area.']] }),
    ],
    level: 2,
    hints: ['At terminal speed, how big is the drag?', 'The speed has not changed yet, so the drag grows in the same ratio as the area.'],
    steps: ($, sig) => [
      String.raw`Before: drag $= mg$. The area grows ${sig($.CA2 / $.CA1)} times at the same speed, so the drag is ${sig($.CA2 / $.CA1)} weights.`,
      String.raw`$a = (${sig($.CA2 / $.CA1)} - 1)g = ${sig(chute($).jerk)}$ m/s² upward. The mass cancels.`,
      String.raw`Now $\tfrac12\rho(CA)_2v^2 = mg$ gives $v = ${sig(chute($).v2)}$ m/s.`,
    ],
    // Second: march both falls for a long time.
    second($) {
      const acc = (CA) => (v) => G - (0.5 * RHO * CA * v * v) / $.m;
      const v1 = rk4Line(acc($.CA1), { t1: 90, steps: 9000 }).v;
      return { jerk: abs(acc($.CA2)(v1)), v2: rk4Line(acc($.CA2), { t1: 40, steps: 20000 }).v };
    },
    cases: [kase('Hibbeler §13.4', { m: 80, CA1: 0.5, CA2: 5 }, { jerk: 9 * G, v2: sqrt((160 * G) / (RHO * 5)) })],
  }),

  problem({
    id: 'u2.13.hoist',
    title: 'Pulling on a tackle',
    exam: 'u2', ch: '13', lab: null, src: 'Hibbeler §13.3', topics: ['newton', 'pulley'], principles: ['newton', 'constraint'],
    vars: { n: range(2, 5, 1), m: range(40, 200, 10, 'kg'), q: range(1.05, 1.5, 0.05), h: range(0.5, 2.5, 0.5, 'm') },
    derive: ($) => ({ P: 10 * Math.round(($.q * $.m * G) / $.n / 10) }),
    valid: ($) => ($.n * $.P) / $.m - G > 0.3 && $.P < 900,
    text: (T, $) => String.raw`A ${T.m} kg load hangs from a light tackle, held by ${$.n} parts of one rope. A steady pull of ${$.P} N on the rope's free end lifts it from rest. Find the load's acceleration, and how fast the rope is being pulled in when the load has risen ${T.h} m.`,
    parts: [
      num('a', ($) => hoist($).a, 'm/s²', { label: 'acceleration of the load', traps: [[($) => abs($.P / $.m - G), 'Every part of the rope that holds the load pulls on it. Count them all.'], [($) => ($.n * $.P) / $.m, 'That leaves out the weight of the load.']] }),
      num('rope', ($) => hoist($).rope, 'm/s', { label: 'speed of the rope', traps: [[($) => sqrt(2 * hoist($).a * $.h), 'That is the speed of the load. Each part of the rope must shorten as it rises, so the free end runs faster.']] }),
    ],
    level: 2,
    hints: ['Cut the rope just above the load. How many parts did you cut, and what does each one carry?', 'n T − mg = m a. Then v² = 2ah for the load, and the rope runs n times as fast.'],
    steps: ($, sig) => [
      String.raw`${$.n} parts each pull with ${$.P} N: $${$.n}\cdot ${$.P} - ${sig($.m * G)} = ${sig($.m)}\,a$, so $a = ${sig(hoist($).a)}$ m/s².`,
      String.raw`The load reaches $v = \sqrt{2ah} = ${sig(hoist($).rope / $.n)}$ m/s. The rope runs ${$.n} times as fast: ${sig(hoist($).rope)} m/s.`,
    ],
    // Second: the pull works over n h of rope. What the weight does not take is motion.
    second($) {
      const work = $.P * $.n * $.h - $.m * G * $.h;
      const v = sqrt((2 * work) / $.m);
      return { a: (v * v) / (2 * $.h), rope: $.n * v };
    },
    cases: [kase('Hibbeler §13.3', { n: 3, m: 100, q: 1.2, h: 1 }, { a: 1.89, rope: 3 * sqrt(3.78) })],
  }),

  problem({
    id: 'u2.13.floor',
    title: 'When the load reaches the floor',
    exam: 'u2', ch: '13', lab: 'pulleys', src: 'Hibbeler §13.4', topics: ['friction', 'pulley'], principles: ['newton', 'rect-kin'],
    vars: { m: range(2, 8, 0.5, 'kg'), M: range(1.5, 6, 0.5, 'kg'), muk: range(0.15, 0.4, 0.05, ''), h: range(0.4, 1.2, 0.1, 'm') },
    valid: ($) => $.M > 1.5 * ($.muk + 0.1) * $.m && landing($).more < 6,
    text: (T) => String.raw`A ${T.m} kg block on a level table is tied by a light rope, over a pulley at the edge, to a ${T.M} kg load. The table has $\mu_k = ${T.muk}$. The system is let go and starts to move, and the load falls ${T.h} m to the floor. Find the speed of the block as the load lands, and how much farther the block slides after that. The table is long enough.`,
    parts: [
      num('v', ($) => landing($).v, 'm/s', { label: 'speed as the load lands', traps: [
        [($) => sqrt(2 * G * $.h), 'That is the load in free fall. It drags the block along, so it speeds up less.'],
        [($) => sqrt((2 * $.M * G * $.h) / ($.m + $.M)), 'That leaves out friction on the block.'],
      ] }),
      num('more', ($) => landing($).more, 'm', { label: 'extra distance', traps: [[($) => $.h, 'After the landing the rope is slack. The block slows by friction alone, so the distance follows from its speed.']] }),
    ],
    level: 3,
    hints: ['There are two motions. In the first the rope is tight. In the second it is slack.', 'While the rope is tight, block and load share one acceleration: Mg − μₖ m g = (m + M) a.', 'Once the load is down, only friction acts along the table: the block slows at μₖ g.'],
    steps: ($, sig) => {
      const r = landing($);
      return [
        String.raw`Rope tight: $a = \dfrac{M - \mu_k m}{m + M}\,g = ${sig(r.a)}$ m/s², so $v = \sqrt{2ah} = ${sig(r.v)}$ m/s.`,
        String.raw`Rope slack: the block slows at $\mu_k g = ${sig($.muk * G)}$ m/s², so it goes $v^2/2\mu_k g = ${sig(r.more)}$ m farther.`,
      ];
    },
    // Second: energy over the whole trip, from rest to the landing and from the landing to rest.
    second($) {
      const E = $.M * G * $.h - $.muk * $.m * G * $.h;
      const share = (E * $.m) / ($.m + $.M);
      return { v: sqrt((2 * share) / $.m), more: share / ($.muk * $.m * G) };
    },
    cases: [kase('Hibbeler §13.4', { m: 4, M: 4, muk: 0.2, h: 1 }, { v: sqrt(2 * 0.4 * G), more: 2 })],
  }),

  problem({
    id: 'u2.13.hold-ask',
    title: 'What sets static friction?',
    exam: 'u2', ch: '13', kind: 'conceptual', lab: 'fma', src: 'Hibbeler §13.4', topics: ['friction', 'incline'], principles: ['newton'],
    vars: { change: choice(['steeper', 'The ramp is tilted from 10° to 20°, and the crate still does not slip'], ['rougher', 'The ramp is covered with a rougher surface at the same angle'], ['heavier', 'The crate is loaded until it is twice as heavy, and it still does not slip']) },
    text: (T) => `A crate sits at rest on a ramp, held by friction. ${T.change}. What happens to the friction force on it?`,
    parts: [pick('f', 'the friction force', [
      ['more', 'it grows', 'Friction matches the weight’s pull down the ramp, mg sin θ. It grows when that pull grows.'],
      ['same', 'it stays the same', 'This is right when mg sin θ has not changed. The surface sets the most friction can be, and not what it is.'],
      ['less', 'it shrinks', 'This would need a smaller pull down the ramp: a lighter crate or a gentler slope.'],
    ], ($) => ({ steeper: 'more', rougher: 'same', heavier: 'more' })[$.change])],
    level: 1,
    hints: ['The crate does not move. What must friction equal?', 'μₛN is the limit. While the crate holds, friction is mg sin θ.'],
    steps: ($) => ['At rest the forces along the ramp balance: f = mg sin θ.', { steeper: 'sin θ grows, so f grows.', rougher: 'Neither m nor θ changed, so f is the same. Only the limit μₛN is higher.', heavier: 'm doubled, so f doubled. So did the limit, which is why it still holds.' }[$.change]],
    second: ($) => ({ f: ratioOf(holding(TILT[$.change].b) / holding(TILT[$.change].a)) }),
    cases: [kase('Hibbeler §13.4', { change: 'rougher' }, { f: 'same' })],
  }),

  problem({
    id: 'u2.13.bank-ask',
    title: 'Which way does the road hold the car?',
    exam: 'u2', ch: '13', kind: 'conceptual', lab: 'curve', src: 'Hibbeler §13.5', topics: ['bank'], principles: ['newton', 'curv-kin'],
    vars: { pace: choice(['slow', 'more slowly than'], ['right', 'at exactly'], ['fast', 'faster than']) },
    text: (T) => `A banked ramp suits one speed, at which a car needs no friction. A car drives round it ${T.pace} that speed, without slipping. Which way does friction act on the tyres?`,
    parts: [pick('f', 'friction', [
      ['up', 'up the bank, away from the centre', 'This is right when the car is slow: the level part of N is more than the turn needs, and friction takes some back.'],
      ['down', 'down the bank, toward the centre', 'This is right when the car is fast: the level part of N is not enough, and friction adds to it.'],
      ['none', 'there is none across the road', 'This is right at the one speed where the level part of N is exactly mv²/R.'],
    ], ($) => ({ slow: 'up', right: 'none', fast: 'down' })[$.pace])],
    level: 1,
    hints: ['Imagine the road is ice. Which way would the car slide?', 'Friction acts against that sliding.'],
    steps: ($) => [{ slow: 'On ice a slow car would slide down the bank, so friction points up it.', right: 'On ice this car would hold its line, so friction has nothing to do.', fast: 'On ice a fast car would slide up the bank, so friction points down it.' }[$.pace]],
    second($) {
      const v = PACE[$.pace];
      return { f: wayOf((v * v * cos(20 * DEG)) / 40 - G * sin(20 * DEG), G) };
    },
    sim: {
      scenario: 'band',
      setup(s, $) { s.t = PACE[$.pace]; },
      read: (c) => ({ f: wayOf(c.f, c.W) }),
    },
    cases: [kase('Hibbeler §13.5', { pace: 'slow' }, { f: 'up' })],
  }),

  problem({
    id: 'u2.13.loop-ask',
    title: 'What sets the height for a loop?',
    exam: 'u2', ch: '13', kind: 'conceptual', lab: 'loop', src: 'Hibbeler §13.5', topics: ['loop'], principles: ['newton', 'curv-kin'],
    vars: { change: choice(['heavy', 'The block is swapped for one twice as heavy'], ['wide', 'The loop is swapped for one with twice the radius'], ['moon', 'The whole track is taken to the Moon, where g is a sixth as large']) },
    text: (T) => `A block slides from rest down a smooth ramp and just gets round a vertical loop. ${T.change}. What happens to the least starting height, measured from the bottom of the loop?`,
    parts: [pick('h', 'the least height', [
      ['same', 'it stays the same', 'At the top mg = mv²/R, and energy gives v² = 2g(h − 2R). Both m and g cancel, so h = 2.5R.'],
      ['double', 'it doubles', 'The least height is 2.5R. It doubles only when the radius does.'],
      ['half', 'it halves', 'That would need a loop of half the radius.'],
      ['six', 'it grows six times', 'A smaller g makes the block slower on the way down, and also lowers the speed it needs at the top. The two effects cancel.'],
    ], ($) => (LOOPS[$.change] === 2 ? 'double' : 'same'))],
    level: 2,
    hints: ['Write the least speed at the top, where the track’s push is zero.', 'Then write energy from the start to the top, and see what cancels.'],
    steps: ($) => ['At the top with N = 0: v² = gR. From rest at h: v² = 2g(h − 2R).', 'So h = 2.5R. The mass and g have cancelled.', { heavy: 'The mass does not matter, so h stays the same.', wide: 'Twice the radius needs twice the height.', moon: 'g does not matter, so h stays the same.' }[$.change]],
    // Second: search for the height with a stepped ride.
    second($) {
      const least = (R, g) => { let [lo, hi] = [2 * R, 3 * R]; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (loopRide({ radius: R, vb: sqrt(2 * g * m), g }).how === 'round') hi = m; else lo = m; } return hi; };
      const a = least(0.5, G);
      const b = $.change === 'wide' ? least(1, G) : $.change === 'moon' ? least(0.5, G / 6) : a;
      return { h: abs(b / a - 2) < 0.01 ? 'double' : abs(b / a - 1) < 0.01 ? 'same' : 'half' };
    },
    cases: [kase('Hibbeler §13.5', { change: 'moon' }, { h: 'same' })],
  }),

  problem({
    id: 'u2.13.stack-ask',
    title: 'A stack of coffee filters',
    exam: 'u2', ch: '13', kind: 'conceptual', lab: 'drag', src: 'Hibbeler §13.4', topics: ['drag'], principles: ['drag'],
    vars: { n: choice([4, 'four'], [9, 'nine'], [16, 'sixteen']) },
    text: (T) => `One paper coffee filter dropped flat soon falls at a steady speed. A stack of ${T.n} nested filters has almost the same shape and size. How does the stack's steady speed compare with that of one filter?`,
    parts: [pick('v', 'the stack falls', [
      ['same', 'at the same steady speed', 'Weight matters when there is drag. A heavier stack must go faster before drag matches its weight.'],
      ['root', 'faster by the square root of the number of filters', 'Drag goes as v². To match n weights the speed must grow by √n.'],
      ['times', 'faster by the number of filters', 'That would be right for a drag that grows as v. At this size and speed it grows as v².'],
      ['square', 'faster by the square of the number of filters', 'Turn it round: the drag grows as the square of the speed, so the speed grows as the root of the weight.'],
    ], () => 'root')],
    level: 1,
    hints: ['At a steady speed, what does the drag equal?', 'kv² = nmg with the same k. Solve for v.'],
    steps: ($) => ['At the steady speed kv² = weight. The shape, and so k, is the same.', `The weight is ${$.n} times as large, so v² is too, and v is ${nested[$.n]} times as large.`],
    second($) {
      const k = 0.5 * RHO * 0.0133;
      const v = (m) => rk4Line((u) => G - (k * u * u) / m, { t1: 8, steps: 8000 }).v;
      const r = v(0.001 * $.n) / v(0.001);
      return { v: abs(r - sqrt($.n)) < 0.01 ? 'root' : abs(r - $.n) < 0.01 ? 'times' : 'same' };
    },
    sim: {
      scenario: 'filters',
      setup(s, $) { Object.assign(s, { stack: Number($.n), t: 0 }); },
      read: (c, s) => ({ v: abs(c.vtOther / c.vt - sqrt(s.stack)) < 1e-6 ? 'root' : 'times' }),
    },
    cases: [kase('Hibbeler §13.4', { n: 4 }, { v: 'root' })],
  }),
];

export default chains;

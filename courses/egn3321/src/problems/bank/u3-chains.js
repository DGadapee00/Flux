/**
 * Unit 4, problems that join two ideas: a collar's swing, a rebound with friction, a loop, a string caught by a peg,
 * a bungee cord, two joined blocks, a car that charges on the way down and a bullet stopped by a block. Then four
 * questions with no sums. Each second method marches Newton's law, and uses no energy.
 */
import { G as FALL } from '@flux/subjects/mechanics/constants.js';
import { boardField, workOf } from '@flux/subjects/mechanics/board.js';
import { slideRun } from '@flux/subjects/mechanics/energy-line.js';
import { G, choice, kase, num, problem, range } from '../kit.js';

const { PI, abs, asin, atan, cos, sin, sqrt } = Math;
const DEG = PI / 180;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

/** March x″ = a(x, v) by RK4 until done(x, v), then halve the last step down to that moment. */
function march(a, x, v, done, h = 1e-3) {
  const step = (x0, v0, d) => {
    const [k1, l1] = [v0, a(x0, v0)];
    const [k2, l2] = [v0 + (d / 2) * l1, a(x0 + (d / 2) * k1, v0 + (d / 2) * l1)];
    const [k3, l3] = [v0 + (d / 2) * l2, a(x0 + (d / 2) * k2, v0 + (d / 2) * l2)];
    const [k4, l4] = [v0 + d * l3, a(x0 + d * k3, v0 + d * l3)];
    return [x0 + (d / 6) * (k1 + 2 * k2 + 2 * k3 + k4), v0 + (d / 6) * (l1 + 2 * l2 + 2 * l3 + l4)];
  };
  let t = 0;
  for (let i = 0; i < 400000; i++) {
    const next = step(x, v, h);
    if (done(...next)) {
      let [lo, hi] = [0, h];
      for (let j = 0; j < 50; j++) { const m = (lo + hi) / 2; if (done(...step(x, v, m))) hi = m; else lo = m; }
      const [xe, ve] = step(x, v, hi);
      return { x: xe, v: ve, t: t + hi };
    }
    [x, v] = next;
    t += h;
  }
  return { x, v, t };
}

const swing = ($) => { const b = ($.m * G * sin($.th * DEG)) / $.k; const w = sqrt($.k / $.m); return { b, w, far: 2 * ($.x1 - b), top: w * ($.x1 - b), zero: sqrt(Math.max(0, w * w * ($.x1 ** 2 - 2 * b * $.x1))) }; };
const rebound = ($) => { const f = $.mu * $.m * G; const T = 0.5 * $.m * $.v ** 2; const x = (-f + sqrt(f * f + 2 * $.k * T)) / $.k; return { f, T, x, out: sqrt(Math.max(0, $.v ** 2 - (4 * f * x) / $.m)) }; };
const loop = ($) => { const v2 = 2 * G * ($.h - 2 * $.R); return { v: sqrt(v2), N: $.m * (v2 / $.R - G), bottom: sqrt(2 * G * $.h) }; };
const peg = ($) => { const v2 = 2 * G * $.L * (1 - cos($.th * DEG)); return { v: sqrt(v2), r: $.L - $.d, before: $.m * (G + v2 / $.L), after: $.m * (G + v2 / ($.L - $.d)) }; };
const bungee = ($) => { const W = $.m * G; const x = (W + sqrt(W * W + 2 * $.k * W * $.L)) / $.k; return { W, x, drop: $.L + x, a: ($.k * x) / $.m - G }; };
const pair = ($) => { const net = ($.mB - $.mu * $.mA) * G; const v = sqrt((2 * net * $.h) / ($.mA + $.mB)); return { net, v, T: $.mB * (G - (v * v) / (2 * $.h)) }; };
const descent = ($) => { const s = sin(atan($.gr / 100)); const push = $.m * G * s - $.R; return { s, push, P: (push * $.v) / 1000, road: $.H / s, E: ((push * $.H) / s) * $.eta / 3.6e6 }; };
const block = ($) => { const m = $.g / 1000; const V = sqrt(2 * G * ($.rise / 100)); return { m, V, u: ((m + $.M) * V) / m }; };

const chains = [
  problem({
    id: 'u3.14.swing',
    title: 'How far, and how fast at most?',
    exam: 'u3', ch: '14', lab: 'collar', src: 'Hibbeler §14.6', topics: ['energy', 'spring'], principles: ['energy'],
    vars: { m: range(1, 4, 0.5, 'kg'), k: range(40, 140, 10, 'N/m'), th: range(15, 35, 5, '°'), x1: range(0.3, 0.7, 0.05, 'm') },
    valid: ($) => $.x1 > 1.7 * swing($).b && swing($).zero < 0.965 * swing($).top,
    text: (T) => `A ${T.m} kg collar slides without friction on a rod that slopes down at ${T.th}°. A spring along the rod, of stiffness ${T.k} N/m, is fixed at the top. The collar is pulled ${T.x1} m down the rod from where the spring is unstretched, and let go. How far up the rod does it travel before it turns back, and what is its greatest speed on the way?`,
    parts: [
      num('far', ($) => swing($).far, 'm', { label: 'distance before it turns', traps: [
        [($) => 2 * $.x1, 'That is a swing about the unstretched point. The weight moves the middle of the swing down the rod.'],
        [($) => $.x1, 'It is still moving where the spring is unstretched. It stops where V is back to its first value.'],
      ] }),
      num('top', ($) => swing($).top, 'm/s', { label: 'greatest speed', traps: [
        [($) => swing($).zero, 'That is the speed at the unstretched point. It is fastest where V is lowest: where the spring balances the weight along the rod.'],
        [($) => swing($).w * $.x1, 'That leaves out the weight.'],
      ] }),
    ],
    level: 3,
    hints: ['With no friction T + V stays the same. V = ½kx² − mgx sin θ, with x down the rod.', 'It turns where V has the value it started with. That is a quadratic, and you know one root.', 'T is greatest where V is least. Set dV/dx to zero.'],
    steps: ($, sig) => {
      const r = swing($);
      return [
        String.raw`$V = \tfrac12kx^2 - mgx\sin\theta$ is least at $x = mg\sin\theta/k = ${sig(r.b)}$ m.`,
        String.raw`$V$ is a parabola about that point, so it turns as far past it as it began before it: the swing is $2(${sig($.x1)} - ${sig(r.b)}) = ${sig(r.far)}$ m.`,
        String.raw`Down to the lowest point, $\tfrac12mv^2 = \tfrac12k(${sig($.x1)} - ${sig(r.b)})^2$, so $v = ${sig(r.top)}$ m/s.`,
      ];
    },
    // Second: march it to where the force is zero, then to where it stops.
    second($) {
      const a = (x) => G * sin($.th * DEG) - ($.k / $.m) * x;
      const mid = march(a, $.x1, 0, (x) => a(x) >= 0);
      return { far: $.x1 - march(a, mid.x, mid.v, (x, v) => v >= 0).x, top: -mid.v };
    },
    sim: {
      scenario: 'smooth',
      setup(s, $) { Object.assign(s, { mass: $.m, k: $.k, theta: $.th, mu: 0, x1: $.x1, v1: 0, goal: null }); s.t = slideRun(s).turns[0].t; },
      read: (c) => ({ far: c.turnRun, top: c.fastest }),
    },
    cases: [kase('Hibbeler §14.6', { m: 2, k: 80, th: 30, x1: 0.5 }, { far: 2 * (0.5 - FALL / 80), top: sqrt(40) * (0.5 - FALL / 80) })],
  }),

  problem({
    id: 'u3.14.rebound',
    title: 'Into the spring and out again',
    exam: 'u3', ch: '14', lab: 'collar', src: 'Hibbeler §14.3', topics: ['spring', 'friction'], principles: ['energy'],
    vars: { m: range(1, 4, 0.5, 'kg'), k: range(40, 140, 10, 'N/m'), v: range(1.5, 4, 0.25, 'm/s'), mu: range(0.08, 0.24, 0.04, '') },
    valid: ($) => { const r = rebound($); return $.k * r.x > 2 * r.f && $.v ** 2 - (4 * r.f * r.x) / $.m > 0.4 && r.x < 0.8 && r.out < 0.93 * $.v; },
    text: (T) => String.raw`A ${T.m} kg block slides along a level floor and meets a spring of stiffness ${T.k} N/m at ${T.v} m/s. The floor under the spring is rough, with $\mu_k = ${T.mu}$. The spring stops the block and pushes it back. Find the greatest compression, and the speed as the block leaves the spring.`,
    parts: [
      num('x', ($) => rebound($).x, 'm', { label: 'greatest compression', traps: [[($) => $.v * sqrt($.m / $.k), 'Friction works over the same slide, so the spring does not get all of the kinetic energy.']] }),
      num('out', ($) => rebound($).out, 'm/s', { label: 'speed leaving the spring', traps: [
        [($) => $.v, 'The spring gives back all it took. Friction gives back nothing, and it acts both ways.'],
        [($) => sqrt($.v ** 2 - (2 * rebound($).f * rebound($).x) / $.m), 'Friction acts on the way in and on the way out: twice the distance.'],
      ] }),
    ],
    level: 2,
    hints: ['Work and energy from first touch to rest: ½mv² − ½kx² − μmgx = 0.', 'For the way out, compare first touch with last touch. The spring is unstretched at both.', 'Friction has then worked over 2x.'],
    steps: ($, sig) => {
      const r = rebound($);
      return [
        String.raw`Friction is $\mu_k mg = ${sig(r.f)}$ N and $T_1 = ${sig(r.T)}$ J.`,
        String.raw`$${sig(r.T)} - ${sig($.k / 2)}x^2 - ${sig(r.f)}x = 0$ gives $x = ${sig(r.x)}$ m.`,
        String.raw`In and out, friction takes $2(${sig(r.f)})(${sig(r.x)}) = ${sig(2 * r.f * r.x)}$ J. What is left is $${sig(r.T - 2 * r.f * r.x)}$ J, so $v = ${sig(r.out)}$ m/s.`,
      ];
    },
    second($) {
      const a = (d) => (x) => -($.k / $.m) * x - d * $.mu * G;
      const at = march(a(1), 0, $.v, (x, v) => v <= 0);
      return { x: at.x, out: -march(a(-1), at.x, 0, (x) => x <= 0).v };
    },
    sim: {
      scenario: 'level',
      setup(s, $) { Object.assign(s, { mass: $.m, k: $.k, theta: 0, mu: $.mu, x1: 0, v1: $.v, goal: null }); s.t = slideRun(s).timeAt(0); },
      read: (c) => ({ x: c.turn, out: c.speed }),
    },
    cases: [kase('Hibbeler §14.3', { m: 2, k: 40, v: 3, mu: 0.1 }, { x: (-0.2 * FALL + sqrt((0.2 * FALL) ** 2 + 720)) / 40, out: sqrt(9 - 0.2 * FALL * 2 * ((-0.2 * FALL + sqrt((0.2 * FALL) ** 2 + 720)) / 40)) })],
  }),

  problem({
    id: 'u3.14.loop',
    title: 'Over the top of a loop',
    exam: 'u3', ch: '14', lab: null, src: 'Hibbeler §14.6', topics: ['energy', 'path'], principles: ['energy', 'curv-kin'],
    vars: { m: range(0.05, 0.5, 0.05, 'kg'), R: range(0.15, 0.6, 0.05, 'm'), h: range(0.5, 2.5, 0.1, 'm') },
    valid: ($) => $.h > 2.8 * $.R && $.h < 6 * $.R,
    text: (T) => `A small ${T.m} kg block slides from rest down a smooth track. It starts ${T.h} m above the lowest point, and the track then turns it round a vertical loop of radius ${T.R} m. Find its speed at the top of the loop, and how hard the track pushes on it there.`,
    parts: [
      num('v', ($) => loop($).v, 'm/s', { label: 'speed at the top', traps: [
        [($) => loop($).bottom, 'That is the speed at the bottom. The top of the loop is 2R higher.'],
        [($) => sqrt(2 * G * ($.h - $.R)), 'The top is 2R above the lowest point, not R.'],
      ] }),
      num('N', ($) => loop($).N, 'N', { label: 'push of the track', traps: [
        [($) => ($.m * loop($).v ** 2) / $.R, 'At the top the weight points at the centre too. It gives part of mv²/R.'],
        [($) => $.m * (loop($).v ** 2 / $.R + G), 'At the top the weight points toward the centre, so N + mg = mv²/R.'],
      ] }),
    ],
    level: 2,
    hints: ['The track does no work. Use the two heights.', 'The push of the track needs Newton’s law, not energy.', 'At the top both the track and the weight push down, toward the centre.'],
    steps: ($, sig) => {
      const r = loop($);
      return [
        String.raw`The drop from the start to the top is $h - 2R = ${sig($.h - 2 * $.R)}$ m, so $v = \sqrt{2g(h - 2R)} = ${sig(r.v)}$ m/s.`,
        String.raw`Toward the centre, $N + mg = mv^2/R = ${sig(($.m * r.v ** 2) / $.R)}$ N.`,
        String.raw`So $N = ${sig(r.N)}$ N.`,
      ];
    },
    // Second: fall the height, then march the angle round the loop to the top.
    second($) {
      const u = -march(() => -G, $.h, 0, (x) => x <= 0).v;
      const w = march((q) => (-G / $.R) * sin(q), 0, u / $.R, (q) => q >= PI, 2e-4).v;
      return { v: w * $.R, N: $.m * (w * w * $.R - G) };
    },
    cases: [kase('Hibbeler §14.6', { m: 0.2, R: 0.4, h: 1.2 }, { v: sqrt(0.8 * FALL), N: 0.2 * FALL })],
  }),

  problem({
    id: 'u3.14.peg',
    title: 'The string meets a peg',
    exam: 'u3', ch: '14', lab: null, src: 'Hibbeler §14.6', topics: ['energy'], principles: ['energy', 'curv-kin'],
    vars: { m: range(0.2, 1, 0.1, 'kg'), L: range(0.8, 1.6, 0.1, 'm'), th: range(30, 80, 5, '°'), d: range(0.3, 1.1, 0.1, 'm') },
    valid: ($) => $.L - $.d > 0.25 * $.L && $.L - $.d < 0.7 * $.L,
    text: (T) => `A ${T.m} kg ball hangs on a ${T.L} m string. It is pulled aside until the string is ${T.th}° from the vertical, and let go. A peg stands ${T.d} m straight below the support, and the string catches on it as it passes the vertical. Find the pull in the string an instant before it touches the peg, and an instant after.`,
    parts: [
      num('before', ($) => peg($).before, 'N', { label: 'pull before', traps: [
        [($) => $.m * G, 'The ball is on a circle at its lowest point. The string holds the weight and also turns the ball.'],
        [($) => ($.m * peg($).v ** 2) / $.L, 'The string holds up the weight as well.'],
      ] }),
      num('after', ($) => peg($).after, 'N', { label: 'pull after', traps: [
        [($) => peg($).before, 'The speed is the same but the circle is smaller, so the acceleration toward its centre is larger.'],
        [($) => ($.m * peg($).v ** 2) / peg($).r, 'The string holds up the weight as well.'],
      ] }),
    ],
    level: 3,
    hints: ['The string does no work, so the height gives the speed at the bottom.', 'The peg does not change the speed at that instant. It changes the radius.', 'At the lowest point T − mg = mv²/r.'],
    steps: ($, sig) => {
      const r = peg($);
      return [
        String.raw`The ball drops $L(1 - \cos\theta) = ${sig($.L * (1 - cos($.th * DEG)))}$ m, so $v = ${sig(r.v)}$ m/s.`,
        String.raw`Before: $T = m(g + v^2/L) = ${sig(r.before)}$ N.`,
        String.raw`After, the radius is $${sig(r.r)}$ m: $T = m(g + v^2/r) = ${sig(r.after)}$ N.`,
      ];
    },
    second($) {
      const v = march((q) => (-G / $.L) * sin(q), -$.th * DEG, 0, (q) => q >= 0).v * $.L;
      return { before: $.m * (G + v * v / $.L), after: $.m * (G + v * v / ($.L - $.d)) };
    },
    cases: [kase('Hibbeler §14.6', { m: 0.5, L: 1.2, th: 60, d: 0.6 }, { before: FALL, after: 1.5 * FALL })],
  }),

  problem({
    id: 'u3.14.bungee',
    title: 'How far does the jumper fall?',
    exam: 'u3', ch: '14', lab: null, src: 'Hibbeler §14.6', topics: ['energy', 'spring'], principles: ['energy', 'newton'],
    vars: { m: range(50, 95, 5, 'kg'), L: range(10, 30, 2, 'm'), k: range(60, 200, 10, 'N/m') },
    valid: ($) => bungee($).a / G < 4.5 && bungee($).a / G > 1 && bungee($).x > 0.4 * $.L,
    text: (T) => `A ${T.m} kg jumper steps off a bridge. The cord is ${T.L} m long before it stretches, and then pulls like a spring of stiffness ${T.k} N/m. Take the air’s drag as nothing. How far below the bridge is the lowest point, and what is the jumper’s upward acceleration there?`,
    parts: [
      num('drop', ($) => bungee($).drop, 'm', { label: 'lowest point below the bridge', traps: [
        [($) => $.L + bungee($).W / $.k, 'That is where the cord would hold the jumper at rest. The jumper goes through it at full speed.'],
        [($) => $.L + sqrt((2 * bungee($).W * $.L) / $.k), 'The weight keeps working while the cord stretches. The drop is L + x, not L.'],
      ] }),
      num('a', ($) => bungee($).a, 'm/s²', { label: 'acceleration there', traps: [
        [($) => ($.k * bungee($).x) / $.m, 'The weight still pulls down. Take it from the pull of the cord.'],
        [() => 0, 'The speed is zero there. The acceleration is not: the cord pulls far harder than the weight.'],
      ] }),
    ],
    level: 3,
    hints: ['The jumper is at rest at the top and at the bottom. All the weight’s work is in the cord.', 'The drop is L + x, so mg(L + x) = ½kx².', 'At the bottom, kx − mg = ma.'],
    steps: ($, sig) => {
      const r = bungee($);
      return [
        String.raw`$mg(L + x) = \tfrac12kx^2$ with $mg = ${sig(r.W)}$ N.`,
        String.raw`The positive root is $x = ${sig(r.x)}$ m, so the drop is $${sig(r.drop)}$ m.`,
        String.raw`Then $a = kx/m - g = ${sig(r.a)}$ m/s², which is $${sig(r.a / G)}\,g$.`,
      ];
    },
    second($) {
      const a = (y) => G - ($.k / $.m) * Math.max(0, y - $.L);
      const drop = march(a, 0, 0, (y, v) => v < 0).x;
      return { drop, a: -a(drop) };
    },
    cases: [kase('Hibbeler §14.6', { m: 80, L: 20, k: 80 }, { drop: 20 + FALL + sqrt(FALL * FALL + 40 * FALL), a: sqrt(FALL * FALL + 40 * FALL) })],
  }),

  problem({
    id: 'u3.14.pair',
    title: 'Two blocks and one cord',
    exam: 'u3', ch: '14', lab: null, src: 'Hibbeler §14.3', topics: ['energy', 'friction'], principles: ['energy', 'constraint'],
    vars: { mA: range(2, 8, 0.5, 'kg'), mB: range(2, 6, 0.5, 'kg'), mu: range(0.1, 0.35, 0.05, ''), h: range(0.4, 1.5, 0.1, 'm') },
    valid: ($) => $.mB > 1.4 * $.mu * $.mA,
    text: (T) => String.raw`Block A, ${T.mA} kg, lies on a level table with $\mu_k = ${T.mu}$. A cord runs from it over a light pulley to block B, ${T.mB} kg, which hangs. They are let go from rest. Find their speed when B has dropped ${T.h} m, and the pull in the cord.`,
    parts: [
      num('v', ($) => pair($).v, 'm/s', { label: 'speed', traps: [
        [($) => sqrt((2 * pair($).net * $.h) / $.mB), 'Both blocks are moving. The kinetic energy is ½(mA + mB)v².'],
        [($) => sqrt((2 * $.mB * G * $.h) / ($.mA + $.mB)), 'Friction on A works over the same distance.'],
      ] }),
      num('T', ($) => pair($).T, 'N', { label: 'pull in the cord', traps: [[($) => $.mB * G, 'B speeds up downward, so the cord pulls less than B’s weight.']] }),
    ],
    level: 2,
    hints: ['Take both blocks and the cord as one system. The cord’s two pulls cancel in the work.', 'B’s weight works over h, and so does the friction on A.', 'For the pull, use work and energy on B alone.'],
    steps: ($, sig) => {
      const r = pair($);
      return [
        String.raw`On both: $(m_B - \mu_km_A)gh = ${sig(r.net * $.h)}$ J $= \tfrac12(m_A + m_B)v^2$, so $v = ${sig(r.v)}$ m/s.`,
        String.raw`On B alone: $(m_Bg - T)h = \tfrac12m_Bv^2$.`,
        String.raw`So $T = m_Bg - m_Bv^2/2h = ${sig(r.T)}$ N.`,
      ];
    },
    second($) {
      // Newton on each block: two equations, solved for a and T. Then march.
      const T = ($.mA * $.mB * G * (1 + $.mu)) / ($.mA + $.mB);
      const a = T / $.mA - $.mu * G;
      return { v: march(() => a, 0, 0, (x) => x >= $.h).v, T };
    },
    cases: [kase('Hibbeler §14.3', { mA: 6, mB: 4, mu: 0.25, h: 1 }, { v: sqrt(0.5 * FALL), T: 3 * FALL })],
  }),

  problem({
    id: 'u3.14.descent',
    title: 'Charging on the way down',
    exam: 'u3', ch: '14', lab: null, src: 'Hibbeler §14.4', topics: ['power', 'energy'], principles: ['power', 'energy'],
    vars: { m: range(1600, 2400, 100, 'kg'), gr: range(5, 9, 1, '%'), H: range(200, 600, 50, 'm'), v: range(14, 24, 2, 'm/s'), R: range(300, 600, 50, 'N'), eta: range(0.6, 0.8, 0.05, '') },
    text: (T) => String.raw`An electric car of mass ${T.m} kg holds a steady ${T.v} m/s down a ${T.gr}% grade. Its height falls by ${T.H} m. Air and tyres hold it back with ${T.R} N, and the motor does the rest of the holding by turning as a generator. Of the energy that reaches the motor, a share of ${T.eta} is stored in the battery. Find the power that reaches the motor, in kW, and the energy stored, in kWh.`,
    parts: [
      num('P', ($) => descent($).P, 'kW', { label: 'power reaching the motor', traps: [
        [($) => ($.m * G * descent($).s * $.v) / 1000, 'Air and tyres take part of it. The motor holds back only what is left.'],
        [($) => (($.m * G - $.R) * $.v) / 1000, 'Only the part of the weight along the road does work: mg sin θ.'],
      ] }),
      num('E', ($) => descent($).E, 'kWh', { label: 'energy stored', traps: [
        [($) => descent($).E / $.eta, 'Not all of it is stored. Multiply by the share.'],
        [($) => descent($).E / $.eta ** 2, 'What is stored is less than what arrives. Multiply by the share.'],
      ] }),
    ],
    level: 3,
    hints: ['The speed is steady, so the forces along the road sum to zero.', 'P = Fv with the motor’s force. A grade of 6% has tan θ = 0.06.', 'The energy is the same force times the length of the road, H/sin θ. One kWh is 3.6 MJ.'],
    steps: ($, sig) => {
      const r = descent($);
      return [
        String.raw`$\sin\theta = ${sig(r.s)}$. The motor holds back $mg\sin\theta - R = ${sig(r.push)}$ N.`,
        String.raw`$P = Fv = ${sig(r.P)}$ kW.`,
        String.raw`The road is $H/\sin\theta = ${sig(r.road)}$ m long. The motor gets $${sig((r.push * r.road) / 1e6)}$ MJ and the battery $${sig((r.push * r.road * $.eta) / 1e6)}$ MJ, or $${sig(r.E)}$ kWh.`,
      ];
    },
    // Second: the energy balance over the whole hill, and the time it takes.
    second($) {
      const L = $.H / sin(asin($.gr / 100 / sqrt(1 + ($.gr / 100) ** 2)));
      const arrives = $.m * G * $.H - $.R * L;
      return { P: arrives / (L / $.v) / 1000, E: (arrives * $.eta) / 3.6e6 };
    },
    cases: [kase('Hibbeler §14.4', { m: 2000, gr: 6, H: 300, v: 20, R: 400, eta: 0.7 }, { P: 20 * (2000 * FALL * 0.06 / sqrt(1.0036) - 400) / 1000, E: (0.7 * (2000 * FALL * 300 - (400 * 300 * sqrt(1.0036)) / 0.06)) / 3.6e6 })],
  }),

  problem({
    id: 'u3.14.bullet',
    title: 'A bullet’s speed from a swing',
    exam: 'u3', ch: '14', lab: null, src: 'Hibbeler §14.6', topics: ['energy'], principles: ['momentum-cons', 'energy'],
    vars: { g: range(4, 12, 1, 'g'), M: range(1.5, 6, 0.5, 'kg'), rise: range(3, 15, 1, 'cm') },
    valid: ($) => block($).u > 150 && block($).u < 1000,
    text: (T) => `A bullet of mass ${T.g} g is fired level into a ${T.M} kg block of wood that hangs at rest on long strings. The bullet stays in the block, and the two swing up until they are ${T.rise} cm higher. Find the speed of the block just after the hit, and the speed of the bullet before it.`,
    parts: [
      num('V', ($) => block($).V, 'm/s', { label: 'block just after the hit', traps: [[($) => sqrt(G * ($.rise / 100)), 'The factor of 2 is missing: V² = 2gh.']] }),
      num('u', ($) => block($).u, 'm/s', { label: 'bullet before the hit', traps: [
        [($) => block($).V * sqrt((block($).m + $.M) / block($).m), 'That keeps kinetic energy through the hit. The wood takes most of it. Only the momentum is kept there.'],
        [($) => block($).V, 'That is the speed after. The bullet alone carried all of that momentum.'],
      ] }),
    ],
    level: 2,
    hints: ['Two stages, and each keeps something different.', 'The hit is over at once: momentum is kept and energy is not. This is Unit 3.', 'The swing has no loss: ½v² = gh.'],
    steps: ($, sig) => {
      const r = block($);
      return [
        String.raw`The swing: $V = \sqrt{2gh} = ${sig(r.V)}$ m/s.`,
        String.raw`The hit: $mu = (m + M)V$, so $u = ${sig(r.m + $.M)}(${sig(r.V)})/${sig(r.m)} = ${sig(r.u)}$ m/s.`,
        String.raw`The bullet had $${sig(0.5 * r.m * r.u ** 2)}$ J and the swing has $${sig(0.5 * (r.m + $.M) * r.V ** 2)}$ J. The wood took the rest.`,
      ];
    },
    second($) {
      const V = -march(() => -G, $.rise / 100, 0, (x) => x <= 0).v;
      const m = $.g / 1000;
      return { V, u: V + ($.M / m) * V };
    },
    cases: [kase('Hibbeler §14.6', { g: 10, M: 1.99, rise: 10 }, { V: sqrt(0.2 * FALL), u: 200 * sqrt(0.2 * FALL) })],
  }),

  problem({
    id: 'u3.14.skid-ask',
    title: 'The loaded truck and the empty one',
    exam: 'u3', ch: '14', kind: 'conceptual', lab: 'collar', src: 'Hibbeler §14.3', topics: ['friction', 'energy'], principles: ['energy'],
    vars: { k: choice([2, 'twice'], [3, 'three times'], [4, 'four times']), what: choice(['far', 'How far does the loaded one slide?'], ['heat', 'How much energy does its slide turn into heat?']) },
    text: (T) => `Two trucks of the same make lock their wheels at the same speed on the same dry road. One is loaded and has ${T.k} the mass of the other. ${T.what}`,
    parts: [pick('ans', 'compared with the empty truck', [
      ['same', 'the same', 'The energy and the friction both go as the mass. That fixes the distance, which is v²/2μg. It does not fix the heat.'],
      ['more', 'more, by the ratio of the masses', 'The kinetic energy is larger by that ratio, and so is the friction. The heat follows the energy. The distance is one over the other.'],
      ['less', 'less, by the ratio of the masses', 'The friction is larger by that ratio, but there is also that much more energy to take.'],
      ['square', 'more, by the square of that ratio', 'Mass enters the kinetic energy once. It is speed that is squared.'],
    ], ($) => ($.what === 'far' ? 'same' : 'more'))],
    level: 1,
    hints: ['Write work and energy from the start of the slide to rest.', 'The road pushes up with mg, so friction is μmg. Where does m cancel?'],
    steps: ($) => ['½mv² = μmg d.', $.what === 'far' ? 'The mass cancels: d = v²/2μg for both.' : 'All of ½mv² becomes heat, and that goes as the mass.'],
    second($) {
      const slide = (m) => { const f = 0.7 * m * G; const d = march(() => -f / m, 0, 20, (x, v) => v <= 0).x; return { far: d, heat: f * d }; };
      const r = slide(5000 * Number($.k))[$.what] / slide(5000)[$.what];
      return { ans: abs(r - 1) < 1e-6 ? 'same' : abs(r - $.k) < 1e-6 ? 'more' : 'square' };
    },
    cases: [kase('Hibbeler §14.3', { k: 2, what: 'far' }, { ans: 'same' })],
  }),

  problem({
    id: 'u3.14.slides-ask',
    title: 'Two slides, one drop',
    exam: 'u3', ch: '14', kind: 'conceptual', lab: 'paths', src: 'Hibbeler §14.5', topics: ['path', 'energy'], principles: ['energy', 'newton'],
    vars: { ask: choice(['speed', 'Who is faster at the bottom?'], ['time', 'Who gets there first?']) },
    text: (T) => `Two smooth water slides start at the same height and end at the same height, and both are the same length. Slide A is steep first and nearly level after. Slide B is nearly level first and steep after. Two children let go together. ${T.ask}`,
    parts: [pick('ans', 'the answer is', [
      ['A', 'the child on A', 'A is steep first, so that child gains speed early and is ahead all the way. At the bottom both have dropped the same height.'],
      ['B', 'the child on B', 'B ends steep, but that child has crawled along the first half.'],
      ['same', 'neither: it is the same', 'The drop is the same, so the speed at the bottom is. The time is not: it depends on how early the speed comes.'],
    ], ($) => ($.ask === 'time' ? 'A' : 'same'))],
    level: 1,
    hints: ['The slide does no work on the child. What does?', 'Speed at the bottom needs only the drop. For the time, think of the speed half way along.'],
    steps: ($) => ['Only the weight works, so ½v² = gh at the bottom of both.', $.ask === 'time' ? 'A gains most of its speed in the first half and keeps it. B is slow for the first half. A arrives first.' : 'The shapes do not come into it. Both arrive at √(2gh).'],
    // Second: march each slide as two straight pieces of 5 m, one at 45° and one at 5°.
    second($) {
      const run = (a, b) => { const p = march(() => G * sin(a * DEG), 0, 0, (x) => x >= 5); const q = march(() => G * sin(b * DEG), 5, p.v, (x) => x >= 10); return { speed: q.v, time: -(p.t + q.t) }; };
      const d = run(45, 5)[$.ask] - run(5, 45)[$.ask];
      return { ans: abs(d) < 1e-6 ? 'same' : d > 0 ? 'A' : 'B' };
    },
    cases: [kase('Hibbeler §14.5', { ask: 'speed' }, { ans: 'same' })],
  }),

  problem({
    id: 'u3.14.return-ask',
    title: 'Faster out or faster back?',
    exam: 'u3', ch: '14', kind: 'conceptual', lab: 'collar', src: 'Hibbeler §14.6', topics: ['friction', 'path'], principles: ['energy'],
    vars: { rod: choice(['smooth', 'smooth'], ['rough', 'rough']), way: choice(['up', 'up'], ['down', 'down']) },
    text: (T) => `A collar on a spring slides ${T.way} a sloping rod past a mark. It slows, turns round, and passes the same mark on the way back. The rod is ${T.rod}. How does its speed at the mark on the way back compare with the first time?`,
    parts: [pick('ans', 'on the way back it is', [
      ['same', 'the same', 'The spring and the weight give back all they took. On a rough rod friction has also worked, and gives nothing back.'],
      ['slower', 'slower', 'Friction takes energy both ways. With no friction nothing is lost.'],
      ['faster', 'faster', 'Nothing on the trip adds energy. The mark is one place, so V is the same both times.'],
    ], ($) => ($.rod === 'smooth' ? 'same' : 'slower'))],
    level: 1,
    hints: ['The mark is one place. What does that say about V?', 'So any change in T comes from friction.'],
    steps: ($) => ['The stretch and the height are the same both times, so V is too.', $.rod === 'smooth' ? 'Nothing is lost, so T is the same and so is the speed.' : 'Friction has taken energy over the trip out and the trip back. T is smaller.'],
    second($) {
      const f = ($.rod === 'rough' ? 0.2 : 0) * G * cos(30 * DEG);
      const a = (x, v) => G * sin(30 * DEG) - 40 * x - f * (v >= 0 ? 1 : -1);
      const sign = $.way === 'down' ? 1 : -1;
      const out = march((x) => a(x, sign), 0.1, 3 * sign, (x, v) => v * sign <= 0);
      const back = march((x) => a(x, -sign), out.x, 0, (x) => (x - 0.1) * sign <= 0);
      return { ans: abs(abs(back.v) - 3) < 1e-6 ? 'same' : abs(back.v) < 3 ? 'slower' : 'faster' };
    },
    cases: [kase('Hibbeler §14.6', { rod: 'rough', way: 'up' }, { ans: 'slower' })],
  }),

  problem({
    id: 'u3.14.loop-ask',
    title: 'Once round and back',
    exam: 'u3', ch: '14', kind: 'conceptual', lab: 'paths', src: 'Hibbeler §14.5', topics: ['path'], principles: ['energy'],
    vars: { who: choice(['weight', 'the weight'], ['spring', 'the spring'], ['friction', 'friction'], ['hand', 'the hand']) },
    text: (T) => `A hand pushes a puck round a closed loop on a rough, tilted board, with a spring tied to it from a nail. The puck starts from rest and ends at rest where it began. What is the total work done on it by ${T.who}?`,
    parts: [pick('ans', 'its work round the loop is', [
      ['zero', 'zero', 'That is true of a force that has a stored energy. Friction has none, and the hand must make up for friction.'],
      ['negative', 'negative', 'That is true of a force that opposes the motion on every leg.'],
      ['positive', 'positive', 'The puck ends with the kinetic energy it began with. Whoever puts energy in only makes up for what is lost.'],
      ['way', 'it depends on which way round the loop is taken', 'Turn the route round and every piece of the weight’s and the spring’s work changes sign. Zero stays zero. Friction takes the same either way.'],
    ], ($) => ({ friction: 'negative', hand: 'positive' })[$.who] || 'zero')],
    level: 1,
    hints: ['Does the force have a V? Then compare V at the two ends.', 'For the hand, add up all the work. It must be zero, because T is zero at both ends.'],
    steps: ($) => [{ weight: 'The weight has V = mgh, and the puck ends at the height where it began.', spring: 'The spring has V = ½ks², and the stretch is the same at the end.', friction: 'Friction points against the motion on every leg, so every piece of its work is negative.', hand: 'The weight and the spring do zero. All the work together is zero, so the hand does the opposite of friction.' }[$.who]],
    second($) {
      const s = { mass: 1.2, k: 20, rest: 0.4, tilt: 30, mu: 0.25 };
      const route = [[-0.9, 0.4], [0.5, 0.75], [0.5, -0.5], [-0.9, 0.4]];
      const only = { weight: { k: 0, mu: 0 }, spring: { tilt: 0, mu: 0 }, friction: {}, hand: {} }[$.who];
      const w = workOf(boardField({ ...s, ...only }), route);
      const U = { weight: w.kept, spring: w.kept, friction: w.friction, hand: -(w.kept + w.friction) }[$.who];
      return { ans: abs(U) < 1e-6 ? 'zero' : U < 0 ? 'negative' : 'positive' };
    },
    cases: [kase('Hibbeler §14.5', { who: 'friction' }, { ans: 'negative' })],
  }),
];

export default chains;

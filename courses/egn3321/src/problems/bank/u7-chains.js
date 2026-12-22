/**
 * Unit 7, problems that join two ideas: a bucket on a drum with a stiff bearing, a coil that stops a bar, the pin of a
 * pendulum, a flywheel's store, a climb, a cart's brakes, a yo-yo, a push that tips a crate, a wheel on a spring, and a
 * block that drags another up a slope. Then five questions with no sums. Each second method steps the motion from the
 * forces and moments, and never uses the energy equation.
 */
import { fallRun, tip, tipRun } from '@flux/subjects/mechanics/energy-runs.js';
import { ROLL_K } from '@flux/subjects/mechanics/rigid-energy.js';
import { fallTo, rollTo, tiltTo } from '../../scene/instants.js';
import { G, choice, kase, num, problem, range } from '../kit.js';

const { PI, abs, cos, hypot, max, sin, sqrt } = Math;
const DEG = PI / 180;
const RPM = PI / 30;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const unit = (extra) => ({ exam: 'u7', ch: '18', ...extra });
/** Step x'' = a(x) by RK4 until `done`. Gives the last whole step's place and speed, and the time. */
function march(a, x, v, done, dt = 1e-4) {
  let t = 0;
  while (!done(x, v, t) && t < 60) {
    const [k1, l1] = [v, a(x)];
    const [k2, l2] = [v + (dt / 2) * l1, a(x + (dt / 2) * k1)];
    const [k3, l3] = [v + (dt / 2) * l2, a(x + (dt / 2) * k2)];
    const [k4, l4] = [v + dt * l3, a(x + dt * k3)];
    x += (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    v += (dt / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    t += dt;
  }
  return { x, v, t };
}

const drum = ($) => { const eff = $.m + ($.M * $.k ** 2) / $.R ** 2; const lost = ($.C * $.h) / $.R; return { eff, lost, v: sqrt((2 * ($.m * G * $.h - lost)) / eff) }; };
const coil = ($) => { const f = $.phi * DEG; const kappa = ($.m * G * $.L * sin(f)) / f ** 2; const I = ($.m * $.L ** 2) / 3; return { f, kappa, I, omega: sqrt((2 * (($.m * G * $.L * sin(f / 2)) / 2 - (kappa * f * f) / 8)) / I) }; };
const bob = ($) => { const far = ($.M * $.L) / 2 + $.mb * $.L; const I = ($.M / 3 + $.mb) * $.L ** 2; const w2 = (2 * G * far) / I; return { far, I, w2, v: $.L * sqrt(w2), pin: ($.M + $.mb) * G + far * w2 }; };
const store = ($) => { const I = $.m * $.k ** 2; const E = 0.5 * I * (($.n1 * RPM) ** 2 - ($.n2 * RPM) ** 2); return { I, E, t: E / ($.P * 1000) }; };
const climb = ($) => { const k = ROLL_K[$.shape]; return { k, d: ($.v ** 2 * (1 + k)) / (2 * G * sin($.theta * DEG)), slip: $.v ** 2 / (2 * G * sin($.theta * DEG)) }; };
const cart = ($) => { const all = $.M + 4 * $.mw; const eff = $.M + 6 * $.mw; const K = 0.5 * eff * $.v ** 2; const U = all * G * $.d * sin($.theta * DEG); return { all, eff, K, U, C: ((K + U) * $.R) / (2 * $.d) }; };
const yoyo = ($) => { const q = ($.k / $.r) ** 2; const a = G / (1 + q); return { q, a, v: sqrt(2 * a * $.h), T: $.m * (G - a) }; };
const push = ($) => { const [b, h] = [$.w / 2, $.H / 2]; const kG = hypot(b, h) / sqrt(3); const q = tip({ m: $.m, b, h, kG, w0: 1 }); return { ...q, b, h, kG, F: q.barrier / $.d, over: sqrt((2 * ($.f - 1) * q.barrier) / q.IO), w0: sqrt((2 * $.f * q.barrier) / q.IO) }; };
const axle = ($) => { const k = ROLL_K[$.shape]; return { k, v: $.x * sqrt($.ks / ($.m * (1 + k))), mu: ($.ks * $.x * k) / (1 + k) / ($.m * G) }; };
const drag = ($) => { const th = $.theta * DEG; const eff = $.A + $.B + $.M / 2; const [up, rub] = [$.A * G * sin(th), $.mu * $.A * G * cos(th)]; return { th, eff, up, rub, net: $.B * G - up - rub, v: sqrt((2 * ($.B * G - up - rub) * $.d) / eff) }; };
const ROUND = choice(['disk', 'solid disk'], ['sphere', 'solid ball'], ['hoop', 'thin hoop']);
const K_TEXT = { disk: '1/2', sphere: '2/5', hoop: '1' };

/** What each change does to a bar let go level, worked out on a stepped fall with the bar's own inertia. */
const BAR = {
  heavy: { text: 'the bar is twice as heavy and just as long', M: 2, L: 1, from: 90, mb: 0, why: 'The mass is on both sides and cancels. The bar turns just as fast.' },
  long: { text: 'the bar is four times as long and of the same mass', M: 1, L: 4, from: 90, mb: 0, why: 'ω = √(3g/L), so four times the length halves it.' },
  high: { text: 'the bar is let go from 45° above level', M: 1, L: 1, from: 135, mb: 0, why: 'Its middle drops farther, so there is more energy in the same I.' },
  ball: { text: 'a small ball, as heavy as the bar, is fixed to its far end', M: 1, L: 1, from: 90, mb: 1, why: 'The ball adds energy mgL, but it adds inertia mL². For the bar alone the ratio is ½ to ⅓, and for the ball it is 1 to 1, so ω falls.' },
};
const bottom = ({ M, L, from, mb }) => {
  const [far, I] = [(M * L) / 2 + mb * L, (M / 3 + mb) * L * L];
  return march((a) => (-far * G * sin(a)) / I, from * DEG, 0, (a) => a <= 0, 1e-3).v;
};
const barShift = (key) => { const [a, b] = [abs(bottom(BAR[key])), abs(bottom({ M: 1, L: 1, from: 90, mb: 0 }))]; return abs(a - b) < 5e-3 * b ? 'same' : a > b ? 'bigger' : 'smaller'; };

/** Where ½Iω² alone is the whole kinetic energy. */
const ABOUT = {
  wheel: { text: 'a wheel that rolls without slipping', at: 'contact', v: (p) => ({ G: 1, contact: 0, top: 2 }[p]) },
  skid: { text: 'a wheel that is locked and skids along the road', at: 'none', v: () => 1 },
  bar: { text: 'a bar that swings on a pin at its top end', at: 'top', v: (p) => ({ G: 1, contact: 2, top: 0 }[p]) },
};

const chains = [
  problem({
    id: 'u7.18.drum-well', title: 'A bucket on a stiff drum', ...unit({ lab: null, src: 'Hibbeler §18.4', topics: ['couple', 'energy'], principles: ['rigid-energy', 'inertia'] }),
    vars: { m: range(8, 20, 1, 'kg'), M: range(10, 30, 2, 'kg'), R: range(0.15, 0.3, 0.05, 'm'), k: range(0.1, 0.24, 0.02, 'm'), C: range(2, 8, 1, 'N·m'), h: range(3, 8, 0.5, 'm') },
    valid: ($) => $.k < 0.92 * $.R && $.k > 0.6 * $.R && abs($.k - $.R / Math.SQRT2) > 0.004,
    text: (T) => `A ${T.m} kg bucket hangs from a rope wound on a drum of radius ${T.R} m. The drum has mass ${T.M} kg and radius of gyration ${T.k} m. Its bearing resists with a steady couple of ${T.C} N·m. The bucket is let go from rest. Find the energy the bearing takes while the bucket falls ${T.h} m, and the bucket’s speed then.`,
    parts: [
      num('lost', ($) => drum($).lost, 'J', { label: 'taken by the bearing', traps: [
        [($) => $.C * $.h, 'A couple’s work is Mθ, with θ in radians. The drum turns h/R.'],
        [($) => ($.C * $.h) / (2 * PI * $.R), 'That counts turns. The work of a couple takes the angle in radians, h/R.'],
      ] }),
      num('v', ($) => drum($).v, 'm/s', { label: 'speed of the bucket', traps: [
        [($) => sqrt((2 * $.m * G * $.h) / drum($).eff), 'The bearing’s couple turns against the drum all the way. Take off its work.'],
        [($) => sqrt((2 * ($.m * G * $.h - drum($).lost)) / ($.m + $.M)), 'The drum’s inertia is Mk², not MR². Its mass is not all at the rope.'],
        [($) => sqrt((2 * ($.m * G * $.h - drum($).lost)) / $.m), 'The drum is turning too. Its ½Iω² comes out of the same energy.'],
      ] }),
    ],
    level: 2,
    hints: ['Take the bucket and the drum together. The rope’s pull then does no net work.', 'How far does the drum turn while the rope pays out h? The couple’s work is Mθ.', 'The rope ties the two motions: v = ωR. Write both kinetic energies with v.'],
    steps: ($, sig) => {
      const r = drum($);
      return [
        String.raw`The drum turns $\theta = h/R = ${sig($.h / $.R)}$ rad, so the bearing takes $M\theta = ${sig(r.lost)}$ J.`,
        String.raw`The weight does $mgh = ${sig($.m * G * $.h)}$ J.`,
        String.raw`$T = \tfrac12mv^2 + \tfrac12Mk^2(v/R)^2 = \tfrac12\,(${sig(r.eff)})\,v^2$.`,
        String.raw`$${sig($.m * G * $.h)} - ${sig(r.lost)} = \tfrac12(${sig(r.eff)})v^2$ gives $v = ${sig(r.v)}$ m/s.`,
      ];
    },
    // Second: solve the rope's pull from the two equations of motion, then step the fall.
    second($) {
      const I = $.M * $.k ** 2;
      // m g − T = m a and T R − C = I a/R.
      const T = ($.m * G * I + ($.m * $.C) * $.R) / (I + $.m * $.R ** 2);
      const a = G - T / $.m;
      let [x, v, work] = [0, 0, 0];
      const n = 4000;
      const dt = sqrt((2 * $.h) / a) / n;
      for (let i = 0; i < n; i++) { const dx = v * dt + 0.5 * a * dt * dt; x += dx; v += a * dt; work += $.C * (dx / $.R); }
      return { lost: work, v };
    },
    cases: [kase('Hibbeler §18.4', { m: 10, M: 20, R: 0.2, k: 0.15, C: 4, h: 5 }, { lost: 100, v: sqrt((2 * (490.5 - 100)) / 21.25) })],
  }),

  problem({
    id: 'u7.18.coil-stop', title: 'A coil that stops a falling bar', ...unit({ lab: 'linkage', src: 'Hibbeler §18.3, §18.5', topics: ['couple', 'bar'], principles: ['rigid-energy', 'inertia'] }),
    vars: { m: range(1, 4, 0.5, 'kg'), L: range(0.8, 1.6, 0.1, 'm'), phi: range(45, 80, 5, '°') },
    text: (T, $) => `A uniform ${T.m} kg bar, ${T.L} m long, swings on a pin at one end. A torsional spring at the pin is slack when the bar is level. The bar is let go level from rest, and must stop for an instant ${$.phi}° below level. Find the stiffness of the spring it needs, and how fast the bar turns when it is halfway there, ${$.phi / 2}° below level.`,
    parts: [
      num('kappa', ($) => coil($).kappa, 'N·m/rad', { label: 'spring stiffness', traps: [
        [($) => ($.m * G * $.L * cos($.phi * DEG)) / (2 * $.phi * DEG), 'That balances the moments. The bar is at rest there, but it is not balanced: it swings back up. Use energy.'],
        [($) => 2 * coil($).kappa, 'The middle of the bar drops (L/2) sin φ, not L sin φ.'],
        [($) => coil($).kappa * DEG ** 2, 'The spring’s energy is ½κφ² with φ in radians.'],
      ] }),
      num('omega', ($) => coil($).omega, 'rad/s', { label: 'halfway, it turns at', traps: [
        [($) => sqrt((3 * G * sin(($.phi / 2) * DEG)) / $.L), 'That leaves out what the spring already holds halfway: a quarter of its final energy.'],
        [($) => 2 * coil($).omega, 'That uses mL²/12, the inertia about the middle. The bar turns about the pin: mL²/3.'],
      ] }),
    ],
    level: 3,
    hints: ['Where the bar stops, all the energy its weight has given is in the spring.', String.raw`$mg\tfrac L2\sin\varphi = \tfrac12\kappa\varphi^2$, with $\varphi$ in radians.`, 'Halfway, the spring holds a quarter of that. The rest is in the motion.'],
    steps: ($, sig) => {
      const r = coil($);
      return [
        String.raw`$\varphi = ${sig(r.f)}$ rad. The middle drops $\tfrac L2\sin\varphi = ${sig(($.L / 2) * sin(r.f))}$ m.`,
        String.raw`At rest again: $\kappa = mgL\sin\varphi/\varphi^2 = ${sig(r.kappa)}$ N·m/rad.`,
        String.raw`Halfway the weight has done $${sig(($.m * G * $.L * sin(r.f / 2)) / 2)}$ J and the spring holds $${sig((r.kappa * r.f ** 2) / 8)}$ J.`,
        String.raw`$\tfrac12(\tfrac13mL^2)\omega^2$ is the difference, so $\omega = ${sig(r.omega)}$ rad/s.`,
      ];
    },
    // Second: hunt for the stiffness whose stepped fall turns back at φ, then read the speed halfway off that fall.
    second($) {
      const run = (kappa) => fallRun({ mode: 'bar', m: $.m, L: $.L, from: 90, kappa, rest: 90 });
      let [lo, hi] = [0.5, 200];
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (90 - run(mid).stop / DEG > $.phi) lo = mid; else hi = mid; }
      const r = run((lo + hi) / 2);
      return { kappa: (lo + hi) / 2, omega: abs(r.at(r.timeAt(90 - $.phi / 2)).omega) };
    },
    sim: { scenario: 'couple', setup(s, $) { Object.assign(s, { mass: $.m, length: $.L, from: 90, rest: 90, kappa: coil($).kappa, asks: 'kappa' }); fallTo(s, 90 - $.phi / 2); }, read: (c) => ({ omega: c.omega }) },
    cases: [kase('Hibbeler §18.5', { m: 2, L: 1, phi: 60 }, { kappa: 19.62 * sin(PI / 3) * (3 / PI) ** 2, omega: sqrt(3 * (4.905 - (19.62 * sin(PI / 3)) / 8)) })],
  }),

  problem({
    id: 'u7.18.bob-pin', title: 'The pin of a pendulum at its lowest', ...unit({ lab: null, src: 'Hibbeler §17.4, §18.5', topics: ['bar'], principles: ['rigid-energy', 'fixed-axis', 'inertia'] }),
    vars: { M: range(2, 6, 0.5, 'kg'), mb: range(1, 8, 0.5, 'kg'), L: range(0.6, 1.6, 0.1, 'm') },
    text: (T) => `A uniform ${T.M} kg rod, ${T.L} m long, swings on a pin at one end. A small ${T.mb} kg ball is fixed at its far end. It is let go level from rest. At the lowest point, find the speed of the ball and the force of the pin on the rod.`,
    parts: [
      num('v', ($) => bob($).v, 'm/s', { label: 'speed of the ball', traps: [
        [($) => sqrt(2 * G * $.L), 'That is the ball alone. The rod drops less for its inertia, and it speeds the pair up a little.'],
        [($) => $.L * sqrt((2 * G * bob($).far) / ($.mb * $.L ** 2)), 'The rod turns too. Add its ⅓ML² to the inertia about the pin.'],
      ] }),
      num('pin', ($) => bob($).pin, 'N', { label: 'force of the pin', traps: [
        [($) => ($.M + $.mb) * G, 'The mass centre is on a circle, so it accelerates up towards the pin. The pin gives that force too.'],
        [($) => bob($).far * bob($).w2, 'The pin holds the weight up as well as turning the path.'],
        [($) => ($.M + $.mb) * G + ($.M + $.mb) * $.L * bob($).w2, 'Each mass has its own radius: L/2 for the rod’s middle and L for the ball.'],
      ] }),
    ],
    level: 3,
    hints: ['Energy gives ω at the bottom. Drop the rod’s middle L/2 and the ball L.', 'At the lowest point the weight passes through the pin, so there is no angular acceleration.', 'Then ΣF = ma up the rod: P − total weight = M(L/2)ω² + mLω².'],
    steps: ($, sig) => {
      const r = bob($);
      return [
        String.raw`$I_O = \tfrac13ML^2 + mL^2 = ${sig(r.I)}$ kg·m². The weights do $MgL/2 + mgL = ${sig(G * r.far)}$ J.`,
        String.raw`$\omega^2 = 2(${sig(G * r.far)})/${sig(r.I)} = ${sig(r.w2)}$ rad²/s², so the ball moves at $L\omega = ${sig(r.v)}$ m/s.`,
        String.raw`Up the rod: $P - (M+m)g = (ML/2 + mL)\,\omega^2 = ${sig(r.far * r.w2)}$ N.`,
        String.raw`$P = ${sig(r.pin)}$ N, which is ${sig(r.pin / (($.M + $.mb) * G))} times the weight.`,
      ];
    },
    // Second: step the swing from the moment about the pin, and add up the pull on 2,000 pieces of the rod.
    second($) {
      const r = bob($);
      const w = abs(march((a) => (-r.far * G * sin(a)) / r.I, PI / 2, 0, (a) => a <= 1e-5).v);
      let F = $.mb * (G + $.L * w * w);
      for (let i = 0; i < 2000; i++) F += ($.M / 2000) * (G + ((i + 0.5) / 2000) * $.L * w * w);
      return { v: $.L * w, pin: F };
    },
    cases: [kase('Hibbeler §18.5', { M: 3, mb: 1, L: 1 }, { v: sqrt((2 * G * 2.5) / 2), pin: 4 * G + 2.5 * 2.5 * G })],
  }),

  problem({
    id: 'u7.18.flywheel', title: 'How long a flywheel can carry the load', ...unit({ lab: null, src: 'Hibbeler §18.1, §18.4', topics: ['energy', 'couple'], principles: ['rigid-energy', 'units'] }),
    vars: { m: range(200, 600, 50, 'kg'), k: range(0.25, 0.45, 0.05, 'm'), n1: range(5000, 8000, 500, 'rpm'), n2: range(2500, 4000, 500, 'rpm'), P: range(50, 200, 25, 'kW') },
    text: (T) => `When the grid fails, a flywheel feeds a hospital until its generators start. The rotor has mass ${T.m} kg and radius of gyration ${T.k} m. It turns at ${T.n1} rpm, and it can be used down to ${T.n2} rpm. Find the energy it can give, and how long it can carry a load of ${T.P} kW.`,
    parts: [
      num('E', ($) => store($).E / 1e6, 'MJ', { label: 'energy it can give', traps: [
        [($) => (0.5 * store($).I * ($.n1 * RPM) ** 2) / 1e6, 'It still turns at the lower speed. Take off the energy that stays in it.'],
        [($) => (0.5 * store($).I * (($.n1 - $.n2) * RPM) ** 2) / 1e6, 'The energy goes as ω². Take the difference of the squares, not the square of the difference.'],
        [($) => (0.5 * store($).I * ($.n1 ** 2 - $.n2 ** 2)) / 1e6, 'ω is in rad/s. One rpm is 2π/60 rad/s.'],
      ] }),
      num('t', ($) => store($).t, 's', { label: 'time it lasts', traps: [
        [($) => (0.5 * store($).I * ($.n1 * RPM) ** 2) / ($.P * 1000), 'That runs it to a stop. It can only be used down to the lower speed.'],
      ] }),
    ],
    level: 2,
    hints: ['All its energy is spin: ½Iω², with I = mk².', 'Find it at both speeds, with ω in rad/s. The difference is what it gives.', 'Power is energy for each second.'],
    steps: ($, sig) => {
      const r = store($);
      return [
        String.raw`$I = mk^2 = ${sig(r.I)}$ kg·m². $\omega_1 = ${sig($.n1 * RPM)}$ and $\omega_2 = ${sig($.n2 * RPM)}$ rad/s.`,
        String.raw`$\Delta T = \tfrac12I(\omega_1^2-\omega_2^2) = ${sig(r.E / 1e6)}$ MJ.`,
        String.raw`At ${sig($.P)} kW it lasts $${sig(r.t)}$ s. Down to half speed, a flywheel has given three quarters of its energy.`,
      ];
    },
    // Second: the generator's couple is P/ω. Step the rotor down with it, and add up the couple's work.
    second($) {
      const { I } = store($);
      const P = $.P * 1000;
      let [w, t, E] = [$.n1 * RPM, 0, 0];
      const dt = store($).t / 4000;
      const f = (x) => -P / (x * I);
      while (w > $.n2 * RPM && t < 1e5) {
        const k1 = f(w); const k2 = f(w + (dt / 2) * k1); const k3 = f(w + (dt / 2) * k2); const k4 = f(w + dt * k3);
        const next = w + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        const u = next < $.n2 * RPM ? (w - $.n2 * RPM) / (w - next) : 1;
        const mid = (w + w + u * (next - w)) / 2;
        E += (P / mid) * mid * dt * u;
        t += u * dt;
        w = next;
      }
      return { E: E / 1e6, t };
    },
    cases: [kase('Hibbeler §18.4', { m: 400, k: 0.3, n1: 6000, n2: 3000, P: 100 }, { E: (18 * (200 * PI) ** 2 * 0.75) / 1e6, t: (18 * (200 * PI) ** 2 * 0.75) / 1e5 })],
  }),

  problem({
    id: 'u7.18.climb', title: 'How far up it rolls', ...unit({ lab: null, src: 'Hibbeler §18.4', topics: ['rolling', 'energy'], principles: ['rigid-energy', 'rolling'] }),
    vars: { shape: ROUND, v: range(2, 6, 0.5, 'm/s'), theta: range(10, 35, 5, '°') },
    text: (T) => `A ${T.shape} rolls without slipping along a level floor at ${T.v} m/s and on up a ${T.theta}° slope. Find how far along the slope it goes if it rolls all the way. Then the slope is iced, so that it has no friction at all. How far does the same body go now?`,
    parts: [
      num('d', ($) => climb($).d, 'm', { label: 'along the rough slope', traps: [
        [($) => climb($).slip, 'Its spin has energy too, and rolling hands that to the climb. Use ½mv²(1 + k).'],
        [($) => climb($).d * sin($.theta * DEG), 'That is the height it gains. Divide by sin θ for the way along the slope.'],
      ] }),
      num('ice', ($) => climb($).slip, 'm', { label: 'along the iced slope', traps: [
        [($) => climb($).d, 'With no friction nothing slows its spin. The spin keeps its energy, so only ½mv² does the climbing.'],
      ] }),
    ],
    level: 2,
    hints: ['At the highest point of the rough slope it has stopped, both along the slope and in its spin.', 'On ice nothing has a moment about G. What happens to ω?', String.raw`Rough: $mgd\sin\theta = \tfrac12mv^2(1+k)$. Ice: the spin stays, so only $\tfrac12mv^2$ is used.`],
    steps: ($, sig) => {
      const r = climb($);
      return [
        String.raw`For this body $k = ${K_TEXT[$.shape]}$, so it arrives with $\tfrac12mv^2(1+k)$.`,
        String.raw`Rough: $d = \dfrac{v^2(1+k)}{2g\sin\theta} = ${sig(r.d)}$ m. Friction turns the spin into climb, and does no work itself.`,
        String.raw`Ice: no moment about $G$, so it keeps spinning. $d = \dfrac{v^2}{2g\sin\theta} = ${sig(r.slip)}$ m.`,
      ];
    },
    // Second: step each climb from its own force along the slope.
    second($) {
      const { k } = climb($);
      const go = (a) => { const r = march(() => -a, 0, $.v, (x, v) => v <= 0); return r.x; };
      return { d: go((G * sin($.theta * DEG)) / (1 + k)), ice: go(G * sin($.theta * DEG)) };
    },
    cases: [kase('Hibbeler §18.4', { shape: 'hoop', v: 4, theta: 30 }, { d: 32 / G, ice: 16 / G })],
  }),

  problem({
    id: 'u7.18.cart-brake', title: 'The brakes of a loaded cart', ...unit({ lab: null, src: 'Hibbeler §18.3, §18.4', topics: ['couple', 'rolling'], principles: ['rigid-energy', 'rolling', 'inertia'] }),
    vars: { M: range(150, 500, 50, 'kg'), mw: range(10, 30, 5, 'kg'), R: range(0.2, 0.4, 0.05, 'm'), v: range(2, 5, 0.5, 'm/s'), theta: range(3, 8, 1, '°'), d: range(3, 8, 0.5, 'm') },
    text: (T) => `A cart rolls down a ${T.theta}° slope at ${T.v} m/s. Its body and load are ${T.M} kg. Each of its four wheels is a solid disk of mass ${T.mw} kg and radius ${T.R} m. The brakes act on the two back wheels, each with the same steady couple, and the wheels roll without slipping. The cart must stop in ${T.d} m along the slope. Find the kinetic energy at the start, and the couple each brake needs.`,
    parts: [
      num('K', ($) => cart($).K, 'J', { label: 'kinetic energy at the start', traps: [
        [($) => 0.5 * cart($).all * $.v ** 2, 'The wheels spin as well as move along. A solid disk that rolls has ½ as much again.'],
        [($) => 0.5 * $.M * $.v ** 2, 'The four wheels move with the cart, and they spin.'],
      ] }),
      num('C', ($) => cart($).C, 'N·m', { label: 'couple on each braked wheel', traps: [
        [($) => (cart($).K * $.R) / (2 * $.d), 'The weight still works while the cart stops. Add mg d sin θ for all the mass.'],
        [($) => 2 * cart($).C, 'Two wheels have brakes, so they share the work.'],
        [($) => (cart($).K + cart($).U) / (2 * $.d), 'A couple’s work is Cθ, and the wheel turns θ = d/R.'],
      ] }),
    ],
    level: 3,
    hints: ['A rolling disk has ½mv² and ½(½mR²)(v/R)². Do that for all four.', 'What has to be taken away: the kinetic energy at the start, and what the weight adds on the way.', 'The brake is inside the wheel: its work is the couple times the angle the wheel turns, d/R.'],
    steps: ($, sig) => {
      const r = cart($);
      return [
        String.raw`$T_1 = \tfrac12\left(M + 4m_w + 4\cdot\tfrac12m_w\right)v^2 = \tfrac12(${sig(r.eff)})v^2 = ${sig(r.K)}$ J.`,
        String.raw`The weight adds $(${sig(r.all)})\,g\,d\sin\theta = ${sig(r.U)}$ J.`,
        String.raw`Each braked wheel turns $d/R = ${sig($.d / $.R)}$ rad, so $2C\,(d/R) = ${sig(r.K + r.U)}$ J.`,
        String.raw`$C = ${sig(r.C)}$ N·m. The road’s friction stops the cart, but it does no work where the wheels roll.`,
      ];
    },
    // Second: the deceleration for the stop, then the road's force on each kind of wheel from ΣF and ΣM.
    second($) {
      const a = $.v ** 2 / (2 * $.d);
      const al = a / $.R;
      const I = 0.5 * $.mw * $.R ** 2;
      const free = (I * al) / $.R; // the road drives a free wheel's spin down, pushing the cart on
      const need = cart($).all * a + cart($).all * G * sin($.theta * DEG);
      const braked = (need + 2 * free) / 2;
      const w = $.v / $.R;
      return { K: 0.5 * $.M * $.v ** 2 + 4 * (0.5 * $.mw * $.v ** 2 + 0.5 * I * w * w), C: braked * $.R + I * al };
    },
    cases: [kase('Hibbeler §18.4', { M: 200, mw: 20, R: 0.3, v: 3, theta: 5, d: 5 }, { K: 1440, C: ((1440 + 280 * G * 5 * sin(5 * DEG)) * 0.3) / 10 })],
  }),

  problem({
    id: 'u7.18.yoyo', title: 'A yo-yo down its string', ...unit({ lab: null, src: 'Hibbeler §17.5, §18.4', topics: ['energy', 'rolling'], principles: ['rigid-energy', 'rigid-newton', 'rolling'] }),
    vars: { m: range(0.06, 0.2, 0.01, 'kg'), r: range(5, 10, 1, 'mm'), k: range(18, 30, 2, 'mm'), h: range(0.6, 1.1, 0.1, 'm') },
    text: (T) => `A yo-yo of mass ${T.m} kg has a radius of gyration of ${T.k} mm. Its string unwinds from an axle of radius ${T.r} mm. It is let go from rest with the top of the string held still. Find its speed after it has gone down ${T.h} m, and the tension in the string.`,
    parts: [
      num('v', ($) => yoyo($).v, 'm/s', { label: 'speed', traps: [
        [($) => sqrt(2 * G * $.h), 'That is free fall. Most of a yo-yo’s energy goes into its spin.'],
        [($) => sqrt((2 * G * $.h) / (1 + ($.r / $.k) ** 2)), 'The ratio is the other way up: ½mk²(v/r)², so k²/r².'],
      ] }),
      num('T', ($) => yoyo($).T, 'N', { label: 'tension', traps: [
        [($) => $.m * G, 'It is speeding up downwards, so the string pulls with a little less than the weight.'],
        [($) => $.m * yoyo($).a, 'That is the net force, ma. The tension is mg − ma.'],
      ], tol: 0.005 }),
    ],
    level: 2,
    hints: ['The string does no work: the place where it leaves the axle is at rest for the instant.', 'The string ties spin to fall: v = ωr, with r the axle.', 'Find a from v² = 2ah. Then ΣF = ma for the whole yo-yo.'],
    steps: ($, sig) => {
      const q = yoyo($);
      return [
        String.raw`$mgh = \tfrac12mv^2\left(1 + k^2/r^2\right)$, with $k^2/r^2 = ${sig(q.q)}$.`,
        String.raw`$v = \sqrt{2gh/(1+k^2/r^2)} = ${sig(q.v)}$ m/s. All but ${sig(100 / (1 + q.q))}% of the energy is spin.`,
        String.raw`$a = v^2/2h = ${sig(q.a)}$ m/s², so $F = m(g-a) = ${sig(q.T)}$ N.`,
      ];
    },
    // Second: hunt for the tension that lets the string unwind without slipping, then step the fall.
    second($) {
      const [r, k] = [$.r / 1000, $.k / 1000];
      let [lo, hi] = [0, $.m * G];
      for (let i = 0; i < 80; i++) { const T = (lo + hi) / 2; if (G - T / $.m > ((T * r) / ($.m * k * k)) * r) lo = T; else hi = T; }
      const a = G - lo / $.m;
      const n = 4000;
      const dt = sqrt((2 * $.h) / a) / n;
      let v = 0;
      for (let i = 0; i < n; i++) v += a * dt;
      return { v, T: lo };
    },
    cases: [kase('Hibbeler §18.4', { m: 0.1, r: 8, k: 24, h: 1 }, { v: sqrt(1.962), T: 0.1 * 0.9 * G })],
  }),

  problem({
    id: 'u7.18.push-over', title: 'A push that tips a crate', ...unit({ lab: 'tipover', src: 'Hibbeler §18.5', topics: ['tipover'], principles: ['rigid-energy', 'inertia'] }),
    vars: { m: range(60, 200, 20, 'kg'), w: range(0.5, 1, 0.1, 'm'), H: range(1.4, 2.2, 0.2, 'm'), d: range(0.05, 0.2, 0.05, 'm'), f: choice([1.25, '25% more'], [1.5, '50% more'], [2, 'twice that']) },
    text: (T, $) => `A uniform ${T.m} kg crate, ${T.w} m wide and ${T.H} m tall, stands with one bottom edge against a kerb. A truck nudges it, square on and level, with a steady force. The place it pushes moves ${T.d} m before the truck stops, and then the crate is on its own. Find the least force that tips the crate over. If the truck pushes with ${T.f}, how fast is the crate turning as it stands on its edge?`,
    parts: [
      num('F', ($) => push($).F, 'N', { label: 'least force', traps: [
        [($) => ($.m * G * hypot($.w, $.H)) / 2 / $.d, 'G starts at half the height already. It only has to climb from H/2 to half the diagonal.'],
        [($) => (2 * push($).barrier) / $.d, 'The mass centre is at the middle, so the climb is half the difference between the diagonal and the height.'],
      ] }),
      num('omega', ($) => push($).over, 'rad/s', { label: 'turning, on its edge', traps: [
        [($) => push($).w0, 'That spends all the work on turning. The first part of it lifts the middle to the top.'],
        [($) => 2 * push($).over, 'I about the edge is ⅓m(w² + H²). About the middle it is only a quarter of that.'],
      ] }),
    ],
    level: 3,
    hints: ['The push’s work is F times the distance its point moves. The kerb does no work.', 'To tip, the work must lift G from H/2 to half the diagonal.', 'What is left of the work at the top is ½Iω² about the edge, with I = ⅓m(w² + H²).'],
    steps: ($, sig) => {
      const q = push($);
      return [
        String.raw`Half the diagonal is $r = ${sig(q.r)}$ m, so $G$ climbs $r - H/2 = ${sig(q.dh)}$ m.`,
        String.raw`$Fd = mg(r - H/2) = ${sig(q.barrier)}$ J gives $F = ${sig(q.F)}$ N.`,
        String.raw`With ${sig($.f)} times the force, $${sig(($.f - 1) * q.barrier)}$ J is left at the top.`,
        String.raw`$I = \tfrac13m(w^2+H^2) = ${sig(q.IO)}$ kg·m², so $\omega = ${sig(q.over)}$ rad/s.`,
      ];
    },
    // Second: hunt on the stepped motion for the energy that tips it, and read its speed at the top.
    second($) {
      const q = push($);
      const body = { m: $.m, h: q.h, b: q.b, kG: q.kG };
      let [lo, hi] = [0.05, 12];
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (tipRun({ ...body, w0: mid }).tips) hi = mid; else lo = mid; }
      const E = 0.5 * q.IO * hi * hi;
      const run = tipRun({ ...body, w0: hi * sqrt($.f) });
      return { F: E / $.d, omega: run.at(run.timeAt(q.phi0 / DEG)).omega };
    },
    sim: { scenario: 'box', setup(s, $) { const q = push($); Object.assign(s, { m: $.m, b: q.b, h: q.h, kG: q.kG, w0: q.w0 }); tiltTo(s, q.phi0 / DEG); }, read: (c, s, $) => ({ F: c.barrier / $.d, omega: c.wTop }) },
    cases: [kase('Hibbeler §18.5', { m: 100, w: 0.6, H: 1.6, d: 0.1, f: 2 }, { F: 1000 * G * (hypot(0.3, 0.8) - 0.8), omega: sqrt((2 * G * (hypot(0.3, 0.8) - 0.8)) / ((4 / 3) * 0.73)) })],
  }),

  problem({
    id: 'u7.18.axle-spring', title: 'A wheel pulled by a spring', ...unit({ lab: null, src: 'Hibbeler §17.5, §18.5', topics: ['spring', 'rolling'], principles: ['rigid-energy', 'rolling', 'rigid-newton'] }),
    vars: { shape: choice(['disk', 'solid disk'], ['sphere', 'solid ball']), m: range(2, 10, 1, 'kg'), ks: range(50, 200, 25, 'N/m'), x: range(0.1, 0.4, 0.05, 'm') },
    valid: ($) => axle($).mu < 1 && axle($).mu > 0.05,
    text: (T) => `A spring of stiffness ${T.ks} N/m runs level from a wall to the axle of a ${T.shape} of mass ${T.m} kg. The body stands on a level floor with the spring stretched ${T.x} m, and is let go from rest. It rolls without slipping. Find the speed of its centre when the spring is slack, and the least coefficient of friction that lets it roll all the way.`,
    parts: [
      num('v', ($) => axle($).v, 'm/s', { label: 'speed of its centre', traps: [
        [($) => $.x * sqrt($.ks / $.m), 'The spring’s energy also spins the body. Use ½mv²(1 + k).'],
        [($) => sqrt(($.ks * $.x) / ($.m * (1 + axle($).k))), 'The spring holds ½kx², with x squared.'],
      ] }),
      num('mu', ($) => axle($).mu, '', { label: 'least friction', traps: [
        [($) => ($.ks * $.x) / ($.m * G), 'Friction does not have to hold the whole pull. It only has to turn the body: f R = Iα.'],
        [($) => ($.ks * $.x) / ((1 + axle($).k) * $.m * G), 'That is the net force, ma. Friction is Iα/R, which is k times ma.'],
      ] }),
    ],
    level: 3,
    hints: ['Friction does no work where the body rolls, so the spring’s energy is all in the motion when it is slack.', 'Friction is largest where the pull is largest: at the start.', String.raw`At the start $k_sx - f = ma$ and $f = kma$, so $f$ is $k/(1+k)$ of the pull.`],
    steps: ($, sig) => {
      const r = axle($);
      return [
        String.raw`$\tfrac12k_sx^2 = \tfrac12mv^2(1+k)$, with $k = ${K_TEXT[$.shape]}$. So $v = x\sqrt{\dfrac{k_s}{m(1+k)}} = ${sig(r.v)}$ m/s.`,
        String.raw`At the start the pull is $${sig($.ks * $.x)}$ N. Friction takes $\dfrac{k}{1+k}$ of it: $${sig(r.mu * $.m * G)}$ N.`,
        String.raw`The floor pushes up with $mg = ${sig($.m * G)}$ N, so $\mu = ${sig(r.mu)}$.`,
      ];
    },
    // Second: solve a and f as a pair at each place, step to the slack spring, and keep the largest f.
    second($) {
      const { k } = axle($);
      const pair = (x) => { const [a1, b1, c1, a2, b2, c2] = [$.m, 1, $.ks * x, k * $.m, -1, 0]; const D = a1 * b2 - b1 * a2; return [(c1 * b2 - b1 * c2) / D, (a1 * c2 - c1 * a2) / D]; };
      let most = 0;
      const r = march((x) => { const [a, f] = pair(x); most = max(most, f); return -a; }, $.x, 0, (x) => x <= 0);
      return { v: abs(r.v), mu: most / ($.m * G) };
    },
    cases: [kase('Hibbeler §18.5', { shape: 'disk', m: 5, ks: 120, x: 0.25 }, { v: 1, mu: 10 / (5 * G) })],
  }),

  problem({
    id: 'u7.18.slope-pulley', title: 'A block that drags another up a slope', ...unit({ lab: null, src: 'Hibbeler §18.4', topics: ['energy', 'couple'], principles: ['rigid-energy', 'constraint', 'inertia'] }),
    vars: { A: range(4, 12, 1, 'kg'), B: range(6, 16, 1, 'kg'), M: range(3, 10, 1, 'kg'), theta: range(20, 40, 5, '°'), mu: range(0.1, 0.3, 0.05, ''), d: range(0.5, 2, 0.25, 'm') },
    valid: ($) => drag($).net > 0.15 * $.B * G,
    text: (T) => String.raw`Block A, ${T.A} kg, stands on a ${T.theta}° slope with $\mu_k=${T.mu}$. A cord runs from it up the slope, over a pulley at the top, and down to block B, ${T.B} kg, which hangs free. The pulley is a solid disk of mass ${T.M} kg, and the cord does not slip on it. They are let go from rest. Find the energy that friction takes while B drops ${T.d} m, and the speed of the blocks then.`,
    parts: [
      num('rub', ($) => drag($).rub * $.d, 'J', { label: 'taken by friction', traps: [
        [($) => $.mu * $.A * G * $.d, 'The slope pushes back with mg cos θ, not the whole weight.'],
        [($) => $.mu * $.A * G * sin($.theta * DEG) * $.d, 'The push of the slope is mg cos θ. The part mg sin θ runs down it.'],
      ] }),
      num('v', ($) => drag($).v, 'm/s', { label: 'speed of the blocks', traps: [
        [($) => sqrt((2 * drag($).net * $.d) / ($.A + $.B)), 'The pulley turns, and that takes energy: ½(½MR²)(v/R)² = ¼Mv².'],
        [($) => sqrt((2 * drag($).net * $.d) / ($.A + $.B + $.M)), 'A solid disk has I = ½MR², so it counts as half its mass.'],
        [($) => sqrt((2 * ($.B * G - drag($).rub) * $.d) / drag($).eff), 'Block A climbs d sin θ, and that takes energy too.'],
      ] }),
    ],
    level: 2,
    hints: ['Take the blocks, the cord and the pulley as one system. The cord’s pulls cancel.', 'B drops d. A climbs d sin θ. Friction acts all along d.', 'All three share one v. The disk’s radius cancels: ½(½MR²)(v/R)² = ¼Mv².'],
    steps: ($, sig) => {
      const r = drag($);
      return [
        String.raw`Friction: $\mu m_Ag\cos\theta\,d = ${sig(r.rub * $.d)}$ J.`,
        String.raw`Weights: $m_Bgd - m_Agd\sin\theta = ${sig(($.B * G - r.up) * $.d)}$ J.`,
        String.raw`$T = \tfrac12\left(m_A+m_B+\tfrac12M\right)v^2 = \tfrac12(${sig(r.eff)})v^2$.`,
        String.raw`$v = ${sig(r.v)}$ m/s.`,
      ];
    },
    // Second: hunt for the acceleration at which the two cord pulls differ by what turns the pulley, then step it.
    second($) {
      const r = drag($);
      let [lo, hi] = [0, G];
      for (let i = 0; i < 80; i++) { const a = (lo + hi) / 2; const [TB, TA] = [$.B * (G - a), $.A * a + r.up + r.rub]; if (TB - TA > 0.5 * $.M * a) lo = a; else hi = a; }
      let [x, v, U] = [0, 0, 0];
      const n = 4000;
      const dt = sqrt((2 * $.d) / lo) / n;
      for (let i = 0; i < n; i++) { const dx = v * dt + 0.5 * lo * dt * dt; x += dx; v += lo * dt; U += r.rub * dx; }
      return { rub: U, v };
    },
    cases: [kase('Hibbeler §18.4', { A: 10, B: 12, M: 8, theta: 30, mu: 0.2, d: 1 }, { rub: 2 * G * cos(PI / 6), v: sqrt((2 * (7 * G - 2 * G * cos(PI / 6))) / 26) })],
  }),

  problem({
    id: 'u7.18.slide-or-roll', title: 'Rolling against sliding', kind: 'conceptual', ...unit({ lab: 'race', src: 'Hibbeler §18.5', topics: ['race'], principles: ['rigid-energy', 'rolling'] }),
    vars: { shape: ROUND, ask: choice(['speed', 'Which is moving faster at the bottom?'], ['energy', 'Which has more kinetic energy at the bottom?']) },
    text: (T, $) => `A ${T.shape} rolls without slipping down a slope. A block of the same mass slides down a slope of the same height that has no friction. Both start from rest. ${T.ask}`,
    parts: [
      pick('who', 'at the bottom', [
        ['block', 'the block', 'The block does not spin, so all of its energy is in its speed. But both were given the same energy.'],
        ['round', 'the rolling body', 'The rolling body splits the same energy between moving and spinning, so its speed is lower.'],
        ['same', 'neither', 'Friction does no work on a body that rolls, so both have mgh. They do not share it out alike.'],
      ], ($) => ($.ask === 'speed' ? 'block' : 'same')),
    ],
    level: 1,
    hints: ['Which forces do work on each body?', 'The energy is the same. Where does it go?'],
    steps: ($) => ['Only the weight does work on each: mgh. Friction on the rolling body acts where nothing moves.', $.ask === 'speed' ? 'The rolling body puts part of it in spin, so the block is faster.' : 'So both arrive with the same kinetic energy. The rolling body has part of it in spin.'],
    second($) {
      const k = ROLL_K[$.shape];
      const run = (j) => { const r = march(() => (G * 0.5) / (1 + j), 0, 0, (x) => x >= 2); return { v: r.v, E: 0.5 * r.v ** 2 * (1 + j) }; };
      const [a, b] = [run(0), run(k)];
      const [p, q] = $.ask === 'speed' ? [a.v, b.v] : [a.E, b.E];
      return { who: abs(p - q) < 1e-2 * p ? 'same' : p > q ? 'block' : 'round' };
    },
    sim: { scenario: 'block', setup(s, $) { s.kB = ROLL_K[$.shape]; rollTo(s, s.kB); } },
    cases: [kase('Hibbeler §18.5', { shape: 'sphere', ask: 'speed' }, { who: 'block' })],
  }),

  problem({
    id: 'u7.18.bar-change', title: 'One change to a falling bar', kind: 'conceptual', ...unit({ lab: 'linkage', src: 'Hibbeler §18.5', topics: ['bar'], principles: ['rigid-energy', 'inertia'] }),
    vars: { change: choice(...Object.entries(BAR).map(([k, b]) => [k, b.text])) },
    text: (T) => `A uniform bar on a pin is let go level, and passes its lowest point turning at ω. Now suppose ${T.change}. How does ω at the lowest point change?`,
    parts: [
      pick('omega', 'ω at the lowest point', [
        ['bigger', 'it is bigger', 'ω grows when the drop gives more energy for each unit of inertia.'],
        ['same', 'it is the same', 'ω stays only if the energy and the inertia grow in the same ratio.'],
        ['smaller', 'it is smaller', 'ω falls when the inertia grows more than the energy.'],
      ], ($) => barShift($.change)),
    ],
    level: 2,
    hints: ['Set the energy the weight gives equal to ½Iω².', 'Does the change alter the energy, the inertia, or both? In what ratio?'],
    steps: ($) => [String.raw`For the bar alone, $mgL/2 = \tfrac12\cdot\tfrac13mL^2\,\omega^2$, so $\omega = \sqrt{3g/L}$.`, BAR[$.change].why],
    second($) {
      // The energy route, against the stepped fall that picks the answer.
      const w = ({ M, L, from, mb }) => sqrt((2 * G * (M * L / 2 + mb * L) * (1 - cos(from * DEG))) / ((M / 3 + mb) * L * L));
      const [a, b] = [w(BAR[$.change]), sqrt(3 * G)];
      return { omega: abs(a - b) < 1e-9 ? 'same' : a > b ? 'bigger' : 'smaller' };
    },
    sim: { scenario: 'bar', setup(s, $) { const b = BAR[$.change]; Object.assign(s, { mass: 4 * b.M, length: 0.75 * b.L, from: b.from }); fallTo(s, 0); } },
    cases: [kase('Hibbeler §18.5', { change: 'heavy' }, { omega: 'same' })],
  }),

  problem({
    id: 'u7.18.about-where', title: 'All the kinetic energy in one term', kind: 'conceptual', ...unit({ lab: null, src: 'Hibbeler §18.1', topics: ['linkage', 'energy'], principles: ['rigid-energy'] }),
    vars: { body: choice(...Object.entries(ABOUT).map(([k, b]) => [k, b.text])) },
    text: (T) => `Take ${T.body}. About which point can you write its whole kinetic energy as one term, ½Iω²?`,
    parts: [
      pick('at', 'the point', [
        ['G', 'its mass centre', 'About G you need two terms, ½mv² and ½Iω², unless G is at rest.'],
        ['contact', 'its lowest point', 'One term is enough about a point of the body that is at rest. A rolling wheel’s contact is.'],
        ['top', 'its highest point', 'One term is enough about a point of the body that is at rest. The pin at the top of a bar is.'],
        ['none', 'no point: it is not turning', 'A body that does not turn has only ½mv². All of its points move alike.'],
      ], ($) => ABOUT[$.body].at),
    ],
    level: 1,
    hints: ['The one term works about the instantaneous centre: the point of the body with no velocity.', 'Is the body turning at all? Which of its points is at rest?'],
    steps: ($) => [String.raw`Every body has $T = \tfrac12mv_G^2 + \tfrac12I_G\omega^2$. About a point at rest the two fold into $\tfrac12I\omega^2$, by the parallel-axis theorem.`, { wheel: 'A wheel that rolls has its contact at rest.', skid: 'A locked wheel has ω = 0. Every point moves at the same speed, so there is only ½mv².', bar: 'The pin holds the top of the bar still.' }[$.body]],
    second: ($) => ({ at: ['contact', 'top', 'G'].find((p) => ABOUT[$.body].v(p) === 0) ?? 'none' }),
    cases: [kase('Hibbeler §18.1', { body: 'wheel' }, { at: 'contact' })],
  }),

  problem({
    id: 'u7.18.steeper', title: 'A steeper ramp', kind: 'conceptual', ...unit({ lab: 'race', src: 'Hibbeler §18.5', topics: ['race', 'energy'], principles: ['rigid-energy', 'rolling'] }),
    vars: { shape: ROUND, keep: choice(['rise', 'the same height'], ['length', 'the same length along the slope']) },
    text: (T) => `A ${T.shape} rolls from rest down a ramp. The ramp is then rebuilt steeper, with ${T.keep}. How do the speed at the bottom and the time to get there change?`,
    parts: [
      pick('v', 'speed at the bottom', [
        ['bigger', 'higher', 'It is higher only if the body drops farther.'],
        ['same', 'the same', 'The speed depends on the drop and on k, and not on the angle.'],
        ['smaller', 'lower', 'A steeper ramp never makes the drop smaller here.'],
      ], ($) => ($.keep === 'rise' ? 'same' : 'bigger')),
      pick('t', 'time to the bottom', [
        ['bigger', 'longer', 'A steeper ramp speeds the body up harder.'],
        ['same', 'the same', 'The acceleration g sin θ/(1 + k) grows with the angle, so the time changes.'],
        ['smaller', 'shorter', 'It speeds up harder, and the way is no longer than before.'],
      ], () => 'smaller'),
    ],
    level: 2,
    hints: ['The speed at the bottom comes from mgh. Did h change?', 'The time comes from the acceleration and the length.'],
    steps: ($) => [String.raw`$v = \sqrt{2gh/(1+k)}$ has the height in it, and no angle.`, $.keep === 'rise' ? 'The height is the same, so the speed is. The ramp is shorter and steeper, so the time is less.' : 'At the same length a steeper ramp starts higher, so the speed is higher and the time is less.'],
    second($) {
      const k = ROLL_K[$.shape];
      const run = (th, D) => { const r = march(() => (G * sin(th)) / (1 + k), 0, 0, (x) => x >= D, 1e-4); return r; };
      const a = run(20 * DEG, 2);
      const b = run(40 * DEG, $.keep === 'rise' ? (2 * sin(20 * DEG)) / sin(40 * DEG) : 2);
      const say = (p, q) => (abs(p - q) < 5e-3 * p ? 'same' : q > p ? 'bigger' : 'smaller');
      return { v: say(a.v, b.v), t: say(a.t, b.t) };
    },
    sim: { scenario: 'two', setup(s, $) { const k = ROLL_K[$.shape]; Object.assign(s, { kA: k, kB: k, theta: 20, distance: 2 }); rollTo(s, k); } },
    cases: [kase('Hibbeler §18.5', { shape: 'disk', keep: 'rise' }, { v: 'same', t: 'smaller' })],
  }),

  problem({
    id: 'u7.18.shove-scale', title: 'A harder shove', kind: 'conceptual', ...unit({ lab: 'tipover', src: 'Hibbeler §18.5', topics: ['tipover', 'energy'], principles: ['rigid-energy'] }),
    vars: { f: choice([2, 'twice'], [3, 'three times'], [0.5, 'half']) },
    text: (T) => `A shove starts a tall cabinet turning about one foot. It rocks up, and its mass centre rises a height y before the cabinet comes back. A second shove starts it turning ${T.f} as fast, and it comes back again. How high does the mass centre rise this time?`,
    parts: [
      pick('y', 'it rises', [
        ['f', 'by the same factor as the speed', 'The energy goes as ω², not as ω.'],
        ['f2', 'by the square of that factor', 'The rise is the energy over mg, and the energy goes as ω².'],
        ['root', 'by the square root of that factor', 'It is the other way round: the speed goes as the square root of the rise.'],
        ['same', 'to the same height', 'The height at which it would tip is fixed by its shape. The height it reaches depends on the shove.'],
      ], () => 'f2'),
    ],
    level: 1,
    hints: ['The kinetic energy at the start turns into height.', '½Iω² = mgy.'],
    steps: ($, sig) => [String.raw`$\tfrac12I_O\omega_0^2 = mgy$, so $y$ goes as $\omega_0^2$.`, String.raw`The factor ${sig($.f)} in the speed is ${sig($.f ** 2)} in the rise.`],
    second($) {
      const rise = (w0) => { const r = tipRun({ m: 1, h: 4, b: 3, kG: 2.5, w0 }); return r.at(r.T / 2).rise; };
      const q = rise(0.2 * $.f) / rise(0.2);
      return { y: Object.entries({ f: $.f, f2: $.f ** 2, root: sqrt($.f), same: 1 }).find(([, x]) => abs(q - x) < 1e-3 * x)?.[0] };
    },
    sim: { scenario: 'wide', setup(s, $) { s.w0 = 0.2 * $.f; tiltTo(s, 90); } },
    cases: [kase('Hibbeler §18.5', { f: 2 }, { y: 'f2' })],
  }),
];

export default chains;

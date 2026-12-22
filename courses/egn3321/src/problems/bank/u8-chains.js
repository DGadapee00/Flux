/**
 * Unit 8, problems that join two ideas: a child who jumps on a turning platform, a clutch, a brake, a motor that builds
 * up, a cue ball, a ball that slides and then rolls, a wheel at a kerb, a crate at a kerb, a wheel turned over on a
 * stool, a bar that must swing far enough, a bar that catches on a hook, and a spacecraft that slows its spin. Then six
 * questions with no sums. Each second method steps the forces in time or solves the impulses as unknowns.
 */
import { tip, tipCritical } from '@flux/subjects/mechanics/energy-runs.js';
import { blow, blowRun, pullRun } from '@flux/subjects/mechanics/rigid-momentum-runs.js';
import { solveLinear } from '@flux/subjects/mechanics/rigid-momentum.js';
import { pulled, struck } from '../../scene/instants.js';
import { G, choice, kase, num, problem, range } from '../kit.js';

const { PI, abs, asin, cos, hypot, sign, sin, sqrt } = Math;
const DEG = PI / 180;
const RPM = PI / 30;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const unit = (extra) => ({ exam: 'u8', ch: '19', ...extra });
/** Hunt for where f crosses zero between lo and hi. */
function hunt(f, lo, hi, n = 50) {
  const up = f(hi) > f(lo);
  for (let i = 0; i < n; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0 === up) hi = mid; else lo = mid; }
  return (lo + hi) / 2;
}

const jump = ($) => {
  const I0 = 0.5 * $.M * $.R ** 2;
  const I = I0 + $.m * $.R ** 2;
  const way = $.way === 'with' ? 1 : -1;
  const H = I0 * $.w + way * $.m * $.v * $.R;
  const w = H / I;
  const before = 0.5 * I0 * $.w ** 2 + 0.5 * $.m * $.v ** 2;
  return { I0, I, way, H, w, before, lost: before - 0.5 * I * w * w };
};
const clutch = ($) => {
  const [IA, IB] = [0.5 * $.mA * $.rA ** 2, 0.5 * $.mB * $.rB ** 2];
  const [a, b] = [$.nA * RPM, $.other === 'still' ? 0 : -$.nB * RPM];
  const w = (IA * a + IB * b) / (IA + IB);
  return { IA, IB, a, b, w, heat: 0.5 * IA * a * a + 0.5 * IB * b * b - 0.5 * (IA + IB) * w * w };
};
const brake = ($) => { const I = $.m * $.k ** 2; const w = $.n * RPM; const C = 2 * $.mu * $.N * $.R; const t = (I * w) / C; return { I, w, C, t, turns: (w * t) / (4 * PI) }; };
const build = ($) => { const I = $.m * $.k ** 2; const rise = 0.5 * $.M * $.t1; const w1 = rise / I; return { I, rise, w1, w2: w1 + ($.M * $.t2) / I }; };
const KS = { ball: 0.4, disk: 0.5, hoop: 1 };
const FRAC = { ball: String.raw`\tfrac25`, disk: String.raw`\tfrac12`, hoop: '1' };
const cue = ($) => { const k = KS[$.shape]; return { k, h: $.R * (1 + k), v: $.P / $.m }; };
const settle = ($) => { const k = KS[$.shape]; return { k, v: $.v / (1 + k), share: (100 * k) / (1 + k) }; };
const kerb = ($) => { const k = KS[$.shape]; const need = sqrt((2 * G * $.h) / (1 + k)) / $.R; const keep = ((1 + k) * $.R - $.h) / ((1 + k) * $.R ** 2); return { k, need, keep, v: need / keep, after: $.v * keep }; };
const crate = ($) => {
  const [b, h] = [$.w / 2, $.H / 2];
  const q = tip({ m: $.m, b, h, kG: hypot(b, h) / sqrt(3), w0: 1 });
  return { ...q, b, h, w: ($.m * $.v * h) / q.IO, vMin: (q.IO * q.omegaC) / ($.m * h) };
};
const stool = ($) => { const h = $.mw * $.k ** 2 * $.n * RPM; const turn = $.to === 'over' ? 2 : 1; return { Iw: $.mw * $.k ** 2, h, turn, w: (turn * h) / $.I }; };
const reach = ($) => {
  const IO = ($.M * $.L ** 2) / 3;
  const w = sqrt((2 * (($.M * G * $.L) / 2) * (1 - cos($.phi * DEG))) / IO);
  return { IO, w, u: (w * (IO + $.m * $.L ** 2)) / ($.m * $.L * (1 + $.e)) };
};
const hook = ($) => { const v = sqrt(2 * G * $.h); return { v, w: (3 * v) / (2 * $.L), J: ($.m * v) / 4, lost: ($.m * v * v) / 8 }; };
const craft = ($) => {
  const I1 = $.I0 + 2 * $.m * $.r1 ** 2;
  const I2 = (I1 * $.w1) / $.w2;
  const r = sqrt((I2 - $.I0) / (2 * $.m));
  return { I1, I2, r, F: $.m * $.w2 ** 2 * r };
};

/** What happens to a turntable, worked out body by body. */
const TABLE = {
  drop: { text: 'you let a lump of clay fall straight down on to it, away from the centre, and it sticks', out: 'falls' },
  release: { text: 'a weight that was riding near its edge comes loose and slides off', out: 'same' },
  walk: { text: 'a beetle that was riding near its edge walks in to the centre', out: 'rises' },
};
/** The turntable in small steps, with the push between it and the other body as the only force. */
function table(what) {
  const [I0, m, r] = [2, 1, 0.8];
  if (what === 'release') return 3; // nothing pushes sideways on either body as they part
  if (what === 'walk') return pullRun({ I0, m: m / 2, r1: r, r2: 0.001, w1: 3 }).at(99).w;
  // The clay has no sideways speed. Friction drags it up to the table's, and drags the table down.
  let [w, v] = [3, 0];
  const dt = 1e-4;
  while (v < w * r) { v += (5 / m) * dt; w -= ((5 * r) / I0) * dt; }
  return w;
}
/** Where a short blow leaves the pin, on a uniform bar. */
const PLACE = { near: [0.3, 'a little below the pin'], two: [2 / 3, 'two thirds of the way down'], end: [1, 'at its lower end'] };
const pinWay = (d) => { const { J, P } = blow({ kind: 'pin', M: 3, L: 1, m: 0.4, u: 5, d, e: 0.5 }); return abs(J) < 1e-9 * P ? 'none' : J > 0 ? 'with' : 'against'; };
const EVENTS = {
  hook: { text: 'A level bar falls flat, and one end catches on a fixed hook.', at: 'touch', why: 'The hook’s impulse is large and unknown. It acts at the hook, so it has no moment about the hook.' },
  kerb: { text: 'A crate slides along the floor, and its lower edge meets a kerb.', at: 'touch', why: 'The kerb’s impulse is large and unknown. It acts at the edge, so it has no moment about the edge.' },
  ice: { text: 'Two pucks on smooth ice collide off centre and stick.', at: 'any', why: 'Nothing outside pushes the pair sideways, so angular momentum about any fixed point is kept.' },
};

const chains = [
  problem({
    id: 'u8.19.jump-on', title: 'A child jumps on a turning platform', ...unit({ lab: null, src: 'Hibbeler §19.3', topics: ['spin'], principles: ['angular-cons', 'rigid-energy'] }),
    vars: { way: choice(['with', 'in the direction the rim is moving'], ['against', 'against the direction the rim is moving']), M: range(80, 200, 10, 'kg'), R: range(1.2, 2, 0.1, 'm'), w: range(1, 3, 0.25, 'rad/s'), m: range(25, 45, 5, 'kg'), v: range(2, 5, 0.5, 'm/s') },
    valid: ($) => { const q = jump($); return abs(q.w) > 0.15 * $.w && abs(q.w - $.w) > 0.1 * $.w && q.lost > 0.08 * q.before; },
    text: (T) => `A playground platform is a uniform ${T.M} kg disk of radius ${T.R} m. It turns freely at ${T.w} rad/s. A ${T.m} kg child runs along the edge at ${T.v} m/s, ${T.way}, jumps on at the rim and holds on. Find how fast the platform turns then, positive in its first direction, and the kinetic energy lost.`,
    parts: [
      num('w', ($) => jump($).w, 'rad/s', { label: 'the platform turns at', traps: [
        [($) => (jump($).I0 * $.w) / jump($).I, 'The child was moving, so the child brings angular momentum too: ±mvR.'],
        [($) => jump($).H / jump($).I0, 'The child now turns with the platform. Add mR² to its inertia.'],
        [($) => (jump($).I0 * $.w - jump($).way * $.m * $.v * $.R) / jump($).I, 'Check the sign of mvR. It counts as positive only when the child runs the way the rim moves.'],
      ] }),
      num('lost', ($) => jump($).lost, 'J', { label: 'energy lost', traps: [
        [($) => 0.5 * jump($).I0 * $.w ** 2 - 0.5 * jump($).I * jump($).w ** 2, 'The child had kinetic energy before the jump: ½mv².'],
        [($) => jump($).before - 0.5 * jump($).I0 * jump($).w ** 2, 'The child is still moving afterwards. Use the inertia of both.'],
      ] }),
    ],
    level: 2,
    hints: ['The axle pushes on the platform during the jump. About which point does that push have no moment?', String.raw`A child running along the rim has angular momentum $mvR$ about the axle.`, 'Then compare the kinetic energies before and after.'],
    steps: ($, sig) => { const q = jump($); return [
      String.raw`$I_0 = \tfrac12MR^2 = ${sig(q.I0)}$ kg·m², and with the child $I = I_0 + mR^2 = ${sig(q.I)}$ kg·m².`,
      String.raw`About the axle, $H = I_0\omega_1 ${q.way > 0 ? '+' : '-'} mvR = ${sig(q.H)}$ kg·m²/s, so $\omega_2 = H/I = ${sig(q.w)}$ rad/s.`,
      String.raw`Before: $\tfrac12I_0\omega_1^2 + \tfrac12mv^2 = ${sig(q.before)}$ J. After: $\tfrac12I\omega_2^2 = ${sig(0.5 * q.I * q.w ** 2)}$ J. Lost: $${sig(q.lost)}$ J.`,
    ]; },
    // Second: a steady grip between shoe and rim brings the two to one speed. The heat is the grip times the slip.
    second($) {
      const q = jump($);
      const F = 200 * sign(q.way * $.v - $.w * $.R);
      let [v, w, heat] = [q.way * $.v, $.w, 0];
      const n = 20000;
      const T = (v - w * $.R) / (F / $.m + (F * $.R ** 2) / q.I0);
      for (let i = 0; i < n; i++) { const dt = T / n; const mid = v - w * $.R - (F / $.m + (F * $.R ** 2) / q.I0) * (dt / 2); heat += F * mid * dt; v -= (F / $.m) * dt; w += ((F * $.R) / q.I0) * dt; }
      return { w, lost: heat };
    },
    cases: [kase('Hibbeler §19.3', { way: 'with', M: 100, R: 2, w: 1, m: 25, v: 4 }, { w: 4 / 3, lost: 300 - 800 / 3 })],
  }),

  problem({
    id: 'u8.19.clutch', title: 'A clutch closes', ...unit({ lab: null, src: 'Hibbeler §19.3', topics: ['spin', 'rigid-momentum'], principles: ['angular-cons', 'rigid-energy'] }),
    vars: { other: choice(['still', 'at rest'], ['back', 'turning the other way']), mA: range(4, 12, 1, 'kg'), rA: range(0.12, 0.24, 0.02, 'm'), nA: range(600, 1800, 100, 'rpm'), mB: range(4, 12, 1, 'kg'), rB: range(0.12, 0.24, 0.02, 'm'), nB: range(200, 600, 100, 'rpm') },
    valid: ($) => { const q = clutch($); return q.w > 0.12 * q.a && abs(q.IA - q.IB) > 0.12 * q.IA; },
    text: (T, $) => `Two solid disks sit on one line of shafts that turn freely. Disk A, ${T.mA} kg and ${T.rA} m in radius, turns at ${T.nA} rpm. Disk B, ${T.mB} kg and ${T.rB} m in radius, is ${$.other === 'still' ? 'at rest' : `turning the other way at ${T.nB} rpm`}. A clutch presses them together until they turn as one. Find the speed they reach and the heat made in the clutch.`,
    parts: [
      num('w', ($) => clutch($).w, 'rad/s', { label: 'they reach', traps: [
        [($) => clutch($).w / RPM, 'That is in rpm. The question asks for rad/s.'],
        [($) => { const q = clutch($); return sqrt((q.IA * q.a ** 2 + q.IB * q.b ** 2) / (q.IA + q.IB)); }, 'That keeps the kinetic energy. The faces slip and make heat. The angular momentum is what stays.'],
        [($) => { const q = clutch($); return ($.mA * q.a + $.mB * q.b) / ($.mA + $.mB); }, 'Weigh the speeds by I = ½mr², not by mass alone.'],
      ] }),
      num('heat', ($) => clutch($).heat, 'J', { label: 'heat in the clutch', traps: [
        [($) => 0.5 * clutch($).IA * (clutch($).a ** 2 - clutch($).w ** 2), 'That is what disk A loses. Disk B’s energy changes too.'],
        [($) => 2 * clutch($).heat, 'A solid disk has I = ½mr².'],
      ] }),
    ],
    level: 2,
    hints: ['The clutch turns one disk back and the other forward by the same amount. What does that leave for the pair?', String.raw`$I_A\omega_A + I_B\omega_B = (I_A + I_B)\,\omega$, with a sign on each.`, 'The heat is the kinetic energy that has gone.'],
    steps: ($, sig) => { const q = clutch($); return [
      String.raw`$I_A = ${sig(q.IA)}$ and $I_B = ${sig(q.IB)}$ kg·m². The speeds are $${sig(q.a)}$ and $${sig(q.b)}$ rad/s.`,
      String.raw`$\omega = (I_A\omega_A + I_B\omega_B)/(I_A + I_B) = ${sig(q.w)}$ rad/s.`,
      String.raw`The heat is $\tfrac12I_A\omega_A^2 + \tfrac12I_B\omega_B^2 - \tfrac12(I_A + I_B)\omega^2 = ${sig(q.heat)}$ J.`,
    ]; },
    // Second: a steady couple in the clutch until the slip is gone. The heat is the couple times the angle slipped.
    second($) {
      const q = clutch($);
      const C = 40;
      const n = 20000;
      const dt = (q.a - q.b) / (C / q.IA + C / q.IB) / n;
      let [a, b, heat] = [q.a, q.b, 0];
      for (let i = 0; i < n; i++) { const [a2, b2] = [a - (C / q.IA) * dt, b + (C / q.IB) * dt]; heat += C * ((a - b + a2 - b2) / 2) * dt; [a, b] = [a2, b2]; }
      return { w: a, heat };
    },
    cases: [kase('Hibbeler §19.3', { other: 'still', mA: 8, rA: 0.2, nA: 1200, mB: 8, rB: 0.1, nB: 300 }, { w: 32 * PI, heat: 0.5 * 0.16 * (40 * PI) ** 2 * 0.2 })],
  }),

  problem({
    id: 'u8.19.brake-time', title: 'How long the brake takes', ...unit({ lab: null, src: 'Hibbeler §19.2', topics: ['rigid-momentum'], principles: ['rigid-momentum', 'inertia'] }),
    vars: { m: range(8, 30, 2, 'kg'), k: range(0.12, 0.24, 0.02, 'm'), n: range(600, 1800, 100, 'rpm'), R: range(0.08, 0.16, 0.02, 'm'), mu: range(0.3, 0.5, 0.05), N: range(100, 400, 20, 'N') },
    text: (T) => `A ${T.m} kg rotor with radius of gyration ${T.k} m turns at ${T.n} rpm. A disc brake squeezes it between two pads, ${T.R} m from the axle. Each pad presses with ${T.N} N, and the coefficient of kinetic friction is ${T.mu}. Find the time it takes to stop and the number of turns it makes.`,
    parts: [
      num('t', ($) => brake($).t, 's', { label: 'time to stop', traps: [
        [($) => 2 * brake($).t, 'Two pads press, one on each side. Each gives μN.'],
        [($) => brake($).t / RPM, 'Turn rpm into rad/s first.'],
        [($) => 0.5 * brake($).t, 'With a radius of gyration, I = mk². There is no half.'],
      ] }),
      num('turns', ($) => brake($).turns, 'turns', { label: 'turns while it stops', traps: [
        [($) => 2 * brake($).turns, 'It slows steadily, so its mean speed is half of the first.'],
        [($) => 2 * PI * brake($).turns, 'That is the angle in radians. One turn is 2π.'],
      ] }),
    ],
    level: 1,
    hints: ['You know the moment and want a time. Which method has time in it?', String.raw`$I\omega - Ct = 0$, where $C$ is the friction of both pads times its arm.`, 'The speed falls steadily, so the mean speed is half the first one.'],
    steps: ($, sig) => { const q = brake($); return [
      String.raw`$I = mk^2 = ${sig(q.I)}$ kg·m² and $\omega = ${sig(q.w)}$ rad/s.`,
      String.raw`$C = 2\mu NR = ${sig(q.C)}$ N·m, so $t = I\omega/C = ${sig(q.t)}$ s.`,
      String.raw`The angle is $\tfrac12\omega t = ${sig(0.5 * q.w * q.t)}$ rad, or ${sig(q.turns)} turns.`,
    ]; },
    // Second: the work of the friction over the angle, and the steps in time.
    second($) {
      const q = brake($);
      const turns = (0.5 * q.I * q.w ** 2) / q.C / (2 * PI);
      let [w, t] = [q.w, 0];
      const dt = 1e-4;
      const a = q.C / q.I;
      while (w > a * dt) { w -= a * dt; t += dt; }
      return { t: t + w / a, turns };
    },
    cases: [kase('Hibbeler §19.2', { m: 10, k: 0.2, n: 1200, R: 0.1, mu: 0.4, N: 200 }, { t: PI, turns: 10 * PI })],
  }),

  problem({
    id: 'u8.19.build-up', title: 'A motor that builds up', ...unit({ lab: null, src: 'Hibbeler §19.2', topics: ['rigid-momentum'], principles: ['rigid-momentum'] }),
    vars: { m: range(10, 40, 5, 'kg'), k: range(0.15, 0.3, 0.05, 'm'), M: range(5, 25, 5, 'N·m'), t1: range(1, 4, 0.5, 's'), t2: range(1, 5, 0.5, 's') },
    valid: ($) => abs($.t1 - $.t2) > 0.4 && abs($.t2 - 0.5 * $.t1) > 0.2,
    text: (T) => `A ${T.m} kg rotor with radius of gyration ${T.k} m starts from rest. The motor’s torque grows steadily from zero to ${T.M} N·m in ${T.t1} s, and then holds there for another ${T.t2} s. Friction is negligible. Find the rotor’s speed when the torque stops growing, and at the end.`,
    parts: [
      num('w1', ($) => build($).w1, 'rad/s', { label: 'when the torque stops growing', traps: [
        [($) => 2 * build($).w1, 'The torque is not there from the start. The area under a straight rise is a triangle.'],
        [($) => 0.5 * build($).w1, 'The triangle’s area takes the half once. With a radius of gyration there is no other half: I = mk².'],
      ] }),
      num('w2', ($) => build($).w2, 'rad/s', { label: 'at the end', traps: [
        [($) => ($.M * $.t2) / build($).I, 'It was turning already when the torque stopped growing. Add that.'],
        [($) => ($.M * ($.t1 + $.t2)) / build($).I, 'That takes the full torque from the start. While it grows, its impulse is a triangle.'],
      ] }),
    ],
    level: 2,
    hints: ['Draw the torque against time. What does the area under it give?', 'The area is a triangle, then a rectangle.', 'Divide the area by I = mk².'],
    steps: ($, sig) => { const q = build($); return [
      String.raw`$I = mk^2 = ${sig(q.I)}$ kg·m².`,
      String.raw`The triangle is $\tfrac12Mt_1 = ${sig(q.rise)}$ N·m·s, so $\omega = ${sig(q.w1)}$ rad/s.`,
      String.raw`The rectangle adds $Mt_2 = ${sig($.M * $.t2)}$ N·m·s, so $\omega = ${sig(q.w2)}$ rad/s at the end.`,
    ]; },
    second($) {
      const { I } = build($);
      const n = 2000;
      let w = 0;
      for (let i = 0; i < n; i++) w += (($.M * ((i + 0.5) / n)) / I) * ($.t1 / n);
      const w1 = w;
      for (let i = 0; i < n; i++) w += ($.M / I) * ($.t2 / n);
      return { w1, w2: w };
    },
    cases: [kase('Hibbeler §19.2', { m: 25, k: 0.2, M: 10, t1: 2, t2: 3 }, { w1: 10, w2: 40 })],
  }),

  problem({
    id: 'u8.19.cue', title: 'Where to strike so that it rolls at once', ...unit({ lab: null, src: 'Hibbeler §19.2', topics: ['rigid-momentum', 'impact'], principles: ['rigid-momentum', 'rolling'] }),
    vars: { shape: choice(['ball', 'solid ball'], ['disk', 'solid cylinder']), m: range(0.15, 0.6, 0.05, 'kg'), R: range(0.028, 0.06, 0.002, 'm'), P: range(0.3, 1.5, 0.1, 'N·s') },
    text: (T) => `A ${T.m} kg ${T.shape} of radius ${T.R} m rests on a level table. A cue strikes it with a short horizontal impulse of ${T.P} N·s, square to its axis. Find the height above the table at which the cue must strike so that it rolls at once without slipping, and the speed it then has. Neglect friction during the strike.`,
    parts: [
      num('h', ($) => cue($).h * 1000, 'mm', { label: 'height above the table', traps: [
        [($) => cue($).k * $.R * 1000, 'That is the height above the centre. Add R to measure from the table.'],
        [($) => $.R * 1000, 'Struck through the centre it only slides. It needs a moment about the centre to start it turning.'],
        [($) => 2 * $.R * 1000, 'At the very top the blow would spin it too fast, and it would slip.'],
      ] }),
      num('v', ($) => cue($).v, 'm/s', { label: 'speed of its centre', traps: [
        [($) => cue($).v / (1 + cue($).k), 'The table gives no impulse here, so the cue’s impulse alone is mv.'],
        [($) => $.P * $.m, 'Impulse is mv. Divide by the mass.'],
      ] }),
    ],
    level: 2,
    hints: ['Write the linear impulse and the angular impulse about the centre.', String.raw`$P = mv$ and $P(h - R) = I_G\omega$. What ties $v$ to $\omega$ for rolling?`, 'Divide one equation by the other. P and m cancel.'],
    steps: ($, sig) => { const q = cue($); return [
      String.raw`$P = mv$ gives $v = ${sig(q.v)}$ m/s.`,
      String.raw`About the centre, $P(h - R) = I_G\omega$ with $I_G = ${FRAC[$.shape]}mR^2$ and $\omega = v/R$.`,
      String.raw`So $h - R = ${FRAC[$.shape]}R$, and $h = ${sig(q.h * 1000)}$ mm. The impulse and the mass do not matter.`,
    ]; },
    // Second: strike at a trial height, and look at the speed of the lowest point.
    second($) {
      const IG = KS[$.shape] * $.m * $.R ** 2;
      const slip = (h) => { const [v, w] = solveLinear([[$.m, 0], [0, IG]], [$.P, $.P * (h - $.R)]); return v - w * $.R; };
      return { h: hunt(slip, 0, 3 * $.R) * 1000, v: $.P / $.m };
    },
    cases: [kase('Hibbeler §19.2', { shape: 'ball', m: 0.2, R: 0.03, P: 0.6 }, { h: 42, v: 3 })],
  }),

  problem({
    id: 'u8.19.slide-roll', title: 'From sliding to rolling, without the friction', ...unit({ lab: null, src: 'Hibbeler §19.3', topics: ['spin', 'rigid-momentum'], principles: ['angular-cons', 'rolling'] }),
    vars: { shape: choice(['ball', 'solid ball'], ['disk', 'solid cylinder']), v: range(3, 9, 0.5, 'm/s'), m: range(2, 7, 0.5, 'kg') },
    text: (T) => `A ${T.m} kg ${T.shape} is let go along a level floor at ${T.v} m/s, sliding and not turning. The floor is rough, but nobody knows the coefficient of friction. Find its speed once it rolls without slipping, and the share of its kinetic energy that is gone by then.`,
    parts: [
      num('v', ($) => settle($).v, 'm/s', { label: 'speed once it rolls', traps: [
        [($) => $.v / sqrt(1 + settle($).k), 'That keeps the kinetic energy. It slips on the way, and that makes heat.'],
        [($) => $.v, 'Friction slows it for as long as it slips. About a point on the floor, H is mvR before, and mvR + Iω after.'],
      ] }),
      num('share', ($) => settle($).share, '%', { label: 'share of the energy gone', traps: [
        [($) => 100 - settle($).share, 'That is the share that is left.'],
        [($) => 100 * (1 - 1 / (1 + settle($).k) ** 2), 'It is turning now as well. Count ½Iω² with ½mv².'],
      ] }),
    ],
    level: 2,
    hints: ['Friction acts along the floor. About which points does it have no moment?', String.raw`About a point on the floor, $mv_0R = mvR + I_G\omega$.`, String.raw`Rolling gives $\omega = v/R$.`],
    steps: ($, sig) => { const q = settle($); return [
      'About any point on the floor friction has no moment, and the weight and the floor’s push cancel. So H about it is kept.',
      String.raw`$mv_0R = mvR + ${FRAC[$.shape]}mR^2(v/R)$, so $v = v_0/${sig(1 + q.k)} = ${sig(q.v)}$ m/s.`,
      String.raw`The energy left is $\tfrac12m(1 + k)v^2$, which is $1/(1+k)$ of the start. So $k/(1+k) = ${sig(q.share)}\%$ is gone.`,
    ]; },
    // Second: friction with a coefficient, in steps, until the contact stops slipping.
    second($) {
      const k = KS[$.shape];
      const [mu, R] = [0.23, 0.11];
      const slow = mu * G;
      const T = $.v / (slow + slow / k);
      const n = 5000;
      let [v, w] = [$.v, 0];
      for (let i = 0; i < n; i++) { v -= (slow * T) / n; w += ((slow / (k * R)) * T) / n; }
      return { v, share: 100 * (1 - (v * v + k * (w * R) ** 2) / $.v ** 2) };
    },
    cases: [kase('Hibbeler §19.3', { shape: 'ball', v: 7, m: 5 }, { v: 5, share: 200 / 7 })],
  }),

  problem({
    id: 'u8.19.kerb-wheel', title: 'A wheel at a kerb', ...unit({ lab: null, src: 'Hibbeler §19.4', topics: ['impact'], principles: ['angular-cons', 'rigid-energy'] }),
    vars: { shape: choice(['disk', 'solid disk'], ['hoop', 'thin hoop']), R: range(0.25, 0.5, 0.05, 'm'), h: range(0.03, 0.12, 0.01, 'm'), v: range(1.5, 4, 0.25, 'm/s') },
    valid: ($) => $.h < 0.35 * $.R && $.h > 0.08 * $.R,
    text: (T) => `A wheel that is a ${T.shape} of radius ${T.R} m rolls without slipping at ${T.v} m/s toward a kerb ${T.h} m high. It meets the kerb’s edge and turns about it, with no slip and no bounce. Find how fast it turns just after it meets the kerb, and the least rolling speed that would take it up on to the kerb.`,
    parts: [
      num('after', ($) => kerb($).after, 'rad/s', { label: 'just after, it turns at', traps: [
        [($) => $.v / $.R, 'It turns at v/R before. The blow at the edge takes some of that.'],
        [($) => ($.v * ($.R - $.h)) / ((1 + kerb($).k) * $.R ** 2), 'It was spinning as well as moving. Add I_G ω to the moment of mv.'],
        [($) => ($.v * ((1 + kerb($).k) * $.R - $.h)) / (kerb($).k * $.R ** 2), 'It now turns about the edge. Its inertia there is I_G + mR².'],
      ] }),
      num('v', ($) => kerb($).v, 'm/s', { label: 'least speed to climb it', traps: [
        [($) => kerb($).need * $.R, 'That leaves out what the blow takes. The rolling speed has to be more than this.'],
        [($) => sqrt(2 * G * $.h) / (kerb($).keep * $.R), 'After the blow the energy is ½I ω² about the edge, with I = I_G + mR².'],
      ] }),
    ],
    level: 3,
    hints: ['The edge pushes hard during the blow. Take moments about the edge.', String.raw`Before: $mv(R - h) + I_G\omega$. After: $(I_G + mR^2)\,\omega'$.`, String.raw`To climb, $\tfrac12(I_G + mR^2)\omega'^2$ must reach $mgh$.`],
    steps: ($, sig) => { const q = kerb($); return [
      String.raw`About the edge: $mv(R - h) + ${$.shape === 'hoop' ? '' : FRAC[$.shape]}mRv = ${sig(1 + q.k)}\,mR^2\omega'$, so $\omega' = ${sig(q.after)}$ rad/s.`,
      String.raw`To climb: $\tfrac12(${sig(1 + q.k)})mR^2\omega'^2 = mgh$, so $\omega'$ must be $${sig(q.need)}$ rad/s.`,
      String.raw`Put that in the first line: $v = ${sig(q.v)}$ m/s.`,
    ]; },
    // Second: the edge's two impulses as unknowns, and then the climb in steps.
    second($) {
      const k = KS[$.shape];
      const { R, h } = $;
      // From the edge to G: back by b and up by a.
      const a = R - h;
      const b = sqrt(R * R - a * a);
      // Unknowns: ω' (forward), and the impulses X (back) and Y (up), for one kilogram.
      const blowAt = (v) => solveLinear([[a, 1, 0], [b, 0, -1], [k * R * R, -a, b]], [v, 0, k * R * v])[0];
      const climbs = (v) => {
        let w = blowAt(v);
        let th = asin(a / R); // the line from the edge to G, up from level
        const I = (1 + k) * R * R;
        const dt = 5e-4;
        for (let i = 0; i < 40000; i++) { const w2 = w - ((G * R * cos(th)) / I) * (dt / 2); th += w2 * dt; w = w2 - ((G * R * cos(th)) / I) * (dt / 2); if (w <= 0) return -1; if (th >= PI / 2) return 1; }
        return -1;
      };
      return { after: blowAt($.v), v: hunt(climbs, 0.1, 12, 24) };
    },
    cases: [kase('Hibbeler §19.4', { shape: 'disk', R: 0.3, h: 0.09, v: 3 }, { after: 8, v: sqrt(12 * G * 0.01) * 1.25 })],
  }),

  problem({
    id: 'u8.19.kerb-crate', title: 'A crate meets a kerb', ...unit({ lab: null, src: 'Hibbeler §19.3', topics: ['impact'], principles: ['angular-cons', 'rigid-energy'] }),
    vars: { m: range(20, 80, 5, 'kg'), w: range(0.4, 0.9, 0.1, 'm'), H: range(0.8, 1.6, 0.1, 'm'), v: range(1, 4, 0.25, 'm/s') },
    valid: ($) => $.H > 1.25 * $.w,
    text: (T) => `A uniform ${T.m} kg crate, ${T.w} m wide and ${T.H} m tall, slides upright at ${T.v} m/s on a smooth floor. Its leading lower edge meets a low kerb and stays there. Find how fast the crate turns just after, and the least sliding speed that tips it over.`,
    parts: [
      num('w', ($) => crate($).w, 'rad/s', { label: 'just after, it turns at', traps: [
        [($) => $.v / crate($).h, 'That lets the middle keep its speed. The kerb’s blow slows it. Take moments about the edge.'],
        [($) => 4 * crate($).w, 'That uses the inertia about the middle. It turns about the edge: m(w² + H²)/3.'],
        [($) => 2 * crate($).w, 'The arm of mv about the edge is the height of the middle, H/2.'],
      ] }),
      num('vMin', ($) => crate($).vMin, 'm/s', { label: 'least speed that tips it', traps: [
        [($) => sqrt(2 * G * crate($).dh), 'That turns all of ½mv² into height. The blow takes a large share of it.'],
        [($) => crate($).omegaC * crate($).r, 'That is the speed of the middle after the blow. Work back through the blow.'],
      ] }),
    ],
    level: 3,
    hints: ['Two steps: a blow, then a climb. Momentum for the first, energy for the second.', String.raw`Blow: $mv\tfrac H2 = I_A\omega$, with $I_A = \tfrac13m(w^2 + H^2)$.`, String.raw`Climb: $\tfrac12I_A\omega^2 = mg(r - \tfrac H2)$, where $r$ is half the diagonal.`],
    steps: ($, sig) => { const q = crate($); return [
      String.raw`$I_A = \tfrac13m(w^2 + H^2) = ${sig(q.IO)}$ kg·m². So $\omega = mv\tfrac H2/I_A = ${sig(q.w)}$ rad/s.`,
      String.raw`The middle must climb $r - \tfrac H2 = ${sig(q.dh)}$ m, which takes $\omega = ${sig(q.omegaC)}$ rad/s.`,
      String.raw`Back through the blow: $v = I_A\omega/(m\tfrac H2) = ${sig(q.vMin)}$ m/s. The mass cancels.`,
    ]; },
    // Second: the kerb's impulses as unknowns, and the least turn that tips, hunted for on the stepped motion.
    second($) {
      const [b, h] = [$.w / 2, $.H / 2];
      const IG = ($.m * ($.w ** 2 + $.H ** 2)) / 12;
      const turn = (v) => solveLinear([[$.m * h, 1, 0], [$.m * b, 0, -1], [IG, -h, b]], [$.m * v, 0, 0])[0];
      return { w: turn($.v), vMin: tipCritical({ m: $.m, h, b, kG: hypot(b, h) / sqrt(3) }) / turn(1) };
    },
    cases: [kase('Hibbeler §19.3', { m: 50, w: 0.6, H: 0.8, v: 2 }, { w: 2.4, vMin: sqrt((6 * G * 0.1) / 1) / 1.2 })],
  }),

  problem({
    id: 'u8.19.stool', title: 'A spinning wheel, turned over', ...unit({ lab: null, src: 'Hibbeler §19.3', topics: ['spin'], principles: ['angular-cons'] }),
    vars: { to: choice(['over', 'upside down'], ['level', 'level']), mw: range(1.5, 4, 0.5, 'kg'), k: range(0.24, 0.32, 0.02, 'm'), n: range(200, 500, 50, 'rpm'), I: range(2, 5, 0.25, 'kg·m²') },
    text: (T, $) => `A student sits still on a stool that turns freely, holding a ${T.mw} kg bicycle wheel with radius of gyration ${T.k} m. The wheel’s axle is upright, and it spins at ${T.n} rpm. Student, stool and wheel have ${T.I} kg·m² in all about the stool’s axis. The student turns the axle ${$.to === 'over' ? 'upside down' : 'until it is level'}. Find how fast the student turns, and which way.`,
    parts: [
      num('w', ($) => stool($).w, 'rad/s', { label: 'the student turns at', traps: [
        [($) => (3 - stool($).turn) * stool($).h / $.I, ($) => ($.to === 'over' ? 'The wheel’s share goes from +h to −h. That is a change of 2h.' : 'With the axle level the wheel’s share about the upright axis is zero, not −h. The change is h.')],
        [($) => stool($).w / RPM, 'Turn the wheel’s rpm into rad/s first.'],
      ] }),
      pick('way', 'the student turns', [
        ['same', 'the way the wheel first turned', 'The total must stay what it was. The wheel gave up its share, so the student has to make it up.'],
        ['other', 'the other way', 'The total was in the wheel’s first direction and must stay so. Turning the other way would take it farther off.'],
        ['none', 'not at all', 'The wheel’s share about the upright axis has changed, so something else must change to match.'],
      ], () => 'same'),
    ],
    level: 2,
    hints: ['Nothing outside turns the stool about its upright axis. So what is kept?', String.raw`The wheel’s share about that axis starts at $h = I_w\omega_w$. What is it after the turn?`, 'The student’s share makes up the difference.'],
    steps: ($, sig) => { const q = stool($); return [
      String.raw`$I_w = mk^2 = ${sig(q.Iw)}$ kg·m², so $h = I_w\omega_w = ${sig(q.h)}$ kg·m²/s.`,
      $.to === 'over' ? String.raw`Upside down, the wheel’s share is $-h$. To keep $+h$ in all, the rest takes $2h = ${sig(2 * q.h)}$ kg·m²/s.` : String.raw`Level, the wheel has no share about the upright axis. The rest takes all of $h$.`,
      String.raw`$\Omega = ${q.turn === 2 ? '2' : ''}h/I = ${sig(q.w)}$ rad/s, the way the wheel first turned.`,
    ]; },
    // Second: the student tilts the axle slowly, and feels the wheel's couple about the upright axis all the way.
    second($) {
      const q = stool($);
      const last = $.to === 'over' ? PI : PI / 2;
      const n = 4000;
      let w = 0;
      for (let i = 0; i < n; i++) w += (q.h * sin(((i + 0.5) * last) / n) * (last / n)) / $.I;
      return { w, way: w > 0 ? 'same' : 'other' };
    },
    cases: [kase('Hibbeler §19.3', { to: 'over', mw: 4, k: 0.25, n: 300, I: 5 }, { w: PI, way: 'same' })],
  }),

  problem({
    id: 'u8.19.swing-to', title: 'Hard enough to swing that far', ...unit({ lab: 'strike', src: 'Hibbeler §19.4', topics: ['impact'], principles: ['angular-cons', 'restitution', 'rigid-energy'] }),
    vars: { M: range(2, 6, 0.5, 'kg'), L: range(0.8, 1.6, 0.1, 'm'), m: range(0.3, 1, 0.1, 'kg'), e: range(0.2, 0.8, 0.1), phi: range(30, 120, 10, '°') },
    text: (T) => `A uniform ${T.M} kg bar ${T.L} m long hangs at rest from a pin at its top. A ${T.m} kg ball moving level strikes its lower end, with e = ${T.e}. The bar then swings up to ${T.phi}° from the vertical. Find how fast the bar turned just after the blow, and how fast the ball came in.`,
    parts: [
      num('w', ($) => reach($).w, 'rad/s', { label: 'the bar, just after', traps: [
        [($) => reach($).w * sqrt(2), 'The middle of the bar rises by (L/2)(1 − cos φ), not L(1 − cos φ).'],
        [($) => 2 * reach($).w, 'The bar turns about its pin. Use ML²/3, not ML²/12.'],
      ] }),
      num('u', ($) => reach($).u, 'm/s', { label: 'the ball came in at', traps: [
        [($) => reach($).u * (1 + $.e), 'That is for a ball that sticks. A springy blow passes on (1 + e) times as much.'],
        [($) => (reach($).w * reach($).IO) / ($.m * $.L), 'The ball is still moving after the blow, or has turned back. Keep its share: use restitution.'],
        [($) => reach($).w * $.L, 'That is how fast the end of the bar moves just after. The ball came in at a different speed.'],
      ] }),
    ],
    level: 3,
    hints: ['Work backwards: the swing first, then the blow.', String.raw`Swing: $\tfrac12I_O\omega^2 = Mg\tfrac L2(1 - \cos\varphi)$.`, String.raw`Blow: $muL = mvL + I_O\omega$ and $\omega L - v = eu$.`],
    steps: ($, sig) => { const q = reach($); return [
      String.raw`$I_O = \tfrac13ML^2 = ${sig(q.IO)}$ kg·m². The swing gives $\omega = \sqrt{3g(1 - \cos\varphi)/L} = ${sig(q.w)}$ rad/s.`,
      String.raw`About the pin, with restitution: $\omega = \dfrac{muL(1+e)}{I_O + mL^2}$.`,
      String.raw`So $u = ${sig(q.u)}$ m/s.`,
    ]; },
    second($) {
      const run = (u) => blowRun({ kind: 'pin', M: $.M, L: $.L, m: $.m, u, d: $.L, e: $.e });
      const u = hunt((x) => run(x).swing - $.phi * DEG, 0.2, 80, 34);
      return { u, w: run(u).b.w };
    },
    sim: {
      scenario: 'pinned',
      setup(s, $) { Object.assign(s, { M: $.M, L: $.L, m: $.m, e: $.e, dFrac: 1, u: reach($).u, asks: 'u' }); struck(s, 1); },
      read: (c, s) => ({ w: c.w, u: s.u }),
    },
    cases: [kase('Hibbeler §19.4', { M: 3, L: 1, m: 1, e: 0.5, phi: 60 }, { w: sqrt(1.5 * G), u: sqrt(1.5 * G) * (4 / 3) })],
  }),

  problem({
    id: 'u8.19.hook', title: 'A falling bar catches on a hook', ...unit({ lab: null, src: 'Hibbeler §19.4', topics: ['impact'], principles: ['angular-cons', 'rigid-momentum'] }),
    vars: { m: range(2, 12, 1, 'kg'), L: range(0.8, 2, 0.2, 'm'), h: range(0.4, 2, 0.1, 'm') },
    text: (T) => `A uniform ${T.m} kg bar ${T.L} m long is dropped level from rest and stays level as it falls ${T.h} m. Then one end catches on a fixed hook and turns about it. Find how fast the bar turns just after, and the impulse the hook gives it.`,
    parts: [
      num('w', ($) => hook($).w, 'rad/s', { label: 'just after, it turns at', traps: [
        [($) => (2 * hook($).v) / $.L, 'That lets the middle keep its speed. The hook’s blow slows it. Take moments about the hook.'],
        [($) => (sqrt(3) * hook($).v) / $.L, 'That keeps the kinetic energy. The catch loses some. H about the hook is what stays.'],
        [($) => (6 * hook($).v) / $.L, 'The bar now turns about its end: mL²/3, not mL²/12.'],
      ] }),
      num('J', ($) => hook($).J, 'N·s', { label: 'the hook’s impulse', traps: [
        [($) => $.m * hook($).v, 'That would stop the bar dead. Its middle still moves down at ωL/2.'],
        [($) => 3 * hook($).J, 'That is the momentum left in the bar. The hook’s impulse is what was taken.'],
      ] }),
    ],
    level: 2,
    hints: ['How fast is the bar falling when the end catches?', String.raw`About the hook, before: $mv\tfrac L2$. After: $\tfrac13mL^2\omega$.`, 'The hook’s impulse is the change in the momentum of the middle.'],
    steps: ($, sig) => { const q = hook($); return [
      String.raw`$v = \sqrt{2gh} = ${sig(q.v)}$ m/s.`,
      String.raw`About the hook, $mv\tfrac L2 = \tfrac13mL^2\omega$, so $\omega = 3v/2L = ${sig(q.w)}$ rad/s.`,
      String.raw`The middle now moves at $\omega L/2 = \tfrac34v$. So the hook took $\tfrac14mv = ${sig(q.J)}$ N·s.`,
    ]; },
    // Second: about the mass centre, with the hook's impulse unknown.
    second($) {
      const v = sqrt(2 * G * $.h);
      const [vG, w, J] = solveLinear([[$.m, 0, 1], [0, ($.m * $.L ** 2) / 12, -$.L / 2], [1, -$.L / 2, 0]], [$.m * v, 0, 0]);
      void vG;
      return { w, J };
    },
    cases: [kase('Hibbeler §19.4', { m: 4, L: 1.5, h: 2 }, { w: 2 * sqrt(G), J: 2 * sqrt(G) })],
  }),

  problem({
    id: 'u8.19.despin', title: 'A spacecraft slows its spin', ...unit({ lab: 'spin', src: 'Hibbeler §19.3', topics: ['spin'], principles: ['angular-cons'] }),
    vars: { I0: range(40, 120, 10, 'kg·m²'), m: range(5, 20, 1, 'kg'), r1: range(0.5, 0.9, 0.1, 'm'), w1: range(4, 8, 0.5, 'rad/s'), w2: range(1, 3, 0.25, 'rad/s') },
    valid: ($) => { const q = craft($); return q.r > 1.2 && q.r < 4; },
    text: (T) => `A spacecraft spins at ${T.w1} rad/s in free space. Without two ${T.m} kg weights it has ${T.I0} kg·m² about its axis. The weights start ${T.r1} m from the axis, on opposite sides, and are let out on arms. Find how far out they must go to slow the spin to ${T.w2} rad/s, and the pull in each arm then.`,
    parts: [
      num('r', ($) => craft($).r, 'm', { label: 'the weights must reach', traps: [
        [($) => $.r1 * sqrt($.w1 / $.w2), 'That leaves out the body’s own I₀, which has to be slowed too.'],
        [($) => sqrt((craft($).I2 - $.I0) / $.m), 'There are two weights: 2mr².'],
        [($) => sqrt(($.I0 * ($.w1 / $.w2 - 1)) / (2 * $.m)), 'The weights carry angular momentum at the start too: 2mr₁²ω₁.'],
      ] }),
      num('F', ($) => craft($).F, 'N', { label: 'pull in each arm', traps: [
        [($) => 2 * craft($).F, 'Each arm holds one weight.'],
        [($) => $.m * $.w1 ** 2 * craft($).r, 'It turns more slowly by then. Use the new speed.'],
      ] }),
    ],
    level: 2,
    hints: ['No torque acts from outside. Which quantity is the same before and after?', String.raw`$(I_0 + 2mr_1^2)\,\omega_1 = (I_0 + 2mr_2^2)\,\omega_2$.`, String.raw`Each weight goes round in a circle, so its arm pulls with $m\omega_2^2r_2$.`],
    steps: ($, sig) => { const q = craft($); return [
      String.raw`$I_1 = I_0 + 2mr_1^2 = ${sig(q.I1)}$ kg·m², so $I_2 = I_1\omega_1/\omega_2 = ${sig(q.I2)}$ kg·m².`,
      String.raw`$r_2 = \sqrt{(I_2 - I_0)/2m} = ${sig(q.r)}$ m.`,
      String.raw`$F = m\omega_2^2r_2 = ${sig(q.F)}$ N in each arm.`,
    ]; },
    second($) {
      const run = (r2) => pullRun({ I0: $.I0, m: $.m, r1: $.r1, r2, w1: $.w1 });
      const r = hunt((x) => run(x).at(99).w - $.w2, $.r1, 6, 40);
      return { r, F: run(r).at(99).F };
    },
    sim: {
      scenario: 'craft',
      setup(s, $) { Object.assign(s, { I0: $.I0, m: $.m, r1: $.r1, w1: $.w1, r: craft($).r, asks: 'r' }); pulled(s); },
      read: (c, s) => ({ r: s.r, F: c.pull2 }),
    },
    cases: [kase('Hibbeler §19.3', { I0: 60, m: 10, r1: 1, w1: 4, w2: 1 }, { r: sqrt(13), F: 10 * sqrt(13) })],
  }),

  // Questions with no sums.
  problem({
    id: 'u8.19.table-ask', title: 'Three things happen to a turntable', kind: 'conceptual', ...unit({ lab: null, src: 'Hibbeler §19.3', topics: ['spin'], principles: ['angular-cons'] }),
    vars: { what: choice(...Object.entries(TABLE).map(([k, b]) => [k, b.text])) },
    text: (T) => `A turntable turns freely, with no motor and no friction. Then ${T.what}. What happens to the speed of the turntable?`,
    parts: [
      pick('w', 'the turntable', [
        ['falls', 'slows down', 'It slows when it has to bring something up to its own speed.'],
        ['same', 'keeps its speed', 'It keeps its speed when nothing pushes sideways on it. A weight that leaves takes its own angular momentum with it.'],
        ['rises', 'speeds up', 'It speeds up when mass that turns with it moves closer to the axis.'],
      ], ($) => TABLE[$.what].out),
    ],
    level: 2,
    hints: ['Add up the angular momentum of everything, before and after.', 'What angular momentum does the other body have, on its own, before and after?'],
    steps: ($) => [{ drop: 'The clay falls straight down, so it brings no angular momentum about the axis. The same H now has a larger I to turn, so the table slows.', release: 'As it leaves, the weight still moves at ωr, square to its radius. It carries mr²ω away, exactly what it had. The table’s own Iω is untouched, so its speed is too.', walk: 'H stays and I falls, so ω rises. The beetle does the work, as it walks in against the outward throw.' }[$.what]],
    second: ($) => { const w = table($.what); return { w: abs(w - 3) < 1e-3 ? 'same' : w > 3 ? 'rises' : 'falls' }; },
    cases: [kase('Hibbeler §19.3', { what: 'release' }, { w: 'same' })],
  }),

  problem({
    id: 'u8.19.pin-ask', title: 'Which way does the pin push?', kind: 'conceptual', ...unit({ lab: 'strike', src: 'Hibbeler §19.4', topics: ['impact'], principles: ['rigid-momentum'] }),
    vars: { place: choice(...Object.entries(PLACE).map(([k, [, t]]) => [k, t])) },
    text: (T) => `A uniform bar hangs at rest from a pin at its top. A ball moving level to the right strikes it ${T.place}. During the blow, which way does the pin push on the bar?`,
    parts: [
      pick('way', 'the pin pushes', [
        ['with', 'to the right, with the ball', 'Struck low, the bar would turn so fast that its top kicks back to the left. The pin stops that by pushing right.'],
        ['against', 'to the left, against the ball', 'Struck high, the whole bar would be carried to the right. The pin holds its top back.'],
        ['none', 'neither way', 'Only at one place does the blow alone leave the top of the bar at rest: the centre of percussion.'],
      ], ($) => pinWay(PLACE[$.place][0])),
    ],
    level: 2,
    hints: ['Take the pin away. Which way would the top of the bar jump?', 'The blow moves the whole bar right, and turns it. The turning carries the top left.'],
    steps: ($) => [String.raw`Without the pin, the top would move at $P/M - (Pa/I_G)\tfrac L2$, with $a$ the distance of the blow below the middle.`, { near: 'Close to the pin, the push to the right wins. The pin has to push left.', two: String.raw`At $d = \tfrac23L$ the two cancel. The top stays still on its own.`, end: 'At the end the turning wins, and the top would kick left. The pin has to push right.' }[$.place]],
    // Second: a free bar, and which way its top jumps.
    second($) {
      const d = PLACE[$.place][0];
      const top = 1 / 1 - ((d - 0.5) * 0.5) / (1 / 12);
      return { way: abs(top) < 1e-9 ? 'none' : top > 0 ? 'against' : 'with' };
    },
    sim: { scenario: 'pinned', setup(s, $) { s.dFrac = PLACE[$.place][0]; struck(s); } },
    cases: [kase('Hibbeler §19.4', { place: 'end' }, { way: 'with' })],
  }),

  problem({
    id: 'u8.19.point-ask', title: 'About which point?', kind: 'conceptual', ...unit({ lab: null, src: 'Hibbeler §19.3', topics: ['rigid-momentum', 'impact'], principles: ['angular-cons'] }),
    vars: { event: choice(...Object.entries(EVENTS).map(([k, e]) => [k, e.text])) },
    text: (T) => `${T.event} About which point is angular momentum kept during the blow?`,
    parts: [
      pick('at', 'it is kept about', [
        ['G', 'only the body’s own mass centre', 'An impulse at the edge of a body has a moment about its mass centre, so H about it changes.'],
        ['touch', 'only the point where it is caught', 'The unknown impulse from outside acts at that point, so it has no moment there.'],
        ['any', 'any fixed point', 'That needs no impulse from outside at all.'],
        ['none', 'no point: energy is lost', 'Losing energy does not stop angular momentum from being kept. The two are separate.'],
      ], ($) => EVENTS[$.event].at),
    ],
    level: 1,
    hints: ['Find every impulse that comes from outside, and where it acts.', 'An impulse has no moment about a point on its own line.'],
    steps: ($) => [EVENTS[$.event].why],
    // Second: the size of the change in H about the catch and about a point off to one side.
    second($) {
      if ($.event === 'ice') return { at: 'any' };
      const [m, v, L] = [1, 2, 1];
      // The catch gives J at one end. About a point s from the catch, H changes by J s.
      const [w, J] = solveLinear([[(m * L * L) / 12, -L / 2], [(m * L) / 2, 1]], [0, m * v]);
      void w;
      const change = (s) => abs(J * s);
      return { at: change(0) < 1e-12 && change(L / 2) > 1e-3 ? 'touch' : 'any' };
    },
    cases: [kase('Hibbeler §19.3', { event: 'hook' }, { at: 'touch' })],
  }),

  problem({
    id: 'u8.19.same-push', title: 'The same torque for the same time', kind: 'conceptual', ...unit({ lab: null, src: 'Hibbeler §19.2', topics: ['rigid-momentum'], principles: ['rigid-momentum', 'rigid-energy'] }),
    vars: { ask: choice(['H', 'more angular momentum'], ['w', 'more speed'], ['T', 'more kinetic energy']) },
    text: (T) => `Two wheels start from rest. The second has twice the moment of inertia of the first. The same torque turns each for the same time. Which ends up with ${T.ask}?`,
    parts: [
      pick('who', 'the one with more is', [
        ['light', 'the wheel that is easier to turn', 'The same angular impulse gives it more speed. T = H²/2I, so it has more energy too.'],
        ['heavy', 'the wheel that is harder to turn', 'It gets the same H, turns half as fast and has half the energy.'],
        ['same', 'neither: they have the same', 'Torque times time is the angular impulse, and that is H for each of them.'],
      ], ($) => ($.ask === 'H' ? 'same' : 'light')),
    ],
    level: 1,
    hints: ['Torque times time is the change in which quantity?', 'Write the energy as H²/2I.'],
    steps: () => [String.raw`Each gets $H = Mt$, the same for both.`, String.raw`$\omega = H/I$ and $T = H^2/2I$, so half the inertia gives twice of each. The easier wheel turns through more angle in the time, so the torque does more work on it.`],
    second($) {
      const run = (I) => { let [w, a] = [0, 0]; for (let i = 0; i < 1000; i++) { a += w * 1e-3 + (0.5 / I) * 1e-6; w += 1e-3 / I; } return { H: I * w, w, T: a }; };
      const [p, q] = [run(1)[$.ask], run(2)[$.ask]];
      return { who: abs(p - q) < 1e-9 ? 'same' : p > q ? 'light' : 'heavy' };
    },
    cases: [kase('Hibbeler §19.2', { ask: 'T' }, { who: 'light' })],
  }),

  problem({
    id: 'u8.19.ice-ask', title: 'Where to hit a bar on ice', kind: 'conceptual', ...unit({ lab: 'strike', src: 'Hibbeler §19.4', topics: ['impact'], principles: ['momentum-cons', 'angular-cons'] }),
    vars: { ask: choice(['vG', 'as fast as possible across the ice'], ['blow', 'with the hardest blow on the puck'], ['still', 'without turning']) },
    text: (T, $) => ($.ask === 'blow' ? 'A uniform bar lies free on smooth ice. You slide a puck at it, always at the same speed and square to the bar. Where should it hit for the hardest blow between them?' : `A uniform bar lies free on smooth ice. You slide a puck at it, always at the same speed and square to the bar. Where should it hit to send the bar’s middle off ${T.ask}?`),
    parts: [
      pick('where', 'hit it', [
        ['mid', 'at its middle', 'There the bar cannot turn out of the way. The puck meets all of its mass.'],
        ['end', 'at one end', 'The end gives way, because the bar turns. It acts like a quarter of the bar’s mass, so the blow is weaker.'],
        ['two', 'two thirds of the way along', 'That place matters for a bar on a pin. This bar has no pin.'],
        ['any', 'it makes no difference', 'The place decides how far the bar turns out of the way, and so how hard the blow is.'],
      ], () => 'mid'),
    ],
    level: 2,
    hints: ['Off the middle, part of the blow goes into turning the bar.', String.raw`At $a$ from the middle the bar acts like a mass $1/(1/M + a^2/I_G)$.`],
    steps: () => [String.raw`The blow is $P = (1+e)u/(1/m + 1/M + a^2/I_G)$. It is largest at $a = 0$.`, String.raw`The middle moves at $P/M$, so that is largest there too. And with $a = 0$ there is no moment to turn the bar.`],
    second($) {
      const at = (d) => { const b = blow({ kind: 'ice', M: 2, L: 1, m: 0.3, u: 5, d, e: 0.6 }); return { vG: b.vG, blow: b.P, still: -abs(b.w) }[$.ask]; };
      const best = Array.from({ length: 101 }, (_, i) => i / 100).reduce((p, d) => (at(d) > at(p) + 1e-12 ? d : p), 0);
      return { where: abs(best - 0.5) < 0.006 ? 'mid' : best > 0.99 || best < 0.01 ? 'end' : 'two' };
    },
    sim: { scenario: 'free', setup(s) { Object.assign(s, { dFrac: 0.5, asks: 'dFrac' }); struck(s, 0.6); } },
    cases: [kase('Hibbeler §19.4', { ask: 'vG' }, { where: 'mid' })],
  }),

  problem({
    id: 'u8.19.pull-scale', title: 'How hard is it to hold on?', kind: 'conceptual', ...unit({ lab: 'spin', src: 'Hibbeler §19.3', topics: ['spin'], principles: ['angular-cons'] }),
    vars: { f: choice([0.5, 'half'], [0.25, 'a quarter']), ask: choice(['w', 'the spin rate'], ['v', 'the speed of each mass'], ['F', 'the pull needed to hold each mass in its circle']) },
    text: (T) => `Two equal masses ride on a light rod that turns freely. They are pulled in to ${T.f} of their distance from the axis. What happens to ${T.ask}?`,
    parts: [
      pick('n', 'as they come in, it', [
        [0, 'stays the same', 'H = 2mr²ω is what stays. With r smaller, ω, the speed and the pull must all grow.'],
        [1, 'grows in the same ratio: half the distance, twice as much', 'H = 2mrv for the pair, so v goes as 1/r.'],
        [2, 'grows as the square: half the distance, four times as much', 'H = 2mr²ω, so ω goes as 1/r².'],
        [3, 'grows as the cube: half the distance, eight times as much', 'The pull is mω²r. With ω as 1/r², that is 1/r⁴ times r, or 1/r³.'],
      ], ($) => ({ w: 2, v: 1, F: 3 }[$.ask])),
    ],
    level: 2,
    hints: ['The rod is light, so H = 2mr²ω, and it stays.', 'Write the quantity with r and H only.'],
    steps: ($) => [String.raw`$H = 2mr^2\omega$ stays, so $\omega \propto 1/r^2$.`, { w: 'That is the answer.', v: String.raw`$v = \omega r \propto 1/r$.`, F: String.raw`$F = m\omega^2r \propto 1/r^3$. That is why the last part of the pull is the hardest.` }[$.ask]],
    second($) {
      const run = pullRun({ I0: 1e-9, m: 1, r1: 1, r2: $.f, w1: 1 });
      const [a, b] = [run.at(0), run.at(99)];
      const g = { w: (q) => q.w, v: (q) => q.w * q.r, F: (q) => q.F }[$.ask];
      return { n: Math.round(Math.log(g(b) / g(a)) / Math.log(1 / $.f)) };
    },
    sim: { scenario: 'masses', setup(s, $) { s.r = s.r1 * $.f; pulled(s); } },
    cases: [kase('Hibbeler §19.3', { f: 0.5, ask: 'F' }, { n: 3 })],
  }),
];

export default chains;

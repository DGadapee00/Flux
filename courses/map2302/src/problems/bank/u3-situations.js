/** Unit 3 practice in real situations: a motor drive, a tapped machine, a probe, a heater and a tuner.
 * second() finds each number by another route: a projection, a direct simulation or a search. */
import { rcConvolution } from '@flux/subjects/math/causal-response.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { simpson } from '@flux/subjects/math/quadrature.js';
import { problem, range, choice, kase, lin, num, par } from '../kit.js';
import { citation } from '../../data/textbook.js';

const { LN2, PI, abs, cos, exp, hypot, log, round, sin, sqrt, tanh } = Math;
const nc = (spec) => problem({ exam: 'u3', kind: 'numeric', ...spec, src: citation(spec.topics[0]) });
const part = (id, get, label, traps) => num(id, get, '', { label, tol: 0.004, abs: 1e-9, traps });
const pick = (id, label, opts, correct) => ({ id, kind: 'choice', label, multi: false, options: opts.map(([value, name, why]) => ({ value, label: name, why })), correct });
const check = (v, want) => kase('Flux check value: the closed form, checked by a second method', v, want, { note: 'Not from a source. The value is the derived formula, confirmed by an independent calculation.' });
const cc = (spec) => problem({ exam: 'u3', kind: 'conceptual', ...spec, src: citation(spec.topics[0]) });
/** Where a function that changes sign once on [lo, hi] is zero. */
const root = (f, lo, hi) => {
  const s = Math.sign(f(lo));
  for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === s) lo = m; else hi = m; }
  return (lo + hi) / 2;
};

/* 3.1: harmonic n of the current in a coil with resistance, in amperes. */
const through = ($, n) => ((4 * $.V) / (n * PI)) / hypot($.R, 2 * PI * $.f * n * ($.L / 1000));
/** The same from the current itself: a rise toward V/R for half a period, then its mirror image. */
const projected = ($, n) => {
  const T = 1 / $.f;
  const a = $.R / ($.L / 1000);
  const top = $.V / $.R;
  const i = (t) => top - top * (1 + tanh((a * T) / 4)) * exp(-a * t);
  const on = (g) => (4 / T) * simpson((t) => i(t) * g((2 * PI * n * t) / T), 0, T / 2, 1e-9);
  return hypot(on(cos), on(sin));
};

/* 3.2: the size of harmonic n of the motion, in metres. */
const swing = ($, n) => { const w = (2 * PI * n) / $.P; return (4 * $.F) / (n * PI) / hypot($.k - $.m * w * w, $.c * w); };
/** The steady motion found by asking for the start that comes back to itself after one period. */
const steadyHarmonic = ($, n) => {
  const N = 1200;
  const run = (y, on, keep) => {
    const list = [y];
    for (const sign of [1, -1]) {
      const r = integrate((t, [x, v]) => [v, (on * sign * $.F - $.c * v - $.k * x) / $.m], 0, y, $.P / 2, N);
      y = r.end;
      if (keep) list.push(...r.ys.slice(1));
    }
    return keep ? list : y;
  };
  const [p, q, r] = [run([0, 0], 1), run([1, 0], 0), run([0, 1], 0)];
  const [A, B, C, D] = [1 - q[0], -r[0], -q[1], 1 - r[1]];
  const det = A * D - B * C;
  const path = run([(D * p[0] - B * p[1]) / det, (A * p[1] - C * p[0]) / det], 1, true);
  const M = path.length - 1;
  let [a, b] = [0, 0];
  for (let i = 0; i < M; i++) { a += path[i][0] * cos((2 * PI * n * i) / M); b += path[i][0] * sin((2 * PI * n * i) / M); }
  return (2 / M) * hypot(a, b);
};

/* 3.3: from the record of a tap to the machine. */
const tapped = ($) => { const m = $.J / $.v0, w = PI / $.p, al = LN2 / $.half; return { m, w, al, k: m * (w * w + al * al) }; };

/* 3.6: where a room on a timer settles. */
const cycled = ($) => { const full = $.p / $.a, P = $.on + $.off, q = exp(-$.a * $.off), r = exp(-$.a * $.on); const high = (full * (1 - r)) / (1 - q * r); return { full, P, q, r, high, low: high * q }; };

/* How far a 64 kg machine on its mount moves after 16 N s spread evenly over `width` seconds. */
const knocked = (width) => {
  let [y, most] = [[0, 0], 0];
  for (const [F, T] of [[16 / width, width], [0, 0.3]]) {
    const r = integrate((t, [x, v]) => [v, (F - 320 * v - 40000 * x) / 64], 0, y, T, 600);
    if (F === 0) most = Math.max(...r.ys.map((q) => abs(q[0])));
    y = r.end;
  }
  return most;
};

export default [
  cc({
    id: 'u3.soft-hammer', title: 'A softer hammer', topics: ['causal-inputs'], level: 2,
    vars: { tip: choice([0.004, '4'], [0.25, '250']) },
    text: (T) => `A machine on its mount swings once every 250 ms. A hammer that touches it for 1 ms sets it swinging. Now the hammer gets a softer tip. It gives the same 16 N s, spread over ${T.tip} ms. Compare the swing that follows with the first one.`,
    parts: [pick('swing', 'swing', [
      ['same', 'Almost the same size', 'The contact is over before the machine has moved much. Only the area of the push counts, and the area is the same.'],
      ['less', 'Much smaller', 'The push lasts a whole swing. Its later part works against motion that its early part started.'],
      ['peak', 'Smaller in proportion to the peak force', 'The peak force does not decide the motion after a short knock. The area does.'],
    ], ($) => ($.tip < 0.05 ? 'same' : 'less'))],
    hints: ['Compare the time of contact with the time of one swing.', 'For a short contact, mΔv is the area under the force, whatever its shape.'],
    steps: ($) => [$.tip < 0.05
      ? 'The contact of 4 ms is a small part of the 250 ms swing. The machine has hardly moved when it ends, so the spring and the damper have done almost nothing yet. The velocity is close to J/m, as before.'
      : 'The contact lasts one full swing. This is no longer an impulse. It is a push that comes on and goes off again, and the two step responses nearly cancel.'],
    second: ($) => { const share = knocked($.tip) / knocked(0.001); return { swing: share > 0.95 ? 'same' : share < 0.5 && share > 0.02 ? 'less' : 'peak' }; },
    cases: [check({ tip: 0.004 }, { swing: 'same' })],
  }),

  cc({
    id: 'u3.choose-method', title: 'Which tool fits the job?', topics: ['laplace-ivp'], level: 2,
    vars: { job: choice(
      ['repeat', 'A press pushes on a machine with the same jerky pattern all day. You want the lasting motion, and which frequency in it is largest.'],
      ['record', 'You have an hour of measured air temperature, and you know how a probe answers one short pulse of heat. You want the reading.'],
      ['switch', 'A motor is already turning at t=0. Its drive steps up at 3 s and is cut at 8 s. You want a formula for its speed.'],
    ) },
    text: (T) => `${T.job} Which tool gets there most directly?`,
    parts: [pick('tool', 'tool', [
      ['fourier', 'A Fourier series, with one gain for each harmonic', 'It fits an input that repeats, when only the lasting motion matters. It has no place for a starting state.'],
      ['convolution', 'A convolution with the impulse response', 'It takes any input, even one that is only a list of measurements, once the impulse response is known.'],
      ['laplace', 'A Laplace transform of the equation', 'It takes the starting state and each switch as one term. Every term inverts from the table.'],
    ], ($) => ({ repeat: 'fourier', record: 'convolution', switch: 'laplace' })[$.job])],
    hints: ['Does the input repeat for ever, or does it have a start?', 'Do you have a formula for the input, or only numbers?', 'Does the state at t=0 matter?'],
    steps: ($) => [{
      repeat: 'The input repeats and only the lasting motion matters. Split it into harmonics, multiply each by its gain, and compare the sizes.',
      record: 'The input is a list of numbers, so there is no formula to transform. The impulse response is known. Add up what each past moment still counts for.',
      switch: 'There is a starting state and an input made of steps. Transform the equation, solve for the output, and invert term by term.',
    }[$.job]],
    // The questions in the hints, asked one after another.
    second: ($) => { const [repeats, formula] = { repeat: [true, true], record: [false, false], switch: [false, true] }[$.job]; return { tool: repeats ? 'fourier' : formula ? 'laplace' : 'convolution' }; },
    cases: [check({ job: 'record' }, { tool: 'convolution' })],
  }),

  nc({
    id: 'u3.drive-filter', title: 'What a coil does to a switched voltage', topics: ['fourier'], lab: 'fourier', level: 3,
    vars: { V: range(12, 48, 12), f: range(50, 150, 50), R: range(2, 6, 2), L: range(10, 30, 10) },
    derive: ($) => ({ w: 2 * PI * $.f, one: through($, 1), three: through($, 3) }),
    text: (T) => `A drive switches between +${T.V} V and −${T.V} V, ${T.f} full cycles a second, with equal times at each. It feeds a coil with resistance ${T.R} Ω and inductance ${T.L} mH, so Li′+Ri=v. Find the amplitude of the current at ${T.f} Hz. Then find the third harmonic of the current as a percentage of it.`,
    parts: [
      part('one', ($) => $.one, 'amplitude of the fundamental (A)', [
        [($) => $.V / hypot($.R, $.w * ($.L / 1000)), 'The fundamental of a square wave is 4/π times its height.'],
        [($) => (4 * $.V) / PI / ($.R + $.w * ($.L / 1000)), 'R and ωL are a quarter turn apart. Combine them as √(R²+ω²L²).'],
        [($) => (4 * $.V) / PI / $.R, 'That leaves out the inductance. The coil resists a changing current.'],
      ]),
      part('share', ($) => (100 * $.three) / $.one, 'third harmonic (% of the fundamental)', [
        [() => 100 / 3, 'That is the share in the voltage. The coil passes the third harmonic less well.'],
        [($) => (300 * $.three) / $.one, 'The third harmonic also enters at a third of the size.'],
      ]),
    ],
    hints: ['Write the voltage as harmonics: b_n=4V/(nπ) for odd n.', 'Each harmonic of the current is b_n over √(R²+(nωL)²).', 'ω is 2π times the cycles per second.'],
    steps: ($, f) => {
      const X = $.w * ($.L / 1000);
      return [
        String.raw`The voltage has odd harmonics only, with $b_n=\dfrac{4V}{n\pi}$. So $b_1=${f((4 * $.V) / PI)}$ V and $b_3=${f((4 * $.V) / (3 * PI))}$ V.`,
        String.raw`The coil divides harmonic $n$ by $\sqrt{R^2+(n\omega L)^2}$, with $\omega L=2\pi(${f($.f)})(${f($.L / 1000)})=${f(X)}$ Ω.`,
        String.raw`At $n=1$ that is ${f(hypot($.R, X))} Ω, and the current is $${f((4 * $.V) / PI)}/${f(hypot($.R, X))}=${f($.one)}$ A.`,
        String.raw`At $n=3$ it is ${f(hypot($.R, 3 * X))} Ω, and the current is ${f($.three)} A.`,
        String.raw`So $I_1=${f($.one)}$ A, and $100\,I_3/I_1=${f((100 * $.three) / $.one)}$ percent.`,
      ];
    },
    second: ($) => { const one = projected($, 1); return { one, share: (100 * projected($, 3)) / one }; },
    sim: { scenario: 'square', setup(s, $) { Object.assign(s, { A: $.V, L: 0.5 / $.f, t0: -0.25 / $.f, t: 0 }); }, read: () => ({}) },
    cases: [check({ V: 24, f: 50, R: 4, L: 10 }, { one: 96 / PI / hypot(4, PI) })],
  }),

  nc({
    id: 'u3.mount-harmonic', title: 'Which harmonic shakes the machine', topics: ['fourier-operations'], lab: 'fourier', level: 3,
    vars: { m: range(50, 100, 25), w0: range(20, 30, 5), hit: choice([3, 'three'], [5, 'five']), F: range(60, 120, 20) },
    derive: ($) => {
      const all = { k: $.m * $.w0 ** 2, c: round(0.01 * $.m * $.w0) * 10, P: round((200 * PI * $.hit) / $.w0) / 100 };
      const sizes = [1, 3, 5, 7].map((n) => swing({ ...$, ...all }, n));
      return { ...all, sizes, amp: sizes[($.hit - 1) / 2] };
    },
    valid: ($) => [1, 3, 5, 7].every((n) => n === $.hit || swing($, n) < 0.8 * $.amp),
    text: (T, $) => `A ${T.m} kg machine stands on a mount with k=${$.k} N/m and c=${$.c} N s/m. A slide inside pushes it with +${T.F} N for half of each ${$.P} s cycle and −${T.F} N for the other half. Which harmonic of the push moves the machine most, and what is the amplitude of that motion in millimetres?`,
    parts: [
      pick('which', 'harmonic', [
        ['1', 'The first', 'It is the largest part of the push, but the mount magnifies a harmonic near its own frequency far more.'],
        ['3', 'The third', 'Compare 3 times the push frequency with √(k/m).'],
        ['5', 'The fifth', 'Compare 5 times the push frequency with √(k/m).'],
        ['7', 'The seventh', 'It enters at a seventh of the size, and it is above the natural frequency, where the mass holds it back.'],
      ], ($) => String($.hit)),
      part('amp', ($) => 1000 * $.amp, 'amplitude (mm)', [
        [($) => (1000 * (4 * $.F)) / ($.hit * PI) / $.k, 'That is what a steady force of that size would do. Near resonance the gain is far above 1/k.'],
        [($) => 1000 * $.hit * $.amp, 'Harmonic n of a square wave is 4F/(nπ). The n is missing.'],
      ]),
    ],
    hints: ['Find √(k/m) and the angular frequency of the push, 2π/P.', 'A square wave has only odd harmonics. Which one falls nearest √(k/m)?', 'Its force is 4F/(nπ), and its gain is 1/√((k−mω²)²+(cω)²).'],
    steps: ($, f) => {
      const n = $.hit, w = (2 * PI * n) / $.P, Fn = (4 * $.F) / (n * PI);
      return [
        String.raw`The mount's own rate is $\sqrt{k/m}=${f($.w0)}$ rad/s. The push repeats at $2\pi/P=${f((2 * PI) / $.P)}$ rad/s.`,
        String.raw`Harmonic ${n} is at $${n}\times${f((2 * PI) / $.P)}=${f(w)}$ rad/s, which is almost the mount's own rate.`,
        String.raw`Its force is $\dfrac{4F}{${n}\pi}=${f(Fn)}$ N.`,
        String.raw`Its gain is $\dfrac{1}{\sqrt{(k-m\omega^2)^2+(c\omega)^2}}=${f($.amp / Fn)}$ m/N. Harmonic 1 is the largest force but moves the machine only ${f(1000 * $.sizes[0])} mm.`,
        String.raw`So harmonic ${n} moves it most, with amplitude $${f(Fn)}\times${par(f($.amp / Fn))}=${f($.amp)}$ m, or $X=${f(1000 * $.amp)}$ mm.`,
      ];
    },
    second: ($) => {
      const got = [1, 3, 5, 7].map((n) => steadyHarmonic($, n));
      const best = got.indexOf(Math.max(...got));
      return { which: String(2 * best + 1), amp: 1000 * got[best] };
    },
    sim: { scenario: 'periodic', setup(s, $) { Object.assign(s, { m: $.m, c: $.c, k: $.k, A: $.F, L: $.P / 2, t0: -$.P / 4, t: 0 }); }, read: (c) => ({ amp: 1000 * c.leaderSize }) },
    cases: [check({ m: 50, w0: 20, hit: 3, F: 60 }, { which: '3' })],
  }),

  nc({
    id: 'u3.tap-test', title: 'Weigh a machine with a hammer', topics: ['causal-inputs'], lab: 'laplace', level: 3,
    vars: { J: range(10, 30, 5), v0: choice([0.2, '0.2'], [0.25, '0.25'], [0.4, '0.4']), p: choice([0.1, '0.1'], [0.125, '0.125'], [0.16, '0.16']), half: choice([0.2, '0.2'], [0.3, '0.3'], [0.4, '0.4']) },
    derive: tapped,
    text: (T) => `A machine stands at rest on a springy mount. A hammer gives it ${T.J} N s. A sensor on it reads ${T.v0} m/s right after the tap. The machine then swings back through its rest position every ${T.p} s, and the size of the swing halves every ${T.half} s. Find the mass of the machine and the stiffness of the mount.`,
    parts: [
      part('m', ($) => $.m, 'mass (kg)', [
        [($) => $.J * $.v0, 'The jump in velocity is J/m, so the mass is J divided by it.'],
        [($) => (2 * $.J) / $.v0, 'That uses energy with the impulse in place of it. Use the jump mΔv=J.'],
      ]),
      part('k', ($) => $.k, 'stiffness (N/m)', [
        [($) => $.m * ((2 * PI) / $.p) ** 2, 'It passes the rest position twice in every full swing.'],
        [($) => $.m * $.w, 'The stiffness goes as the square of the frequency.'],
        [($) => $.m * ($.w ** 2 - $.al ** 2), 'ω_d²=k/m−α², so α² is added to ω_d².'],
      ]),
    ],
    hints: ['The tap is over before the spring or the damper can act. What does mΔv equal?', 'From rest the motion is e^(−αt) sin ω_d t. When is that zero?', 'k/m=ω_d²+α².'],
    steps: ($, f) => [
      String.raw`Across the tap, $m\,\Delta v=J$. So $m=${f($.J)}/${f($.v0)}=${f($.m)}$ kg.`,
      String.raw`After it, $x=\dfrac{v_0}{\omega_d}e^{-\alpha t}\sin\omega_dt$. It is zero every $\pi/\omega_d$ seconds, so $\omega_d=\pi/${f($.p)}=${f($.w)}$ rad/s.`,
      String.raw`The swing halves in ${f($.half)} s, so $\alpha=\ln2/${f($.half)}=${f($.al)}$ per second.`,
      String.raw`The roots are $-\alpha\pm i\omega_d$, so $k/m=\omega_d^2+\alpha^2=${f($.k / $.m)}$.`,
      String.raw`So $m=${f($.m)}$ kg and $k=${f($.m)}\times${f($.k / $.m)}=${f($.k)}$ N/m.`,
    ],
    second: ($) => {
      // Momentum from a short real push, then the stiffness that brings the machine back on time.
      const m = simpson(() => $.J / 1e-3, 0, 1e-3) / $.v0;
      const back = (k) => integrate((t, [x, v]) => [v, -2 * (LN2 / $.half) * v - (k / m) * x], 0, [0, $.v0], $.p, 400).end[0];
      return { m, k: root(back, 0.5 * m * (PI / $.p) ** 2, 1.6 * m * (PI / $.p) ** 2) };
    },
    sim: { scenario: 'impulse', setup(s, $) { Object.assign(s, { m: $.m, c: 2 * $.m * $.al, k: $.k, F: $.J, delay: 0, t: 0 }); }, read: (c, s) => ({ m: s.F / c.kick, k: s.m * c.wn ** 2 }) },
    cases: [check({ J: 16, v0: 0.25, p: 0.125, half: 0.2 }, { m: 64 })],
  }),

  nc({
    id: 'u3.sensor-lag', title: 'Is the probe quick enough?', topics: ['convolution'], lab: 'convolution', level: 2,
    vars: { U: range(20, 60, 20), dur: range(4, 10, 2), share: choice([80, '80%'], [90, '90%'], [95, '95%']), left: range(1, 2, 1) },
    derive: ($) => { const a = -log(1 - $.share / 100) / $.dur; return { a, peak: ($.U * $.share) / 100, wait: log(($.U * $.share) / 100 / $.left) / a }; },
    text: (T) => `A temperature probe obeys y′=a(f−y), where f is the air and y the reading, both measured above the room. A gust ${T.U} °C above the room lasts ${T.dur} s. The probe must reach ${T.share} of that before the gust ends. Find the smallest a that will do. With that a, how long after the gust ends does the reading fall to ${T.left} °C?`,
    parts: [
      part('a', ($) => $.a, 'smallest a (per second)', [
        [($) => -log($.share / 100) / $.dur, 'That sets the gap still to close to the share. The gap left is 1 minus the share.'],
        [($) => $.share / 100 / $.dur, 'That keeps the first rate the whole time. The probe slows as it closes in.'],
        [($) => 1 / $.a, 'That is the time constant 1/a.'],
      ]),
      part('wait', ($) => $.wait, 'time after the gust (s)', [
        [($) => log($.U / $.left) / $.a, 'The probe never reached the full height of the gust. Start from its highest reading.'],
        [($) => $.wait + $.dur, 'That counts from the start of the gust.'],
      ]),
    ],
    hints: ['While the gust blows, the reading is U(1−e^(−at)).', 'Set it to the share at the end of the gust and take a logarithm.', 'Afterwards the reading decays from its peak with the same a.'],
    steps: ($, f) => [
      String.raw`The impulse response is $ae^{-at}$. Convolved with the gust it gives $y=U(1-e^{-at})$ while the gust lasts.`,
      String.raw`At the end, $1-e^{-${f($.dur)}a}=${f($.share / 100)}$, so $e^{-${f($.dur)}a}=${f(1 - $.share / 100)}$ and $a=${f($.a)}$ per second.`,
      String.raw`The highest reading is $${f($.share / 100)}\times${f($.U)}=${f($.peak)}$ °C. It then decays as $${f($.peak)}e^{-aw}$.`,
      String.raw`It is ${f($.left)} °C when $w=\ln(${f($.peak / $.left)})/${par(f($.a))}=${f($.wait)}$ s. So $a=${f($.a)}$ per second and the wait is $${f($.wait)}$ s.`,
    ],
    second: ($) => {
      const a = root((q) => rcConvolution(q, $.U, $.dur, 0, $.dur) - ($.U * $.share) / 100, 0.01, 3);
      return { a, wait: root((w) => rcConvolution(a, $.U, $.dur + w, 0, $.dur) - $.left, 0, 40 / a) };
    },
    // The lab keeps its own a, because the slider would show the answer.
    sim: { scenario: 'pulse', setup(s, $) { Object.assign(s, { U: $.U, duration: $.dur, t: 0 }); }, read: () => ({}) },
    cases: [check({ U: 40, dur: 6, share: 90, left: 1 }, { a: log(10) / 6 })],
  }),

  nc({
    id: 'u3.heater-cycle', title: 'Where a room on a timer settles', topics: ['laplace-ivp'], lab: 'laplace', level: 3,
    vars: { a: range(0.04, 0.08, 0.02), p: range(2, 4, 1), on: range(5, 15, 5), off: range(10, 20, 5) },
    derive: cycled,
    valid: ($) => $.on !== $.off,
    text: (T) => `With y the temperature above the outside, a room follows y′+${T.a}y=${T.p} while its heater is on, and y′+${T.a}y=0 while it is off, with t in minutes. A timer runs it ${T.on} min on and ${T.off} min off, over and over. After many cycles the room swings between two temperatures. Find both.`,
    parts: [
      part('high', ($) => $.high, 'highest y (°C)', [
        [($) => $.full, 'That is where the room would settle with the heater on all the time.'],
        [($) => $.full * (1 - $.r), 'That is the first spell, from cold. Later spells start from a warmer room.'],
        [($) => ($.full * $.on) / $.P, 'That is the average. The room swings above and below it.'],
      ]),
      part('low', ($) => $.low, 'lowest y (°C)', [
        [($) => $.high * $.r, 'The room cools while the heater is off. Use the off time.'],
        [() => 0, 'The heater comes on again long before the room has cooled right down.'],
      ]),
    ],
    hints: ['Call the two temperatures y₁ and y₂. The room goes from y₁ to y₂ while the heater is on.', 'While it is on, the gap to p/a shrinks by e^(−a·on).', 'While it is off, y₁=y₂e^(−a·off). Solve the pair.'],
    steps: ($, f) => [
      String.raw`With the heater on, the room heads for $p/a=${f($.full)}$ °C. The gap shrinks by $e^{-${f($.a)}(${f($.on)})}=${f($.r)}$ in each spell.`,
      String.raw`So $y_2=${f($.full)}-(${f($.full)}-y_1)(${f($.r)})$.`,
      String.raw`With it off, $y_1=y_2e^{-${f($.a)}(${f($.off)})}=${f($.q)}\,y_2$.`,
      String.raw`Put the second in the first: $y_2=\dfrac{${f($.full)}(1-${f($.r)})}{1-${f($.r)}\times${f($.q)}}=${f($.high)}$ °C.`,
      String.raw`So the room swings between $y_1=${f($.low)}$ °C and $y_2=${f($.high)}$ °C.`,
    ],
    second: ($) => {
      let y = 0;
      let high = 0;
      for (let i = 0; i < 60; i++) {
        high = integrate((t, z) => $.p - $.a * z, 0, y, $.on, 60).end;
        y = integrate((t, z) => -$.a * z, 0, high, $.off, 60).end;
      }
      return { high, low: y };
    },
    sim: { scenario: 'heater', setup(s, $) { Object.assign(s, { a: $.a, F: $.p, on: $.on, period: $.P, delay: 0, t: 0 }); }, read: (c) => ({ high: c.high, low: c.low }) },
    cases: [check({ a: 0.05, p: 3, on: 10, off: 20 }, { high: (60 * (1 - exp(-0.5))) / (1 - exp(-1.5)) })],
  }),

  nc({
    id: 'u3.motor-load', title: 'Load a running motor', topics: ['laplace-ivp'], lab: 'laplace', level: 2,
    vars: { p: range(200, 400, 100), a: range(1, 2, 0.5), q: range(50, 150, 50), T: range(1, 2, 0.5), w: range(0.5, 1, 0.5) },
    derive: ($) => { const t = $.T + $.w; return { t, up: ($.p / $.a) * (1 - exp(-$.a * t)), down: ($.q / $.a) * (1 - exp(-$.a * $.w)) }; },
    text: (T, $) => `A motor starts from rest. Its drive speeds it up at ${T.p} rad/s², and friction slows it at ${lin([$.a, 'ω'])}. At ${T.T} s it takes up a load that slows it by a further ${T.q} rad/s². Choose the equation for its speed. Then find the speed at ${$.t} s, in rad/s.`,
    parts: [
      pick('eq', 'equation', [
        ['step', String.raw`$\omega'+a\omega=p-q\,u(t-T)$`, 'The load is a steady pull that starts at T, so it is a step taken off the drive.'],
        ['tap', String.raw`$\omega'+a\omega=p-q\,\delta(t-T)$`, 'That is a single knock. It would make the speed jump, and then it would be gone.'],
        ['late', String.raw`$\omega'+a\omega=(p-q)\,u(t-T)$`, 'That leaves the motor off until T. The drive is on from the start.'],
      ], () => 'step'),
      part('speed', ($) => $.up - $.down, (T, $) => `speed at ${$.t} s (rad/s)`, [
        [($) => $.up - ($.q / $.a) * (1 - exp(-$.a * $.t)), 'The load has its own clock. Use the time since it came on.'],
        [($) => $.up, 'That is the motor without its load.'],
        [($) => ($.p - $.q) / $.a, 'That is where the speed settles. It is not there yet.'],
      ]),
    ],
    hints: ['Add the rates: the drive, the friction, and the load from T on.', 'Transform: (s+a)Ω=p/s−q e^(−sT)/s.', '1/[s(s+a)] inverts to (1−e^(−at))/a. The second term uses t−T.'],
    steps: ($, f) => [
      String.raw`The rates add to $\omega'+${lin([$.a, '\\omega'])}=${f($.p)}-${f($.q)}u(t-${f($.T)})$, with $\omega(0)=0$.`,
      String.raw`Transform and solve: $\Omega=\dfrac{${f($.p)}-${f($.q)}e^{${lin([-$.T, 's'])}}}{s(s+${f($.a)})}$.`,
      String.raw`Invert: $\omega=${f($.p / $.a)}(1-e^{${lin([-$.a, 't'])}})-${f($.q / $.a)}(1-e^{${lin([-$.a, `(t-${f($.T)})`])}})$ after ${f($.T)} s.`,
      String.raw`At ${f($.t)} s the drive has given ${f($.up)}, and the load has taken ${f($.down)} in ${f($.w)} s.`,
      String.raw`So $\omega=${f($.up)}-${f($.down)}=${f($.up - $.down)}$ rad/s.`,
    ],
    second: ($) => ({ eq: 'step', speed: integrate((t, z) => $.p - $.q - $.a * z, 0, integrate((t, z) => $.p - $.a * z, 0, 0, $.T, 1024).end, $.w, 1024).end }),
    sim: { scenario: 'motor', setup(s, $) { Object.assign(s, { a: $.a, F: $.p, load: $.q, delay: $.T, t: $.t }); }, read: (c) => ({ speed: c.x }) },
    cases: [check({ p: 300, a: 2, q: 100, T: 2, w: 1 }, { eq: 'step', speed: 150 * (1 - exp(-6)) - 50 * (1 - exp(-2)) })],
  }),

  nc({
    id: 'u3.ring-poles', title: 'Read a tuner from its ringing', topics: ['transfer'], lab: 'radio-tuner', level: 3,
    vars: { f: range(40, 80, 20), L: range(5, 15, 5), tau: choice([0.1, '0.1'], [0.2, '0.2'], [0.4, '0.4'], [0.5, '0.5']) },
    derive: ($) => { const al = 1 / ($.tau * 1e-3), w = 2 * PI * $.f * 1e3, w0 = hypot(al, w); return { al, w, w0, R: 2 * ($.L / 1000) * al, Q: w0 / (2 * al) }; },
    text: (T) => `The signal into a tuner stops. The voltage on its capacitor goes on ringing at ${T.f} kHz, and the size of the ringing falls to 37% (a factor 1/e) in ${T.tau} ms. The coil is ${T.L} mH. The tuner is a series circuit with H(s)=1/(LCs²+RCs+1). Find the real part of its poles, its resistance, and Q=ω₀L/R.`,
    parts: [
      part('re', ($) => -$.al, 'real part of the poles (per second)', [
        [($) => $.al, 'A pole to the right of the imaginary axis would make the ringing grow.'],
        [($) => -$.tau * 1e-3, 'That is the time constant. The real part is a rate, one over it.'],
      ]),
      part('R', ($) => $.R, 'resistance (Ω)', [
        [($) => $.R / 2, 'The real part is −R/(2L). A 2 is missing.'],
        [($) => $.w * ($.L / 1000), 'That is ωL, which holds the ringing up. R is what makes it fade.'],
      ]),
      part('Q', ($) => $.Q, 'Q', [
        [($) => $.Q * 2, 'Q is ω₀τ/2, because R=2L/τ.'],
        [($) => ($.f * $.tau) / 2, 'That uses cycles per second. ω₀ is in radians per second.'],
      ]),
    ],
    hints: ['A pole at −α±iω rings as e^(−αt) cos(ωt+φ).', 'The roots of LCs²+RCs+1 have real part −R/(2L).', 'ω₀ is the distance of the pole from the origin. Here it is almost the ringing frequency.'],
    steps: ($, f) => [
      String.raw`Ringing $e^{-\alpha t}\cos(\omega t+\phi)$ comes from poles at $-\alpha\pm i\omega$. It falls to $1/e$ in $1/\alpha$, so $\alpha=${f($.al)}$ per second.`,
      String.raw`The denominator $LCs^2+RCs+1$ has roots with real part $-\dfrac{R}{2L}$. So $R=2L\alpha=2(${f($.L / 1000)})(${f($.al)})=${f($.R)}$ Ω.`,
      String.raw`The ringing frequency is $\omega=2\pi(${f($.f)}\times10^3)=${f($.w)}$ rad/s, and $\omega_0=\sqrt{\omega^2+\alpha^2}=${f($.w0)}$ rad/s.`,
      String.raw`$Q=\omega_0L/R=${f($.w0 * ($.L / 1000))}/${f($.R)}=${f($.Q)}$.`,
      String.raw`So the real part is $-\alpha=${f(-$.al)}$ per second, $R=${f($.R)}$ Ω and $Q=${f($.Q)}$.`,
    ],
    second: ($) => {
      // Fit R and 1/C so that the free charge has decayed as heard after whole cycles, then read Q as the gain at ω₀.
      const L = $.L / 1000;
      const T = 1 / ($.f * 1e3);
      const n = round(($.tau * 1e-3) / T) || 1;
      const after = (R) => { const g = R / (2 * L); return integrate((t, [q, i]) => [i, -2 * g * i - (g * g + $.w ** 2) * q], 0, [1, -g], n * T, n * 96).end[0]; };
      const R = root((r) => after(r) - exp((-n * T) / ($.tau * 1e-3)), 1, 2000);
      const S = L * ((R / (2 * L)) ** 2 + $.w ** 2);
      const w0 = sqrt(S / L);
      return { re: -R / (2 * L), R, Q: S / hypot(S - L * w0 * w0, R * w0) };
    },
    // The lab stays on its own tuner. Its sliders would show this one's resistance.
    sim: { scenario: 'ring', setup() {}, read: () => ({}) },
    cases: [check({ f: 60, L: 10, tau: 0.2 }, { re: -5000, R: 100 })],
  }),
];

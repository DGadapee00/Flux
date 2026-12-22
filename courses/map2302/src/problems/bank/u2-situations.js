/** Unit 2 practice in real situations, one or more for every chapter 2.1 to 2.8. Each asks for the
 * equation or the method first and then for a number. second() finds the number by another route. */
import { freeOscillator } from '@flux/subjects/math/oscillator.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { solveLinear } from '@flux/subjects/math/ode-methods.js';
import { problem, range, choice, kase, num, par, an } from '../kit.js';
import { citation } from '../../data/textbook.js';

const { PI, abs, atan, atan2, cos, exp, hypot, log, sin, sqrt } = Math;
const g = 9.81;
const base = (kind) => (spec) => problem({ exam: 'u2', kind, ...spec, src: citation(spec.topics[0]) });
const nc = base('numeric');
const cc = base('conceptual');
const part = (id, get, label, traps) => num(id, get, '', { label, tol: 0.004, abs: 1e-9, traps });
const pick = (id, label, opts, correct) => ({ id, kind: 'choice', label, multi: false, options: opts.map(([value, name, why]) => ({ value, label: name, why })), correct });
const check = (v, want) => kase('Flux check value: the closed form, checked by a second method', v, want, { note: 'Not from a source. The value is the derived formula, confirmed by an independent calculation.' });
/** Where a function that changes sign once on [lo, hi] is zero. */
const root = (f, lo, hi) => {
  const s = Math.sign(f(lo));
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === s) lo = m; else hi = m; }
  return (lo + hi) / 2;
};

/* 2.2: how long a 20 kg door on an 80 N/m spring takes to stay within 1 cm of shut. */
const settle = (c) => { let last = 0; for (let t = 0; t < 30; t += 0.005) if (abs(freeOscillator(20, c, 80, 1, 0, t).x) > 0.01) last = t; return last; };

/* 2.4: the machine of the notes, 64 kg on 40000 N/m. */
const SPEED = { wash: 10, middle: 25, spin: 80 };
const steady = ($) => ({ re: 40000 - 64 * $.w ** 2, im: $.c * $.w });

/* 2.7 */
const wall = ($) => {
  if ($.kind === 'heat') { const C = ($.yb - $.ya) / log($.b / $.a); return { C, y: $.ya + C * log($.r / $.a) }; }
  const C = ($.yb * $.b - $.ya * $.a) / ($.b ** 2 - $.a ** 2), D = $.a * ($.ya - C * $.a);
  return { C, D, y: C * $.r + D / $.r };
};

/* 2.8 */
const rail = ($) => {
  const beta = ($.k / (4 * $.EI)) ** 0.25;
  return { beta, sink: 1000 * $.P / (8 * beta ** 3 * $.EI), moment: $.P * 1000 / (4 * beta), level: (3 * PI) / (4 * beta) };
};
const beam = ($) => ({ tip: (11 * $.q * $.L ** 4) / (120 * $.EI), wall: ($.q * $.L ** 2) / 3 });
/** The value of ∫ f over [a, b] by Simpson's rule. */
const area = (f, a, b, n = 400) => { const h = (b - a) / n; let s = 0; for (let i = 0; i <= n; i++) s += f(a + i * h) * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); return (s * h) / 3; };

export default [
  nc({
    id: 'u2.spring-release', title: 'A hanging mass, pulled down and pushed up', topics: ['characteristic'], lab: 'oscillator', level: 2,
    vars: { m: range(1, 4, 1), d: range(5, 20, 5), y: range(2, 6, 1), v: range(0.2, 0.8, 0.2), ask: choice(['swing', 'how far it swings'], ['time', 'when it first passes rest']) },
    derive: ($) => ({ w: sqrt(g / ($.d / 100)) }),
    text: (T, $) => `${an(T.m, true)} kg mass hangs at rest and stretches its spring by ${T.d} cm. You pull it ${T.y} cm further down and let go with an upward push of ${T.v} m/s. Let x be its height above rest, with no damping and g=9.81 m/s². Choose the equation. Then find ${$.ask === 'swing' ? 'how far from rest it swings, in centimetres' : 'when it first passes the rest position, in seconds'}.`,
    parts: [
      pick('eq', 'equation', [
        ['rest', String.raw`$x''+(g/d)\,x=0$`, 'At rest the spring already carries the weight, kd=mg. So k/m=g/d, and gravity drops out when x is measured from rest.'],
        ['weight', String.raw`$x''+(g/d)\,x=-g$`, 'Gravity is counted twice. The stretch d already balances it.'],
        ['mass', String.raw`$x''+(g/(md))\,x=0$`, 'k=mg/d, so the mass cancels in k/m.'],
      ], () => 'rest'),
      part('value', ($) => ($.ask === 'swing' ? hypot($.y, 100 * $.v / $.w) : atan($.y * $.w / (100 * $.v)) / $.w), (T, $) => ($.ask === 'swing' ? 'greatest distance from rest (cm)' : 'time to reach rest (s)'), [
        [($) => ($.ask === 'swing' ? $.y : PI / (2 * $.w)), 'That is a release from rest. The push gives a sine term as well.'],
        [($) => ($.ask === 'swing' ? hypot($.y, 100 * $.v) : $.y / (100 * $.v)), ($) => ($.ask === 'swing' ? 'The sine coefficient is v₀/ω, not v₀.' : 'The speed is not constant. The spring adds to it on the way.')],
      ]),
    ],
    hints: ['At rest the spring force equals the weight. That gives k/m without the mass.', 'Upward is positive, so x(0) is negative and v(0) is positive.', 'Fit A cos ωt+B sin ωt to both starting values.'],
    steps: ($, f) => [
      String.raw`At rest $kd=mg$, so $k/m=g/d=9.81/${f($.d / 100)}=${f(g / ($.d / 100))}$. Measured from rest, $x''+(g/d)x=0$ and $\omega=${f($.w)}$ rad/s.`,
      String.raw`$x=A\cos\omega t+B\sin\omega t$ with $A=${f(-$.y)}$ cm and $B=v_0/\omega=${f(100 * $.v / $.w)}$ cm.`,
      $.ask === 'swing' ? String.raw`The swing is $\sqrt{A^2+B^2}=${f(hypot($.y, 100 * $.v / $.w))}$ cm.`
        : String.raw`$x=0$ when $\tan\omega t=-A/B=${f($.y * $.w / (100 * $.v))}$. So $\omega t=${f(atan($.y * $.w / (100 * $.v)))}$ and $t=${f(atan($.y * $.w / (100 * $.v)) / $.w)}$ s.`,
    ],
    second: ($) => {
      const go = (t) => integrate((s, [x, v]) => [v, -($.w ** 2) * x], 0, [-$.y, 100 * $.v], t, 1024).end;
      const T = (2 * PI) / $.w;
      if ($.ask === 'time') return { eq: 'rest', value: root((t) => go(t)[0], 0, T / 4) };
      return { eq: 'rest', value: go(root((t) => go(t)[1], T / 1e3, T / 2))[0] };
    },
    sim: { scenario: 'none', setup(s, $) { Object.assign(s, { m: $.m, c: 0, k: $.m * $.w ** 2, x0: -$.y / 100, v0: $.v, t: 0 }); }, read: (c, s, $) => ($.ask === 'swing' ? { value: 100 * sqrt((2 * c.energyInitial) / s.k) } : {}) },
    cases: [check({ m: 2, d: 10, y: 3, v: 0.4, ask: 'swing' }, { value: 5.0291 })],
  }),

  cc({
    id: 'u2.door-closer', title: 'Tune a door closer', topics: ['vibrations'], level: 2,
    vars: { door: choice(['creeps', 'creeps shut. It never swings past the frame, and it takes three times as long as it should'], ['swings', 'swings past the shut position and back several times before it stops']) },
    text: (T) => `A sliding door has a spring that pulls it shut and a damper that you can adjust. The door ${T.door}. Which change shuts it sooner?`,
    parts: [pick('fix', 'change', [
      ['less', 'Less damping', 'A door that creeps is overdamped. Its slow mode decays at about k/c, so a smaller c speeds it up.'],
      ['more', 'More damping', 'A door that swings is underdamped. Its swings fade as e^(−ct/2m), so a larger c ends them sooner.'],
      ['none', 'No change to the damper helps', 'The damper moves the door between creeping and swinging. The quickest setting lies between them.'],
    ], ($) => ($.door === 'creeps' ? 'less' : 'more'))],
    hints: ['Decide first if the roots are real or complex.', 'Then ask which root makes the last part slow, and how c moves it.'],
    steps: ($) => [$.door === 'creeps'
      ? String.raw`No swing means two real roots. The slow one is about $-k/c$, so the door shuts sooner with less damping, down to $c=2\sqrt{mk}$.`
      : String.raw`Swinging means complex roots with real part $-c/(2m)$. More damping makes the swings fade sooner, up to about $c=2\sqrt{mk}$.`],
    second: ($) => { const c = $.door === 'creeps' ? 200 : 25, now = settle(c), less = settle(0.7 * c), more = settle(1.4 * c); return { fix: Math.min(less, more) >= now ? 'none' : less < more ? 'less' : 'more' }; },
    cases: [check({ door: 'creeps' }, { fix: 'less' })],
  }),

  nc({
    id: 'u2.machine-start', title: 'A machine whose pull settles as it starts', topics: ['exponential-response'], lab: 'resonance', level: 2,
    vars: { F: range(100, 400, 100), a: range(10, 30, 10), start: choice(['builds', 'builds up from zero'], ['settles', 'starts at twice its final size and settles']) },
    derive: ($) => ({ sgn: $.start === 'builds' ? -1 : 1, p: 64 * $.a ** 2 - 320 * $.a + 40000 }),
    text: (T, $) => `A machine starts on a mount with m=64 kg, c=320 N s/m and k=40000 N/m. Its pull on the mount ${T.start}: F(t)=${T.F}(1${$.sgn < 0 ? '−' : '+'}e^(−${T.a}t)) N. Choose the trial. Then find its coefficients A and C in millimetres.`,
    parts: [
      pick('trial', 'trial', [
        ['both', String.raw`$A+Ce^{-at}$`, 'One term for each term of the force. Neither rate is a root, so no factor of t is needed.'],
        ['exp', String.raw`$Ce^{-at}$`, 'The constant part of the force needs a constant in the trial.'],
        ['t', String.raw`$A+Cte^{-at}$`, 'The factor t belongs only when −a is a root of p. Here p(−a) is not zero.'],
      ], () => 'both'),
      part('A', ($) => (1000 * $.F) / 40000, 'A (mm)', [[($) => ($.sgn < 0 ? -1 : 2) * (1000 * $.F) / 40000, ($) => ($.sgn < 0 ? 'The minus sign belongs to the exponential part of the force.' : 'That is the size at the start. A answers the part that stays.')], [($) => $.F / 40000, 'That is in metres. The question asks for millimetres.']]),
      part('C', ($) => (1000 * $.sgn * $.F) / $.p, 'C (mm)', [[($) => (-1000 * $.sgn * $.F) / $.p, 'Check the sign of the exponential part of the force.'], [($) => (1000 * $.sgn * $.F) / (64 * $.a ** 2 + 320 * $.a + 40000), 'The rate is −a, so the damping term is −ca.'], [($) => (1000 * $.sgn * $.F) / 40000, 'Dividing by k works only for the constant part. Divide by p(−a) here.']]),
    ],
    hints: ['Split the force into a constant and an exponential.', 'For an input at rate r the response is the input divided by p(r). The constant has r=0.'],
    steps: ($, f) => [
      String.raw`$p(r)=64r^2+320r+40000$. The force has the rates $0$ and $-${f($.a)}$, and neither is a root. So $x_p=A+Ce^{-${f($.a)}t}$.`,
      String.raw`$p(0)=40000$ and $p(-${f($.a)})=${f(64 * $.a ** 2)}-${f(320 * $.a)}+40000=${f($.p)}$.`,
      String.raw`$A=${f($.F)}/40000$ m $=${f($.F / 40)}$ mm, and $C=${f($.sgn * $.F)}/${f($.p)}$ m $=${f((1000 * $.sgn * $.F) / $.p)}$ mm.`,
    ],
    second: ($) => { // Match the equation at two times, with the derivatives of the trial taken numerically.
      const h = 1e-4, e = (t) => exp(-$.a * t);
      const L = (y) => (t) => (64 * (y(t + h) - 2 * y(t) + y(t - h))) / h ** 2 + (320 * (y(t + h) - y(t - h))) / (2 * h) + 40000 * y(t);
      const ts = [0.02, 0.09];
      const [A, C] = solveLinear(ts.map((t) => [L(() => 1)(t), L(e)(t)]), ts.map((t) => 1000 * $.F * (1 + $.sgn * e(t))));
      return { trial: 'both', A, C };
    },
    sim: { scenario: 'exponential', setup(s, $) { Object.assign(s, { m: 64, c: 320, k: 40000, F: $.sgn * $.F, w: -$.a, x0: 0, v0: 0, t: 0 }); }, read: (c) => ({ C: 1000 * c.coefficient }) },
    cases: [check({ F: 200, a: 10, start: 'builds' }, { A: 5, C: -4.62963 })],
  }),

  nc({
    id: 'u2.spin-speed', title: 'A washing machine at three speeds', topics: ['frequency-response'], lab: 'resonance', level: 2,
    vars: { c: range(160, 480, 160), F: range(40, 120, 20), speed: choice(['wash', 'washes'], ['middle', 'passes through the middle of its run-up'], ['spin', 'spins']) },
    derive: ($) => ({ w: SPEED[$.speed] }),
    text: (T, $) => `A 64 kg washing machine stands on a mount with k=40000 N/m and c=${T.c} N s/m. When it ${T.speed}, the drum turns at ${SPEED[$.speed]} rad/s and pushes with ${T.F} cos(${SPEED[$.speed]}t) N. How does the machine move compared with the push, and how large is the steady shake in millimetres?`,
    parts: [
      pick('phase', 'timing', [
        ['with', 'Nearly in step with the push', 'Below the natural frequency the spring term wins, so the lag is small.'],
        ['quarter', 'A quarter turn behind the push', 'At the natural frequency the spring and mass terms cancel. Only the damper is left, and its lag is π/2.'],
        ['against', 'Nearly opposite to the push', 'Above the natural frequency the mass term wins, so the lag is close to π.'],
      ], ($) => ({ wash: 'with', middle: 'quarter', spin: 'against' })[$.speed]),
      part('size', ($) => { const s = steady($); return (1000 * $.F) / hypot(s.re, s.im); }, 'steady size (mm)', [
        [($) => (1000 * $.F) / 40000, 'That is the stretch under a steady push. The mass and the damper also take part.'],
        [($) => (1000 * $.F) / hypot(40000 + 64 * $.w ** 2, $.c * $.w), 'Two derivatives of a cosine give −ω², so the mass term is subtracted from k.'],
      ]),
    ],
    hints: ['Find the natural frequency and compare it with the drum speed.', 'The size is F/√((k−mω²)²+(cω)²).'],
    steps: ($, f) => { const s = steady($); return [
      String.raw`$\omega_n=\sqrt{40000/64}=25$ rad/s, and the drum turns at $${f($.w)}$ rad/s.`,
      String.raw`$k-m\omega^2=${f(s.re)}$ and $c\omega=${f(s.im)}$, both in N/m. ${{ wash: 'The spring term wins: the lag is small.', middle: 'Only the damper is left: the lag is a quarter turn.', spin: 'The mass term wins: the lag is close to half a turn.' }[$.speed]}`,
      String.raw`The size is $${f($.F)}/${f(hypot(s.re, s.im))}$ m $=${f((1000 * $.F) / hypot(s.re, s.im))}$ mm.`,
    ]; },
    second: ($) => { // Balance the cosine and sine parts of the equation for x = P cos ωt + Q sin ωt.
      const s = steady($), [P, Q] = solveLinear([[s.re, s.im], [-s.im, s.re]], [1000 * $.F, 0]), lag = atan2(Q, P);
      return { size: hypot(P, Q), phase: lag < 1 ? 'with' : lag > 2.1 ? 'against' : 'quarter' };
    },
    sim: { scenario: 'damped', setup(s, $) { Object.assign(s, { m: 64, c: $.c, k: 40000, F: $.F, w: $.w, x0: 0, v0: 0, t: 0 }); }, read: (c) => ({ size: 1000 * c.amplitude }) },
    cases: [check({ c: 320, F: 80, speed: 'middle' }, { phase: 'quarter', size: 10 })],
  }),

  nc({
    id: 'u2.push-response', title: 'Two taps on a mount', topics: ['variation-parameters'], level: 3,
    vars: { J1: range(2, 6, 1), J2: range(1, 4, 1), T: range(0.05, 0.1, 0.01), t: range(0.15, 0.25, 0.02), way: choice(['same', 'the same way'], ['back', 'the opposite way']) },
    derive: ($) => { const h = (t) => (1000 * exp(-2.5 * t) * sin(sqrt(618.75) * t)) / (64 * sqrt(618.75)), J = $.way === 'same' ? $.J2 : -$.J2; return { J, a: $.J1 * h($.t), b: J * h($.t - $.T), h1: h($.t), h2: h($.t - $.T) }; },
    valid: ($) => abs($.a + $.b) > 0.5 && abs($.a) > 0.5 && abs($.b) > 0.5,
    text: (T) => `A 64 kg machine rests on a mount with c=320 N s/m and k=40000 N/m. A hammer taps it with ${T.J1} N s at t=0. At t=${T.T} s a second tap of ${T.J2} N s goes ${T.way}. A tap is so short that it only changes the speed. Find the displacement at t=${T.t} s in millimetres.`,
    parts: [part('x', ($) => $.a + $.b, 'displacement (mm)', [
      [($) => ($.J1 + $.J) * $.h1, 'The second tap is younger. Its motion started later, so use h(t−τ) for it.'],
      [($) => $.a, 'That is only the first tap. The second one adds its own motion.'],
      [($) => $.a - $.b, 'Check the direction of the second tap.'],
    ])],
    hints: ['A tap of J newton seconds gives the speed J/m. What follows is free motion.', 'For one unit of tap, h(t)=e^(−αt) sin(ω_d t)/(mω_d).', 'Add the two motions. Each one is measured from its own tap.'],
    steps: ($, f) => [
      String.raw`$\alpha=320/128=2.5$ per second and $\omega_d=\sqrt{625-6.25}=${f(sqrt(618.75))}$ rad/s. One unit of tap leaves $h(t)=\dfrac{e^{-2.5t}\sin\omega_dt}{64\,\omega_d}$.`,
      String.raw`The first tap is $${f($.t)}$ s old: $${f($.J1)}\,h(${f($.t)})$ is $${f($.a)}$ mm.`,
      String.raw`The second is $${f($.t - $.T)}$ s old: $${par(f($.J))}\,h(${f($.t - $.T)})$ is $${f($.b)}$ mm.`,
      String.raw`Together $x=${f($.a)}+${par(f($.b))}=${f($.a + $.b)}$ mm.`,
    ],
    second: ($) => { // Follow the machine itself: free motion, a jump in speed, free motion.
      const go = (s, t) => integrate((_, [x, v]) => [v, -5 * v - 625 * x], 0, s, t, 1024).end;
      const [x, v] = go([0, (1000 * $.J1) / 64], $.T);
      return { x: go([x, v + (1000 * $.J) / 64], $.t - $.T)[0] };
    },
    cases: [check({ J1: 4, J2: 2, T: 0.05, t: 0.15, way: 'back' }, { x: -1.55553 })],
  }),

  cc({
    id: 'u2.write-kernel', title: 'Write the response to any force', topics: ['variation-parameters'], level: 2,
    vars: { eq: choice(['free', String.raw`$2x''+18x=f(t)$`], ['damped', String.raw`$x''+2x'+10x=f(t)$`], ['critical', String.raw`$x''+4x'+4x=f(t)$`]) },
    text: (T) => `A sensor will record the force f(t) on a machine. The machine obeys ${T.eq} and starts at rest. You want x(t) ready before the test. Which integral do you write down?`,
    parts: [pick('h', 'response', [
      ['free', String.raw`$\frac16\int_0^t\sin3(t-\tau)\,f(\tau)\,d\tau$`, 'The roots are ±3i and m=2. A unit push gives the speed 1/2, so h(t)=sin(3t)/6.'],
      ['damped', String.raw`$\frac13\int_0^te^{-(t-\tau)}\sin3(t-\tau)\,f(\tau)\,d\tau$`, 'The roots are −1±3i, so a unit push leaves h(t)=e^(−t) sin(3t)/3.'],
      ['critical', String.raw`$\int_0^t(t-\tau)e^{-2(t-\tau)}f(\tau)\,d\tau$`, 'The root −2 is double, so a unit push leaves h(t)=te^(−2t).'],
      ['now', String.raw`$\int_0^tf(\tau)\,d\tau$`, 'This adds the pushes but not what the spring does after each one.'],
    ], ($) => $.eq)],
    hints: ['Find the free motion after a unit push: x(0)=0 and v(0)=1/m.', 'A push at τ is t−τ old. Use the free motion at that age.'],
    steps: ($) => [{
      free: String.raw`$x(0)=0$ and $v(0)=\frac12$ give $h(t)=\frac16\sin3t$. Add the pushes: $\int_0^th(t-\tau)f(\tau)\,d\tau$.`,
      damped: String.raw`$r=-1\pm3i$. $x(0)=0$ and $v(0)=1$ give $h(t)=\frac13e^{-t}\sin3t$. Add the pushes: $\int_0^th(t-\tau)f(\tau)\,d\tau$.`,
      critical: String.raw`$r=-2$ twice. $x(0)=0$ and $v(0)=1$ give $h(t)=te^{-2t}$. Add the pushes: $\int_0^th(t-\tau)f(\tau)\,d\tau$.`,
    }[$.eq]],
    second: ($) => { // The response to a steady force f = 1, from the equation and from each integral.
      const [m, c, k] = { free: [2, 0, 18], damped: [1, 2, 10], critical: [1, 4, 4] }[$.eq];
      const want = integrate((_, [x, v]) => [v, (1 - c * v - k * x) / m], 0, [0, 0], 0.8, 1024).end[0];
      const h = { free: (u) => sin(3 * u) / 6, damped: (u) => (exp(-u) * sin(3 * u)) / 3, critical: (u) => u * exp(-2 * u), now: () => 1 };
      return { h: Object.keys(h).reduce((a, b) => (abs(area(h[b], 0, 0.8) - want) < abs(area(h[a], 0, 0.8) - want) ? b : a)) };
    },
    cases: [check({ eq: 'critical' }, { h: 'critical' })],
  }),

  cc({
    id: 'u2.wall-profile', title: 'How temperature falls through a wall', topics: ['cauchy-euler'], level: 2,
    vars: { shape: choice(['flat', 'a flat wall. The same heat crosses every layer, so T′ is constant'], ['pipe', 'a pipe wall. The circles grow with r, so rT′ is constant'], ['ball', 'the wall of a hollow ball. The spheres grow with r², so r²T′ is constant']) },
    text: (T) => `Heat flows steadily through ${T.shape}. Which formula gives the temperature?`,
    parts: [pick('form', 'temperature', [
      ['flat', String.raw`$A+Br$`, 'The equation is T″=0, with the powers 0 and 1.'],
      ['pipe', String.raw`$A+B\ln r$`, 'The equation is r²T″+rT′=0. The power 0 is a double root, so ln r appears.'],
      ['ball', String.raw`$A+B/r$`, 'The equation is r²T″+2rT′=0, with the powers 0 and −1.'],
    ], ($) => $.shape)],
    hints: ['Differentiate the constant quantity to get a second-order equation.', 'Try T=rⁿ and find both powers. A double power brings ln r.'],
    steps: ($) => [{
      flat: String.raw`$T''=0$. With $T=r^n$, $n(n-1)=0$. So $T=A+Br$.`,
      pipe: String.raw`$(rT')'=0$ is $r^2T''+rT'=0$. With $T=r^n$, $n^2=0$, a double root. So $T=A+B\ln r$.`,
      ball: String.raw`$(r^2T')'=0$ is $r^2T''+2rT'=0$. With $T=r^n$, $n(n+1)=0$. So $T=A+B/r$.`,
    }[$.shape]],
    second: ($) => { // The share of the drop between r = 1 and 3 that happens before r = 2.
      const n = { flat: 0, pipe: 1, ball: 2 }[$.shape], share = area((r) => r ** -n, 1, 2) / area((r) => r ** -n, 1, 3);
      const forms = { flat: (r) => r, pipe: log, ball: (r) => 1 / r };
      const miss = (id) => abs((forms[id](2) - forms[id](1)) / (forms[id](3) - forms[id](1)) - share);
      return { form: Object.keys(forms).reduce((a, b) => (miss(b) < miss(a) ? b : a)) };
    },
    cases: [check({ shape: 'ball' }, { form: 'ball' })],
  }),

  nc({
    id: 'u2.cauchy-euler', title: 'Through a pipe wall by powers of r', topics: ['cauchy-euler'], lab: 'cauchy-euler', level: 2,
    vars: { a: range(20, 60, 20), thick: choice([1.5, '1.5'], [2, '2']), ya: range(16, 24, 2), yb: range(4, 10, 2), kind: choice(['heat', 'temperature'], ['stretch', 'outward stretch']) },
    derive: ($) => {
      const b = $.a * $.thick, r = 1.25 * $.a;
      if ($.kind === 'heat') return { b, r, ya: 10 * $.ya, yb: 10 * $.yb };
      // A steel pipe under 2ya MPa, as the lab has it. The faces are given to 0.01 µm, as measured.
      const p = 2 * $.ya, u = (x) => Number(((1000 * p * $.a ** 2 * (0.7 * x + (1.3 * b * b) / x)) / (2e5 * (b * b - $.a ** 2))).toFixed(2));
      return { b, r, p, ya: u($.a), yb: u(b) };
    },
    text: (T, $) => ($.kind === 'heat'
      ? `The inside face of a pipe, at r=${T.a} mm, is kept at ${$.ya} °C. The outside face, at r=${$.b} mm, is at ${$.yb} °C. The temperature obeys r²T″+rT′=0. Choose the general solution. Then find T at r=${$.r} mm.`
      : `Under pressure, the inside face of a pipe at r=${T.a} mm moves out by ${$.ya} µm. The outside face at r=${$.b} mm moves out by ${$.yb} µm. The movement obeys r²u″+ru′−u=0. Choose the general solution. Then find u at r=${$.r} mm, in µm.`),
    parts: [
      pick('form', 'general solution', [
        ['heat', String.raw`$C_1+C_2\ln r$`, 'The indicial equation n²=0 has the double root 0.'],
        ['stretch', String.raw`$C_1r+C_2/r$`, 'The indicial equation n²−1=0 has the roots 1 and −1.'],
        ['line', String.raw`$C_1+C_2r$`, 'This solves y″=0, which is a flat wall.'],
      ], ($) => $.kind),
      part('y', ($) => wall($).y, (T, $) => ($.kind === 'heat' ? 'T (°C)' : 'u (µm)'), [
        [($) => $.ya + (($.yb - $.ya) * ($.r - $.a)) / ($.b - $.a), 'A straight line between the faces is right for a flat wall, not for a round one.'],
        [($) => ($.kind === 'heat' ? $.ya + (($.yb - $.ya) * (1 / $.r - 1 / $.a)) / (1 / $.b - 1 / $.a) : ($.ya * $.a) / $.r), ($) => ($.kind === 'heat' ? 'The double root 0 brings ln r, not 1/r.' : 'One power cannot match both faces. Use r and 1/r together.')],
      ]),
    ],
    hints: ['Put rⁿ into the equation. Each term becomes a multiple of rⁿ.', 'A double root brings ln r. Then fit the two constants to the two faces.'],
    steps: ($, f) => { const w = wall($); return $.kind === 'heat' ? [
      String.raw`With $T=r^n$: $n(n-1)+n=n^2=0$, a double root. So $T=C_1+C_2\ln r$.`,
      String.raw`Measure from the inside: $T=${f($.ya)}+C_2\ln(r/${f($.a)})$. The outside face gives $C_2\ln ${f($.b / $.a)}=${f($.yb)}-${f($.ya)}$, so $C_2=${f(w.C)}$.`,
      String.raw`$T=${f($.ya)}+(${f(w.C)})(${f(log($.r / $.a))})=${f(w.y)}$ °C.`,
    ] : [
      String.raw`With $u=r^n$: $n(n-1)+n-1=n^2-1=0$, so $n=1$ or $n=-1$ and $u=C_1r+C_2/r$.`,
      String.raw`Multiply each condition by its $r$: $${f($.a ** 2)}C_1+C_2=${f($.ya * $.a)}$ and $${f($.b ** 2)}C_1+C_2=${f($.yb * $.b)}$. So $C_1=${f(w.C)}$ and $C_2=${f(w.D)}$.`,
      String.raw`$u=${par(f(w.C * $.r))}+${f(w.D / $.r)}=${f(w.y)}$ µm.`,
    ]; },
    second: ($) => { // Two trial slopes at the inside face, mixed to hit the outside face.
      const q = $.kind === 'heat' ? 0 : 1;
      const go = (slope, r) => integrate((x, [y, v]) => [v, (q * y - x * v) / x ** 2], $.a, [$.ya, slope], r, 1024).end[0];
      const [p0, p1] = [go(0, $.b), go(1, $.b)];
      return { form: $.kind, y: go(($.yb - p0) / (p1 - p0), $.r) };
    },
    sim: { scenario: 'heat', setup(s, $) { Object.assign(s, { a: $.a / 1000, b: $.b / 1000, r: $.r / 1000 }, $.kind === 'heat' ? { Ti: $.ya, To: $.yb } : { mode: 'stretch', scenarioId: 'stretch', p: 1e6 * $.p }); }, read: (c, s, $) => ({ y: $.kind === 'heat' ? c.T : 1e6 * c.u }) },
    cases: [check({ a: 40, thick: 2, ya: 24, yb: 6, kind: 'heat' }, { y: 182.0529 })],
  }),

  nc({
    id: 'u2.reduction', title: 'A second solution from the first', topics: ['cauchy-euler'], level: 3,
    vars: { y0: range(1, 3, 1), v0: range(0, 4, 1), x: range(1.5, 3, 0.5), route: choice(['formula', 'the reduction formula'], ['direct', 'the substitution y=u eˣ']) },
    valid: ($) => abs($.y0 - $.v0) > 0.5,
    derive: ($) => { const c2 = ($.v0 - $.y0) / (2 * Math.E); return { c2, c1: $.y0 / Math.E - c2 }; },
    text: (T) => `The equation xy″−(2x+1)y′+(x+1)y=0 has the solution y₁=eˣ on x>0. Find a second one by ${T.route}. Then solve with y(1)=${T.y0} and y′(1)=${T.v0}, and find y(${T.x}).`,
    parts: [part('y', ($) => ($.c1 + $.c2 * $.x ** 2) * exp($.x), 'y at the given x', [
      [($) => $.y0 * exp($.x - 1), 'One solution cannot meet two conditions. The second one is needed.'],
      [($) => ($.y0 + ($.v0 - $.y0) * ($.x - 1)) * exp($.x - 1), 'xeˣ is the habit from a repeated root. Put it into this equation: it does not fit.'],
    ])],
    hints: ['Put y=u eˣ. The terms in u cancel.', 'What is left is xu″−u′=0, a first-order equation for u′.'],
    steps: ($, f) => [
      String.raw`Put $y=ue^x$. The $u$ terms cancel, and so do two of the $u'$ terms. What is left is $xu''-u'=0$.`,
      String.raw`Separate: $u'=x$ up to a constant, so $u=x^2$ up to a constant and $y_2=x^2e^x$.`,
      String.raw`$y=(c_1+c_2x^2)e^x$ and $y'=y+2c_2xe^x$. At $x=1$: $2c_2e=${f($.v0)}-${f($.y0)}$, so $c_2=${f($.c2)}$ and $c_1=${f($.c1)}$.`,
      String.raw`$y(${f($.x)})=(${f($.c1)}+${par(f($.c2 * $.x ** 2))})e^{${f($.x)}}=${f(($.c1 + $.c2 * $.x ** 2) * exp($.x))}$.`,
    ],
    second: ($) => ({ y: integrate((x, [y, v]) => [v, ((2 * x + 1) * v - (x + 1) * y) / x], 1, [$.y0, $.v0], $.x, 2048).end[0] }),
    cases: [check({ y0: 1, v0: 3, x: 2, route: 'direct' }, { y: 4 * Math.E })],
  }),

  nc({
    id: 'u2.rail-wheel', title: 'A rail under a wheel', topics: ['higher-order'], lab: 'higher-order', level: 3,
    vars: { P: range(60, 140, 20), k: range(20, 60, 10), ask: choice(['sink', 'how far the rail sinks under the wheel, in millimetres'], ['moment', 'the bending moment under the wheel, in kN m'], ['level', 'how far from the wheel the rail is first level with the ground, in metres']) },
    derive: ($) => ({ EI: 6.4, ...rail({ ...$, EI: 6.4 }) }),
    text: (T) => `A wheel presses on a long rail with ${T.P} kN. The rail has EI=6.4 MN m², and the ballast pushes back with k=${T.k} MN/m for each metre. Away from the wheel EIy⁗+ky=0, where y is the sink. Find ${T.ask}.`,
    parts: [part('value', ($) => ({ sink: $.sink / 1000, moment: $.moment / 1000, level: $.level })[$.ask], (T, $) => ({ sink: 'sink (mm)', moment: 'moment (kN m)', level: 'distance (m)' })[$.ask], [
      [($) => ({ sink: $.sink / 500, moment: $.moment / 500, level: PI / $.beta })[$.ask], ($) => ($.ask === 'level' ? 'That is where the rail lifts most. It crosses level before that.' : 'Each side of the rail carries half of the load.')],
      [($) => ({ sink: $.P / $.k, moment: $.moment / 2000, level: PI / (4 * $.beta) })[$.ask], ($) => ({ sink: 'That spreads the load over one metre. The rail spreads it over a length set by β.', moment: 'EIy″ at the wheel is −2β²A times EI. Check the factor 2.', level: 'cos βx+sin βx is zero where the tangent is −1, not 1.' })[$.ask]],
    ])],
    hints: ['Four roots ±β±iβ with 4β⁴=k/EI. Keep the two that die away from the wheel.', 'By symmetry y′(0)=0. That gives y=A e^(−βx)(cos βx+sin βx).', 'Half of the load goes to each side: EIy‴(0)=P/2.'],
    steps: ($, f) => [
      String.raw`$r^4=-k/EI=-${f($.k / 6.4)}$, so $r=\pm\beta\pm i\beta$ with $\beta=\sqrt[4]{k/(4EI)}$, which is ${f($.beta)} per metre.`,
      String.raw`The rail comes back to rest far away and is flat at the wheel. So $y=Ae^{-\beta x}(\cos\beta x+\sin\beta x)$ for $x>0$.`,
      String.raw`$EIy'''(0)=4\beta^3A\,EI=P/2$, so $A=P/(8\beta^3EI)$, which is ${f($.sink / 1000)} mm.`,
      { sink: String.raw`At the wheel $y(0)=A=${f($.sink / 1000)}$ mm.`,
        moment: String.raw`$y''(0)=-2\beta^2A$, so the moment is $2\beta^2A\,EI=P/(4\beta)=${f($.moment / 1000)}$ kN m.`,
        level: String.raw`$\cos\beta x+\sin\beta x=0$ first at $\beta x=3\pi/4$, so $x=${f($.level)}$ m.` }[$.ask],
    ],
    second: ($) => { // Integrate from the wheel and choose y(0), y''(0) so that the far end is at rest.
      const X = 8 / $.beta, q = $.k / 6.4, F = $.P / 1000 / (2 * 6.4);
      const go = (s, x) => integrate((_, y) => [y[1], y[2], y[3], -q * y[0]], 0, s, x, 1500).end;
      const [p, a, b] = [[0, 0, 0, F], [1, 0, 0, 0], [0, 0, 1, 0]].map((s) => go(s, X));
      const [y0, y2] = solveLinear([[a[0], b[0]], [a[1], b[1]]], [-p[0], -p[1]]);
      return { value: { sink: () => 1000 * y0, moment: () => abs(6400 * y2), level: () => root((x) => go([y0, 0, y2, F], x)[0], 0, 3 / $.beta) }[$.ask]() };
    },
    sim: { scenario: 'wheel', setup(s, $) { Object.assign(s, { P: 1000 * $.P, k: 1e6 * $.k, EI: 6.4e6 }); }, read: (c, s, $) => ({ value: { sink: 1000 * c.sink, moment: c.moment / 1000, level: c.zero }[$.ask] }) },
    cases: [check({ P: 100, k: 40, ask: 'sink' }, { value: 1.39754 })],
  }),

  nc({
    id: 'u2.annihilator-ivp', title: 'A beam with a load that grows', topics: ['annihilator'], lab: 'higher-order', level: 3,
    vars: { L: range(2, 4, 1), q: range(1, 4, 1), EI: range(2, 4, 1), ask: choice(['tip', 'how far the tip drops, in millimetres'], ['wall', 'the moment that the wall must hold, in kN m']) },
    text: (T) => `A beam of length L=${T.L} m is fixed in a wall at x=0 and free at its tip. Snow loads it from nothing at the wall to q=${T.q} kN/m at the tip, so EIy⁗=qx/L with EI=${T.EI} MN m². Choose the trial for a particular solution. Then find ${T.ask}.`,
    parts: [
      pick('trial', 'trial', [
        ['x45', String.raw`$Ax^4+Bx^5$`, 'D² removes the load. With D⁴ that makes the root 0 six times. The first four modes already solve the homogeneous equation, so x⁴ and x⁵ are left.'],
        ['x01', String.raw`$A+Bx$`, 'Both terms solve EIy⁗=0, so they cannot produce a load.'],
        ['x23', String.raw`$Ax^2+Bx^3$`, 'Four derivatives of these are zero as well.'],
      ], () => 'x45'),
      part('value', ($) => ($.ask === 'tip' ? beam($).tip : beam($).wall), (T, $) => ($.ask === 'tip' ? 'tip drop (mm)' : 'wall moment (kN m)'), [
        [($) => ($.ask === 'tip' ? ($.q * $.L ** 4) / (8 * $.EI) : ($.q * $.L ** 2) / 2), 'That is the answer for an even load q along the whole beam.'],
        [($) => ($.ask === 'tip' ? ($.q * $.L ** 4) / (30 * $.EI) : ($.q * $.L ** 2) / 6), 'That load is heaviest at the wall. This one is heaviest at the tip.'],
      ]),
    ],
    hints: ['At the wall the beam does not move or tilt: y(0)=y′(0)=0.', 'At the free tip there is no moment and no shear: y″(L)=y‴(L)=0.', 'Integrate the load twice from the tip to get EIy″, then twice from the wall.'],
    steps: ($, f) => [
      String.raw`The load $qx/L$ is removed by $D^2$. So the root 0 counts six times, and the trial is $Ax^4+Bx^5$. Matching gives $A=0$ and $120B\,EI=q/L$.`,
      String.raw`Add $c_0+c_1x+c_2x^2+c_3x^3$. The wall gives $c_0=c_1=0$. The tip gives $EIy=\dfrac{q}{120L}(x^5-10L^2x^3+20L^3x^2)$.`,
      $.ask === 'tip' ? String.raw`$y(L)=\dfrac{11qL^4}{120EI}$. With $q$ in kN/m and $EI$ in MN m² this is in millimetres: $\dfrac{11(${f($.q)})(${f($.L)})^4}{120(${f($.EI)})}=${f(beam($).tip)}$ mm.`
        : String.raw`$EIy''(0)=\dfrac{qL^2}{3}=\dfrac{${f($.q)}(${f($.L)})^2}{3}=${f(beam($).wall)}$ kN m.`,
    ],
    second: ($) => { // Statics: the moment from the load beyond each point, then the tip drop by adding small bends.
      const load = (s) => ($.q * s) / $.L, moment = (x) => area((s) => load(s) * (s - x), x, $.L, 60);
      return { trial: 'x45', value: $.ask === 'tip' ? area((x) => (moment(x) * ($.L - x)) / $.EI, 0, $.L, 60) : moment(0) };
    },
    sim: { scenario: 'growing', setup(s, $) { Object.assign(s, { L: $.L, EI: 1e6 * $.EI, q0: 0, q1: 1000 * $.q }); }, read: (c, s, $) => ({ value: $.ask === 'tip' ? 1000 * c.tip : c.wallMoment / 1000 }) },
    cases: [check({ L: 3, q: 4, EI: 2, ask: 'tip' }, { value: 14.85 })],
  }),
];

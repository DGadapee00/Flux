/** Unit 3 derivations. Each asks for the formulas in the order the argument makes them, then for one
 * number. second() finds every formula's value by quadrature or RK4, not from the formula. */
import { simpson } from '@flux/subjects/math/quadrature.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { choice, range } from '../kit.js';
import { bisect, derivation, self, solve, solve2, sym, value, worked } from '../derive-kit.js';

const derive = derivation('u3');
const { PI, cos, exp, sin, sqrt } = Math;
/** An integral cut into pieces, for a function with jumps or many swings. */
const pieces = (f, a, b, n) => Array.from({ length: n }, (_, i) => simpson(f, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, 1e-11)).reduce((x, y) => x + y, 0);

export default [
  derive({
    id: 'u3.derive-coefficient',
    title: 'Derive the Fourier coefficients of a pulse train',
    topics: ['fourier'],
    vars: { A: range(1, 5, 1), d: range(0.5, 2, 0.5), n: range(1, 4, 1) },
    derive: ($) => ({ an: (2 * $.A * sin($.n * $.d)) / ($.n * PI) }),
    text: (T) => String.raw`A pulse train has period $2\pi$. On $-\pi<t<\pi$ it is $A$ for $|t|<d$ and $0$ elsewhere. Write it as $m+\sum(a_n\cos nt+b_n\sin nt)$. Derive the mean $m$ and the coefficient $a_n$. Evaluate $a_n$ for $A=${T.A}$, $d=${T.d}$ and $n=${T.n}$.`,
    parts: [
      sym('m', 'A*d/pi', ['A', 'd'], ($) => ($.A * $.d) / PI, { label: String.raw`mean $m$`, traps: [['2*A*d/pi', 'That is a₀. The mean is a₀/2: the area 2Ad over the period 2π.'], ['A*d', 'Divide the area by the period.']] }),
      sym('an', '2*A*sin(n*d)/(n*pi)', ['A', 'd', 'n'], ($) => $.an, { label: String.raw`$a_n$ for $n\ge1$`, traps: [['A*sin(n*d)/(n*pi)', 'Integrate over the whole pulse, from −d to d.'], ['2*A*sin(n*d)/pi', 'Integrating cos nt divides by n.'], ['2*A*cos(n*d)/(n*pi)', 'The integral of cos nt is sin nt/n.']] }),
      self('odd', String.raw`Say on paper why every $b_n$ is zero, without integrating.`, String.raw`The pulse train is even: $f(-t)=f(t)$. The function $\sin nt$ is odd, so $f(t)\sin nt$ is odd. Its integral over $-\pi$ to $\pi$ is zero, because the two halves cancel. Your answer needs both symmetries and the symmetric interval.`),
      value('av', ($) => $.an, String.raw`$a_n$ as a number`, [[($) => $.an / 2, 'Integrate over the whole pulse, from −d to d.'], [($) => (2 * $.A * cos($.n * $.d)) / ($.n * PI), 'The integral of cos nt is sin nt/n.'], [($) => ($.A * $.d) / PI, 'That is the mean. Use the nth cosine.']]),
    ],
    hints: [String.raw`The mean is the area of one pulse divided by the period.`, String.raw`$a_n=\dfrac1\pi\int_{-\pi}^{\pi}f(t)\cos nt\,dt$. The integrand is zero outside the pulse.`],
    steps: ($, f) => [
      String.raw`One pulse has area $2Ad$ and the period is $2\pi$. So $m=\dfrac{2Ad}{2\pi}=\dfrac{Ad}{\pi}$.`,
      String.raw`Multiply by $\cos nt$ and average. Every other harmonic drops out, which leaves $a_n=\dfrac1\pi\int_{-d}^{d}A\cos nt\,dt$.`,
      String.raw`The integral of $\cos nt$ is $\sin nt/n$. At the limits this gives $a_n=\dfrac{2A\sin nd}{n\pi}$.`,
      String.raw`The train is even, so each $b_n$ is zero.`,
      String.raw`$a_{${f($.n)}}=\dfrac{2(${f($.A)})\sin ${f($.n * $.d)}}{${f($.n)}\pi}=${f($.an)}$.`,
    ],
    second: ($) => {
      const wave = (t) => (Math.abs(t) < $.d ? $.A : 0);
      const over = (g) => pieces(g, -PI, -$.d, 1) + pieces(g, -$.d + 1e-13, $.d - 1e-13, 4) + pieces(g, $.d, PI, 1);
      const an = over((t) => wave(t) * cos($.n * t)) / PI;
      return { m: over(wave) / (2 * PI), an, av: an };
    },
    cases: [worked({ A: 2, d: 1, n: 1 }, { av: 1.071394 })],
  }),

  derive({
    id: 'u3.derive-harmonics',
    title: 'Derive the response to a square wave, harmonic by harmonic',
    topics: ['fourier-operations'],
    level: 3,
    vars: { A: range(1, 4, 1), w: range(0.5, 1.5, 0.5), w0: range(2, 4, 0.5), n: choice([1, '1'], [3, '3'], [5, '5']) },
    valid: ($) => Math.abs($.w0 ** 2 - ($.n * $.w) ** 2) > 1,
    derive: ($) => ({ X: (4 * $.A) / ($.n * PI * ($.w0 ** 2 - ($.n * $.w) ** 2)) }),
    text: (T) => String.raw`A square wave is $A$ for half a period and $-A$ for the other half. It is odd, with angular frequency $\omega$, so it is $\sum b_n\sin n\omega t$ with $b_n=0$ for even $n$. Derive $b_n$ for odd $n$. Integrate the series term by term and derive the coefficient of $\cos n\omega t$. Then drive $x''+\omega_0^2x$ with the square wave and derive the coefficient $X_n$ of $\sin n\omega t$ in the response. Evaluate $X_n$ for $A=${T.A}$, $\omega=${T.w}$, $\omega_0=${T.w0}$ and $n=${T.n}$.`,
    parts: [
      sym('bn', '4*A/(n*pi)', ['A', 'n'], ($) => (4 * $.A) / ($.n * PI), { label: String.raw`$b_n$ for odd $n$`, traps: [['2*A/(n*pi)', 'Both halves of the period contribute the same amount.'], ['4*A/pi', 'Integrating sin nωt divides by n.']] }),
      sym('cn', '-4*A/(n^2*pi*w)', ['A', 'n', 'w'], ($) => (-4 * $.A) / ($.n ** 2 * PI * $.w), { label: String.raw`coefficient of $\cos n\omega t$ in the integrated series`, traps: [['4*A/(n^2*pi*w)', 'The integral of sin nωt is −cos nωt/(nω).'], ['-4*A*w/pi', 'That multiplies by nω. Integrating divides by it.'], ['-4*A/(n^2*pi)', 'Integrating sin nωt divides by nω, not by n.']] }),
      sym('X', '4*A/(n*pi*(w0^2-n^2*w^2))', ['A', 'n', 'w', 'w0'], ($) => $.X, { label: String.raw`$X_n$`, traps: [['4*A/(n*pi*(w0^2-w^2))', 'Harmonic n has angular frequency nω.'], ['4*A/(n*pi*(w0^2+n^2*w^2))', 'The second derivative of sin nωt brings down −n²ω².'], ['4*A/(n*pi*w0^2)', 'That is the response to a very slow force. Keep the second derivative.']] }),
      value('Xv', ($) => $.X, String.raw`$X_n$ as a number`, [[($) => (4 * $.A) / ($.n * PI * ($.w0 ** 2 + ($.n * $.w) ** 2)), 'The second derivative of sin nωt brings down −n²ω².'], [($) => (4 * $.A) / ($.n * PI), 'That is the force coefficient. Divide it by ω₀²−n²ω².'], [($) => $.X * 2, 'Check b_n: the average carries a factor 2 over the period.']]),
    ],
    hints: [String.raw`Over half a period, $b_n=\dfrac{2\omega}{\pi}\int_0^{\pi/\omega}A\sin n\omega t\,dt$. For odd $n$, $\cos n\pi=-1$.`, String.raw`Integrate one term, $\sin n\omega t$, and watch the sign.`, String.raw`Superposition: try $X_n\sin n\omega t$ against the single force $b_n\sin n\omega t$.`],
    steps: ($, f) => [
      String.raw`$b_n=\dfrac{2\omega}{\pi}\cdot A\cdot\dfrac{1-\cos n\pi}{n\omega}$. For odd $n$ the top is $2$, so $b_n=\dfrac{4A}{n\pi}$.`,
      String.raw`Integrating $\sin n\omega t$ gives $-\dfrac{\cos n\omega t}{n\omega}$. So the coefficient is $-\dfrac{4A}{n^2\pi\omega}$. It falls like $1/n^2$, because the integral of a square wave has corners but no jumps.`,
      String.raw`Put $X_n\sin n\omega t$ in the equation: $(\omega_0^2-n^2\omega^2)X_n=b_n$.`,
      String.raw`So $X_n=\dfrac{4A}{n\pi(\omega_0^2-n^2\omega^2)}$. The harmonic nearest $\omega_0$ is magnified most, even when its force is small.`,
      String.raw`Here $\omega_0^2-n^2\omega^2=${f($.w0 ** 2 - ($.n * $.w) ** 2)}$ and $b_n=${f((4 * $.A) / ($.n * PI))}$. So $X_n=${f($.X)}$.`,
    ],
    second: ($) => {
      const half = PI / $.w;
      const wave = (t) => (t < 0 ? -$.A : $.A);
      const project = (g) => (pieces(g, -half, -1e-13, $.n + 1) + pieces(g, 1e-13, half, $.n + 1)) / half;
      const bn = project((t) => wave(t) * sin($.n * $.w * t));
      const cn = project((t) => $.A * Math.abs(t) * cos($.n * $.w * t));
      // Apply x″+ω₀²x to the harmonic numerically: it multiplies by a constant.
      const [t, h] = [0.4 / ($.n * $.w), 1e-3];
      const s = (u) => sin($.n * $.w * u);
      const times = (s(t + h) - 2 * s(t) + s(t - h)) / h ** 2 / s(t) + $.w0 ** 2;
      return { bn, cn, X: bn / times, Xv: bn / times };
    },
    cases: [worked({ A: 1, w: 1, w0: 2, n: 1 }, { Xv: 0.424413 })],
  }),

  derive({
    id: 'u3.derive-impulse',
    title: 'Derive an impulse response and integrate it to a step response',
    topics: ['causal-inputs'],
    lab: 'laplace',
    level: 3,
    vars: { m: range(2, 4, 1), p: range(0.5, 1, 0.25), w: range(1, 3, 0.5), J: range(1, 3, 1), F: range(1, 3, 1), t: range(0.5, 1.5, 0.5) },
    derive: ($) => ({ h: ($.J * exp(-$.p * $.t) * sin($.w * $.t)) / ($.m * $.w) }),
    text: (T) => String.raw`A mass obeys $m\left(x''+2px'+(p^2+\omega^2)x\right)=f(t)$ and is at rest. Its free motions are $e^{-pt}\cos\omega t$ and $e^{-pt}\sin\omega t$. A blow gives it the impulse $J$ at $t=0$. Derive the velocity right after the blow, then $x(t)$ for $t>0$. Next replace the blow by a constant force $F$ that starts at $t=0$, and derive that response. Evaluate the response to the blow for $m=${T.m}$, $p=${T.p}$, $\omega=${T.w}$, $J=${T.J}$ and $t=${T.t}$.`,
    parts: [
      sym('v', 'J/m', ['J', 'm'], ($) => $.J / $.m, { label: 'velocity right after the blow', traps: [['J', 'An impulse is a change of momentum. Divide by the mass.'], ['J*m', 'Momentum is mass times velocity, so v=J/m.']] }),
      sym('h', 'J*e^(-p*t)*sin(w*t)/(m*w)', ['J', 'm', 'p', 'w', 't'], ($) => $.h, { label: String.raw`$x(t)$ after the blow`, traps: [['J*e^(-p*t)*sin(w*t)/m', 'Check the starting velocity: the derivative of sin ωt brings down ω.'], ['J*e^(-p*t)*cos(w*t)/m', 'The blow leaves the position at zero. Use the sine.']] }),
      sym('S', 'F/(m*(p^2+w^2))*(1-e^(-p*t)*(cos(w*t)+p*sin(w*t)/w))', ['F', 'm', 'p', 'w', 't'], ($) => ($.F / ($.m * ($.p ** 2 + $.w ** 2))) * (1 - exp(-$.p * $.t) * (cos($.w * $.t) + ($.p * sin($.w * $.t)) / $.w)), { label: String.raw`$x(t)$ under the constant force $F$`, traps: [['F/(m*(p^2+w^2))*(1-e^(-p*t)*cos(w*t))', 'Check the starting velocity. It must be zero, so a sine term is needed.'], ['F/(m*(p^2+w^2))', 'That is the final rest position. Add the transient.'], ['F/m*(1-e^(-p*t)*(cos(w*t)+p*sin(w*t)/w))', 'The stiffness is m(p²+ω²). Divide the force by it.']] }),
      value('xt', ($) => $.h, String.raw`$x$ after the blow, at the given time`, [[($) => $.h * $.w, 'Check the starting velocity: the derivative of sin ωt brings down ω.'], [($) => $.h * $.m, 'Divide the impulse by the mass.'], [($) => ($.J * sin($.w * $.t)) / ($.m * $.w), 'The damping factor e^(−pt) is missing.']]),
    ],
    hints: [String.raw`Integrate the equation across the blow. Only the $mx''$ term changes by a finite amount.`, String.raw`After the blow the motion is free, with $x(0)=0$ and $x'(0)=J/m$.`, String.raw`The step response is the integral of the unit impulse response times $F$. You can also fit $x(0)=x'(0)=0$ to a constant plus free motions.`],
    steps: ($, f) => [
      String.raw`Across the blow the momentum rises by $J$ and the position has no time to change. So $x(0)=0$ and the velocity is $\dfrac Jm$.`,
      String.raw`The free motion with $x(0)=0$ is $Be^{-pt}\sin\omega t$, and its starting velocity is $B\omega$. So $B=\dfrac{J}{m\omega}$ and $x=\dfrac{J}{m\omega}e^{-pt}\sin\omega t$.`,
      String.raw`Under the force the mass settles at $x_\infty=\dfrac{F}{m(p^2+\omega^2)}$. Write $x=x_\infty+e^{-pt}(a\cos\omega t+b\sin\omega t)$.`,
      String.raw`$x(0)=0$ gives $a=-x_\infty$. $x'(0)=0$ gives $b=pa/\omega$. So $x=\dfrac{F}{m(p^2+\omega^2)}\left(1-e^{-pt}\left(\cos\omega t+\dfrac{p}{\omega}\sin\omega t\right)\right)$.`,
      String.raw`After the blow, $x=\dfrac{${f($.J)}}{${f($.m * $.w)}}(${f(exp(-$.p * $.t))})\sin ${f($.w * $.t)}=${f($.h)}$.`,
    ],
    second: ($) => {
      const accel = (F) => (t, x, v) => F / $.m - 2 * $.p * v - ($.p ** 2 + $.w ** 2) * x;
      // The blow as a large force that lasts a very short time.
      const e = 1e-6;
      const [x, v] = solve2(accel($.J / e), 0, 0, e, 0, 8);
      const h = solve2(accel(0), x, v, $.t, e)[0];
      return { v, h, xt: h, S: solve2(accel($.F), 0, 0, $.t)[0] };
    },
    sim: { scenario: 'impulse', setup(s, $) { Object.assign(s, { m: $.m, c: 2 * $.m * $.p, k: $.m * ($.p ** 2 + $.w ** 2), x0: 0, v0: 0, F: $.J, delay: 0, t: $.t }); }, read: (c) => ({ xt: c.x }) },
    cases: [worked({ m: 2, p: 0.5, w: 2, J: 2, F: 1, t: 1 }, { xt: 0.275758 })],
  }),

  derive({
    id: 'u3.derive-convolution',
    title: 'Derive the convolution of two decays, then let the rates meet',
    topics: ['convolution'],
    vars: { a: range(0.5, 1.5, 0.5), b: range(2, 4, 0.5), t: range(0.5, 2, 0.5), tau: range(0.1, 0.4, 0.1) },
    derive: ($) => ({ y: (exp(-$.a * $.t) - exp(-$.b * $.t)) / ($.b - $.a) }),
    text: (T) => String.raw`Let $f(t)=e^{-at}$ and $g(t)=e^{-bt}$ for $t\ge0$, with $a\ne b$. Write the integrand of $(f*g)(t)$ in terms of $t$ and $\tau$, with $f$ as the shifted factor. Derive $(f*g)(t)$. Then derive its limit as $b\to a$. Evaluate $(f*g)(t)$ for $a=${T.a}$, $b=${T.b}$ and $t=${T.t}$.`,
    parts: [
      sym('in', 'e^(-a*(t-tau))*e^(-b*tau)', ['a', 'b', 't', 'tau'], ($) => exp(-$.a * ($.t - $.tau)) * exp(-$.b * $.tau), { label: String.raw`integrand $f(t-\tau)\,g(\tau)$`, traps: [['e^(-a*tau)*e^(-b*tau)', 'One factor must be shifted: use t−τ in f.'], ['e^(-a*tau)*e^(-b*(t-tau))', 'That shifts g. The integral is the same, but the question asks for f(t−τ).']] }),
      sym('y', '(e^(-a*t)-e^(-b*t))/(b-a)', ['a', 'b', 't'], ($) => $.y, { label: String.raw`$(f*g)(t)$`, traps: [['(e^(-a*t)-e^(-b*t))/(a-b)', 'Check the sign: the integrand is positive.'], ['e^(-a*t)*e^(-b*t)', 'Convolution is not a product of values. Integrate over τ.'], ['(1-e^(-(b-a)*t))/(b-a)', 'Put back the factor e^(−at) that you took out of the integral.']] }),
      sym('lim', 't*e^(-a*t)', ['a', 't'], ($) => $.t * exp(-$.a * $.t), { label: String.raw`limit as $b\to a$`, traps: [['e^(-a*t)', 'At b=a the integrand does not depend on τ. Its integral is t times its value.'], ['t*e^(-2*a*t)', 'e^(−a(t−τ))e^(−aτ)=e^(−at), with one factor e^(−at).']] }),
      self('swap', String.raw`Show on paper that $f*g=g*f$ for any two inputs.`, String.raw`Put $\sigma=t-\tau$ in $\int_0^tf(t-\tau)g(\tau)\,d\tau$. Then $d\tau=-d\sigma$ and the limits $0,t$ become $t,0$. The minus sign puts them back in order: $\int_0^tf(\sigma)g(t-\sigma)\,d\sigma$, which is $g*f$. Your work needs the change of limits and the sign.`),
      value('yt', ($) => $.y, String.raw`$(f*g)(t)$ as a number`, [[($) => exp(-($.a + $.b) * $.t), 'Convolution is not a product of values. Integrate over τ.'], [($) => -$.y, 'Check the sign: the integrand is positive.'], [($) => $.t * exp(-$.a * $.t), 'That is the limit b→a. Here the rates differ.']]),
    ],
    hints: [String.raw`Take $e^{-at}$ outside, because it does not depend on $\tau$.`, String.raw`What is left is $\int_0^te^{-(b-a)\tau}\,d\tau$.`],
    steps: ($, f) => [
      String.raw`Shift $f$: the integrand is $e^{-a(t-\tau)}e^{-b\tau}=e^{-at}e^{-(b-a)\tau}$.`,
      String.raw`$e^{-at}$ is constant in $\tau$. Integrate the rest from $0$ to $t$: $\dfrac{1-e^{-(b-a)t}}{b-a}$.`,
      String.raw`Multiply back: $(f*g)(t)=e^{-at}\dfrac{1-e^{-(b-a)t}}{b-a}=\dfrac{e^{-at}-e^{-bt}}{b-a}$.`,
      String.raw`At $b=a$ the integrand is $e^{-at}$ for every $\tau$, so the integral is $te^{-at}$. This is where the factor $t$ of a repeated root comes from.`,
      String.raw`$(f*g)(t)=(${f(exp(-$.a * $.t))}-${f(exp(-$.b * $.t))})/${f($.b - $.a)}=${f($.y)}$.`,
    ],
    second: ($) => {
      const decay = (r, t) => solve((s, y) => -r * y, 1, t, 0, 64);
      const conv = (b) => simpson((u) => decay($.a, $.t - u) * decay(b, u), 0, $.t, 1e-9);
      return { in: decay($.a, $.t - $.tau) * decay($.b, $.tau), y: conv($.b), yt: conv($.b), lim: conv($.a) };
    },
    cases: [worked({ a: 1, b: 2, t: 1, tau: 0.2 }, { yt: 0.2325442 })],
  }),

  derive({
    id: 'u3.derive-pulse',
    title: 'Derive the transform of a pulse, then of a repeating pulse',
    topics: ['laplace-rules'],
    vars: { A: range(1, 4, 1), d: range(0.5, 1, 0.25), P: range(1.5, 3, 0.5), s: range(0.5, 2, 0.5), a: range(0.5, 1.5, 0.5) },
    derive: ($) => ({ Y: ($.A * (1 - exp(-$.s * $.d))) / ($.s * (1 - exp(-$.s * $.P))) }),
    text: (T) => String.raw`A pulse is $A$ for $0<t<d$ and $0$ afterwards. From the definition, derive its transform $F(s)$. Then derive the transform of $e^{-at}$ times the pulse. Then let the pulse repeat with period $P>d$, and derive that transform for $s>0$. Evaluate the last one for $A=${T.A}$, $d=${T.d}$, $P=${T.P}$ and $s=${T.s}$.`,
    parts: [
      sym('F', 'A*(1-e^(-s*d))/s', ['A', 'd', 's'], ($) => ($.A * (1 - exp(-$.s * $.d))) / $.s, { label: String.raw`transform $F(s)$ of one pulse`, traps: [['A/s', 'That is a step that never ends. Stop the integral at d.'], ['A*e^(-s*d)/s', 'That is a step that starts at d. The pulse is on before d.']] }),
      sym('E', 'A*(1-e^(-(s+a)*d))/(s+a)', ['A', 'd', 's', 'a'], ($) => ($.A * (1 - exp(-($.s + $.a) * $.d))) / ($.s + $.a), { label: String.raw`transform of $e^{-at}$ times the pulse`, traps: [['A*(1-e^(-s*d))/(s+a)', 'Replace every s by s+a, in the exponent too.'], ['A*(1-e^(-(s-a)*d))/(s-a)', 'A decay e^(−at) moves s to s+a.'], ['A*(1-e^(-s*d))/(s*(s+a))', 'A product in t is not a product in s. Use the shift rule.']] }),
      sym('Y', 'A*(1-e^(-s*d))/(s*(1-e^(-s*P)))', ['A', 'd', 's', 'P'], ($) => $.Y, { label: 'transform of the repeating pulse', traps: [['A*(1-e^(-s*d))/(s*(1-e^(-s*d)))', 'The pulses repeat every P, not every d.'], ['A*(1-e^(-s*d))*(1-e^(-s*P))/s', 'The delays add up to a geometric series. Its sum divides by 1−e^(−sP).']] }),
      value('Yv', ($) => $.Y, 'transform of the repeating pulse at the given s', [[($) => ($.A * (1 - exp(-$.s * $.d))) / $.s, 'That is the first pulse only. Add the later ones.'], [($) => ($.A * $.d) / ($.s * $.P), 'That replaces the train by its mean value.']]),
    ],
    hints: [String.raw`$F(s)=\int_0^dAe^{-st}\,dt$.`, String.raw`Multiplying by $e^{-at}$ replaces $s$ by $s+a$ in every place.`, String.raw`The pulse that starts at $kP$ contributes $e^{-ksP}F(s)$. Sum the geometric series.`],
    steps: ($, f) => {
      const one = ($.A * (1 - exp(-$.s * $.d))) / $.s;
      return [
        String.raw`The integral stops at $d$: $F(s)=\int_0^dAe^{-st}\,dt=\dfrac{A(1-e^{-sd})}{s}$.`,
        String.raw`With the factor $e^{-at}$ the integrand is $Ae^{-(s+a)t}$. So $s$ becomes $s+a$: $\dfrac{A(1-e^{-(s+a)d})}{s+a}$.`,
        String.raw`The pulse that starts at $kP$ is delayed by $kP$, so it contributes $e^{-ksP}F(s)$. The sum is $F(s)(1+e^{-sP}+e^{-2sP}+\cdots)$.`,
        String.raw`For $s>0$ the series sums to $1/(1-e^{-sP})$. The transform of the train is $\dfrac{A(1-e^{-sd})}{s(1-e^{-sP})}$.`,
        String.raw`One pulse gives $${f(one)}$ and $1-e^{-sP}=${f(1 - exp(-$.s * $.P))}$. The transform is $${f(one)}/${f(1 - exp(-$.s * $.P))}=${f($.Y)}$.`,
      ];
    },
    second: ($) => {
      const one = (r, from) => simpson((t) => $.A * exp(-r * t), from, from + $.d, 1e-12);
      let Y = 0;
      for (let k = 0; k * $.P * $.s < 40; k++) Y += one($.s, k * $.P);
      return { F: one($.s, 0), E: one($.s + $.a, 0), Y, Yv: Y };
    },
    cases: [worked({ A: 1, d: 1, P: 2, s: 1, a: 1 }, { Yv: 0.7310586 })],
  }),

  derive({
    id: 'u3.derive-ivp',
    title: 'Derive a damped motion through its transform',
    topics: ['laplace-ivp'],
    level: 3,
    vars: { p: range(0.5, 1.5, 0.5), w: range(1, 3, 1), x0: range(1, 3, 1), v0: range(1, 3, 1), s: range(0.5, 2, 0.5), t: range(0.5, 1.5, 0.25) },
    derive: ($) => ({ x: exp(-$.p * $.t) * ($.x0 * cos($.w * $.t) + (($.v0 + $.p * $.x0) * sin($.w * $.t)) / $.w) }),
    text: (T) => String.raw`Solve $x''+2px'+(p^2+\omega^2)x=0$ with $x(0)=x_0$ and $x'(0)=v_0$ by a Laplace transform. Derive $X(s)$, then $x(t)$. Evaluate $x$ for $p=${T.p}$, $\omega=${T.w}$, $x_0=${T.x0}$, $v_0=${T.v0}$ and $t=${T.t}$.`,
    parts: [
      sym('X', '(s*x0+v0+2*p*x0)/((s+p)^2+w^2)', ['s', 'x0', 'v0', 'p', 'w'], ($) => ($.s * $.x0 + $.v0 + 2 * $.p * $.x0) / (($.s + $.p) ** 2 + $.w ** 2), { label: String.raw`$X(s)$`, traps: [['(s*x0+v0)/((s+p)^2+w^2)', 'The transform of 2px′ is 2p(sX−x₀). Its −2px₀ moves to the right side.'], ['(x0+s*v0)/((s+p)^2+w^2)', 'In the transform of x″ it is x₀ that carries the s.'], ['(s*x0+v0+2*p*x0)/(s^2+p^2+w^2)', 'The denominator also has the term 2ps.']] }),
      sym('x', 'e^(-p*t)*(x0*cos(w*t)+(v0+p*x0)*sin(w*t)/w)', ['x0', 'v0', 'p', 'w', 't'], ($) => $.x, { label: String.raw`$x(t)$`, traps: [['e^(-p*t)*(x0*cos(w*t)+v0*sin(w*t)/w)', 'Write the numerator in s+p first. That leaves v₀+px₀ for the sine.'], ['e^(-p*t)*(x0*cos(w*t)+(v0+p*x0)*sin(w*t))', 'The transform of sin ωt has ω on top. Divide by ω.'], ['e^(-p*t)*(x0*cos(w*t)+(v0+2*p*x0)*sin(w*t)/w)', 'Write sx₀ as (s+p)x₀−px₀ before you match the cosine.']] }),
      value('xt', ($) => $.x, String.raw`$x$ at the given time`, [[($) => exp(-$.p * $.t) * ($.x0 * cos($.w * $.t) + ($.v0 * sin($.w * $.t)) / $.w), 'The sine carries v₀+px₀, not v₀ alone.'], [($) => $.x0 * cos($.w * $.t) + (($.v0 + $.p * $.x0) * sin($.w * $.t)) / $.w, 'The shift s+p gives a factor e^(−pt).']]),
    ],
    hints: [String.raw`$\mathcal L\{x''\}=s^2X-sx_0-v_0$ and $\mathcal L\{x'\}=sX-x_0$.`, String.raw`Complete the square: $s^2+2ps+p^2+\omega^2=(s+p)^2+\omega^2$.`, String.raw`Write the numerator as $(s+p)x_0$ plus a constant. Then use the shift rule on cosine and sine.`],
    steps: ($, f) => [
      String.raw`Transform each term: $(s^2X-sx_0-v_0)+2p(sX-x_0)+(p^2+\omega^2)X=0$.`,
      String.raw`Collect $X$ and complete the square: $X=\dfrac{sx_0+v_0+2px_0}{s^2+2ps+p^2+\omega^2}=\dfrac{sx_0+v_0+2px_0}{(s+p)^2+\omega^2}$.`,
      String.raw`Write the numerator in $s+p$: $sx_0+v_0+2px_0=(s+p)x_0+(v_0+px_0)$.`,
      String.raw`The first piece is a shifted cosine. The second is a shifted sine divided by $\omega$. So $x=e^{-pt}\left(x_0\cos\omega t+\dfrac{v_0+px_0}{\omega}\sin\omega t\right)$.`,
      String.raw`Here $e^{-pt}=${f(exp(-$.p * $.t))}$ and the bracket is $${f($.x0 * cos($.w * $.t) + (($.v0 + $.p * $.x0) * sin($.w * $.t)) / $.w)}$. So $x=${f($.x)}$.`,
    ],
    second: ($) => {
      const accel = (x, v) => -2 * $.p * v - ($.p ** 2 + $.w ** 2) * x;
      // Carry ∫e^(−st)x dt along with the motion until nothing is left to add.
      const X = integrate((t, [x, v]) => [v, accel(x, v), exp(-$.s * t) * x], 0, [$.x0, $.v0, 0], 30 / ($.s + $.p), 8192).end[2];
      const x = solve2((t, u, v) => accel(u, v), $.x0, $.v0, $.t)[0];
      return { X, x, xt: x };
    },
    cases: [worked({ p: 1, w: 2, x0: 1, v0: 1, s: 1, t: 0.5 }, { xt: 0.838088 })],
  }),

  derive({
    id: 'u3.derive-transfer',
    title: 'Derive when a mount isolates its load',
    topics: ['transfer'],
    level: 3,
    vars: { m: range(1, 2, 0.5), c: range(0.5, 2, 0.5), k: range(4, 10, 2), s: range(0.5, 2, 0.5), w: range(1, 5, 1) },
    valid: ($) => Math.abs(2 * $.k - $.m * $.w ** 2) > 0.5,
    derive: ($) => ({ G: sqrt(($.k ** 2 + ($.c * $.w) ** 2) / (($.k - $.m * $.w ** 2) ** 2 + ($.c * $.w) ** 2)) }),
    text: (T) => String.raw`A load $m$ sits on a spring $k$ and a damper $c$. The floor moves by $u(t)$ and the load by $y(t)$: $my''=k(u-y)+c(u'-y')$, from rest. Derive the transfer function $H(s)=Y/U$. Then derive the gain $|H(i\omega)|$. Then derive the frequency $\omega_1>0$ above which the load moves less than the floor. Evaluate the gain for $m=${T.m}$, $c=${T.c}$, $k=${T.k}$ and $\omega=${T.w}$.`,
    parts: [
      sym('H', '(c*s+k)/(m*s^2+c*s+k)', ['m', 'c', 'k', 's'], ($) => ($.c * $.s + $.k) / ($.m * $.s ** 2 + $.c * $.s + $.k), { label: String.raw`transfer function $H(s)$`, traps: [['1/(m*s^2+c*s+k)', 'The floor pushes through both the spring and the damper: the input side is (cs+k)U.'], ['k/(m*s^2+c*s+k)', 'The damper also passes on the floor’s motion. Keep cs on top.']] }),
      sym('G', 'sqrt((k^2+c^2*w^2)/((k-m*w^2)^2+c^2*w^2))', ['m', 'c', 'k', 'w'], ($) => $.G, { label: String.raw`gain $|H(i\omega)|$`, traps: [['(k^2+c^2*w^2)/((k-m*w^2)^2+c^2*w^2)', 'That is the square of the gain.'], ['k/sqrt((k-m*w^2)^2+c^2*w^2)', 'The numerator cs+k also has an imaginary part.'], ['sqrt((k^2+c^2*w^2)/((k+m*w^2)^2+c^2*w^2))', '(iω)²=−ω², so the m term is subtracted.']] }),
      sym('w1', 'sqrt(2*k/m)', ['m', 'k'], ($) => sqrt((2 * $.k) / $.m), { label: String.raw`crossover frequency $\omega_1$`, traps: [['sqrt(k/m)', 'That is the natural frequency, where the gain is large. Set the gain to 1.'], ['2*k/m', 'That is ω₁². Take the square root.']] }),
      value('Gv', ($) => $.G, String.raw`gain at the given $\omega$`, [[($) => $.G ** 2, 'That is the square of the gain.'], [($) => $.k / sqrt(($.k - $.m * $.w ** 2) ** 2 + ($.c * $.w) ** 2), 'The numerator cs+k also has an imaginary part.'], [($) => 1 / sqrt(($.k - $.m * $.w ** 2) ** 2 + ($.c * $.w) ** 2), 'The input is the floor’s motion, so the numerator is cs+k.']]),
    ],
    hints: [String.raw`Transform the equation from rest. Put all the $Y$ terms on the left and all the $U$ terms on the right.`, String.raw`Put $s=i\omega$. The gain is the size of the top divided by the size of the bottom.`, String.raw`The gain is $1$ when $k^2=(k-m\omega^2)^2$. The damping term cancels.`],
    steps: ($, f) => [
      String.raw`From rest the transform is $ms^2Y=(cs+k)(U-Y)$. Collect $Y$: $(ms^2+cs+k)Y=(cs+k)U$.`,
      String.raw`So $H(s)=\dfrac{cs+k}{ms^2+cs+k}$.`,
      String.raw`At $s=i\omega$ the top is $k+ic\omega$ and the bottom is $(k-m\omega^2)+ic\omega$. So the gain is $\sqrt{\dfrac{k^2+c^2\omega^2}{(k-m\omega^2)^2+c^2\omega^2}}$.`,
      String.raw`The gain is $1$ when $k^2=(k-m\omega_1^2)^2$. The root with $\omega_1>0$ has $m\omega_1^2-k=k$, so $\omega_1=\sqrt{\dfrac{2k}{m}}$. It does not depend on $c$. Here $\omega_1=${f(sqrt((2 * $.k) / $.m))}$, so at $\omega=${f($.w)}$ the mount ${$.G < 1 ? 'isolates' : 'does not isolate'}.`,
      String.raw`The gain is $\sqrt{${f($.k ** 2 + ($.c * $.w) ** 2)}/${f(($.k - $.m * $.w ** 2) ** 2 + ($.c * $.w) ** 2)}}=${f($.G)}$.`,
    ],
    second: ($) => {
      const run = (u, du, t) => solve2((s, y, v) => ($.k * (u(s) - y) + $.c * (du(s) - v)) / $.m, 0, 0, t, 0, 9000)[0];
      const far = 14 / ($.s + $.c / (2 * $.m));
      const H = run((t) => exp($.s * t), (t) => $.s * exp($.s * t), far) / exp($.s * far);
      const gain = (w) => {
        const T = (2 * PI) / w;
        const t = T * Math.ceil((28 * $.m) / $.c / T);
        const at = (s) => run((u) => cos(w * u), (u) => -w * sin(w * u), s);
        return Math.hypot(at(t), at(t + T / 4));
      };
      // Where the size of the top equals the size of the bottom, above the natural frequency.
      const excess = (w) => Math.hypot($.k, $.c * w) - Math.hypot($.k - $.m * w * w, $.c * w);
      const G = gain($.w);
      return { H, G, Gv: G, w1: bisect(excess, sqrt($.k / $.m), 3 * sqrt($.k / $.m)) };
    },
    cases: [worked({ m: 1, c: 2, k: 4, s: 1, w: 2 }, { Gv: 1.414214 })],
  }),
];

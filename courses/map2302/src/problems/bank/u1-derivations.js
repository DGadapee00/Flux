/** Unit 1 derivations. Each asks for the formulas in the order the argument makes them, then for one
 * number. second() finds every formula's value by RK4, quadrature or a limit, not from the formula. */
import { simpson } from '@flux/subjects/math/quadrature.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { choice, range } from '../kit.js';
import { bisect, derivation, self, solve, sym, value, worked } from '../derive-kit.js';

const derive = derivation('u1');
const { exp, log, sqrt } = Math;

export default [
  derive({
    id: 'u1.derive-blowup',
    title: 'Derive a solution that ends at a finite time',
    topics: ['separation'],
    vars: { k: range(0.5, 1.5, 0.5), y0: range(1, 2, 0.5), t: range(0.1, 0.4, 0.1) },
    valid: ($) => $.k * $.y0 * $.t <= 0.85,
    derive: ($) => ({ y: $.y0 / (1 - $.k * $.y0 * $.t) }),
    text: (T) => String.raw`A quantity grows at a rate proportional to its square: $y'=ky^2$ with $y(0)=y_0$ and $k,y_0>0$. Separate the variables and derive $y(t)$. Then find the time $T$ at which the solution ends. Evaluate $y$ for $k=${T.k}$, $y_0=${T.y0}$ and $t=${T.t}$.`,
    parts: [
      sym('rec', '1/y0-k*t', ['y0', 'k', 't'], ($) => 1 / $.y0 - $.k * $.t, { label: String.raw`$1/y$ after integrating and using $y(0)=y_0$`, traps: [['1/y0+k*t', 'Check the sign: the integral of y⁻² is −1/y.'], ['k*t-1/y0', 'That is −1/y. Change the sign of both sides.']] }),
      sym('y', 'y0/(1-k*y0*t)', ['y0', 'k', 't'], ($) => $.y, { label: String.raw`$y(t)$`, traps: [['y0*e^(k*t)', 'That solves y′=ky. Here the rate grows with y².'], ['y0-1/(k*t)', 'The reciprocal of a difference is not the difference of the reciprocals.'], ['y0/(1+k*y0*t)', 'This decays, but y′=ky² is positive. Check the sign in 1/y.']] }),
      sym('T', '1/(k*y0)', ['y0', 'k'], ($) => 1 / ($.k * $.y0), { label: String.raw`end time $T$`, traps: [['1/k', 'The end time depends on where the solution starts. Set your denominator to zero.'], ['y0/k', 'A larger start ends sooner. Set 1−ky₀t to zero.']] }),
      value('yt', ($) => $.y, String.raw`$y$ at the given time`, [[($) => $.y0 * exp($.k * $.t), 'That is exponential growth, the solution of y′=ky.'], [($) => $.y0 / (1 + $.k * $.y0 * $.t), 'The solution grows, so the denominator must fall below 1.']]),
    ],
    hints: [String.raw`Divide by $y^2$ and integrate each side. Keep the minus sign that comes with $\int y^{-2}\,dy$.`, String.raw`Put $t=0$ in $-1/y=kt+C$ to find $C$ before you take the reciprocal.`],
    steps: ($, f) => [
      String.raw`Separate: $y^{-2}\,dy=k\,dt$. Integrate: $-1/y=kt+C$.`,
      String.raw`At $t=0$ this gives $C=-1/y_0$. Change signs: $1/y=\dfrac{1}{y_0}-kt=\dfrac{1-ky_0t}{y_0}$.`,
      String.raw`Take the reciprocal of the single fraction: $y=\dfrac{y_0}{1-ky_0t}$.`,
      String.raw`The denominator reaches zero at $T=\dfrac{1}{ky_0}$. Here $T=${f(1 / ($.k * $.y0))}$. The solution exists only for $t<T$.`,
      String.raw`$1-ky_0t=1-(${f($.k)})(${f($.y0)})(${f($.t)})=${f(1 - $.k * $.y0 * $.t)}$, so $y=${f($.y0)}/${f(1 - $.k * $.y0 * $.t)}=${f($.y)}$.`,
    ],
    second: ($) => {
      const y = solve((t, v) => $.k * v * v, $.y0, $.t);
      // The time to grow by a factor e^S, as an integral over S = ln(y/y₀).
      return { rec: 1 / y, y, yt: y, T: simpson((s) => exp(-s) / ($.k * $.y0), 0, 30) };
    },
    cases: [worked({ k: 0.5, y0: 2, t: 0.4 }, { yt: 3.33333 })],
  }),

  derive({
    id: 'u1.derive-euler',
    title: 'Derive why Euler’s error is proportional to the step',
    topics: ['euler'],
    level: 3,
    vars: { k: range(0.5, 1.5, 0.5), y0: range(1, 3, 1), h: choice([0.05, '0.05'], [0.1, '0.1'], [0.2, '0.2']), n: range(5, 10, 1) },
    derive: ($) => ({ T: $.n * $.h, y: $.y0 * (1 + $.k * $.h) ** $.n }),
    text: (T) => String.raw`Apply Euler’s method with step $h$ to $y'=ky$, $y(0)=y_0$. Derive the value $y_n$ after $n$ steps. Then find the leading term of the error, exact value minus Euler value: first after one step, then at a fixed time $T=nh$. Evaluate $y_n$ for $k=${T.k}$, $y_0=${T.y0}$, $h=${T.h}$ and $n=${T.n}$.`,
    parts: [
      sym('yn', 'y0*(1+k*h)^n', ['y0', 'k', 'h', 'n'], ($) => $.y, { label: String.raw`$y_n$ after $n$ steps`, traps: [['y0*e^(k*n*h)', 'That is the exact solution. Each Euler step multiplies by 1+kh.'], ['y0*(1+n*k*h)', 'Each step multiplies the new value, not the first one.']] }),
      sym('one', 'y0*k^2*h^2/2', ['y0', 'k', 'h'], ($) => ($.y0 * $.k ** 2 * $.h ** 2) / 2, { label: 'leading error after one step', traps: [['y0*k^2*h^2', 'The second Taylor term carries a factor 1/2.'], ['y0*k*h', 'Euler already includes the first Taylor term. The error starts at the next one.']] }),
      sym('all', 'y0*k^2*h*T*e^(k*T)/2', ['y0', 'k', 'h', 'T'], ($) => ($.y0 * $.k ** 2 * $.h * $.T * exp($.k * $.T)) / 2, { label: String.raw`leading error at time $T$`, traps: [['y0*k^2*h*T/2', 'This adds the step errors but forgets that each one then grows like e^(kt).'], ['y0*k^2*h^2*e^(k*T)/2', 'That is one step’s error. There are T/h steps.']] }),
      value('y', ($) => $.y, String.raw`Euler value $y_n$`, [[($) => $.y0 * exp($.k * $.n * $.h), 'That is the exact value. Euler multiplies by 1+kh each step.'], [($) => $.y0 * (1 + $.n * $.k * $.h), 'Compound the steps: raise 1+kh to the power n.']]),
    ],
    hints: ['Write one step and factor out the old value. Then repeat the same factor.', String.raw`Expand $e^{kh}$ and compare it with $1+kh$ for one step.`, String.raw`At a fixed $T$, take the logarithm of $(1+kh)^{T/h}$ and expand it in $h$.`],
    steps: ($, f) => [
      String.raw`One step gives $y_0+h\,(ky_0)=y_0(1+kh)$. Each step repeats the factor, so $y_n=y_0(1+kh)^n$.`,
      String.raw`The exact value after one step is $y_0e^{kh}=y_0(1+kh+\tfrac12k^2h^2+\cdots)$. Subtract the Euler value: the leading error is $\tfrac12y_0k^2h^2$.`,
      String.raw`At time $T$ there have been $n=T/h$ steps. The logarithm of the Euler factor is $\tfrac{T}{h}\ln(1+kh)=\tfrac{T}{h}(kh-\tfrac12k^2h^2+\cdots)=kT-\tfrac12k^2hT+\cdots$.`,
      String.raw`So $y_n\approx y_0e^{kT}(1-\tfrac12k^2hT)$. The error at $T$ is $\tfrac12y_0k^2hTe^{kT}$. Halve $h$ and the error halves.`,
      String.raw`Here the estimated error is $${f(($.y0 * $.k ** 2 * $.h * $.T * exp($.k * $.T)) / 2)}$ and the true error is $${f($.y0 * exp($.k * $.T) - $.y)}$. The Euler value is $y_n=${f($.y0)}(${f(1 + $.k * $.h)})^{${f($.n)}}=${f($.y)}$.`,
    ],
    second: ($) => {
      let y = $.y0;
      for (let i = 0; i < $.n; i++) y += $.h * $.k * y;
      // The leading terms, as limits at a step far smaller than h.
      const e = 1e-5;
      const one = (($.y0 * (Math.expm1($.k * e) - $.k * e)) / e ** 2) * $.h ** 2;
      const all = (($.y0 * exp($.k * $.T) * -Math.expm1(($.T / e) * Math.log1p($.k * e) - $.k * $.T)) / e) * $.h;
      return { yn: y, y, one, all };
    },
    cases: [worked({ k: 1, y0: 1, h: 0.1, n: 10 }, { y: 2.593742 })],
  }),

  derive({
    id: 'u1.derive-ramp',
    title: 'Derive the response to a ramp with an integrating factor',
    topics: ['integrating-factor'],
    lab: 'slope-field',
    vars: { k: range(0.5, 2, 0.5), a: range(1, 3, 1), y0: range(1, 3, 1), t: range(0.5, 2, 0.5) },
    derive: ($) => ({ y: ($.a * $.t) / $.k - $.a / $.k ** 2 + ($.y0 + $.a / $.k ** 2) * exp(-$.k * $.t) }),
    text: (T) => String.raw`Derive the solution of $y'+ky=at$ with $y(0)=y_0$. Choose the integrating factor $\mu$ with $\mu(0)=1$. Evaluate $y$ for $k=${T.k}$, $a=${T.a}$, $y_0=${T.y0}$ and $t=${T.t}$.`,
    parts: [
      sym('mu', 'e^(k*t)', ['k', 't'], ($) => exp($.k * $.t), { label: String.raw`integrating factor $\mu(t)$`, traps: [['e^(-k*t)', 'That solves y′+ky=0. The factor μ needs μ′=kμ.'], ['k*t', 'That is the exponent. μ is its exponential.']] }),
      self('why', String.raw`Show on paper that $\mu(y'+ky)$ is the derivative of one product.`, String.raw`The product is $\mu y$. The product rule gives $(\mu y)'=\mu y'+\mu'y$. Because $\mu'=k\mu$, this is $\mu(y'+ky)$. Your argument needs the product rule and the reason $\mu'=k\mu$.`),
      sym('muy', 'y0+a*t*e^(k*t)/k-a*(e^(k*t)-1)/k^2', ['k', 'a', 'y0', 't'], ($) => $.y * exp($.k * $.t), { label: String.raw`$\mu y$ after integrating from $0$ to $t$`, traps: [['a*t*e^(k*t)/k-a*(e^(k*t)-1)/k^2', 'The integral gives μy minus its starting value y₀.'], ['y0+a*t*e^(k*t)/k-a*e^(k*t)/k^2', 'Subtract the lower limit too. At t=0 your formula must give y₀.'], ['y0+a*t*e^(k*t)/k', 'Integrate t·e^(kt) by parts. There is a second term.']] }),
      sym('y', 'a*t/k-a/k^2+(y0+a/k^2)*e^(-k*t)', ['k', 'a', 'y0', 't'], ($) => $.y, { label: String.raw`$y(t)$`, traps: [['a*t/k-a/k^2+y0*e^(-k*t)', 'At t=0 this gives y₀−a/k². The transient must make up the difference.'], ['a*t/k+y0*e^(-k*t)', 'The steady ramp lags: it is a(t−1/k)/k, not at/k.']] }),
      value('yt', ($) => $.y, String.raw`$y$ at the given time`, [[($) => ($.a * $.t) / $.k - $.a / $.k ** 2 + $.y0 * exp(-$.k * $.t), 'Check your formula at t=0. It must give y₀.'], [($) => ($.a * $.t) / $.k - $.a / $.k ** 2, 'That is the steady ramp only. Add the transient that fixes y(0).']]),
    ],
    hints: [String.raw`You want $\mu y'+k\mu y$ to be $(\mu y)'$. That needs $\mu'=k\mu$.`, String.raw`Integrate $(\mu y)'=at\,e^{kt}$ from $0$ to $t$ by parts, then divide by $\mu$.`],
    steps: ($, f) => {
      const c = $.a / $.k ** 2;
      return [
        String.raw`The factor must satisfy $\mu'=k\mu$ with $\mu(0)=1$, so $\mu=e^{kt}$. Then $\mu(y'+ky)=(\mu y)'$.`,
        String.raw`The equation becomes $(\mu y)'=at\,e^{kt}$. Integrate from $0$ to $t$. The left side gives $\mu y-y_0$.`,
        String.raw`By parts, $\int_0^t as\,e^{ks}\,ds=\dfrac{at}{k}e^{kt}-\dfrac{a}{k^2}(e^{kt}-1)$. So $\mu y=y_0+\dfrac{at}{k}e^{kt}-\dfrac{a}{k^2}(e^{kt}-1)$.`,
        String.raw`Divide by $e^{kt}$ and collect the decaying terms: $y=\dfrac{at}{k}-\dfrac{a}{k^2}+\left(y_0+\dfrac{a}{k^2}\right)e^{-kt}$. At $t=0$ this is $y_0$, as it must be.`,
        String.raw`Here $a/k^2=${f(c)}$ and $e^{-kt}=${f(exp(-$.k * $.t))}$. So $y=${f(($.a * $.t) / $.k)}-${f(c)}+(${f($.y0 + c)})(${f(exp(-$.k * $.t))})=${f($.y)}$.`,
      ];
    },
    second: ($) => {
      const y = solve((t, v) => $.a * t - $.k * v, $.y0, $.t);
      const mu = solve((t, v) => $.k * v, 1, $.t);
      return { mu, muy: mu * y, y, yt: y };
    },
    sim: { scenario: 'affine', setup(s, $) { Object.assign(s, { a: $.k, b: $.a, t: $.t, probe: { x: 0, y: $.y0, z: 0 } }); }, read: (c) => ({ yt: c.y }) },
    cases: [worked({ k: 2, a: 1, y0: 1, t: 1 }, { yt: 0.419169 })],
  }),

  derive({
    id: 'u1.derive-gain',
    title: 'Derive the gain and lag of a first-order filter',
    topics: ['complex-response'],
    lab: 'first-order-response',
    vars: { k: range(0.5, 2, 0.25), w: range(0.5, 3, 0.5) },
    valid: ($) => $.k !== $.w,
    derive: ($) => ({ d: $.k ** 2 + $.w ** 2 }),
    text: (T) => String.raw`The filter $y'+ky=k\cos\omega t$ settles to $y=a\cos\omega t+b\sin\omega t$. Derive $a$ and $b$. Then write the same motion as $G\cos(\omega t-\varphi)$ and derive the gain $G$ and the lag $\varphi$. Evaluate $G$ for $k=${T.k}$ and $\omega=${T.w}$.`,
    parts: [
      sym('a', 'k^2/(k^2+w^2)', ['k', 'w'], ($) => $.k ** 2 / $.d, { label: String.raw`$a$`, traps: [['k/(k^2+w^2)', 'The input is k cos ωt, with its own factor k.'], ['k*w/(k^2+w^2)', 'That is the sine coefficient. a is the real part of k/(k+iω).']] }),
      sym('b', 'k*w/(k^2+w^2)', ['k', 'w'], ($) => ($.k * $.w) / $.d, { label: String.raw`$b$`, traps: [['-k*w/(k^2+w^2)', 'The imaginary part of Z is negative, but i·i=−1 turns it into a positive sine term.'], ['w/(k^2+w^2)', 'The input is k cos ωt, with its own factor k.']] }),
      sym('G', 'k/sqrt(k^2+w^2)', ['k', 'w'], ($) => $.k / sqrt($.d), { label: String.raw`gain $G$`, traps: [['k^2/(k^2+w^2)', 'That is a. The amplitude is √(a²+b²).'], ['1/sqrt(k^2+w^2)', 'The input is k cos ωt, with its own factor k.'], ['(k^2+k*w)/(k^2+w^2)', 'Amplitudes of cosine and sine add as √(a²+b²), not as a+b.']] }),
      sym('lag', 'atan(w/k)', ['k', 'w'], ($) => Math.atan2($.w, $.k), { label: String.raw`lag $\varphi$ in radians`, traps: [['atan(k/w)', 'tan φ=b/a. Check which coefficient goes on top.'], ['w/k', 'That is tan φ. Take the inverse tangent.'], ['-atan(w/k)', 'The output lags. In cos(ωt−φ) that makes φ positive.']] }),
      value('Gv', ($) => $.k / sqrt($.d), String.raw`gain $G$ as a number`, [[($) => $.k ** 2 / $.d, 'That is a. Combine a and b as √(a²+b²).'], [($) => $.k / ($.k + $.w), 'The size of k+iω is √(k²+ω²), not k+ω.']]),
    ],
    hints: [String.raw`Replace $\cos\omega t$ by $e^{i\omega t}$ and try $y=Ze^{i\omega t}$. Keep the real part at the end.`, String.raw`Multiply the top and bottom of $Z=k/(k+i\omega)$ by $k-i\omega$.`, String.raw`Expand $G\cos(\omega t-\varphi)$. Then $a=G\cos\varphi$ and $b=G\sin\varphi$.`],
    steps: ($, f) => [
      String.raw`Replace the input by $ke^{i\omega t}$ and try $Ze^{i\omega t}$. The equation gives $(i\omega+k)Z=k$.`,
      String.raw`So $Z=\dfrac{k}{k+i\omega}=\dfrac{k(k-i\omega)}{k^2+\omega^2}$. The real part of $Ze^{i\omega t}$ has cosine coefficient $a=\dfrac{k^2}{k^2+\omega^2}$ and sine coefficient $b=\dfrac{k\omega}{k^2+\omega^2}$.`,
      String.raw`The amplitude is $G=\sqrt{a^2+b^2}$. Here $a^2+b^2=\dfrac{k^2(k^2+\omega^2)}{(k^2+\omega^2)^2}$, so $G=\dfrac{k}{\sqrt{k^2+\omega^2}}$.`,
      String.raw`The lag has $\tan\varphi=b/a=\omega/k$. Both coefficients are positive, so $\varphi=\arctan(\omega/k)$, between $0$ and $\pi/2$.`,
      String.raw`$G=${f($.k)}/\sqrt{${f($.k ** 2)}+${f($.w ** 2)}}=${f($.k / sqrt($.d))}$.`,
    ],
    second: ($) => {
      // Run from rest until the transient is gone, then read the motion a quarter period apart.
      const T = (2 * Math.PI) / $.w;
      const t = T * Math.ceil(20 / $.k / T);
      const at = (s) => solve((u, v) => $.k * (Math.cos($.w * u) - v), 0, s, 0, 6000);
      const [a, b] = [at(t), at(t + T / 4)];
      return { a, b, G: Math.hypot(a, b), Gv: Math.hypot(a, b), lag: Math.atan2(b, a) };
    },
    sim: { scenario: 'slow', setup(s, $) { Object.assign(s, { a: $.k, A: $.k, w: $.w, y0: 0, t: 8 }); }, read: (c) => ({ Gv: c.amp }) },
    cases: [worked({ k: 1.5, w: 2 }, { Gv: 0.6 })],
  }),

  derive({
    id: 'u1.derive-logistic',
    title: 'Derive the logistic curve',
    topics: ['phase-line'],
    level: 3,
    vars: { r: range(0.5, 1.5, 0.25), K: range(8, 12, 1), P0: range(1, 3, 1), t: range(1, 3, 0.5) },
    derive: ($) => ({ P: ($.K * $.P0 * exp($.r * $.t)) / ($.K - $.P0 + $.P0 * exp($.r * $.t)) }),
    text: (T) => String.raw`A population obeys $P'=rP\left(1-\dfrac{P}{K}\right)$ with $P(0)=P_0$ and $0<P_0<K/2$. Let $Q=\dfrac{P}{K-P}$. Derive $Q(t)$, then $P(t)$, then the time $t_h$ at which $P=K/2$. Evaluate $P$ for $r=${T.r}$, $K=${T.K}$, $P_0=${T.P0}$ and $t=${T.t}$.`,
    parts: [
      sym('Q', 'P0*e^(r*t)/(K-P0)', ['P0', 'K', 'r', 't'], ($) => ($.P0 * exp($.r * $.t)) / ($.K - $.P0), { label: String.raw`$Q(t)$`, traps: [['P0*e^(r*t)', 'Q starts at P₀/(K−P₀), not at P₀.'], ['P0*e^(K*r*t)/(K-P0)', 'The partial fractions give a factor 1/K that cancels this K.']] }),
      sym('P', 'K*P0*e^(r*t)/(K-P0+P0*e^(r*t))', ['P0', 'K', 'r', 't'], ($) => $.P, { label: String.raw`$P(t)$`, traps: [['P0*e^(r*t)', 'That is growth without a limit. Solve Q=P/(K−P) for P.'], ['P0*e^(r*t)/(K-P0+P0*e^(r*t))', 'This tends to 1. The factor K is missing.'], ['K-(K-P0)*e^(-r*t)', 'That solves P′=r(K−P). Logistic growth starts slowly.']] }),
      sym('th', 'ln((K-P0)/P0)/r', ['P0', 'K', 'r'], ($) => log(($.K - $.P0) / $.P0) / $.r, { label: String.raw`time $t_h$ at which $P=K/2$`, sample: { P0: [0.3, 1], K: [2.4, 3] }, traps: [['ln(K/(2*P0))/r', 'That is the time for unlimited growth to reach K/2. Set Q=1.'], ['ln(P0/(K-P0))/r', 'That is negative. Solve 1=Q(0)e^(rt) for t.']] }),
      value('Pt', ($) => $.P, String.raw`$P$ at the given time`, [[($) => $.P0 * exp($.r * $.t), 'That ignores the limit K.'], [($) => $.K - ($.K - $.P0) * exp(-$.r * $.t), 'That is relaxation toward K, not logistic growth.']]),
    ],
    hints: [String.raw`Split $\dfrac{K}{P(K-P)}$ into $\dfrac1P+\dfrac{1}{K-P}$ and integrate each side.`, String.raw`The two logarithms combine into $\ln Q$. So $Q$ grows as a pure exponential.`, String.raw`Solve $Q=P/(K-P)$ for $P$. At $P=K/2$, $Q=1$.`],
    steps: ($, f) => {
      const E = exp($.r * $.t);
      return [
        String.raw`Separate: $\dfrac{K\,dP}{P(K-P)}=r\,dt$. Partial fractions give $\dfrac{K}{P(K-P)}=\dfrac1P+\dfrac{1}{K-P}$.`,
        String.raw`Integrate: $\ln P-\ln(K-P)=rt+C$, so $\ln Q=rt+C$. The start fixes the constant: $Q=\dfrac{P_0}{K-P_0}e^{rt}$.`,
        String.raw`Solve $Q(K-P)=P$ for $P$: $P=\dfrac{KQ}{1+Q}$. Multiply the top and bottom by $K-P_0$: $P=\dfrac{KP_0e^{rt}}{K-P_0+P_0e^{rt}}$.`,
        String.raw`$P=K/2$ means $Q=1$. So $e^{rt_h}=\dfrac{K-P_0}{P_0}$ and $t_h=\dfrac1r\ln\dfrac{K-P_0}{P_0}$. That is $${f(log(($.K - $.P0) / $.P0) / $.r)}$ here.`,
        String.raw`$e^{rt}=${f(E)}$, so $P=\dfrac{${f($.K)}(${f($.P0 * E)})}{${f($.K - $.P0)}+${f($.P0 * E)}}=${f($.P)}$.`,
      ];
    },
    second: ($) => {
      const at = (t) => solve((s, P) => $.r * P * (1 - P / $.K), $.P0, t, 0, 512);
      const P = at($.t);
      return { P, Pt: P, Q: P / ($.K - P), th: bisect((t) => at(t) - $.K / 2, 0, 20 / $.r, 30) };
    },
    cases: [worked({ r: 1, K: 10, P0: 2, t: 1 }, { Pt: 4.046097 })],
  }),

  derive({
    id: 'u1.derive-bernoulli',
    title: 'Derive the linear equation behind a Bernoulli equation',
    topics: ['substitution'],
    level: 3,
    vars: { n: choice([-1, '−1'], [2, '2'], [3, '3']), p: range(1, 2, 0.5), q: range(1, 3, 1), y0: choice([0.4, '0.4'], [0.5, '0.5'], [0.6, '0.6']), t: range(0.5, 1.5, 0.5) },
    valid: ($) => $.n < 0 || $.y0 ** (1 - $.n) > ($.q / $.p) * 1.05,
    derive: ($) => {
      const u = $.y0 ** (1 - $.n);
      const ut = $.q / $.p + (u - $.q / $.p) * exp(-(1 - $.n) * $.p * $.t);
      return { u, ut, y: ut ** (1 / (1 - $.n)) };
    },
    text: (T) => String.raw`Take $y'+py=qy^n$ with $n\ne1$ and $y(0)=y_0>0$. Put $u=y^{1-n}$. Derive $u'$ in terms of $u$ alone. Then derive $u(t)$. Evaluate $y$ for $n=${T.n}$, $p=${T.p}$, $q=${T.q}$, $y_0=${T.y0}$ and $t=${T.t}$.`,
    parts: [
      sym('du', '(1-n)*(q-p*u)', ['n', 'p', 'q', 'u'], ($) => (1 - $.n) * ($.q - $.p * $.u), { label: String.raw`$u'$ in terms of $u$`, traps: [['q-p*u', 'The chain rule on y^(1−n) puts a factor 1−n in front.'], ['(1-n)*(q+p*u)', 'Move py to the right side before you multiply. It changes sign.']] }),
      sym('ut', 'q/p+(y0^(1-n)-q/p)*e^(-(1-n)*p*t)', ['n', 'p', 'q', 'y0', 't'], ($) => $.ut, { label: String.raw`$u(t)$`, traps: [['q/p+(y0-q/p)*e^(-(1-n)*p*t)', 'The starting value of u is y₀^(1−n), not y₀.'], ['q/p+(y0^(1-n)-q/p)*e^(-p*t)', 'The linear equation for u has the rate (1−n)p, not p.'], ['q/p+(y0^(1-n)-q/p)*e^((1-n)*p*t)', 'Check the sign in the exponent: u′=−(1−n)p(u−q/p).']] }),
      value('yt', ($) => $.y, String.raw`$y$ at the given time`, [[($) => $.ut, 'That is u. Undo the substitution to get y.'], [($) => ($.q / $.p + ($.u - $.q / $.p) * exp(-$.p * $.t)) ** (1 / (1 - $.n)), 'The gap u−q/p changes at the rate (1−n)p, not p.'], [($) => $.y0, 'That is the starting value. y changes with time.']]),
    ],
    hints: [String.raw`Differentiate $u=y^{1-n}$ with the chain rule. Then replace $y'$ from the equation.`, String.raw`$y^{-n}\cdot y=u$ and $y^{-n}\cdot y^n=1$. What is left is linear in $u$.`, String.raw`The gap $u-q/p$ changes at the rate $(1-n)p$.`],
    steps: ($, f) => {
      const m = 1 - $.n;
      return [
        String.raw`Chain rule: $u'=(1-n)y^{-n}y'$. Put in $y'=qy^n-py$.`,
        String.raw`$y^{-n}$ cancels $y^n$, and $y^{-n}y=y^{1-n}=u$. So $u'=(1-n)(q-pu)$, which is linear.`,
        String.raw`Write it as $u'=-(1-n)p\left(u-\dfrac qp\right)$. The gap $u-q/p$ is a pure exponential, and it starts at $y_0^{1-n}-q/p$.`,
        String.raw`So $u=\dfrac qp+\left(y_0^{1-n}-\dfrac qp\right)e^{-(1-n)pt}$.`,
        String.raw`Here $u(0)=${f($.y0)}^{${f(m)}}=${f($.u)}$ and $q/p=${f($.q / $.p)}$, so $u=${f($.ut)}$. Undo the substitution: $y=u^{1/(1-n)}=${f($.y)}$.`,
      ];
    },
    second: ($) => {
      const y = (t) => solve((s, v) => $.q * v ** $.n - $.p * v, $.y0, t);
      const h = 1e-4;
      const u = (t) => y(t) ** (1 - $.n);
      return { du: (u(h) - u(-h)) / (2 * h), ut: u($.t), yt: y($.t) };
    },
    cases: [worked({ n: 2, p: 1, q: 1, y0: 0.5, t: 1 }, { yt: 0.268941 })],
  }),

  derive({
    id: 'u1.derive-drag',
    title: 'Derive the speed and distance of a fall with drag',
    topics: ['first-order-models'],
    lab: 'first-order-models',
    vars: { m: range(60, 90, 10), b: range(10, 20, 2), t: range(3, 8, 1) },
    derive: ($) => {
      const lost = 1 - exp((-$.b * $.t) / $.m);
      return { g: G, vT: ($.m * G) / $.b, v: (($.m * G) / $.b) * lost, s: ($.m * G * $.t) / $.b - (($.m ** 2 * G) / $.b ** 2) * lost };
    },
    text: (T) => String.raw`A body of mass $m$ falls from rest. The drag is $bv$, against the motion. Take down as positive. Derive the terminal speed $v_T$, the speed $v(t)$ and the distance fallen $s(t)$, in terms of $m$, $g$, $b$ and $t$. Evaluate $v$ in m/s for $m=${T.m}$ kg, $b=${T.b}$ kg/s and $t=${T.t}$ s. Use $g=9.81$ m/s².`,
    parts: [
      sym('vT', 'm*g/b', ['m', 'g', 'b'], ($) => $.vT, { label: String.raw`terminal speed $v_T$`, traps: [['g/b', 'The weight is mg. Balance it with bv.'], ['b/(m*g)', 'Solve mg=bv for v.']] }),
      sym('v', 'm*g/b*(1-e^(-b*t/m))', ['m', 'g', 'b', 't'], ($) => $.v, { label: String.raw`speed $v(t)$`, traps: [['g*t', 'That is free fall. The drag bv grows with the speed.'], ['m*g/b*e^(-b*t/m)', 'At t=0 this is the terminal speed. The gap v_T−v is what decays.'], ['m*g/b*(1-e^(-b*t))', 'The rate is b/m: divide the equation by m.']] }),
      sym('s', 'm*g*t/b-m^2*g/b^2*(1-e^(-b*t/m))', ['m', 'g', 'b', 't'], ($) => $.s, { label: String.raw`distance fallen $s(t)$`, traps: [['m*g*t/b', 'That is the distance at terminal speed. The body starts from rest, so it falls less.'], ['m*g*t/b+m^2*g/b^2*e^(-b*t/m)', 'The distance must be zero at t=0. Subtract the lower limit.'], ['g*t^2/2', 'That is free fall. Integrate your v(t).']] }),
      value('vt', ($) => $.v, 'speed at the given time (m/s)', [[($) => $.vT, 'That is the terminal speed. At this time the body is still gaining speed.'], [($) => G * $.t, 'That is free fall. Drag reduces it.']]),
    ],
    hints: [String.raw`Write $mv'=mg-bv$. The terminal speed makes the right side zero.`, String.raw`Rewrite the equation as $(v_T-v)'=-\dfrac bm(v_T-v)$.`, String.raw`Integrate $v(t)$ from $0$ to $t$ for the distance.`],
    steps: ($, f) => [
      String.raw`Newton’s law gives $mv'=mg-bv$. The speed stops changing when $bv=mg$, so $v_T=\dfrac{mg}{b}$.`,
      String.raw`Divide by $m$: $v'=\dfrac bm(v_T-v)$. The gap $v_T-v$ decays at the rate $b/m$ from its start $v_T$.`,
      String.raw`So $v=v_T-v_Te^{-bt/m}$, which is $v=\dfrac{mg}{b}\left(1-e^{-bt/m}\right)$.`,
      String.raw`Integrate from $0$ to $t$: $s=\dfrac{mg}{b}t-\dfrac{m^2g}{b^2}\left(1-e^{-bt/m}\right)$. The second term is the distance lost while the body gains speed.`,
      String.raw`Here $v_T=${f($.vT)}$ m/s and $s=${f($.s)}$ m. The speed is $v=${f($.vT)}(1-${f(exp((-$.b * $.t) / $.m))})=${f($.v)}$ m/s.`,
    ],
    second: ($) => {
      const rate = (t, v) => G - ($.b * v) / $.m;
      const v = solve(rate, 0, $.t);
      return { vT: solve(rate, 0, (40 * $.m) / $.b), v, vt: v, s: simpson((t) => solve(rate, 0, t, 0, 64), 1e-9, $.t, 1e-7) };
    },
    sim: { scenario: 'linear', setup(s, $) { Object.assign(s, { model: 'linear', m: $.m, b: $.b, c: $.b, v0: 0, t: $.t }); }, read: (c) => ({ vt: c.y }) },
    cases: [worked({ m: 80, b: 16, t: 5 }, { vt: 31.00551 })],
  }),

  derive({
    id: 'u1.derive-tanks',
    title: 'Derive when the second tank holds the most salt',
    topics: ['first-order-models'],
    lab: 'first-order-models',
    level: 3,
    vars: { k1: choice([0.02, '0.02'], [0.04, '0.04'], [0.05, '0.05']), k2: choice([0.08, '0.08'], [0.1, '0.10'], [0.12, '0.12']), x0: range(10, 30, 5), t: range(10, 30, 5) },
    derive: ($) => ({ y: ($.k1 * $.x0 * (exp(-$.k1 * $.t) - exp(-$.k2 * $.t))) / ($.k2 - $.k1), tp: log($.k2 / $.k1) / ($.k2 - $.k1) }),
    text: (T) => String.raw`Tank 1 starts with $x_0$ kg of salt and drains into tank 2, which starts clean. Fresh water replaces what leaves tank 1. The salt obeys $x'=-k_1x$ and $y'=k_1x-k_2y$ with $k_1\ne k_2$. Derive $x(t)$, $y(t)$ and the time $t_p$ at which tank 2 holds the most salt. Evaluate $y$ in kg for $k_1=${T.k1}$ and $k_2=${T.k2}$ per minute, $x_0=${T.x0}$ kg and $t=${T.t}$ min.`,
    parts: [
      sym('x', 'x0*e^(-k1*t)', ['x0', 'k1', 't'], ($) => $.x0 * exp(-$.k1 * $.t), { label: String.raw`$x(t)$`, traps: [['x0*(1-k1*t)', 'The loss slows as the tank empties. Solve x′=−k₁x.'], ['x0*e^(k1*t)', 'Tank 1 only loses salt. Check the sign.']] }),
      sym('y', 'k1*x0*(e^(-k1*t)-e^(-k2*t))/(k2-k1)', ['x0', 'k1', 'k2', 't'], ($) => $.y, { label: String.raw`$y(t)$`, traps: [['x0*(e^(-k1*t)-e^(-k2*t))/(k2-k1)', 'The inflow to tank 2 is k₁x, with its factor k₁.'], ['k1*x0*(e^(-k1*t)-e^(-k2*t))/(k1-k2)', 'This is negative. Integrating e^((k₂−k₁)t) divides by k₂−k₁.'], ['k1*x0*e^(-k1*t)/(k2-k1)', 'At t=0 tank 2 is clean. Subtract the transient.']] }),
      sym('tp', 'ln(k2/k1)/(k2-k1)', ['k1', 'k2'], ($) => $.tp, { label: String.raw`time $t_p$ of the peak`, traps: [['1/(k2-k1)', 'Set y′=0: k₁e^(−k₁t)=k₂e^(−k₂t). A logarithm appears.'], ['ln(k1/k2)/(k2-k1)', 'This is negative. Check which rate goes on top.']] }),
      value('yt', ($) => $.y, 'salt in tank 2 at the given time (kg)', [[($) => $.x0 * (1 - exp(-$.k1 * $.t)), 'That is all the salt that has left tank 1. Some has left tank 2 as well.'], [($) => $.x0 * exp(-$.k1 * $.t), 'That is the salt still in tank 1.']]),
    ],
    hints: [String.raw`Solve for $x$ first. Put it into the second equation, which is then linear in $y$ alone.`, String.raw`Multiply $y'+k_2y=k_1x_0e^{-k_1t}$ by $e^{k_2t}$ and integrate from $0$.`, String.raw`At the peak $y'=0$, so $k_1e^{-k_1t}=k_2e^{-k_2t}$.`],
    steps: ($, f) => [
      String.raw`Tank 1 stands alone: $x=x_0e^{-k_1t}$. Put this into the second balance: $y'+k_2y=k_1x_0e^{-k_1t}$.`,
      String.raw`Multiply by $e^{k_2t}$: $(e^{k_2t}y)'=k_1x_0e^{(k_2-k_1)t}$. Integrate from $0$, where $y=0$: $e^{k_2t}y=\dfrac{k_1x_0}{k_2-k_1}\left(e^{(k_2-k_1)t}-1\right)$.`,
      String.raw`Divide by $e^{k_2t}$: $y=\dfrac{k_1x_0}{k_2-k_1}\left(e^{-k_1t}-e^{-k_2t}\right)$.`,
      String.raw`At the peak $k_1e^{-k_1t_p}=k_2e^{-k_2t_p}$, so $e^{(k_2-k_1)t_p}=k_2/k_1$. This gives $t_p=\dfrac{\ln(k_2/k_1)}{k_2-k_1}$. Here $t_p=${f($.tp)}$ min.`,
      String.raw`$y=\dfrac{(${f($.k1)})(${f($.x0)})}{${f($.k2 - $.k1)}}(${f(exp(-$.k1 * $.t))}-${f(exp(-$.k2 * $.t))})=${f($.y)}$ kg.`,
    ],
    second: ($) => {
      const rate = (t, [x, y]) => [-$.k1 * x, $.k1 * x - $.k2 * y];
      const [x, y] = solve(rate, [$.x0, 0], $.t);
      const slope = (t) => rate(t, solve(rate, [$.x0, 0], t, 0, 256))[1];
      return { x, y, yt: y, tp: bisect(slope, 1, 200, 30) };
    },
    sim: { scenario: 'tanks', setup(s, $) { Object.assign(s, { q: 4, V1: 4 / $.k1, V2: 4 / $.k2, a0: $.x0, b0: 0, t: $.t }); }, read: (c) => ({ yt: c.y }) },
    cases: [worked({ k1: 0.05, k2: 0.1, x0: 20, t: 10 }, { yt: 4.77302 })],
  }),
];

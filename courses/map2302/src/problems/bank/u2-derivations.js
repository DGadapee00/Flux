/** Unit 2 derivations. Each asks for the formulas in the order the argument makes them, then for one
 * number. second() finds every formula's value by RK4 or finite differences, not from the formula. */
import { integrate } from '@flux/subjects/math/ode.js';
import { choice, range } from '../kit.js';
import { bisect, derivation, self, solve, solve2, sym, value, worked } from '../derive-kit.js';

const derive = derivation('u2');
const { PI, cos, exp, log, sin, sqrt } = Math;
/** The derivative of f at t by a central difference. */
const slope = (f, t, h = 1e-4) => (f(t + h) - f(t - h)) / (2 * h);

export default [
  derive({
    id: 'u2.derive-two-roots',
    title: 'Derive the free motion from two real roots, then let them meet',
    topics: ['characteristic'],
    lab: 'oscillator',
    level: 3,
    vars: { p: range(0.5, 1.5, 0.5), q: range(2, 4, 1), x0: range(1, 3, 1), v0: range(1, 3, 1), t: range(0.5, 1.5, 0.5) },
    derive: ($) => ({ x: (($.v0 + $.q * $.x0) * exp(-$.p * $.t) - ($.v0 + $.p * $.x0) * exp(-$.q * $.t)) / ($.q - $.p) }),
    text: (T) => String.raw`The equation $x''+(p+q)x'+pqx=0$ has roots $-p$ and $-q$ with $p\ne q$. Write $x=C_1e^{-pt}+C_2e^{-qt}$ with $x(0)=x_0$ and $x'(0)=v_0$. Derive $C_1$, then $x(t)$, then the limit of $x(t)$ as $q\to p$. Evaluate $x$ for $p=${T.p}$, $q=${T.q}$, $x_0=${T.x0}$, $v_0=${T.v0}$ and $t=${T.t}$.`,
    parts: [
      self('fit', String.raw`Show on paper that $C_1$ and $C_2$ can match every pair $x_0,v_0$ when $p\ne q$.`, String.raw`The two conditions are $C_1+C_2=x_0$ and $-pC_1-qC_2=v_0$. Their determinant is $p-q$. It is not zero, so there is exactly one solution. Your argument needs both equations and the reason the determinant is not zero.`),
      sym('C1', '(v0+q*x0)/(q-p)', ['x0', 'v0', 'p', 'q'], ($) => ($.v0 + $.q * $.x0) / ($.q - $.p), { label: String.raw`$C_1$`, traps: [['(v0+p*x0)/(p-q)', 'That is C₂, the weight of e^(−qt).'], ['(v0+q*x0)/(p-q)', 'Check the sign: add q times the first equation to the second.'], ['(v0-q*x0)/(q-p)', 'The derivative of e^(−qt) brings down −q, not q.']] }),
      sym('x', '((v0+q*x0)*e^(-p*t)-(v0+p*x0)*e^(-q*t))/(q-p)', ['x0', 'v0', 'p', 'q', 't'], ($) => $.x, { label: String.raw`$x(t)$`, traps: [['((v0+q*x0)*e^(-p*t)+(v0+p*x0)*e^(-q*t))/(q-p)', 'Check x(0): C₁+C₂ must equal x₀.'], ['x0*e^(-p*t)+v0*e^(-q*t)', 'The starting values are not the weights. Solve the two equations for C₁ and C₂.']] }),
      sym('lim', '(x0+(v0+p*x0)*t)*e^(-p*t)', ['x0', 'v0', 'p', 't'], ($) => ($.x0 + ($.v0 + $.p * $.x0) * $.t) * exp(-$.p * $.t), { label: String.raw`$x(t)$ in the limit $q\to p$`, traps: [['x0*e^(-p*t)', 'The difference of the two exponentials vanishes like (q−p)t, and dividing by q−p leaves a term in t.'], ['(x0+v0*t)*e^(-p*t)', 'Check the starting velocity: the derivative of e^(−pt) contributes −px₀.']] }),
      value('xt', ($) => $.x, String.raw`$x$ at the given time, with the two roots`, [[($) => ($.x0 + ($.v0 + $.p * $.x0) * $.t) * exp(-$.p * $.t), 'That is the limit formula. Here the roots differ.'], [($) => $.x0 * exp(-$.p * $.t) + $.v0 * exp(-$.q * $.t), 'The starting values are not the weights.']]),
    ],
    hints: [String.raw`Differentiate $x$ once, then put $t=0$ in $x$ and in $x'$.`, String.raw`Add $q$ times the first equation to the second. $C_2$ drops out.`, String.raw`For the limit write $x$ with $\dfrac{e^{-pt}-e^{-qt}}{q-p}$. That quotient tends to $te^{-pt}$.`],
    steps: ($, f) => [
      String.raw`At $t=0$: $C_1+C_2=x_0$ and $-pC_1-qC_2=v_0$. Add $q$ times the first: $(q-p)C_1=v_0+qx_0$.`,
      String.raw`So $C_1=\dfrac{v_0+qx_0}{q-p}$, and $C_2=x_0-C_1=-\dfrac{v_0+px_0}{q-p}$.`,
      String.raw`The motion is $x=\dfrac{(v_0+qx_0)e^{-pt}-(v_0+px_0)e^{-qt}}{q-p}$.`,
      String.raw`Regroup: $x=x_0e^{-pt}+(v_0+px_0)\dfrac{e^{-pt}-e^{-qt}}{q-p}$. As $q\to p$ the quotient tends to $te^{-pt}$, so $x\to(x_0+(v_0+px_0)t)e^{-pt}$. This is the double-root solution.`,
      String.raw`With the two roots, $x=\dfrac{(${f($.v0 + $.q * $.x0)})(${f(exp(-$.p * $.t))})-(${f($.v0 + $.p * $.x0)})(${f(exp(-$.q * $.t))})}{${f($.q - $.p)}}=${f($.x)}$.`,
    ],
    second: ($) => {
      const [x, v] = solve2((t, y, w) => -($.p + $.q) * w - $.p * $.q * y, $.x0, $.v0, $.t);
      // x′+qx keeps only the e^(−pt) term.
      return { x, xt: x, C1: ((v + $.q * x) * exp($.p * $.t)) / ($.q - $.p), lim: solve2((t, y, w) => -2 * $.p * w - $.p ** 2 * y, $.x0, $.v0, $.t)[0] };
    },
    sim: { scenario: 'over', setup(s, $) { Object.assign(s, { m: 1, c: $.p + $.q, k: $.p * $.q, x0: $.x0, v0: $.v0, t: $.t }); }, read: (c) => ({ xt: c.x }) },
    cases: [worked({ p: 1, q: 2, x0: 1, v0: 1, t: 1 }, { xt: 0.832968 })],
  }),

  derive({
    id: 'u2.derive-decrement',
    title: 'Derive the damping from two peaks',
    topics: ['vibrations'],
    level: 3,
    vars: { m: range(1, 3, 0.5), c: range(0.5, 2, 0.5), k: range(8, 20, 4) },
    derive: ($) => ({ w: sqrt($.k / $.m - $.c ** 2 / (4 * $.m ** 2)), del: (2 * PI * $.c) / sqrt(4 * $.m * $.k - $.c ** 2) }),
    text: (T) => String.raw`An underdamped oscillator $mx''+cx'+kx=0$ rings down. Derive its angular frequency $\omega_d$. Then derive the logarithmic decrement $\delta=\ln(x_1/x_2)$, where $x_1$ and $x_2$ are neighbouring peaks. Finally solve for $c$ in terms of a measured $\delta$. Evaluate $\delta$ for $m=${T.m}$, $c=${T.c}$ and $k=${T.k}$ in SI units.`,
    parts: [
      sym('w', 'sqrt(k/m-c^2/(4*m^2))', ['m', 'c', 'k'], ($) => $.w, { label: String.raw`$\omega_d$`, sample: { k: [3, 6], m: [1, 2], c: [0.3, 2] }, traps: [['sqrt(k/m)', 'That is the frequency without damping.'], ['k/m-c^2/(4*m^2)', 'That is ω_d². Take the square root.'], ['sqrt(k/m-c^2/m^2)', 'The real part of the root is c/(2m). Square the 2 as well.']] }),
      sym('del', '2*pi*c/sqrt(4*m*k-c^2)', ['m', 'c', 'k'], ($) => $.del, { label: String.raw`$\delta$ in terms of $m$, $c$ and $k$`, sample: { k: [3, 6], m: [1, 2], c: [0.3, 2] }, traps: [['c/(2*m)', 'That is the decay rate. Multiply it by the time between peaks.'], ['pi*c/sqrt(4*m*k-c^2)', 'Neighbouring peaks on the same side are a full period apart, not half.'], ['pi*c/sqrt(m*k)', 'That uses the undamped period. Use 2π/ω_d.']] }),
      sym('inv', '2*del*sqrt(m*k)/sqrt(4*pi^2+del^2)', ['m', 'k', 'del'], ($) => $.c, { label: String.raw`$c$ in terms of $m$, $k$ and $\delta$`, traps: [['del*sqrt(m*k)/pi', 'That is the small-damping approximation. Keep c² under the root when you solve.'], ['2*sqrt(m*k)', 'That is critical damping.']] }),
      value('dv', ($) => $.del, String.raw`$\delta$ as a number`, [[($) => $.c / (2 * $.m), 'That is the decay rate per second. Multiply it by the period.'], [($) => $.del / 2, 'That covers half a period.'], [($) => exp($.del), 'That is the ratio of the peaks. δ is its logarithm.']]),
    ],
    hints: [String.raw`Solve $mr^2+cr+k=0$. The real part sets the envelope and the imaginary part is $\omega_d$.`, String.raw`Neighbouring peaks are $2\pi/\omega_d$ apart. The envelope falls by $e^{-ct/2m}$ in that time.`, String.raw`Square $\delta=2\pi c/\sqrt{4mk-c^2}$ and collect the terms in $c^2$.`],
    steps: ($, f) => [
      String.raw`The roots are $r=-\dfrac{c}{2m}\pm i\omega_d$ with $\omega_d=\sqrt{\dfrac{k}{m}-\dfrac{c^2}{4m^2}}$. Here $\omega_d=${f($.w)}$ rad/s.`,
      String.raw`Peaks are $2\pi/\omega_d$ apart, and the envelope is $e^{-ct/2m}$. So $\delta=\dfrac{c}{2m}\cdot\dfrac{2\pi}{\omega_d}$.`,
      String.raw`Since $2m\,\omega_d=\sqrt{4mk-c^2}$, this is $\delta=\dfrac{2\pi c}{\sqrt{4mk-c^2}}$.`,
      String.raw`Square it: $\delta^2(4mk-c^2)=4\pi^2c^2$, so $c^2(4\pi^2+\delta^2)=4mk\,\delta^2$. The positive root is $c=\dfrac{2\delta\sqrt{mk}}{\sqrt{4\pi^2+\delta^2}}$. This uses only the ratio of two peaks.`,
      String.raw`$\delta=\dfrac{2\pi(${f($.c)})}{\sqrt{${f(4 * $.m * $.k)}-${f($.c ** 2)}}}=${f($.del)}$. Each peak is $e^{-${f($.del)}}\approx${f(exp(-$.del))}$ of the one before.`,
    ],
    second: ($) => {
      // Release from rest at x=1, which is a peak, and find the next one.
      const at = (t) => solve2((s, x, v) => (-$.c * v - $.k * x) / $.m, 1, 0, t, 0, 1024);
      const T0 = 2 * PI * sqrt($.m / $.k);
      const T = bisect((t) => at(t)[1], 0.75 * T0, 1.4 * T0, 34);
      const del = -log(at(T)[0]);
      return { w: (2 * PI) / T, del, dv: del, inv: (2 * del * $.m) / T };
    },
    cases: [worked({ m: 1, c: 2, k: 8 }, { dv: 2.374821 })],
  }),

  derive({
    id: 'u2.derive-response',
    title: 'Derive the exponential response, and what replaces it at a root',
    topics: ['exponential-response'],
    lab: 'resonance',
    level: 3,
    vars: { F: range(1, 4, 1), r: range(0.5, 2, 0.5), b: range(1, 4, 1), k: range(1, 6, 1), t: range(0.5, 1.5, 0.5) },
    derive: ($) => ({ A: $.F / ($.r ** 2 + $.b * $.r + $.k) }),
    text: (T) => String.raw`Take $x''+bx'+kx=Fe^{rt}$ and let $p(r)=r^2+br+k$. Derive a particular solution when $p(r)\ne0$. Then derive one when $r$ is a simple root, so $p(r)=0$ and $p'(r)\ne0$. Evaluate the coefficient of $e^{rt}$ for $F=${T.F}$, $r=${T.r}$, $b=${T.b}$ and $k=${T.k}$.`,
    parts: [
      sym('reg', 'F*e^(r*t)/(r^2+b*r+k)', ['F', 'r', 'b', 'k', 't'], ($) => $.A * exp($.r * $.t), { label: String.raw`particular solution when $p(r)\ne0$`, traps: [['F/(r^2+b*r+k)', 'That is the coefficient. The solution carries e^(rt).'], ['F*e^(r*t)*(r^2+b*r+k)', 'Substituting gives p(r)A=F, so divide by p(r).'], ['F*e^(r*t)/k', 'Each derivative of e^(rt) brings down a factor r.']] }),
      self('fail', String.raw`Say on paper why the trial $Ae^{rt}$ cannot work when $p(r)=0$.`, String.raw`Substituting gives $p(r)Ae^{rt}=0$ for every $A$. The trial solves the homogeneous equation, so it can never produce $Fe^{rt}$. Your answer needs the fact that the left side is zero whatever $A$ is.`),
      sym('res', 'F*t*e^(r*t)/(2*r+b)', ['F', 'r', 'b', 't'], ($) => ($.F * $.t * exp($.r * $.t)) / (2 * $.r + $.b), { label: String.raw`particular solution when $p(r)=0$`, traps: [['F*t*e^(r*t)/(r^2+b*r)', 'Divide by p′(r), the derivative with respect to r, which is 2r+b.'], ['F*e^(r*t)/(2*r+b)', 'The trial needs a factor t.'], ['F*t*e^(r*t)/2', 'That is for a double root, and there the factor is t².']] }),
      value('Av', ($) => $.A, String.raw`coefficient of $e^{rt}$`, [[($) => $.F / $.k, 'That is the response to a constant input. Use p(r).'], [($) => $.F / ($.r + $.b + $.k), 'Use r² for the second derivative and br for the first.'], [($) => $.F * ($.r ** 2 + $.b * $.r + $.k), 'Divide by p(r).']]),
    ],
    hints: [String.raw`Substitute $Ae^{rt}$. Every term keeps the factor $e^{rt}$.`, String.raw`At a root, try $Ate^{rt}$. Its derivatives are $A(1+rt)e^{rt}$ and $A(2r+r^2t)e^{rt}$.`],
    steps: ($, f) => [
      String.raw`Put $x=Ae^{rt}$ in the equation: $(r^2+br+k)Ae^{rt}=Fe^{rt}$, so $p(r)A=F$.`,
      String.raw`When $p(r)\ne0$ the response is $x=\dfrac{Fe^{rt}}{r^2+br+k}$.`,
      String.raw`At a root the trial gives zero, so use $x=Ate^{rt}$. The terms with $t$ add to $p(r)Ate^{rt}=0$. The terms without $t$ give $(2r+b)A=F$.`,
      String.raw`So at a simple root $x=\dfrac{Fte^{rt}}{2r+b}$. The divisor is $p'(r)$.`,
      String.raw`Here $p(${f($.r)})=${f($.r ** 2)}+${f($.b * $.r)}+${f($.k)}=${f($.r ** 2 + $.b * $.r + $.k)}$, and the coefficient is $A=${f($.F)}/${f($.r ** 2 + $.b * $.r + $.k)}=${f($.A)}$.`,
    ],
    second: ($) => {
      // Run from rest and divide by e^(rt). For r>0 the forced part outgrows the free motion.
      const ratio = (k, t) => solve2((s, x, v) => $.F * exp($.r * s) - $.b * v - k * x, 0, 0, t, 0, 8000)[0] / exp($.r * t);
      const far = 24 / ($.r + $.b / 2);
      const A = ratio($.k, far);
      // At a root k=−(r²+br), and the same ratio climbs by a fixed amount each second.
      const k = -($.r ** 2 + $.b * $.r);
      return { reg: A * exp($.r * $.t), Av: A, res: (ratio(k, far + 1) - ratio(k, far)) * $.t * exp($.r * $.t) };
    },
    sim: { scenario: 'exponential', setup(s, $) { Object.assign(s, { m: 1, c: $.b, k: $.k, F: $.F, w: $.r, t: 1, mode: 'exponential' }); }, read: (c) => ({ Av: c.coefficient }) },
    cases: [worked({ F: 1, r: 1, b: 3, k: 2, t: 1 }, { Av: 0.1666667 })],
  }),

  derive({
    id: 'u2.derive-peak',
    title: 'Derive where the gain peaks and how high',
    topics: ['frequency-response'],
    lab: 'resonance',
    level: 3,
    vars: { p: range(0.25, 1, 0.25), w0: range(2, 4, 0.5), w: range(1, 3, 0.5) },
    derive: ($) => ({ wr: sqrt($.w0 ** 2 - 2 * $.p ** 2), Gm: $.w0 ** 2 / (2 * $.p * sqrt($.w0 ** 2 - $.p ** 2)) }),
    text: (T) => String.raw`The oscillator $x''+2px'+\omega_0^2x=\omega_0^2\cos\omega t$ settles to an amplitude $G(\omega)$. Derive $G$. Then derive the frequency $\omega_r$ at which $G$ is largest, for $2p^2<\omega_0^2$, and the largest gain $G_{\max}$. Evaluate $G_{\max}$ for $p=${T.p}$ and $\omega_0=${T.w0}$.`,
    parts: [
      sym('G', 'w0^2/sqrt((w0^2-w^2)^2+4*p^2*w^2)', ['w0', 'w', 'p'], ($) => $.w0 ** 2 / sqrt(($.w0 ** 2 - $.w ** 2) ** 2 + 4 * $.p ** 2 * $.w ** 2), { label: String.raw`gain $G(\omega)$`, traps: [['w0^2/((w0^2-w^2)^2+4*p^2*w^2)', 'The size of a complex number is the square root of the sum of the squares.'], ['w0^2/sqrt((w0^2-w^2)^2+p^2*w^2)', 'The damping term is 2p·iω, so its square is 4p²ω².'], ['1/sqrt((w0^2-w^2)^2+4*p^2*w^2)', 'The input is ω₀² cos ωt, with its own factor ω₀².']] }),
      sym('wr', 'sqrt(w0^2-2*p^2)', ['w0', 'p'], ($) => $.wr, { label: String.raw`peak frequency $\omega_r$`, sample: { w0: [2, 3], p: [0.3, 1.2] }, traps: [['w0', 'That is the natural frequency. With damping the peak sits below it.'], ['sqrt(w0^2-p^2)', 'That is the frequency of the free motion. The gain peaks lower still.'], ['w0^2-2*p^2', 'That is ω_r². Take the square root.']] }),
      sym('Gm', 'w0^2/(2*p*sqrt(w0^2-p^2))', ['w0', 'p'], ($) => $.Gm, { label: String.raw`largest gain $G_{\max}$`, sample: { w0: [2, 3], p: [0.3, 1.2] }, traps: [['w0/(2*p)', 'That is the gain at ω=ω₀, slightly off the peak.'], ['1/(2*p*sqrt(w0^2-p^2))', 'Keep the factor ω₀² of the input.']] }),
      value('Gv', ($) => $.Gm, String.raw`$G_{\max}$ as a number`, [[($) => $.w0 / (2 * $.p), 'That is the gain at ω=ω₀. Put ω_r into G.'], [($) => $.w0 ** 2 / (4 * $.p ** 2 * ($.w0 ** 2 - $.p ** 2)), 'Take the square root of the sum of the squares.'], [($) => $.Gm / $.w0 ** 2, 'Keep the factor ω₀² of the input.']]),
    ],
    hints: [String.raw`Replace the input by $\omega_0^2e^{i\omega t}$. The gain is the size of $\omega_0^2/(\omega_0^2-\omega^2+2ip\omega)$.`, String.raw`$G$ is largest where the expression under the root is smallest. Use $u=\omega^2$ and minimise a quadratic in $u$.`, String.raw`At the peak $\omega_0^2-\omega_r^2=2p^2$. Put this into the root.`],
    steps: ($, f) => [
      String.raw`With $x=Ze^{i\omega t}$, $(\omega_0^2-\omega^2+2ip\omega)Z=\omega_0^2$. So $G=|Z|=\dfrac{\omega_0^2}{\sqrt{(\omega_0^2-\omega^2)^2+4p^2\omega^2}}$.`,
      String.raw`Let $u=\omega^2$. The expression under the root is $D(u)=(\omega_0^2-u)^2+4p^2u$, and $D'(u)=-2(\omega_0^2-u)+4p^2$.`,
      String.raw`$D'(u)=0$ gives $u=\omega_0^2-2p^2$, so $\omega_r=\sqrt{\omega_0^2-2p^2}$. Here $\omega_r=${f($.wr)}$. This is a minimum of $D$, because $D''=2>0$.`,
      String.raw`At the peak $D=4p^4+4p^2(\omega_0^2-2p^2)=4p^2(\omega_0^2-p^2)$. So $G_{\max}=\dfrac{\omega_0^2}{2p\sqrt{\omega_0^2-p^2}}$.`,
      String.raw`$G_{\max}=\dfrac{${f($.w0 ** 2)}}{2(${f($.p)})\sqrt{${f($.w0 ** 2)}-${f($.p ** 2)}}}=${f($.Gm)}$.`,
    ],
    second: ($) => {
      const G = (w) => {
        const T = (2 * PI) / w;
        const t = T * Math.ceil(14 / $.p / T);
        const at = (s) => solve2((u, x, v) => $.w0 ** 2 * (cos(w * u) - x) - 2 * $.p * v, 0, 0, s, 0, 5000)[0];
        return Math.hypot(at(t), at(t + T / 4));
      };
      // The peak of |Z| by complex arithmetic: where its slope changes sign.
      const Z = (w) => $.w0 ** 2 / Math.hypot($.w0 ** 2 - w * w, 2 * $.p * w);
      const wr = bisect((w) => slope(Z, w, 1e-3), 0.3 * $.w0, 1.2 * $.w0);
      return { G: G($.w), wr, Gm: G(wr), Gv: Z(wr) };
    },
    sim: { scenario: 'damped', setup(s, $) { Object.assign(s, { m: 1, c: 2 * $.p, k: $.w0 ** 2, F: $.w0 ** 2, w: $.wr, mode: 'sinusoid', t: 3 }); }, read: (c) => ({ Gv: c.amplitude }) },
    cases: [worked({ p: 0.5, w0: 2, w: 1 }, { Gv: 2.065591 })],
  }),

  derive({
    id: 'u2.derive-rlc',
    title: 'Derive the damping of an RLC circuit and where its energy goes',
    topics: ['rlc'],
    vars: { L: range(0.1, 0.4, 0.1), C: choice([1e-5, '10'], [2e-5, '20'], [4e-5, '40']), R: range(20, 60, 10), I: range(0.1, 0.5, 0.1) },
    derive: ($) => ({ Rc: 2 * sqrt($.L / $.C) }),
    text: (T) => String.raw`A charged capacitor is connected across an inductor and a resistor: $LI'+RI+\dfrac{q}{C}=0$ with $q'=I$. The stored energy is $E=\tfrac12LI^2+\dfrac{q^2}{2C}$. Derive the rate $\sigma$ in the envelope $e^{-\sigma t}$ of the ringing. Then derive the critical resistance $R_c$, and the power lost at a current $I$. Evaluate $R_c$ in ohms for $L=${T.L}$ H and $C=${T.C}$ µF.`,
    parts: [
      sym('a', 'R/(2*L)', ['R', 'L'], ($) => $.R / (2 * $.L), { label: String.raw`envelope rate $\sigma$`, traps: [['R/L', 'That is the sum of the two roots, with its sign changed. Each root has half of it.'], ['R/2', 'Divide the equation by L first.']] }),
      sym('Rc', '2*sqrt(L/C)', ['L', 'C'], ($) => $.Rc, { label: String.raw`critical resistance $R_c$`, traps: [['sqrt(L/C)', 'Setting R²−4L/C to zero leaves a factor 2.'], ['2*sqrt(L*C)', 'The discriminant is R²−4L/C. C divides.'], ['4*L/C', 'That is R_c². Take the square root.']] }),
      sym('loss', 'R*I^2', ['R', 'I'], ($) => $.R * $.I ** 2, { label: String.raw`power lost, $-E'$, at current $I$`, traps: [['R*I^2/2', 'The ½ in ½LI² cancels when you differentiate.'], ['R*I', 'That is the voltage across the resistor. Power is voltage times current.'], ['-R*I^2', 'The question asks for −E′, which is positive.']] }),
      self('energy', String.raw`Write out on paper how $E'$ follows from the circuit equation.`, String.raw`Differentiate: $E'=LII'+\dfrac{qq'}{C}=I\left(LI'+\dfrac{q}{C}\right)$, because $q'=I$. The circuit equation says the bracket is $-RI$. So $E'=-RI^2$. Your work needs both uses of an equation: $q'=I$ and the circuit law.`),
      value('Rv', ($) => $.Rc, String.raw`critical resistance $R_c$ (ohms)`, [[($) => sqrt($.L / $.C), 'Setting R²−4L/C to zero leaves a factor 2.'], [($) => 1 / sqrt($.L * $.C), 'That is the natural angular frequency.'], [($) => (4 * $.L) / $.C, 'That is R_c². Take the square root.']]),
    ],
    hints: [String.raw`Differentiate the circuit law, or use $q$: $Lq''+Rq'+q/C=0$.`, String.raw`Critical damping means a double root. Set the discriminant of $Lr^2+Rr+1/C$ to zero.`, String.raw`Differentiate $E$ with the chain rule. Then replace $q'$ and $LI'$.`],
    steps: ($, f) => [
      String.raw`Put $I=q'$: $Lq''+Rq'+\dfrac qC=0$. The roots of $Lr^2+Rr+\dfrac1C=0$ are $r=-\dfrac{R}{2L}\pm\sqrt{\dfrac{R^2}{4L^2}-\dfrac{1}{LC}}$.`,
      String.raw`When the square root is imaginary the circuit rings, and the envelope rate is $\sigma=\dfrac{R}{2L}$.`,
      String.raw`The ringing stops when $R_c^2=\dfrac{4L}{C}$, so $R_c=2\sqrt{\dfrac LC}$.`,
      String.raw`Differentiate the energy: $E'=I\left(LI'+\dfrac qC\right)=-RI^2$. The power lost is $-E'=RI^2$. Only the resistor removes energy.`,
      String.raw`With $C=${f($.C * 1e6)}\times10^{-6}$ F, $L/C=${f($.L / $.C)}$. So $R_c=2\sqrt{${f($.L / $.C)}}=${f($.Rc)}$ ohms.`,
    ],
    second: ($) => {
      const run = (q, I, t) => integrate((s, [a, b]) => [b, (-$.R * b - a / $.C) / $.L], 0, [q, I], t, 512).end;
      const t = 1e-3;
      // The Wronskian of two solutions decays at twice the envelope rate.
      const [u, v] = [run(1, 0, t), run(0, 1, t)];
      const E = ([q, I]) => ($.L * I * I + (q * q) / $.C) / 2;
      const q0 = 3e-5;
      const h = 1e-6;
      const Rc = bisect((R) => (R / $.L) ** 2 - 4 / ($.L * $.C), 1, 1e4);
      return { a: -log(u[0] * v[1] - u[1] * v[0]) / (2 * t), Rc, Rv: Rc, loss: -(E(run(q0, $.I, h)) - E(run(q0, $.I, -h))) / (2 * h) };
    },
    cases: [worked({ L: 0.1, C: 1e-5, R: 40, I: 0.2 }, { Rv: 200 })],
  }),

  derive({
    id: 'u2.derive-vop',
    title: 'Derive a forced response by variation of parameters',
    topics: ['variation-parameters'],
    level: 3,
    vars: { F: range(1, 5, 1), w: range(0.5, 2.5, 0.5), t: range(0.5, 1.5, 0.25) },
    derive: ($) => ({ f: $.F, x: ($.F * (1 - cos($.w * $.t))) / $.w ** 2 }),
    text: (T) => String.raw`Solve $x''+\omega^2x=f(t)$ from rest with $x=u_1\cos\omega t+u_2\sin\omega t$. Derive the Wronskian $W$ of $\cos\omega t$ and $\sin\omega t$. Then derive $u_1'$ and $u_2'$, writing $f$ for the value of $f(t)$. Finish for a constant force $f=F$ and derive $x(t)$. Evaluate $x$ for $F=${T.F}$, $\omega=${T.w}$ and $t=${T.t}$.`,
    parts: [
      sym('W', 'w', ['w'], ($) => $.w, { label: String.raw`Wronskian $W$`, traps: [['1', 'The derivatives bring down a factor ω.'], ['-w', 'Take the order cos, then sin: W=x₁x₂′−x₁′x₂.']] }),
      sym('du1', '-f*sin(w*t)/w', ['f', 'w', 't'], ($) => (-$.f * sin($.w * $.t)) / $.w, { label: String.raw`$u_1'$`, traps: [['f*sin(w*t)/w', 'Cramer’s rule gives u₁′=−x₂f/W. The minus sign stays.'], ['-f*sin(w*t)', 'Divide by the Wronskian ω.'], ['f*cos(w*t)/w', 'That is u₂′. u₁′ uses the other solution, sin ωt.']] }),
      sym('du2', 'f*cos(w*t)/w', ['f', 'w', 't'], ($) => ($.f * cos($.w * $.t)) / $.w, { label: String.raw`$u_2'$`, traps: [['-f*sin(w*t)/w', 'That is u₁′. u₂′ uses the other solution, cos ωt.'], ['f*cos(w*t)', 'Divide by the Wronskian ω.']] }),
      sym('x', 'F*(1-cos(w*t))/w^2', ['F', 'w', 't'], ($) => $.x, { label: String.raw`$x(t)$ for the constant force $F$`, traps: [['F/w^2', 'That is the rest position under the force. From rest the mass swings about it.'], ['-F*cos(w*t)/w^2', 'At t=0 this is not zero. Integrate from 0, with both limits.'], ['F*(1-cos(w*t))/w', 'One ω comes from W and another from integrating the sine.']] }),
      value('xt', ($) => $.x, String.raw`$x$ at the given time`, [[($) => $.F / $.w ** 2, 'That is the rest position under the force. The mass starts at 0.'], [($) => ($.F * $.t ** 2) / 2, 'That leaves out the spring.'], [($) => ($.F * sin($.w * $.t)) / $.w, 'That is the velocity x′.']]),
    ],
    hints: [String.raw`The two conditions are $u_1'\cos\omega t+u_2'\sin\omega t=0$ and $-\omega u_1'\sin\omega t+\omega u_2'\cos\omega t=f$.`, String.raw`Solve the pair with Cramer’s rule. The determinant is $W$.`, String.raw`Integrate $u_1'$ and $u_2'$ from $0$ to $t$. Then use $\cos^2+\sin^2=1$.`],
    steps: ($, f) => [
      String.raw`$W=\cos\omega t\,(\omega\cos\omega t)-(-\omega\sin\omega t)\sin\omega t=\omega$.`,
      String.raw`Cramer’s rule gives $u_1'=-\dfrac{f\sin\omega t}{\omega}$ and $u_2'=\dfrac{f\cos\omega t}{\omega}$.`,
      String.raw`For $f=F$, integrate from $0$ to $t$: $u_1=-\dfrac{F(1-\cos\omega t)}{\omega^2}$ and $u_2=\dfrac{F\sin\omega t}{\omega^2}$.`,
      String.raw`Combine: $x=\dfrac{F}{\omega^2}(-\cos\omega t+\cos^2\omega t+\sin^2\omega t)=\dfrac{F(1-\cos\omega t)}{\omega^2}$. The mass swings about $F/\omega^2$.`,
      String.raw`$x=\dfrac{${f($.F)}}{${f($.w ** 2)}}(1-\cos ${f($.w * $.t)})=${f($.x)}$.`,
    ],
    second: ($) => {
      const at = (t) => solve2((s, x) => $.F - $.w ** 2 * x, 0, 0, t, 0, 1024);
      // Read u₁ and u₂ back out of the motion, and difference them.
      const u1 = (t) => at(t)[0] * cos($.w * t) - (at(t)[1] * sin($.w * t)) / $.w;
      const u2 = (t) => at(t)[0] * sin($.w * t) + (at(t)[1] * cos($.w * t)) / $.w;
      const [x] = at($.t);
      return { W: slope((t) => sin($.w * t), 0), du1: slope(u1, $.t), du2: slope(u2, $.t), x, xt: x };
    },
    cases: [worked({ F: 2, w: 1, t: 1 }, { xt: 0.919395 })],
  }),

  derive({
    id: 'u2.derive-cauchy',
    title: 'Derive the logarithm in a Cauchy–Euler equation',
    topics: ['cauchy-euler'],
    lab: 'cauchy-euler',
    level: 3,
    vars: { b: choice([-3, '−3'], [3, '3'], [5, '5']), r: range(0.5, 3, 0.5), A: range(1, 3, 1), B: range(1, 4, 1), x: range(1.5, 2.5, 0.5) },
    derive: ($) => {
      const m = (1 - $.b) / 2;
      return { m, c: m * m, y: $.x ** m * ($.A + ($.B - m * $.A) * log($.x)) };
    },
    text: (T, $) => String.raw`Take $x^2y''+bxy'+cy=0$ for $x>0$. Try $y=x^r$ and derive the polynomial in $r$ that must be zero. Then suppose it has a double root and derive that root $m$ in terms of $b$. Finally derive the solution with $y(1)=A$ and $y'(1)=B$ in that case. Evaluate $y(${T.x})$ for $b=${T.b}$, $c=${$.c}$, $A=${T.A}$ and $B=${T.B}$.`,
    parts: [
      sym('ind', 'r^2+(b-1)*r+c', ['r', 'b', 'c'], ($) => $.r ** 2 + ($.b - 1) * $.r + $.c, { label: String.raw`polynomial in $r$`, traps: [['r^2+b*r+c', 'The second derivative gives r(r−1), not r².'], ['r^2+(b+1)*r+c', 'r(r−1)+br has the r coefficient b−1.']] }),
      sym('m', '(1-b)/2', ['b'], ($) => $.m, { label: String.raw`double root $m$`, traps: [['(b-1)/2', 'The root of r²+(b−1)r+c is minus half the middle coefficient.'], ['-b/2', 'The middle coefficient is b−1, not b.']] }),
      sym('y', 'x^((1-b)/2)*(A+(B-(1-b)/2*A)*ln(x))', ['x', 'b', 'A', 'B'], ($) => $.y, { label: String.raw`$y(x)$ for the double root`, traps: [['x^((1-b)/2)*(A+B*ln(x))', 'Check y′(1): the derivative of x^m adds mA.'], ['x^((1-b)/2)*(A+(B-(1-b)/2*A)*x)', 'The second solution is x^m ln x. In t=ln x it is te^(mt).']] }),
      value('yx', ($) => $.y, String.raw`$y$ at the given $x$`, [[($) => $.x ** $.m * ($.A + $.B * log($.x)), 'Check y′(1): the derivative of x^m adds mA.'], [($) => $.x ** $.m * $.A, 'One power cannot meet both conditions. Add the ln x solution.'], [($) => $.A + $.B * log($.x), 'The factor x^m is missing.']]),
    ],
    hints: [String.raw`$x\,(x^r)'=rx^r$ and $x^2(x^r)''=r(r-1)x^r$.`, String.raw`A quadratic $r^2+\beta r+c$ with a double root has $r=-\beta/2$.`, String.raw`With $t=\ln x$ the equation has constant coefficients. Its double-root solutions are $e^{mt}$ and $te^{mt}$.`],
    steps: ($, f) => [
      String.raw`With $y=x^r$ every term is a multiple of $x^r$: $r(r-1)+br+c=r^2+(b-1)r+c$. This must be zero.`,
      String.raw`A double root is minus half the middle coefficient: $m=\dfrac{1-b}{2}$. It needs $c=(b-1)^2/4$. Here $m=${f($.m)}$.`,
      String.raw`Put $t=\ln x$. The second solution $te^{mt}$ becomes $x^m\ln x$. So $y=x^m(C_1+C_2\ln x)$.`,
      String.raw`$y(1)=A$ gives $C_1=A$. $y'(1)=mC_1+C_2=B$ gives $C_2=B-mA$. So $y=x^{(1-b)/2}\left(A+(B-\tfrac{1-b}{2}A)\ln x\right)$.`,
      String.raw`Here $C_2=${f($.B - $.m * $.A)}$ and $\ln x=${f(log($.x))}$, so $y=(${f($.x ** $.m)})(${f($.A + ($.B - $.m * $.A) * log($.x))})=${f($.y)}$.`,
    ],
    second: ($) => {
      // Apply the operator to x^r numerically and divide by x^r.
      const op = (r) => {
        const [x, h] = [1.3, 1e-3];
        const y = (s) => s ** r;
        return (x * x * ((y(x + h) - 2 * y(x) + y(x - h)) / h ** 2) + $.b * x * slope(y, x, h) + $.c * y(x)) / y(x);
      };
      const y = solve2((x, u, v) => -($.b * x * v + $.c * u) / x ** 2, $.A, $.B, $.x, 1)[0];
      return { ind: op($.r), m: bisect((r) => slope(op, r, 1e-2), -6.3, 6.1), y, yx: y };
    },
    sim: { scenario: 'distinct', setup(s, $) { Object.assign(s, { a: $.b, b: $.c, x0: 1, y0: $.A, v0: $.B, x: $.x }); }, read: (c) => ({ yx: c.y }) },
    cases: [worked({ b: 3, r: 1, A: 1, B: 1, x: 2 }, { yx: 1.193147 })],
  }),

  derive({
    id: 'u2.derive-third',
    title: 'Derive a third-order response from rest',
    topics: ['higher-order'],
    level: 3,
    vars: { k: range(0.5, 2, 0.5), F: range(1, 4, 1), t: range(1, 3, 0.5) },
    derive: ($) => ({ y: ($.F * $.t ** 2) / (2 * $.k) - ($.F * $.t) / $.k ** 2 + ($.F * (1 - exp(-$.k * $.t))) / $.k ** 3 }),
    text: (T) => String.raw`The equation $y'''+ky''=F$ has constant $k>0$ and $F$. Its homogeneous solutions are $1$, $t$ and $e^{-kt}$. Derive their Wronskian. Then find the particular solution $At^2$ and derive $A$. Finally derive $y(t)$ with $y(0)=y'(0)=y''(0)=0$. Evaluate $y$ for $k=${T.k}$, $F=${T.F}$ and $t=${T.t}$.`,
    parts: [
      sym('W', 'k^2*e^(-k*t)', ['k', 't'], ($) => $.k ** 2 * exp(-$.k * $.t), { label: String.raw`Wronskian of $1,\ t,\ e^{-kt}$`, traps: [['e^(-k*t)', 'The second derivative of e^(−kt) brings down k².'], ['-k*e^(-k*t)', 'That is the first derivative. The last row holds second derivatives.']] }),
      sym('A', 'F/(2*k)', ['F', 'k'], ($) => $.F / (2 * $.k), { label: String.raw`$A$`, traps: [['F/k', 'The second derivative of At² is 2A.'], ['F/(6*k)', 'The third derivative of At² is zero. Only the ky″ term is left.']] }),
      sym('y', 'F*t^2/(2*k)-F*t/k^2+F*(1-e^(-k*t))/k^3', ['F', 'k', 't'], ($) => $.y, { label: String.raw`$y(t)$ from rest`, traps: [['F*t^2/(2*k)', 'This has y″(0)=F/k, not 0. Add the homogeneous solutions.'], ['F*t^2/(2*k)-F*t/k^2-F*e^(-k*t)/k^3', 'Check y(0). A constant is still missing.'], ['F*t^2/(2*k)+F*t/k^2+F*(1-e^(-k*t))/k^3', 'Check y′(0): the exponential adds F/k², so the term in t must take it away.']] }),
      value('yt', ($) => $.y, String.raw`$y$ at the given time`, [[($) => ($.F * $.t ** 2) / (2 * $.k), 'That is the particular solution only. It does not start with y″=0.'], [($) => ($.F * $.t ** 3) / 6, 'That leaves out the damping term ky″.']]),
    ],
    hints: [String.raw`Put the three functions in the first row and their first and second derivatives below. The matrix is triangular.`, String.raw`$1$ and $t$ already solve the homogeneous equation. That is why the trial for a constant input is $At^2$.`, String.raw`Write $y=At^2+c_1+c_2t+c_3e^{-kt}$. Use $y''(0)=0$ first, because it holds only $c_3$.`],
    steps: ($, f) => [
      String.raw`The matrix has rows $(1,\,t,\,e^{-kt})$, $(0,\,1,\,-ke^{-kt})$ and $(0,\,0,\,k^2e^{-kt})$. It is triangular, so $W=k^2e^{-kt}$. This is never zero.`,
      String.raw`For $y=At^2$, $y'''=0$ and $y''=2A$. So $2kA=F$ and $A=\dfrac{F}{2k}$.`,
      String.raw`Now $y=At^2+c_1+c_2t+c_3e^{-kt}$. From $y''(0)=2A+k^2c_3=0$, $c_3=-\dfrac{F}{k^3}$.`,
      String.raw`From $y'(0)=c_2-kc_3=0$, $c_2=-\dfrac{F}{k^2}$. From $y(0)=c_1+c_3=0$, $c_1=\dfrac{F}{k^3}$. So $y=\dfrac{Ft^2}{2k}-\dfrac{Ft}{k^2}+\dfrac{F(1-e^{-kt})}{k^3}$.`,
      String.raw`The three terms are $${f(($.F * $.t ** 2) / (2 * $.k))}$, $-${f(($.F * $.t) / $.k ** 2)}$ and $${f(($.F * (1 - exp(-$.k * $.t))) / $.k ** 3)}$. Their sum is $y=${f($.y)}$.`,
    ],
    second: ($) => {
      const run = (F, y, t) => integrate((s, [, b, c]) => [b, c, F - $.k * c], 0, y, t, 2048).end;
      // Fundamental solutions carried by RK4 from the starting columns of 1, t and e^(−kt).
      const [a, b, c] = [[1, 0, 0], [0, 1, 0], [1, -$.k, $.k ** 2]].map((y) => run(0, y, $.t));
      const W = a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]);
      const [y] = run($.F, [0, 0, 0], $.t);
      return { W, A: run($.F, [0, 0, 0], 40 / $.k)[2] / 2, y, yt: y };
    },
    cases: [worked({ k: 1, F: 2, t: 2 }, { yt: 1.729329 })],
  }),
];

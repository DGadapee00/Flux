/** Unit 4 derivations. Each asks for the formulas in the order the argument makes them, then for one
 * number. second() finds every formula's value by iteration or RK4, not from the formula. */
import { integrate } from '@flux/subjects/math/ode.js';
import { G } from '@flux/subjects/mechanics/constants.js';
import { range } from '../kit.js';
import { bisect, derivation, self, solve2, sym, value, worked } from '../derive-kit.js';

const derive = derivation('u4');
const { PI, cos, exp, sin, sqrt } = Math;
/** A planar flow by RK4. */
const flow = (field, start, t, n = 2048) => integrate((s, z) => field(...z), 0, start, t, n).end;
/** The first time after 0 at which f changes sign, found in steps of dt and then by bisection. */
const crossing = (f, dt) => {
  let t = dt;
  while (Math.sign(f(t + dt)) === Math.sign(f(t))) t += dt;
  return bisect(f, t, t + dt, 34);
};

export default [
  derive({
    id: 'u4.derive-eigen',
    title: 'Derive the eigenvalues and an eigenline of a 2×2 matrix',
    topics: ['eigenvalues'],
    lab: 'phase-portrait',
    vars: { a: range(1, 3, 1), b: range(1, 3, 1), c: range(1, 3, 1), d: range(0, 2, 1), r: range(0.5, 2.5, 0.5) },
    derive: ($) => ({ lam: ($.a + $.d) / 2 + sqrt(($.a - $.d) ** 2 / 4 + $.b * $.c) }),
    text: (T) => String.raw`Let $A=\begin{pmatrix}a&b\\c&d\end{pmatrix}$ with $bc>0$. Derive $\det(rI-A)$ as a polynomial in $r$. Then derive the larger eigenvalue $\lambda$. Then use the first row of $(A-\lambda I)v=0$ to derive the slope $v_2/v_1$ of its eigenline in terms of $\lambda$. Evaluate $\lambda$ for $a=${T.a}$, $b=${T.b}$, $c=${T.c}$ and $d=${T.d}$.`,
    parts: [
      sym('poly', 'r^2-(a+d)*r+a*d-b*c', ['r', 'a', 'b', 'c', 'd'], ($) => $.r ** 2 - ($.a + $.d) * $.r + $.a * $.d - $.b * $.c, { label: String.raw`$\det(rI-A)$`, traps: [['r^2+(a+d)*r+a*d-b*c', 'Expand (r−a)(r−d). The trace enters with a minus sign.'], ['r^2-(a+d)*r+a*d+b*c', 'The off-diagonal product is (−b)(−c)=bc, and the determinant subtracts it.']] }),
      sym('lam', '(a+d)/2+sqrt((a-d)^2/4+b*c)', ['a', 'b', 'c', 'd'], ($) => $.lam, { label: String.raw`larger eigenvalue $\lambda$`, sample: { a: [2.5, 3], d: [0.3, 0.6], b: [0.3, 0.9], c: [0.3, 0.9] }, traps: [['(a+d)/2-sqrt((a-d)^2/4+b*c)', 'That is the smaller eigenvalue.'], ['(a+d)/2+sqrt((a-d)^2/4-b*c)', '(a+d)²−4(ad−bc)=(a−d)²+4bc. Check the sign of bc.'], ['(a+d)+sqrt((a-d)^2+4*b*c)', 'The quadratic formula divides by 2.']] }),
      sym('slope', '(lam-a)/b', ['lam', 'a', 'b'], ($) => ($.lam - $.a) / $.b, { label: String.raw`slope $v_2/v_1$ in terms of $\lambda$, $a$ and $b$`, traps: [['b/(lam-a)', 'That is v₁/v₂. The slope is v₂/v₁.'], ['(a-lam)/b', 'The first row says (a−λ)v₁+bv₂=0. Solve for v₂.']] }),
      self('basis', String.raw`Show on paper that two different eigenvalues have independent eigenvectors.`, String.raw`Suppose $v=sw$ with $Av=\lambda v$ and $Aw=\mu w$. Then $Av=sAw=s\mu w=\mu v$. So $(\lambda-\mu)v=0$. Because $\lambda\ne\mu$, $v=0$, which an eigenvector cannot be. Your argument needs to apply $A$ in two ways and compare.`),
      value('L', ($) => $.lam, String.raw`larger eigenvalue $\lambda$ as a number`, [[($) => ($.a + $.d) / 2 - sqrt(($.a - $.d) ** 2 / 4 + $.b * $.c), 'That is the smaller eigenvalue.'], [($) => $.a + $.d + sqrt(($.a - $.d) ** 2 + 4 * $.b * $.c), 'The quadratic formula divides by 2.'], [($) => $.a + $.d, 'That is the trace, the sum of both eigenvalues.']]),
    ],
    hints: [String.raw`$rI-A$ has $r-a$ and $r-d$ on the diagonal and $-b$, $-c$ off it.`, String.raw`Under the root, $(a+d)^2-4(ad-bc)=(a-d)^2+4bc$.`, String.raw`The first row of $(A-\lambda I)v=0$ is $(a-\lambda)v_1+bv_2=0$.`],
    steps: ($, f) => [
      String.raw`$\det(rI-A)=(r-a)(r-d)-bc=r^2-(a+d)r+ad-bc$. The middle term holds the trace and the last two are the determinant.`,
      String.raw`The quadratic formula gives $\dfrac{(a+d)\pm\sqrt{(a+d)^2-4(ad-bc)}}{2}$. Under the root, $(a+d)^2-4(ad-bc)=(a-d)^2+4bc$, which is positive. So both eigenvalues are real.`,
      String.raw`The larger one is $\lambda=\dfrac{a+d}{2}+\sqrt{\dfrac{(a-d)^2}{4}+bc}$.`,
      String.raw`The first row says $(a-\lambda)v_1+bv_2=0$, so the slope is $\dfrac{v_2}{v_1}=\dfrac{\lambda-a}{b}$. Here that is $${f(($.lam - $.a) / $.b)}$.`,
      String.raw`$\lambda=${f(($.a + $.d) / 2)}+\sqrt{${f(($.a - $.d) ** 2 / 4)}+${f($.b * $.c)}}=${f($.lam)}$.`,
    ],
    second: ($) => {
      // Repeated multiplication by A turns any vector toward the dominant eigenline.
      let [x, y] = [1, 1];
      let L = 0;
      for (let i = 0; i < 400; i++) {
        const [u, v] = [$.a * x + $.b * y, $.c * x + $.d * y];
        L = Math.hypot(u, v) / Math.hypot(x, y);
        const size = Math.hypot(u, v);
        [x, y] = [u / size, v / size];
      }
      return { poly: ($.r - $.a) * ($.r - $.d) - $.b * $.c, lam: L, L, slope: y / x };
    },
    sim: { scenario: 'saddle', setup(s, $) { Object.assign(s, { A: [$.a, $.b, $.c, $.d], x0: 1, y0: 0, t: 0.5 }); }, read: (c) => ({ L: c.lambda1 }) },
    cases: [worked({ a: 1, b: 2, c: 2, d: 1, r: 1 }, { L: 3 })],
  }),

  derive({
    id: 'u4.derive-modes',
    title: 'Derive how two coupled masses pass a motion between them',
    topics: ['normal-modes'],
    lab: 'normal-modes',
    level: 3,
    vars: { m: range(1, 2, 0.5), k: range(1, 4, 1), K: range(0.5, 2, 0.5), A: range(1, 3, 1), t: range(1, 3, 0.5) },
    derive: ($) => {
      const [w1, w2] = [sqrt($.k / $.m), sqrt(($.k + 2 * $.K) / $.m)];
      return { w1, w2, x: ($.A * (cos(w1 * $.t) - cos(w2 * $.t))) / 2 };
    },
    text: (T) => String.raw`Two masses $m$ are each tied to a wall by a spring $k$ and joined by a spring $K$: $mx_1''=-kx_1+K(x_2-x_1)$ and $mx_2''=-kx_2-K(x_2-x_1)$. Use the sum $x_1+x_2$ and the difference $x_1-x_2$ to derive the two mode frequencies $\omega_1<\omega_2$. The first mass is then released from rest at $x_1=A$ with $x_2=0$. Derive $x_2(t)$ in terms of $\omega_1$ and $\omega_2$. Evaluate $x_2$ for $m=${T.m}$, $k=${T.k}$, $K=${T.K}$, $A=${T.A}$ and $t=${T.t}$.`,
    parts: [
      sym('f1', 'sqrt(k/m)', ['k', 'K', 'm'], ($) => $.w1, { label: String.raw`slow mode $\omega_1$`, traps: [['sqrt((k+K)/m)', 'In this mode the masses move together, so the middle spring never stretches.'], ['k/m', 'That is ω₁². Take the square root.']] }),
      sym('f2', 'sqrt((k+2*K)/m)', ['k', 'K', 'm'], ($) => $.w2, { label: String.raw`fast mode $\omega_2$`, traps: [['sqrt((k+K)/m)', 'The middle spring stretches by the whole difference, and it pulls on both masses. That gives 2K.'], ['(k+2*K)/m', 'That is ω₂². Take the square root.'], ['sqrt(2*K/m)', 'The wall springs act in this mode too.']] }),
      sym('x', 'A*(cos(w1*t)-cos(w2*t))/2', ['A', 'w1', 'w2', 't'], ($) => $.x, { label: String.raw`$x_2(t)$`, traps: [['A*(cos(w1*t)+cos(w2*t))/2', 'That is x₁. At t=0 the second mass is at 0.'], ['A*(cos(w1*t)-cos(w2*t))', 'x₂ is half of the sum minus the difference.'], ['A*(cos(w2*t)-cos(w1*t))/2', 'Check the sign: x₂=((x₁+x₂)−(x₁−x₂))/2.']] }),
      value('xt', ($) => $.x, String.raw`$x_2$ at the given time`, [[($) => ($.A * (cos($.w1 * $.t) + cos($.w2 * $.t))) / 2, 'That is x₁.'], [($) => $.A * (cos($.w1 * $.t) - cos($.w2 * $.t)), 'x₂ is half of the sum minus the difference.']]),
    ],
    hints: [String.raw`Add the two equations. Then subtract them. Each result holds one unknown.`, String.raw`Both the sum and the difference start at $A$, at rest.`, String.raw`$x_2=\tfrac12\big((x_1+x_2)-(x_1-x_2)\big)$.`],
    valid: ($) => Math.abs(cos($.t * sqrt($.k / $.m)) - cos($.t * sqrt(($.k + 2 * $.K) / $.m))) > 0.05,
    steps: ($, f) => [
      String.raw`Let $s=x_1+x_2$. Adding the equations cancels the middle spring: $ms''=-ks$. So $\omega_1=\sqrt{\dfrac km}$. Here $\omega_1=${f($.w1)}$.`,
      String.raw`Let $d=x_1-x_2$. Subtracting counts the middle spring twice: $md''=-(k+2K)d$. So $\omega_2=\sqrt{\dfrac{k+2K}{m}}$. Here $\omega_2=${f($.w2)}$.`,
      String.raw`At $t=0$ both $s$ and $d$ equal $A$, at rest. So $s=A\cos\omega_1t$ and $d=A\cos\omega_2t$.`,
      String.raw`$x_2=\dfrac{s-d}{2}$, so $x_2=\dfrac{A(\cos\omega_1t-\cos\omega_2t)}{2}$. The second mass starts still, and the two modes drift out of step.`,
      String.raw`$x_2=\dfrac{${f($.A)}}{2}(${f(cos($.w1 * $.t))}-(${f(cos($.w2 * $.t))}))=${f($.x)}$.`,
    ],
    second: ($) => {
      const run = (x1, x2, t, n) => integrate((s, [a, b, u, v]) => [u, v, (-$.k * a + $.K * (b - a)) / $.m, (-$.k * b - $.K * (b - a)) / $.m], 0, [x1, x2, 0, 0], t, n).end;
      // Released in a mode shape, the first mass crosses zero after a quarter period.
      const speed = (x2) => PI / 2 / crossing((t) => run(1, x2, t, 256)[0], 0.2);
      const x = run($.A, 0, $.t, 2048)[1];
      return { f1: speed(1), f2: speed(-1), x, xt: x };
    },
    sim: { scenario: 'mixed', setup(s, $) { Object.assign(s, { m1: $.m, m2: $.m, k1: $.k, kc: $.K, k3: $.k, x10: $.A, x20: 0, v10: 0, v20: 0, t: $.t }); }, read: (c) => ({ xt: c.x2 }) },
    cases: [worked({ m: 1, k: 1, K: 1.5, A: 2, t: 1 }, { xt: 0.956449 })],
  }),

  derive({
    id: 'u4.derive-rotation',
    title: 'Derive the matrix exponential of a decaying rotation',
    topics: ['matrix-exponential'],
    lab: 'phase-portrait',
    level: 3,
    vars: { p: range(0.25, 1, 0.25), w: range(1, 3, 0.5), x0: range(1, 3, 1), y0: range(1, 3, 1), t: range(0.5, 1.5, 0.25) },
    derive: ($) => ({ x: exp(-$.p * $.t) * ($.x0 * cos($.w * $.t) - $.y0 * sin($.w * $.t)) }),
    valid: ($) => Math.abs($.x0 * cos($.w * $.t) - $.y0 * sin($.w * $.t)) > 0.1,
    text: (T) => String.raw`Let $A=\begin{pmatrix}-p&-\omega\\\omega&-p\end{pmatrix}$. Write $A=-pI+\omega J$ and use the series for the exponential. Derive the top-left and bottom-left entries of $e^{At}$. Then derive the first coordinate $x(t)$ of the state that starts at $(x_0,y_0)$. Then derive $\det e^{At}$. Evaluate $x$ for $p=${T.p}$, $\omega=${T.w}$, $x_0=${T.x0}$, $y_0=${T.y0}$ and $t=${T.t}$.`,
    parts: [
      self('series', String.raw`Show on paper that $J^2=-I$, and sum the series for $e^{\omega tJ}$.`, String.raw`$J=\begin{pmatrix}0&-1\\1&0\end{pmatrix}$ and $J^2=-I$. The powers repeat: $I,J,-I,-J$. The even terms sum to $I\cos\omega t$ and the odd terms to $J\sin\omega t$. So $e^{\omega tJ}=I\cos\omega t+J\sin\omega t$. Your work needs the repeating powers and both sums.`),
      sym('e11', 'e^(-p*t)*cos(w*t)', ['p', 'w', 't'], ($) => exp(-$.p * $.t) * cos($.w * $.t), { label: String.raw`top-left entry of $e^{At}$`, traps: [['cos(w*t)', 'The part −pI contributes the factor e^(−pt).'], ['e^(-p*t)', 'That exponentiates the entry −p. A matrix exponential is not taken entry by entry.']] }),
      sym('e21', 'e^(-p*t)*sin(w*t)', ['p', 'w', 't'], ($) => exp(-$.p * $.t) * sin($.w * $.t), { label: String.raw`bottom-left entry of $e^{At}$`, traps: [['-e^(-p*t)*sin(w*t)', 'That is the top-right entry. The bottom-left entry of J is +1.'], ['e^(w*t)', 'A matrix exponential is not taken entry by entry.']] }),
      sym('x', 'e^(-p*t)*(x0*cos(w*t)-y0*sin(w*t))', ['p', 'w', 't', 'x0', 'y0'], ($) => $.x, { label: String.raw`$x(t)$`, traps: [['e^(-p*t)*(x0*cos(w*t)+y0*sin(w*t))', 'The top-right entry is −e^(−pt) sin ωt.'], ['e^(-p*t)*(x0*sin(w*t)+y0*cos(w*t))', 'That is y(t). Use the first row.']] }),
      sym('det', 'e^(-2*p*t)', ['p', 't'], ($) => exp(-2 * $.p * $.t), { label: String.raw`$\det e^{At}$`, traps: [['e^(-p*t)', 'The factor e^(−pt) multiplies both rows, so it enters the determinant twice.'], ['1', 'That is the determinant of the rotation alone.']] }),
      value('xt', ($) => $.x, String.raw`$x$ at the given time`, [[($) => exp(-$.p * $.t) * ($.x0 * cos($.w * $.t) + $.y0 * sin($.w * $.t)), 'The top-right entry is −e^(−pt) sin ωt.'], [($) => $.x0 * cos($.w * $.t) - $.y0 * sin($.w * $.t), 'The factor e^(−pt) is missing.']]),
    ],
    hints: [String.raw`$I$ commutes with $J$, so $e^{At}=e^{-pt}e^{\omega tJ}$.`, String.raw`$J^2=-I$. Split the series into even and odd powers.`, String.raw`$x(t)$ is the first row of $e^{At}$ times $(x_0,y_0)$.`],
    steps: ($, f) => [
      String.raw`$I$ commutes with $J$, so $e^{At}=e^{-pt}e^{\omega tJ}$. Because $J^2=-I$, the series sums to $e^{\omega tJ}=I\cos\omega t+J\sin\omega t$.`,
      String.raw`So $e^{At}=e^{-pt}\begin{pmatrix}\cos\omega t&-\sin\omega t\\\sin\omega t&\cos\omega t\end{pmatrix}$. The top-left entry is $e^{-pt}\cos\omega t$ and the bottom-left entry is $e^{-pt}\sin\omega t$.`,
      String.raw`Multiply the first row by the start: $x=e^{-pt}(x_0\cos\omega t-y_0\sin\omega t)$.`,
      String.raw`The determinant is $e^{-2pt}(\cos^2\omega t+\sin^2\omega t)=e^{-2pt}$. This equals $e^{t\,\mathrm{tr}A}$: areas shrink at the rate $2p$.`,
      String.raw`$x=(${f(exp(-$.p * $.t))})(${f($.x0 * cos($.w * $.t))}-(${f($.y0 * sin($.w * $.t))}))=${f($.x)}$.`,
    ],
    second: ($) => {
      const run = (start) => flow((x, y) => [-$.p * x - $.w * y, $.w * x - $.p * y], start, $.t);
      const [c1, c2] = [run([1, 0]), run([0, 1])];
      const [x] = run([$.x0, $.y0]);
      return { e11: c1[0], e21: c1[1], det: c1[0] * c2[1] - c1[1] * c2[0], x, xt: x };
    },
    sim: { scenario: 'spiral', setup(s, $) { Object.assign(s, { A: [-$.p, -$.w, $.w, -$.p], x0: $.x0, y0: $.y0, t: $.t }); }, read: (c) => ({ xt: c.x }) },
    cases: [worked({ p: 0.5, w: 1, x0: 2, y0: 1, t: 1 }, { xt: 0.145038 })],
  }),

  derive({
    id: 'u4.derive-prey',
    title: 'Derive the period of a small predator–prey cycle',
    topics: ['nonlinear'],
    level: 3,
    vars: { a: range(0.5, 1.5, 0.25), b: range(0.1, 0.3, 0.1), c: range(0.5, 1.5, 0.25), d: range(0.1, 0.4, 0.1) },
    derive: ($) => ({ T: (2 * PI) / sqrt($.a * $.c) }),
    valid: ($) => $.a !== $.c && $.b !== $.d,
    text: (T) => String.raw`Prey $x$ and predators $y$ obey $x'=ax-bxy$ and $y'=-cy+dxy$ with positive constants. Derive the equilibrium $(x_e,y_e)$ with both present. Then derive the top-right entry of the Jacobian there. Then derive the period of small cycles about it. Evaluate the period for $a=${T.a}$, $b=${T.b}$, $c=${T.c}$ and $d=${T.d}$.`,
    parts: [
      sym('xe', 'c/d', ['a', 'b', 'c', 'd'], ($) => $.c / $.d, { label: String.raw`$x_e$`, traps: [['a/b', 'That is y_e. The prey level comes from y′=0.'], ['d/c', 'Solve −c+dx=0 for x.']] }),
      sym('ye', 'a/b', ['a', 'b', 'c', 'd'], ($) => $.a / $.b, { label: String.raw`$y_e$`, traps: [['c/d', 'That is x_e. The predator level comes from x′=0.'], ['b/a', 'Solve a−by=0 for y.']] }),
      sym('J', '-b*c/d', ['a', 'b', 'c', 'd'], ($) => (-$.b * $.c) / $.d, { label: 'top-right entry of the Jacobian', traps: [['-b', 'Differentiate −bxy in y, then put in x=c/d.'], ['a*d/b', 'That is the bottom-left entry.'], ['b*c/d', 'More predators mean fewer prey. The sign is negative.']] }),
      sym('T', '2*pi/sqrt(a*c)', ['a', 'b', 'c', 'd'], ($) => $.T, { label: 'period of small cycles', traps: [['sqrt(a*c)', 'That is the angular frequency. The period is 2π divided by it.'], ['2*pi/(a*c)', 'The eigenvalues are ±i√(ac).']] }),
      self('first', String.raw`Show on paper that $V=dx-c\ln x+by-a\ln y$ does not change along a solution.`, String.raw`$V'=\left(d-\dfrac cx\right)x'+\left(b-\dfrac ay\right)y'$. Put in $x'=x(a-by)$ and $y'=y(dx-c)$: $V'=(dx-c)(a-by)+(by-a)(dx-c)=0$. So each orbit stays on a level curve of $V$, and the cycles are closed even though the linear test cannot decide. Your work needs the chain rule and the cancelling signs.`),
      value('Tv', ($) => $.T, 'period as a number', [[($) => sqrt($.a * $.c), 'That is the angular frequency.'], [($) => (2 * PI) / ($.a * $.c), 'The eigenvalues are ±i√(ac).'], [($) => (2 * PI) / sqrt($.b * $.d), 'b and d cancel. The period uses the two rates a and c.']]),
    ],
    hints: [String.raw`Factor each rate: $x(a-by)$ and $y(dx-c)$. With both present, each bracket is zero.`, String.raw`At the equilibrium the diagonal entries of the Jacobian vanish.`, String.raw`The eigenvalues satisfy $\lambda^2=$ (top right)·(bottom left).`],
    steps: ($, f) => [
      String.raw`Factor: $x'=x(a-by)$ and $y'=y(dx-c)$. With $x,y>0$ each bracket is zero, so $x_e=\dfrac cd$ and $y_e=\dfrac ab$.`,
      String.raw`The Jacobian is $\begin{pmatrix}a-by&-bx\\dy&dx-c\end{pmatrix}$. At the equilibrium the diagonal is zero.`,
      String.raw`The top-right entry is $-bx_e=-\dfrac{bc}{d}$ and the bottom-left is $dy_e=\dfrac{ad}{b}$.`,
      String.raw`So $\lambda^2=-\dfrac{bc}{d}\cdot\dfrac{ad}{b}=-ac$ and $\lambda=\pm i\sqrt{ac}$. The period of small cycles is $\dfrac{2\pi}{\sqrt{ac}}$. It does not depend on $b$ or $d$.`,
      String.raw`$T=\dfrac{2\pi}{\sqrt{(${f($.a)})(${f($.c)})}}=${f($.T)}$.`,
    ],
    second: ($) => {
      const field = (x, y) => [$.a * x - $.b * x * y, -$.c * y + $.d * x * y];
      const partial = (i, x, y, dx, dy) => (field(x + dx, y + dy)[i] - field(x - dx, y - dy)[i]) / (2 * (dx + dy));
      // Newton’s method on both rates, with a differenced Jacobian.
      let [x, y] = [1.2 * $.c / $.d, 0.8 * $.a / $.b];
      for (let i = 0; i < 40; i++) {
        const [f1, f2] = field(x, y);
        const h = 1e-5;
        const J = [partial(0, x, y, h, 0), partial(0, x, y, 0, h), partial(1, x, y, h, 0), partial(1, x, y, 0, h)];
        const det = J[0] * J[3] - J[1] * J[2];
        [x, y] = [x - (J[3] * f1 - J[1] * f2) / det, y - (J[0] * f2 - J[2] * f1) / det];
      }
      // The predators return to y_e after half a small cycle. The two halves differ slightly, so time
      // one from the right of the equilibrium and one from the left.
      const half = (side) => crossing((t) => flow(field, [side * x, y], t, 256)[1] - y, 0.5);
      const T = half(1.001) + half(0.999);
      return { xe: x, ye: y, J: partial(0, x, y, 0, 1e-4), T, Tv: T };
    },
    cases: [worked({ a: 1, b: 0.1, c: 0.75, d: 0.2 }, { Tv: 7.255197 })],
  }),

  derive({
    id: 'u4.derive-cycle',
    title: 'Derive the radius of a limit cycle and how fast orbits reach it',
    topics: ['limit-cycles'],
    vars: { mu: range(0.5, 2, 0.5), a: range(0.25, 1, 0.25), w: range(1, 3, 1), r: range(0.5, 2, 0.5) },
    valid: ($) => Math.abs($.mu - $.a) > 0.1,
    derive: ($) => ({ R: sqrt($.mu / $.a) }),
    text: (T) => String.raw`Take $x'=\mu x-\omega y-ax(x^2+y^2)$ and $y'=\omega x+\mu y-ay(x^2+y^2)$ with $\mu,a>0$. Derive $r'$ as a function of the radius $r$. Then derive the radius $R$ of the limit cycle. Near the cycle the gap $r-R$ obeys $(r-R)'\approx\sigma\,(r-R)$. Derive $\sigma$. Evaluate $R$ for $\mu=${T.mu}$, $a=${T.a}$ and $\omega=${T.w}$.`,
    parts: [
      sym('dr', 'mu*r-a*r^3', ['mu', 'a', 'r'], ($) => $.mu * $.r - $.a * $.r ** 3, { label: String.raw`$r'$`, traps: [['mu*r^2-a*r^4', 'That is xx′+yy′=rr′. Divide by r.'], ['mu*r-a*r^2', 'The bracket x²+y² is r², and xx+yy gives another r².']] }),
      sym('R', 'sqrt(mu/a)', ['mu', 'a'], ($) => $.R, { label: String.raw`radius $R$`, traps: [['mu/a', 'That is R². Take the square root.'], ['sqrt(a/mu)', 'Set μ−ar²=0 and solve for r.']] }),
      sym('sig', '-2*mu', ['mu'], ($) => -2 * $.mu, { label: String.raw`rate $\sigma$`, traps: [['mu', 'That is the growth rate near the origin.'], ['-3*mu', 'Differentiate both terms: μ−3aR², with aR²=μ.'], ['2*mu', 'The gap shrinks, so the rate is negative.']] }),
      value('Rv', ($) => $.R, String.raw`radius $R$ as a number`, [[($) => $.mu / $.a, 'That is R². Take the square root.'], [($) => sqrt($.a / $.mu), 'Set μ−ar²=0 and solve for r.']]),
    ],
    hints: [String.raw`Differentiate $r^2=x^2+y^2$: $rr'=xx'+yy'$. The $\omega$ terms cancel.`, String.raw`The cycle is a positive radius with $r'=0$.`, String.raw`$\sigma$ is the derivative of $f(r)=\mu r-ar^3$ at $r=R$.`],
    steps: ($, f) => [
      String.raw`$rr'=xx'+yy'=\mu(x^2+y^2)-a(x^2+y^2)^2=\mu r^2-ar^4$. The $\omega$ terms cancel, because rotation does not change the radius.`,
      String.raw`Divide by $r$: $r'=\mu r-ar^3$. In factored form $\mu r-ar^3=r(\mu-ar^2)$.`,
      String.raw`A positive radius with $r'=0$ has $aR^2=\mu$, so $R=\sqrt{\dfrac{\mu}{a}}$. Inside it $r'>0$ and outside it $r'<0$, so the cycle attracts from both sides.`,
      String.raw`The slope of $f(r)=\mu r-ar^3$ is $\mu-3ar^2$. At $R$, where $aR^2=\mu$, it is $\sigma=\mu-3\mu=-2\mu$. A small gap shrinks like $e^{-2\mu t}$.`,
      String.raw`$R=\sqrt{${f($.mu)}/${f($.a)}}=${f($.R)}$.`,
    ],
    second: ($) => {
      const field = (x, y) => [$.mu * x - $.w * y - $.a * x * (x * x + y * y), $.w * x + $.mu * y - $.a * y * (x * x + y * y)];
      const radius = (r, t) => Math.hypot(...flow(field, [r, 0], t, 4096));
      const R = radius(0.4, 14 / $.mu);
      const h = 1e-4;
      const gap = 1e-3;
      return {
        dr: (radius($.r, h) - radius($.r, -h)) / (2 * h),
        R,
        Rv: R,
        // The mean of the two sides removes the curvature of f.
        sig: (Math.log((radius(R + gap, 1) - R) / gap) + Math.log((R - radius(R - gap, 1)) / gap)) / 2,
      };
    },
    cases: [worked({ mu: 2, a: 0.5, w: 1, r: 1 }, { Rv: 2 })],
  }),

  derive({
    id: 'u4.derive-rod',
    title: 'Derive the period of a swinging rod',
    topics: ['pendulum'],
    vars: { L: range(0.6, 1.8, 0.2) },
    derive: ($) => ({ g: G, T: 2 * PI * sqrt((2 * $.L) / (3 * G)) }),
    text: (T) => String.raw`A uniform rod of mass $m$ and length $L$ swings about one end. Its moment of inertia there is $\tfrac13mL^2$, and gravity acts at its middle. Write the equation for the angle $\theta$ and linearize it for small swings. Derive $\omega^2$, then the period $T$, then the length $\ell$ of a point-mass pendulum with the same period. Evaluate $T$ in seconds for $L=${T.L}$ m, with $g=9.81$ m/s².`,
    parts: [
      sym('wsq', '3*g/(2*L)', ['g', 'L'], ($) => (3 * G) / (2 * $.L), { label: String.raw`$\omega^2$ for small swings`, traps: [['g/L', 'That is a point mass at the end. The rod has a smaller moment of inertia, and its weight acts at L/2.'], ['3*g/L', 'The weight acts at the middle, a distance L/2 from the pivot.'], ['g/(2*L)', 'Divide by the moment of inertia mL²/3.']] }),
      sym('T', '2*pi*sqrt(2*L/(3*g))', ['g', 'L'], ($) => $.T, { label: String.raw`period $T$`, traps: [['2*pi*sqrt(L/g)', 'That is a point mass at the end.'], ['2*pi*sqrt(3*g/(2*L))', 'That is 2πω. The period is 2π/ω.'], ['sqrt(2*L/(3*g))', 'That is 1/ω. A full swing takes 2π of these.']] }),
      sym('len', '2*L/3', ['L'], ($) => (2 * $.L) / 3, { label: String.raw`equivalent length $\ell$`, traps: [['L/2', 'That is the distance to the centre of mass. Match the periods instead.'], ['3*L/2', 'The rod swings faster than a point mass at its end, so ℓ is shorter than L.']] }),
      value('Tv', ($) => $.T, String.raw`period $T$ (s)`, [[($) => 2 * PI * sqrt($.L / G), 'That is a point mass at the end of a string of length L.'], [($) => 2 * PI * sqrt($.L / (2 * G)), 'That puts all the mass at the middle. Use the moment of inertia mL²/3.'], [($) => sqrt((2 * $.L) / (3 * G)), 'That is 1/ω. Multiply by 2π.']]),
    ],
    hints: [String.raw`Torque equals moment of inertia times angular acceleration: $\tfrac13mL^2\,\theta''=-mg\tfrac L2\sin\theta$.`, String.raw`For small swings replace $\sin\theta$ by $\theta$. The equation becomes $\theta''+\omega^2\theta=0$.`, String.raw`A point-mass pendulum has $\omega^2=g/\ell$.`],
    steps: ($, f) => [
      String.raw`The weight acts at $L/2$, so $\tfrac13mL^2\,\theta''=-mg\dfrac L2\sin\theta$. The mass cancels: $\theta''=-\dfrac{3g}{2L}\sin\theta$.`,
      String.raw`For small swings $\sin\theta\approx\theta$, so $\omega^2=\dfrac{3g}{2L}$.`,
      String.raw`The period is $T=\dfrac{2\pi}{\omega}=2\pi\sqrt{\dfrac{2L}{3g}}$.`,
      String.raw`A point mass has $\omega^2=g/\ell$. Match them: $\ell=\dfrac{2L}{3}$. Here $\ell=${f((2 * $.L) / 3)}$ m.`,
      String.raw`$T=2\pi\sqrt{\dfrac{2(${f($.L)})}{3(9.81)}}=${f($.T)}$ s.`,
    ],
    second: ($) => {
      // Released from a small angle, the rod is vertical after a quarter period.
      const swing = (accel) => 4 * crossing((t) => solve2((s, th) => accel * sin(th), 0.01, 0, t, 0, 128)[0], 0.2);
      const T = swing((-G / 2) / ($.L / 3));
      const wsq = ((2 * PI) / T) ** 2;
      // The period squared grows in proportion to the length, so time a 1 m pendulum and scale.
      return { wsq, T, Tv: T, len: (T / swing(-G)) ** 2 };
    },
    cases: [worked({ L: 1.2 }, { Tv: 1.794281 })],
  }),
];

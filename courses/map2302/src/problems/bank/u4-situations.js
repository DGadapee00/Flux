/** Unit 4 practice in real situations: rinse tanks, a two-storey frame, a balancing robot, predators and
 * prey, and a clock. second() finds each number by another route: a direct simulation or a recursion. */
import { expm2, flow2, portrait2, twoMassModes } from '@flux/subjects/math/linear-system2.js';
import { steadyKick } from '@flux/subjects/math/clockwork.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { G_STANDARD } from '@flux/subjects/convert.js';
import { problem, range, choice, kase, lin, mat, num, par } from '../kit.js';
import { citation } from '../../data/textbook.js';

const { LN2, PI, abs, cos, exp, hypot, log, sin, sqrt } = Math;
const nc = (spec) => problem({ exam: 'u4', kind: 'numeric', ...spec, src: citation(spec.topics[0]) });
const cc = (spec) => problem({ exam: 'u4', kind: 'conceptual', ...spec, src: citation(spec.topics[0]) });
const part = (id, get, label, traps) => num(id, get, '', { label, tol: 0.004, abs: 1e-9, traps });
const pick = (id, label, opts, correct) => ({ id, kind: 'choice', label, multi: false, options: opts.map(([value, name, why]) => ({ value, label: name, why })), correct });
const check = (v, want) => kase('Flux check value: the closed form, checked by a second method', v, want, { note: 'Not from a source. The value is the derived formula, confirmed by an independent calculation.' });
const L = (n) => `Lebl, Notes on Diffy Qs, Example ${n}`;
const steps2 = (A, z, t) => integrate((_, [x, y]) => [A[0] * x + A[1] * y, A[2] * x + A[3] * y], 0, z, t, 2048).end;

/* 4.1: two rinse tanks, at 5 L/min. */
const tanks = ($) => [-5 / $.V1, 0, 5 / $.V1, -5 / $.V2];

/* 4.2: a frame in tonnes, MN/m and millimetres. */
const frame = ($, x1 = 1, x2 = 0, v1 = 0, v2 = 0, t = 0) => twoMassModes($.m1 * 1e3, $.m2 * 1e3, $.k1 * 1e6, $.k2 * 1e6, 0, x1, x2, v1, v2, t);
/** Both frequencies squared, from the characteristic equation. */
const squares = ($) => { const a = (1000 * ($.k1 + $.k2)) / $.m1, d = (1000 * $.k2) / $.m2, det = (1e6 * $.k1 * $.k2) / ($.m1 * $.m2), r = sqrt((a + d) ** 2 - 4 * det); return { sum: a + d, det, r, low: (a + d - r) / 2, high: (a + d + r) / 2 }; };
const shape = ($, w2) => ($.k1 + $.k2 - ($.m1 * w2) / 1000) / $.k2;
const frameVars = { m1: range(20, 40, 10), m2: range(10, 20, 10), k1: range(3, 6, 1), k2: range(2, 4, 1) };
const frameText = (T) => `A two-storey frame has a floor of ${T.m1} t and a roof of ${T.m2} t. Its ground storey has a sideways stiffness of ${T.k1} MN/m and its upper storey ${T.k2} MN/m.`;

/* 4.3 and 4.4: the robot. With its motor on, its eigenvalues are −a ± bi. */
const held = ($) => [0, 1, -($.a ** 2 + $.b ** 2), -2 * $.a];

/* 4.5: a clock that is pushed once a beat. */
const kept = ($) => exp(-$.beta * $.beat);

export default [
  nc({
    id: 'u4.tank-system', title: 'Two tanks, one matrix', topics: ['systems'], lab: 'phase-portrait', level: 2,
    vars: { V1: range(100, 200, 50), V2: range(40, 80, 20), a0: range(10, 20, 5), b0: range(1, 4, 1), t: range(10, 30, 10) },
    text: (T) => `Water runs at 5 L/min into tank 1, on into tank 2, and out. The tanks hold ${T.V1} L and ${T.V2} L and are well stirred. The water that comes in is clean. Tank 1 has ${T.a0} kg of salt and tank 2 has ${T.b0} kg. How fast is the salt in tank 2 changing now, in kg/min? How much is in tank 2 after ${T.t} minutes?`,
    parts: [
      part('rate', ($) => (5 * $.a0) / $.V1 - (5 * $.b0) / $.V2, 'rate of change in tank 2 (kg/min)', [
        [($) => (-5 * $.b0) / $.V2, 'That is only what leaves tank 2. Tank 1 is feeding it.'],
        [($) => (5 * $.a0) / $.V1, 'That is only what comes in. Take away what leaves.'],
        [($) => (5 * $.a0) / $.V2 - (5 * $.b0) / $.V2, 'The water from tank 1 carries tank 1’s concentration. Divide its salt by its own volume.'],
      ]),
      part('b', ($) => flow2(tanks($), [$.a0, $.b0], $.t)[1], 'salt in tank 2 (kg)', [
        [($) => $.b0 * exp((-5 * $.t) / $.V2), 'That leaves out the salt that arrives from tank 1.'],
        [($) => flow2(tanks($), [$.a0, 0], $.t)[1], 'That starts tank 2 clean. It has salt in it at t=0.'],
      ]),
    ],
    valid: ($) => abs((5 * $.a0) / $.V1 - (5 * $.b0) / $.V2) > 0.02,
    hints: ['Salt leaves a tank at 5 L/min times its own kilograms per litre.', 'The matrix has a zero in its upper right corner, so its eigenvalues are on the diagonal.', 'Split the start into the two eigenvectors. One of them is (0, 1).'],
    steps: ($, f) => {
      const p = 5 / $.V1, q = 5 / $.V2, r = p / (q - p);
      return [
        String.raw`Each minute tank 1 passes on $5/${f($.V1)}=${f(p)}$ of its salt, and tank 2 loses $5/${f($.V2)}=${f(q)}$ of its own.`,
        String.raw`So $\begin{pmatrix}a\\b\end{pmatrix}'=${mat([-p, 0, p, -q])}\begin{pmatrix}a\\b\end{pmatrix}$. Row 2 now gives $b'=${f(p)}(${f($.a0)})-${f(q)}(${f($.b0)})=${f(p * $.a0 - q * $.b0)}$ kg/min.`,
        String.raw`The eigenvalues are $-${f(p)}$ with the vector $(1,${f(r)})$, and $-${f(q)}$ with $(0,1)$.`,
        String.raw`The start is $${f($.a0)}(1,${f(r)})$ plus $${f($.b0 - r * $.a0)}(0,1)$. So $b=${f(r * $.a0)}e^{-${f(p)}t}${$.b0 - r * $.a0 < 0 ? '-' : '+'}${f(abs($.b0 - r * $.a0))}e^{-${f(q)}t}$.`,
        String.raw`Now $b'=${f(p * $.a0 - q * $.b0)}$ kg/min. After ${f($.t)} minutes $b=${f(flow2(tanks($), [$.a0, $.b0], $.t)[1])}$ kg.`,
      ];
    },
    second: ($) => { const h = 1e-3, b = (t) => steps2(tanks($), [$.a0, $.b0], t)[1]; return { rate: (b(h) - b(0)) / h + ((b(h) - 2 * b(h / 2) + b(0)) / (h / 2) ** 2) * (-h / 2), b: b($.t) }; },
    sim: { scenario: 'tanks', setup(s, $) { Object.assign(s, { A: tanks($), x0: $.a0, y0: $.b0, t: $.t }); }, read: (c) => ({ b: c.y }) },
    cases: [check({ V1: 100, V2: 50, a0: 20, b0: 0, t: 20 * LN2 }, { rate: 1, b: 5 })],
  }),

  nc({
    id: 'u4.mode-frequencies', title: 'The natural frequencies of a frame', topics: ['normal-modes'], lab: 'normal-modes', level: 2,
    vars: { ...frameVars, which: choice(['slow', 'lower natural frequency'], ['fast', 'higher natural frequency']) },
    text: (T) => `${frameText(T)} Find its ${T.which} in rad/s.`,
    parts: [num('value', ($) => frame($)[$.which === 'slow' ? 'w1' : 'w2'], '', { label: (T) => `${T.which} (rad/s)`, tol: 0.003, abs: 1e-9, traps: [
      [($) => frame($)[$.which === 'slow' ? 'w1' : 'w2'] ** 2, 'That is ω². The determinant gives the square of the frequency.'],
      [($) => frame($)[$.which === 'slow' ? 'w2' : 'w1'], 'That is the other mode. Check which root is lower.'],
      [($) => sqrt((1000 * ($.which === 'slow' ? $.k1 : $.k2)) / ($.which === 'slow' ? $.m1 : $.m2)), 'That treats one storey as if the other were not there. The floors are coupled.'],
    ] })],
    hints: ['Use det(K−ω²M)=0.', 'The floor is held by both storeys, so its entry in K is k₁+k₂.', 'One MN/m over one tonne is 1000 s⁻².'],
    steps: ($, f) => {
      const q = squares($), l = $.which === 'slow' ? q.low : q.high;
      return [
        String.raw`In MN/m and tonnes, $K=${mat([$.k1 + $.k2, -$.k2, -$.k2, $.k2])}$ and $M=${mat([$.m1, 0, 0, $.m2])}$. A mode needs $\det(K-\omega^2M)=0$.`,
        String.raw`Divide by the masses, using that one MN/m over one tonne is 1000 s⁻². With $\lambda=\omega^2$ this gives $\lambda^2-${f(q.sum)}\lambda+${f(q.det)}=0$.`,
        String.raw`The roots are $\lambda=\tfrac12(${f(q.sum)}\pm${f(q.r)})$. The ${$.which === 'slow' ? 'lower' : 'higher'} one is ${f(l)}.`,
        String.raw`Take the square root: $\omega=\sqrt{${f(l)}}=${f(sqrt(l))}$ rad/s.`,
      ];
    },
    second: ($) => { const q = squares($); return { value: sqrt($.which === 'slow' ? q.low : q.high) }; },
    sim: { scenario: 'roof', setup(s, $) { Object.assign(s, { m1: $.m1 * 1e3, m2: $.m2 * 1e3, k1: $.k1 * 1e6, kc: $.k2 * 1e6 }); }, read: (c, s, $) => ({ value: c[$.which === 'slow' ? 'w1' : 'w2'] }) },
    cases: [kase(L('3.6.1'), { m1: 2, m2: 1, k1: 4, k2: 2, which: 'fast' }, { value: 2 * sqrt(1000) }, { note: 'The printed masses and springs, read in tonnes and MN/m. That multiplies the printed frequency by √1000.' })],
  }),

  cc({
    id: 'u4.frame-stiffness', title: 'What a soft storey does', topics: ['normal-modes'], level: 2,
    vars: { change: choice(['ground', 'Walls are taken out of the ground storey, and its stiffness falls to a quarter. The upper storey stays as it was.'], ['both', 'Lighter columns are used all the way up, and the stiffness of both storeys falls to a quarter.']) },
    text: (T) => `A frame has a 20 t floor and a 10 t roof, with storeys of 4 and 2 MN/m. In its slow mode the roof moves twice as far as the floor. ${T.change} What happens to the slow mode?`,
    parts: [pick('mode', 'slow mode', [
      ['shape', 'It gets slower, and nearly all the bending moves to the ground storey', 'The weak storey gives way first. The part above it rides along almost as one block.'],
      ['slower', 'Its frequency halves, and its shape stays the same', 'Every stiffness fell by the same factor. That factor comes out of K, so only ω² changes.'],
      ['stays', 'It keeps its frequency, since the masses are the same', 'Both the masses and the stiffnesses set a frequency.'],
    ], ($) => ($.change === 'ground' ? 'shape' : 'slower'))],
    hints: ['Look at Kv=ω²Mv. What does a common factor in K change?', 'If only one entry of K changes, the shape v has to change too.'],
    steps: ($) => [$.change === 'ground'
      ? 'Only one storey got weaker, so K has changed its pattern and the mode shape changes with it. The frequency falls from 10 to 5.6 rad/s. The shape goes from (1, 2) to (1, 1.19), so the ground storey takes 84% of the bending.'
      : 'Every entry of K is a quarter of what it was. The same shapes still solve Kv=ω²Mv, with ω² a quarter as large. So ω halves, and the roof still moves twice as far as the floor.'],
    second: ($) => {
      const old = { m1: 20, m2: 10, k1: 4, k2: 2 };
      const now = { ...old, k1: 1, k2: $.change === 'both' ? 0.5 : 2 };
      const [a, b] = [old, now].map((q) => { const { low } = squares(q); return { w: sqrt(low), r: shape(q, low) }; });
      return { mode: abs(b.r - a.r) > 0.1 ? 'shape' : b.w < 0.9 * a.w ? 'slower' : 'stays' };
    },
    cases: [check({ change: 'both' }, { mode: 'slower' })],
  }),

  nc({
    id: 'u4.coupled-state', title: 'A frame after a gust', topics: ['normal-modes'], lab: 'normal-modes', level: 3,
    vars: { ...frameVars, x1: range(5, 15, 5), x2: range(10, 30, 10), v1: range(50, 150, 50), v2: range(100, 300, 100), t: range(0.1, 0.3, 0.1), unknown: choice(['x1', 'floor'], ['x2', 'roof']) },
    text: (T) => `${frameText(T)} When a gust ends, the floor is ${T.x1} mm to the right and the roof ${T.x2} mm. They are moving to the right at ${T.v1} mm/s and ${T.v2} mm/s. Where is the ${T.unknown} ${T.t} s later, in mm? Take right as positive.`,
    parts: [num('value', ($) => frame($, $.x1, $.x2, $.v1, $.v2, $.t)[$.unknown], '', { label: (T) => `position of the ${T.unknown} (mm)`, tol: 0.005, abs: 1e-9, traps: [
      [($) => frame($, $.x1, $.x2, 0, 0, $.t)[$.unknown], 'That lets go from rest. The floors are already moving, so the sine terms count.'],
      [($) => frame($, 0, 0, $.v1, $.v2, $.t)[$.unknown], 'That starts both floors in the middle. The cosine terms carry the starting positions.'],
      [($) => frame($, $.x1, $.x2, $.v1, $.v2, $.t)[$.unknown === 'x1' ? 'x2' : 'x1'], 'That is the other floor.'],
    ] })],
    valid: ($) => abs(frame($, $.x1, $.x2, $.v1, $.v2, $.t)[$.unknown]) > 0.3,
    hints: ['Find both frequencies and both shapes first.', 'Split the positions into the two shapes, then split the velocities the same way.', 'Each mode is A cos ωt + B sin ωt, with B the velocity weight over ω.'],
    steps: ($, f) => {
      const q = squares($), w = [sqrt(q.low), sqrt(q.high)], r = [q.low, q.high].map((u) => shape($, u));
      const split = (x, y) => { const b = (y - r[0] * x) / (r[1] - r[0]); return [x - b, b]; };
      const A = split($.x1, $.x2), B = split($.v1, $.v2).map((u, i) => u / w[i]);
      const one = [0, 1].map((i) => (A[i] * cos(w[i] * $.t) + B[i] * sin(w[i] * $.t)) * ($.unknown === 'x1' ? 1 : r[i]));
      return [
        String.raw`$\det(K-\omega^2M)=0$ gives $\omega_1=${f(w[0])}$ and $\omega_2=${f(w[1])}$ rad/s.`,
        String.raw`The first row of $(K-\omega^2M)v=0$ gives the shapes $(1,${f(r[0])})$ and $(1,${f(r[1])})$.`,
        String.raw`Each mode moves as $A\cos\omega t+B\sin\omega t$. The positions give $A_1=${f(A[0])}$ and $A_2=${f(A[1])}$. The velocities give $B_1=${f(B[0])}$ and $B_2=${f(B[1])}$.`,
        String.raw`At ${f($.t)} s the two modes put the ${$.unknown === 'x1' ? 'floor' : 'roof'} at $${f(one[0])}+${par(f(one[1]))}=${f(one[0] + one[1])}$ mm.`,
      ];
    },
    second: ($) => ({ value: integrate((_, [x, y, u, v]) => [u, v, (1000 * (-($.k1 + $.k2) * x + $.k2 * y)) / $.m1, (1000 * $.k2 * (x - y)) / $.m2], 0, [$.x1, $.x2, $.v1, $.v2], $.t, 2048).end[$.unknown === 'x1' ? 0 : 1] }),
    sim: { scenario: 'roof', setup(s, $) { Object.assign(s, { m1: $.m1 * 1e3, m2: $.m2 * 1e3, k1: $.k1 * 1e6, kc: $.k2 * 1e6, x10: $.x1 / 1e3, x20: $.x2 / 1e3, v10: $.v1 / 1e3, v20: $.v2 / 1e3, t: $.t }); }, read: (c, s, $) => ({ value: 1000 * c[$.unknown] }) },
    cases: [kase(L('3.6.1'), { m1: 2, m2: 1, k1: 4, k2: 2, x1: 1, x2: -1, v1: 0, v2: 6 * sqrt(1000), t: 1 / sqrt(1000), unknown: 'x1' }, { value: 2 * sin(1) + cos(2) - sin(2) }, { note: 'The printed problem, read in tonnes and MN/m, so its clock runs √1000 times faster.' })],
  }),

  cc({
    id: 'u4.mode-mixture', title: 'How to pull out one mode', topics: ['normal-modes'],
    vars: { release: choice(['one', 'Only the roof is pulled aside. The floor is held in the middle.'], ['same', 'The roof is pulled aside twice as far as the floor, the same way.']) },
    text: (T) => `A two-storey frame has the mode shapes (1, 2) and (1, −1), with the floor first and the roof second. ${T.release} Then both are let go from rest. Which modes are in the motion?`,
    parts: [pick('modes', 'modes', [
      ['both', 'Both modes', 'The start (0, 1) is a third of (1, 2) less a third of (1, −1).'],
      ['slow', 'Only the mode (1, 2)', 'The start is already a multiple of that shape, so nothing of the other mode is needed.'],
      ['fast', 'Only the mode (1, −1)', 'In that mode the floors start on opposite sides, the same distance out.'],
    ], ($) => ($.release === 'one' ? 'both' : 'slow'))],
    hints: ['Write the starting shape as a(1, 2)+b(1, −1).', 'A mode is missing only if its weight is zero.'],
    steps: ($) => [$.release === 'one'
      ? 'The floor starts in the middle, so a+b=0. The roof starts to one side, so 2a−b is not zero. Neither weight can be zero. The floor will not stay in the middle.'
      : 'The start is a multiple of (1, 2), so b=0. The floors keep the ratio 1 to 2 for the whole motion.'],
    second: ($) => { const [x, y] = $.release === 'one' ? [0, 1] : [1, 2]; const a = (x + y) / 3, b = (2 * x - y) / 3; return { modes: abs(a * b) > 1e-12 ? 'both' : abs(b) < 1e-12 ? 'slow' : 'fast' }; },
    cases: [kase('Lebl §3.6, printed normal-mode superposition formula', { release: 'one' }, { modes: 'both' }, { note: 'The printed superposition, applied to this start.' })],
  }),

  nc({
    id: 'u4.exponential-entry', title: 'One entry of the exponential, and what it means', topics: ['matrix-exponential'], lab: 'phase-portrait', level: 2,
    vars: { a: range(1, 3, 1), b: range(2, 4, 1), t: range(0.1, 0.5, 0.1), entry: choice(['diagonal', 'upper-left'], ['upper', 'upper-right']) },
    derive: ($) => ({ A: held($) }),
    text: (T, $) => String.raw`A balancing robot has its motor on. Its lean and lean rate obey $\mathbf z'=A\mathbf z$ with $A=${mat($.A)}$. Find the ${T.entry} entry of $e^{At}$ at $t=${T.t}$. ${$.entry === 'diagonal' ? 'It is the lean at that time for each unit of lean at the start.' : 'It is the lean at that time for each unit of lean rate that a shove gives it.'}`,
    parts: [num('value', ($) => expm2($.A, $.t)[$.entry === 'diagonal' ? 0 : 1], '', { label: (T) => `${T.entry} entry`, tol: 0.004, abs: 1e-9, traps: [
      [($) => exp(-$.a * $.t) * ($.entry === 'diagonal' ? cos($.b * $.t) : sin($.b * $.t)), 'At t=0 the derivative of e^(At) has to be A. This one is not.'],
      [($) => exp($.a * $.t) * ($.entry === 'diagonal' ? cos($.b * $.t) + ($.a / $.b) * sin($.b * $.t) : sin($.b * $.t) / $.b), 'The real part of the eigenvalues is negative, so the factor in front shrinks.'],
    ] })],
    hints: ['Half the trace is the real part of the eigenvalues.', 'Subtract it: B=A−τI has B²=−b²I.', 'e^(At)=e^(τt)[I cos bt + (B/b) sin bt]. At t=0 it is I.'],
    steps: ($, f) => {
      const u = $.b * $.t, E = exp(-$.a * $.t), d = $.entry === 'diagonal';
      return [
        String.raw`The trace is $${f(-2 * $.a)}$ and the determinant ${f($.a ** 2 + $.b ** 2)}, so the eigenvalues are $-${f($.a)}\pm ${lin([$.b, 'i'])}$.`,
        String.raw`Put $B=${lin([1, 'A'], [$.a, 'I'])}=${mat([$.a, 1, -($.a ** 2 + $.b ** 2), -$.a])}$. Its square is $-${f($.b ** 2)}I$.`,
        String.raw`So $e^{At}=e^{${lin([-$.a, 't'])}}\left[I\cos ${lin([$.b, 't'])}+\tfrac1{${f($.b)}}B\sin ${lin([$.b, 't'])}\right]$. It is $I$ at $t=0$, and its derivative there is $A$.`,
        d ? String.raw`Upper left at ${f($.t)}: $${f(E)}\left[\cos${f(u)}+\tfrac{${f($.a)}}{${f($.b)}}\sin${f(u)}\right]=${f(expm2($.A, $.t)[0])}$.` : String.raw`Upper right at ${f($.t)}: $${f(E)}\cdot\tfrac1{${f($.b)}}\sin${f(u)}=${f(expm2($.A, $.t)[1])}$.`,
      ];
    },
    second: ($) => ({ value: steps2(held($), $.entry === 'upper' ? [0, 1] : [1, 0], $.t)[0] }),
    sim: { scenario: 'held', setup(s, $) { Object.assign(s, { A: $.A, x0: $.entry === 'upper' ? 0 : 0.1, y0: $.entry === 'upper' ? 0.5 : 0, t: $.t }); }, read: (c, s, $) => ({ value: c.x / ($.entry === 'upper' ? 0.5 : 0.1) }) },
    cases: [check({ a: 3, b: 4, t: 0.5, entry: 'diagonal' }, { value: exp(-1.5) * (cos(2) + 0.75 * sin(2)) })],
  }),

  nc({
    id: 'u4.saddle-rate', title: 'A motor that only resists motion', topics: ['linearization'], lab: 'phase-portrait', level: 2,
    vars: { k: choice([9, '9'], [16, '16']), c: range(1, 6, 1), unknown: choice(['rate', 'growth rate'], ['doubling', 'time to double']) },
    derive: ($) => ({ r: (-$.c + sqrt($.c ** 2 + 4 * $.k)) / 2 }),
    text: (T, $) => String.raw`Near upright, a balancing robot falls as $\theta''=${T.k}\theta$, in rad and seconds. Its motor is set to resist the lean rate and nothing else, so that $\theta''=${lin([$.k, String.raw`\theta`], [-$.c, String.raw`\theta'`])}$. ${$.unknown === 'rate' ? 'Find the positive eigenvalue, the rate at which a small lean grows.' : 'A small lean soon grows at one steady rate. Find the time it takes to double.'}`,
    parts: [num('value', ($) => ($.unknown === 'rate' ? $.r : LN2 / $.r), '', { label: (T, $) => ($.unknown === 'rate' ? 'growth rate (1/s)' : 'time to double (s)'), tol: 0.003, abs: 1e-9, traps: [
      [($) => ($.unknown === 'rate' ? sqrt($.k) : LN2 / sqrt($.k)), 'That is the fall with the motor off. The motor slows it.'],
      [($) => ($.unknown === 'rate' ? sqrt($.c ** 2 + 4 * $.k) / 2 : (2 * LN2) / sqrt($.c ** 2 + 4 * $.k)), 'The roots also carry −c/2, half the trace.'],
      [($) => ($.unknown === 'rate' ? 1 : LN2) * ($.unknown === 'rate' ? ($.c + sqrt($.c ** 2 + 4 * $.k)) / 2 : 2 / ($.c + sqrt($.c ** 2 + 4 * $.k))), 'That is the size of the negative eigenvalue, the direction that fades.'],
    ] })],
    hints: ['Write the matrix for the state (θ, θ′).', 'Its determinant is negative whatever the motor’s setting is.', 'A quantity that grows as e^(λt) doubles in ln 2/λ.'],
    steps: ($, f) => [
      String.raw`The matrix is $${mat([0, 1, $.k, -$.c])}$, with trace $${f(-$.c)}$ and determinant $${f(-$.k)}$.`,
      String.raw`So $${lin([1, String.raw`\lambda^2`], [$.c, String.raw`\lambda`], [-$.k, ''])}=0$. The product of the roots is negative, so one of them is positive. Resisting the motion slows the fall and cannot stop it.`,
      $.unknown === 'rate' ? String.raw`$\lambda=\tfrac12(-${f($.c)}+\sqrt{${f($.c ** 2 + 4 * $.k)}})=${f($.r)}$ each second.` : String.raw`$\lambda=\tfrac12(-${f($.c)}+\sqrt{${f($.c ** 2 + 4 * $.k)}})$ is ${f($.r)}. Doubling needs $e^{\lambda t}=2$, so $t=\ln2/\lambda=${f(LN2 / $.r)}$ s.`,
    ],
    // Long after the start only the growing part is left, so two late values give its rate.
    second: ($) => { const A = [0, 1, $.k, -$.c]; const [p] = steps2(A, [1, 0], 3); const [q] = steps2(A, [1, 0], 3.5); const rate = 2 * log(q / p); return { value: $.unknown === 'rate' ? rate : LN2 / rate }; },
    sim: { scenario: 'robot', setup(s, $) { Object.assign(s, { A: [0, 1, $.k, -$.c], x0: 0.02, y0: 0, t: 0.4 }); }, read: (c, s, $) => ({ value: $.unknown === 'rate' ? c.lambda1 : LN2 / c.lambda1 }) },
    cases: [check({ k: 16, c: 6, unknown: 'rate' }, { value: 2 })],
  }),

  nc({
    id: 'u4.prey-cycle', title: 'How long a cycle takes', topics: ['linearization'], lab: 'linearize', level: 3,
    vars: { a: range(0.6, 1.2, 0.2), b: range(0.4, 0.5, 0.1), c: range(0.6, 1, 0.2), d: range(0.2, 0.25, 0.05), u: range(0.2, 0.6, 0.2) },
    text: (T, $) => String.raw`Prey $x$, in thousands, and predators $y$, in hundreds, follow $x'=${lin([$.a, 'x'], [-$.b, 'xy'])}$ and $y'=${lin([-$.c, 'y'], [$.d, 'xy'])}$, with $t$ in years. Both are in balance until ${T.u} thousand prey are added. Linearize at the balance. How many years does one cycle take? How far above its balance does $y$ rise, in hundreds?`,
    parts: [
      part('period', ($) => (2 * PI) / sqrt($.a * $.c), 'length of a cycle (years)', [
        [($) => 1 / sqrt($.a * $.c), 'That is the time for one radian. A cycle is 2π of them.'],
        [($) => (2 * PI) / ($.a * $.c), 'ac is ω². Take its square root.'],
        [($) => (2 * PI) / sqrt($.b * $.d), 'b and d cancel in the product of the two entries. The growth and loss rates stay.'],
      ]),
      part('rise', ($) => (($.u * $.d) / $.b) * sqrt($.a / $.c), 'greatest rise in predators (hundreds)', [
        [($) => $.u, 'The two species do not swing by the same amount. The path is an ellipse and not a circle.'],
        [($) => (($.u * $.b) / $.d) * sqrt($.c / $.a), 'That ratio is upside down.'],
      ]),
    ],
    hints: ['The balance is at x=c/d and y=a/b.', 'At the balance the Jacobian has zeros on its diagonal.', 'With v′=(ad/b)u and u=u₀ cos ωt, integrate once to find v.'],
    steps: ($, f) => {
      const w = sqrt($.a * $.c), p = ($.b * $.c) / $.d, q = ($.a * $.d) / $.b;
      return [
        String.raw`The balance is $x=${f($.c)}/${f($.d)}=${f($.c / $.d)}$ and $y=${f($.a)}/${f($.b)}=${f($.a / $.b)}$.`,
        String.raw`There $J=${mat([0, -p, q, 0])}$, so $\lambda^2=-ac=-${f($.a * $.c)}$ and $\omega=${f(w)}$ rad a year.`,
        String.raw`The extra prey move as $u=${f($.u)}\cos\omega t$. Then $v'=${f(q)}u$ gives $v=\dfrac{${f(q)}(${f($.u)})}{${f(w)}}\sin\omega t$.`,
        String.raw`A cycle takes $2\pi/\omega=${f((2 * PI) / w)}$ years, and the predators rise by $${f(q * $.u)}/${f(w)}=${f((q * $.u) / w)}$ hundred.`,
      ];
    },
    second: ($) => {
      const J = [0, (-$.b * $.c) / $.d, ($.a * $.d) / $.b, 0];
      const T = (2 * PI) / portrait2(J).im;
      return { period: T, rise: steps2(J, [$.u, 0], T / 4)[1] };
    },
    sim: { scenario: 'prey', setup(s, $) { Object.assign(s, { p: { a: $.a, b: $.b, c: $.c, d: $.d }, x0: $.c / $.d + $.u, y0: $.a / $.b }); }, read: (c) => ({ period: (2 * PI) / c.turn }) },
    cases: [check({ a: 1, b: 0.5, c: 0.75, d: 0.25, u: 1 }, { period: (2 * PI) / sqrt(0.75), rise: 0.5 / sqrt(0.75) })],
  }),

  cc({
    id: 'u4.hyperbolic', title: 'When the linear model can be trusted', topics: ['linearization'], level: 2,
    vars: { type: choice(['saddle', 'A pendulum is balanced almost straight up. The Jacobian there has one positive and one negative eigenvalue.'], ['centre', 'A pendulum hangs in air, and the drag grows with the square of its speed. The Jacobian at rest has the eigenvalues ±iω.']) },
    text: (T) => `${T.type} What does this say about the true motion close to that point?`,
    parts: [pick('claim', 'conclusion', [
      ['saddle', 'The true motion is a saddle there too: almost every start leaves', 'No eigenvalue has a zero real part, so small nonlinear terms cannot change the verdict.'],
      ['undecided', 'Nothing yet: the terms that were left out decide', 'The linear model neither grows nor fades, so the smallest extra term can tip it.'],
      ['global', 'The linear formula gives the motion at every angle', 'A Jacobian describes the neighbourhood of one point.'],
    ], ($) => ($.type === 'saddle' ? 'saddle' : 'undecided'))],
    hints: ['Look at the real parts of the eigenvalues. Is any of them zero?', 'The slope of v|v| at v=0 is zero, so the Jacobian has no trace of the drag.'],
    steps: ($) => [$.type === 'saddle'
      ? 'Both real parts differ from zero. The equilibrium is hyperbolic, and its saddle shape survives the nonlinear terms nearby. Far away the formula fails, because the true pendulum swings round and slows again.'
      : 'Both real parts are zero, so the linear centre settles nothing. Here the left-out term is the drag. It always takes energy, so the true swing fades.'],
    second: ($) => {
      const spin = $.type === 'saddle' ? [0, 1, 9.8, 0] : [0, 1, -9.8, 0];
      const { lambda1, re } = portrait2(spin);
      return { claim: abs(lambda1 ?? re) < 1e-9 ? 'undecided' : 'saddle' };
    },
    cases: [kase(`${L('8.1.2')} and §8.2 stability discussion`, { type: 'saddle' }, { claim: 'saddle' }, { note: 'The printed rule for eigenvalues off the imaginary axis.' })],
  }),

  cc({
    id: 'u4.cycle-vs-centre', title: 'Does the pendulum remember its start?', topics: ['limit-cycles'],
    vars: { kind: choice(['isolated', 'A clock pushes its pendulum a little on every beat. Started by hand at 2° or at 6°, it is found at 4° an hour later.'], ['family', 'A pendulum swings with no friction and no push. Started at 2° it stays at 2°, and started at 6° it stays at 6°.']) },
    text: (T) => `${T.kind} What is its path in the plane of angle and speed?`,
    parts: [pick('name', 'path', [
      ['cycle', 'A limit cycle: one closed path that its neighbours approach', 'The closed path stands alone, and other starts are drawn to it.'],
      ['centre', 'One of a family of closed paths around a centre', 'Each start has its own closed path, and none is drawn to another.'],
      ['equilibrium', 'An equilibrium, since the motion repeats', 'An equilibrium is a point where nothing moves.'],
    ], ($) => ($.kind === 'isolated' ? 'cycle' : 'centre'))],
    hints: ['Both paths are closed. Ask what a slightly different start does.', 'With no friction, the energy of the start is kept.'],
    steps: ($) => [$.kind === 'isolated'
      ? 'Two different starts end on the same swing. So one closed path stands alone and attracts the others. A linear system cannot do this.'
      : 'Each start keeps its own swing for ever, because it keeps its own energy. The closed paths fill the plane near rest, and none attracts another.'],
    second: ($) => {
      // The clock's rule for the speed after a push, against a pendulum that keeps its speed.
      const run = (u) => { for (let i = 0; i < 900; i++) u = $.kind === 'isolated' ? 0.8 * u + 1 : u; return u; };
      return { name: abs(run(3) - run(9)) < 1e-6 ? 'cycle' : 'centre' };
    },
    cases: [kase('MIT OCW 18.03SC, Fall 2011, Unit IV Limit Cycles notes, isolated periodic-orbit definition', { kind: 'isolated' }, { name: 'cycle' }, { note: 'The published definition, applied to this clock.' })],
  }),

  nc({
    id: 'u4.clock-drive', title: 'The push that sets the swing', topics: ['limit-cycles'], lab: 'clock-pendulum', level: 3,
    vars: { beat: range(1, 2, 0.5), beta: range(0.05, 0.15, 0.05), J: range(0.5, 1.5, 0.5), u0: range(12, 18, 2), n: range(3, 6, 1) },
    derive: ($) => ({ q: kept($), u: $.J / (1 - kept($)) }),
    text: (T) => String.raw`A clock’s pendulum passes the bottom once every ${T.beat} s. Between passes, friction makes its speed at the bottom fade as $e^{-${T.beta}t}$. At each pass the clock adds ${T.J}°/s in the direction of motion. What speed does it settle on just after a push? It is started wide, at ${T.u0}°/s just after a push. What is its speed just after ${T.n} more pushes?`,
    parts: [
      part('steady', ($) => $.u, 'steady speed after a push (°/s)', [
        [($) => $.u - $.J, 'That is the speed just before the push. Add the push.'],
        [($) => $.J / ($.beta * $.beat), 'That takes the loss as βt. It is 1−e^(−βt), which is a little less.'],
      ]),
      part('later', ($) => $.u + ($.u0 - $.u) * $.q ** $.n, 'speed after those pushes (°/s)', [
        [($) => $.u0 * $.q ** $.n, 'That leaves the pushes out. It is a clock that runs down.'],
        [($) => $.u + ($.u0 - $.u) * $.q ** ($.n - 1), 'There is a beat before each of the pushes, so count one more.'],
      ]),
    ],
    valid: ($) => abs($.u0 - $.u) > 1,
    hints: ['Let q be the share of the speed that is left after one beat. Then the next speed is qu+J.', 'The steady speed is the one that comes back: u=qu+J.', 'The distance from the steady speed shrinks by the factor q on every beat.'],
    steps: ($, f) => [
      String.raw`One beat leaves the share $q=e^{-${f($.beta)}(${f($.beat)})}=${f($.q)}$ of the speed. So $u_{n+1}=${f($.q)}u_n+${f($.J)}$.`,
      String.raw`The speed that repeats solves $u=qu+J$: $u=${f($.J)}/(1-${f($.q)})=${f($.u)}$°/s.`,
      String.raw`Take $u$ from both sides of the rule: $u_{n+1}-u=q(u_n-u)$. The distance starts at $${f($.u0)}-${par(f($.u))}=${f($.u0 - $.u)}$.`,
      String.raw`After ${f($.n)} pushes the distance is $${par(f($.u0 - $.u))}(${f($.q)})^{${f($.n)}}=${f(($.u0 - $.u) * $.q ** $.n)}$.`,
      String.raw`So it settles on $u=${f($.u)}$°/s, and after ${f($.n)} pushes $u_{${f($.n)}}=${f($.u + ($.u0 - $.u) * $.q ** $.n)}$°/s.`,
    ],
    second: ($) => {
      const next = (u) => u * kept($) + $.J;
      let [low, later] = [0, $.u0];
      for (let i = 0; i < 1200; i++) low = next(low);
      for (let i = 0; i < $.n; i++) later = next(later);
      return { steady: low, later };
    },
    sim: { scenario: 'clock', setup(s, $) { Object.assign(s, { L: G_STANDARD / ((PI / $.beat) ** 2 + $.beta ** 2), beta: $.beta, J: ($.J * PI) / 180 }); }, read: (c, s, $) => ({ steady: (steadyKick(sqrt(G_STANDARD / s.L), s.beta, s.J).speed * 180) / PI + 0 * $.u }) },
    cases: [check({ beat: 2, beta: 0.1, J: 1, u0: 12, n: 3 }, { steady: 1 / (1 - exp(-0.2)) })],
  }),
];

/**
 * Unit 1 bank, chapters 1.1 (bond energy) and 1.2 (force and stiffness): the problems added with the rebuilt unit.
 * See u1.js for the first ten.
 */
import { EV_A2, KE2, bond, ionicDepth, mie, strongest, strongestNumeric } from '@flux/subjects/matsci/bonding.js';
import { choice, kase, num, problem, range, sym } from '../kit.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const base = (ch, topics, principles, lab) => ({ exam: 'u1', ch, topics, principles, ...(lab ? { lab, src: 'Flux, written for its lab' } : { src: 'Flux' }) });
const ENERGY = ['1.1', ['bond-energy'], ['well']];
const FORCE = ['1.2', ['bond-force'], ['well']];
const STIFF = ['1.2', ['bond-stiffness'], ['curvature']];
const SHAPE = { ionic: { n: 1, m: 9 }, narrow: { n: 2, m: 6 }, lj: { n: 6, m: 12 } };
const shapes = () => choice(['ionic', 'n = 1 and m = 9'], ['narrow', 'n = 2 and m = 6'], ['lj', 'n = 6 and m = 12']);
const nm = ($) => SHAPE[$.shape].n * SHAPE[$.shape].m;
const top = ($) => strongest(mie({ E0: $.E0, r0: $.r0, ...SHAPE[$.shape] }));
/** Halve an interval until f changes sign inside a hair. */
const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };

export default [
  problem({
    id: 'u1.11.read', title: 'Read the curve', guided: false, /* an example would be about a curve the learner cannot see */ ...base(...ENERGY, 'bond'),
    vars: { shape: shapes(), E0: range(2, 6, 1, 'eV'), r0: range(2, 3.5, 0.5, 'Å') },
    text: () => 'The lab shows the energy of two atoms against the distance between them. Read off the curve: at what distance do the atoms settle, in Å, and how much energy does it take to part them, in eV?',
    parts: [
      num('r', ($) => $.r0, 'Å', { label: 'bond length', tol: 0.07, traps: [[($) => 1.5 * $.r0, 'Read straight down from the lowest point of the curve.']] }),
      num('E', ($) => $.E0, 'eV', { label: 'energy to part them', tol: 0.1, traps: [[($) => -$.E0, 'The curve’s height there is negative. The energy you must put in to climb out of the well is positive.'], [($) => 1.45 * $.E0, 'Measure from the zero line down to the lowest point, not to the bottom of the axis.']] }),
    ],
    level: 1,
    hints: ['Atoms settle where the energy is lowest.', 'Atoms far apart have zero energy. How far below zero is the lowest point?'],
    steps: ($, sig) => [`The lowest point is at ${sig($.r0)} Å.`, `It lies ${sig($.E0)} eV below zero, so parting the atoms takes ${sig($.E0)} eV.`],
    sim: { scenario: 'nacl', setup(s, $) { Object.assign(s, { shape: $.shape, E0: $.E0, r0: $.r0, x: 1.6, read: true }); }, read: (c) => ({ r: c.numeric.r0, E: c.numeric.depth }) },
    cases: [kase('a 3 eV well', { shape: 'narrow', E0: 3, r0: 2.5 }, { r: 2.5, E: 3 })],
  }),

  problem({
    id: 'u1.12.length', title: 'Bond length from bond energy', ...base('1.1', ['bond-energy'], ['coulomb-pair']),
    vars: { E: range(4, 8, 0.25, 'eV'), m: choice(['8', 'B/r⁸'], ['9', 'B/r⁹'], ['10', 'B/r¹⁰']) },
    text: (T) => String.raw`It takes ${T.E} eV to pull a +e and −e ion pair apart into ions. Its attraction is $-ke^2/r$ with $ke^2 = 14.40$ eV·Å, and its repulsion is ${T.m}. How far apart do the ions sit, in Å?`,
    parts: [num('r', ($) => (KE2 / $.E) * (1 - 1 / Number($.m)), 'Å', { label: 'r₀', traps: [[($) => KE2 / $.E, 'That leaves out the repulsion. At rest it takes back 1/m of the Coulomb energy.'], [($) => (KE2 / $.E) * (1 + 1 / Number($.m)), 'The repulsion makes the well shallower, so the factor is 1 − 1/m.']] })],
    level: 2,
    hints: ['Start from the depth of an ion pair, E₀ = (ke²/r₀)(1 − 1/m).', 'Solve it for r₀.'],
    steps: ($, sig) => [String.raw`$r_0 = \dfrac{14.40}{${$.E}}\left(1 - \tfrac1{${$.m}}\right) = ${sig((KE2 / $.E) * (1 - 1 / Number($.m)))}$ Å`],
    second: ($) => ({ r: root((r) => $.E - ionicDepth(r, Number($.m)), 0.5, 10) }),
    cases: [kase('close to Na⁺Cl⁻', { E: 5.5, m: '9' }, { r: 2.327 })],
  }),

  problem({
    id: 'u1.13.zero', title: 'Three points on one curve', kind: 'conceptual', ...base(...ENERGY),
    vars: { ask: choice(['force', 'feel no force'], ['energy', 'have the same energy as when they are far apart'], ['pull', 'pull on each other hardest']) },
    text: (T) => `Two atoms approach along their energy curve. It is zero far away, dips to a well, then climbs steeply. Where do the atoms ${T.ask}?`,
    parts: [pick('at', 'they do so', [
      ['bottom', 'at the bottom of the well', 'The curve is level there, so the force is zero. The energy is at its lowest, not zero.'],
      ['cross', 'where the curve crosses zero on the way up, inside the well', 'The energy is zero there, but the curve is steep, so the atoms push apart hard.'],
      ['steep', 'outside the well’s bottom, where the curve climbs most steeply outward', 'Pull is slope. It is largest where the climb is steepest, and zero at the bottom.'],
    ], ($) => ({ force: 'bottom', energy: 'cross', pull: 'steep' })[$.ask])],
    level: 1,
    hints: ['Energy is the height of the curve. Force is its slope.', 'Decide first whether the question is about height or slope.'],
    steps: ($) => [{ force: 'No force means no slope. The curve is level at the bottom of the well.', energy: 'Zero energy is a height of zero. The curve crosses zero inside the bottom, on its steep wall.', pull: 'The largest pull is the steepest outward climb, which lies outside the bottom.' }[$.ask]],
    second: ($) => {
      const w = mie({ E0: 3, r0: 2.5, n: 1, m: 9 });
      const at = { bottom: 2.5, cross: root(w.U, 2.5, 1.5), steep: strongestNumeric(w).r };
      const fits = { force: (r) => Math.abs(w.F(r)), energy: (r) => Math.abs(w.U(r)), pull: (r) => w.F(r) }[$.ask];
      return { at: Object.keys(at).sort((a, b) => fits(at[a]) - fits(at[b]))[0] };
    },
    cases: [kase('no force', { ask: 'force' }, { at: 'bottom' })],
  }),

  problem({
    id: 'u1.14.derive-depth', title: 'Derive the depth', guided: false, ...base('1.1', ['bond-energy'], ['coulomb-pair']),
    vars: { r: range(2, 3.5, 0.05, 'Å'), m: choice(['7', '7'], ['8', '8'], ['10', '10'], ['12', '12']) },
    derive: ($) => ({ A: KE2, p: Number($.m) }),
    text: (T) => String.raw`An ion pair has energy $U = -A/r + B/r^p$ and rests at distance $r$. Use the rest condition to remove $B$. Write the energy needed to part the ions as a formula in $A$, $r$ and $p$. Then find it for $A = 14.40$ eV·Å, $r = ${T.r}$ Å and $p = ${T.m}$.`,
    parts: [
      sym('f', 'A/r*(1 - 1/p)', { A: '', r: '', p: '' }, ($) => (KE2 / $.r) * (1 - 1 / Number($.m)), { label: 'E₀, as a formula' }),
      num('E', ($) => (KE2 / $.r) * (1 - 1 / Number($.m)), 'eV', { label: 'E₀', traps: [[($) => KE2 / $.r, 'That is the attraction alone. The repulsion at rest takes back part of it.'], [($) => (KE2 / $.r) / Number($.m), 'That is the repulsion’s share. Take it away from the attraction.']] }),
    ],
    level: 3,
    hints: ['At rest dU/dr = 0. Write that out and solve for B.', 'You should find B/r^p = A/(p r).', 'Put it back into U. The depth is −U at rest.'],
    steps: ($, sig) => [String.raw`At rest $\dfrac{A}{r^2} = \dfrac{pB}{r^{p+1}}$, so $\dfrac{B}{r^p} = \dfrac{A}{p\,r}$.`, String.raw`$E_0 = -U = \dfrac{A}{r} - \dfrac{A}{p\,r} = \dfrac{A}{r}\left(1 - \dfrac1p\right)$`, String.raw`$E_0 = ${sig((KE2 / $.r) * (1 - 1 / Number($.m)))}$ eV`],
    second: ($) => { const p = Number($.m); const w = bond({ E0: (KE2 * (1 - 1 / p)) / $.r, r0: $.r, n: 1, m: p, r: $.r }); return { E: w.numeric.depth }; },
    cases: [kase('p = 8 at 2.5 Å', { r: 2.5, m: '8' }, { E: 5.04 })],
  }),

  problem({
    id: 'u1.15.strongest', title: 'Pull it until it breaks', ...base(...FORCE, 'bond'),
    vars: { shape: shapes(), E0: range(2, 6, 0.5, 'eV'), r0: range(2, 3, 0.1, 'Å') },
    text: (T) => String.raw`A bond has energy $U = -A/r^n + B/r^m$ with ${T.shape}. Its well is ${T.E0} eV deep at ${T.r0} Å. The atoms are pulled apart slowly. At what distance is the pull between them largest, in Å? How large is it, in eV/Å?`,
    parts: [
      num('r', ($) => top($).r, 'Å', { label: 'distance', tol: 0.01, traps: [[($) => $.r0, 'At the bond length there is no force at all.'], [($) => 2 * $.r0, 'That is a guess. Set the slope of the force to zero, dF/dr = 0.']] }),
      num('F', ($) => top($).F, 'eV/Å', { label: 'largest pull', tol: 0.03, traps: [[($) => $.E0 / $.r0, 'Depth over length is not the force. Put the distance you found into F = −dU/dr.'], [($) => (nm($) * $.E0 / $.r0 ** 2) * (top($).r - $.r0), 'The spring law fails this far out. Use the full F(r).']] }),
    ],
    level: 3,
    hints: ['The pull is largest where dF/dr = 0, with F = −nA/rⁿ⁺¹ + mB/rᵐ⁺¹.', 'That gives (r/r₀)^(m − n) = (m + 1)/(n + 1).', 'With A and B written in E₀ and r₀, F = −(nmE₀/((m − n) r₀))[(r₀/r)ⁿ⁺¹ − (r₀/r)ᵐ⁺¹].'],
    steps: ($, sig) => { const { n, m } = SHAPE[$.shape]; const t = top($); return [String.raw`$r = r_0\left(\dfrac{${m + 1}}{${n + 1}}\right)^{1/${m - n}} = ${sig(t.r / $.r0)}\,r_0 = ${sig(t.r)}$ Å`, String.raw`$|F| = \dfrac{${n * m}\,E_0}{${m - n}\,r_0}\left[\left(\dfrac{r_0}{r}\right)^{${n + 1}} - \left(\dfrac{r_0}{r}\right)^{${m + 1}}\right] = ${sig(t.F)}$ eV/Å`]; },
    second: ($) => strongestNumeric(mie({ E0: $.E0, r0: $.r0, ...SHAPE[$.shape] })),
    sim: { scenario: 'nacl', setup(s, $) { Object.assign(s, { shape: $.shape, E0: $.E0, r0: $.r0, x: 1 }); }, read: (c) => ({ r: c.rMost, F: c.most }) },
    cases: [kase('a narrow well', { shape: 'narrow', E0: 2, r0: 2.5 }, { r: 3.09, F: 0.726 })],
  }),

  problem({
    id: 'u1.16.spring', title: 'Depth from stiffness', ...base(...STIFF),
    vars: { shape: shapes(), k: range(2, 12, 0.5, 'eV/Å²'), r0: range(2, 3.5, 0.1, 'Å') },
    text: (T) => String.raw`A bond of length ${T.r0} Å acts as a spring of ${T.k} eV/Å² for small stretches. Its energy is $-A/r^n + B/r^m$ with ${T.shape}. How deep is its well, in eV? What force stretches it by 1%, in eV/Å?`,
    parts: [
      num('E', ($) => ($.k * $.r0 ** 2) / nm($), 'eV', { label: 'E₀', traps: [[($) => $.k * $.r0 ** 2, 'The shape counts: k = nmE₀/r₀², so divide by n·m.'], [($) => ($.k * $.r0) / nm($), 'The length is squared in k = nmE₀/r₀².']] }),
      num('F', ($) => $.k * 0.01 * $.r0, 'eV/Å', { label: 'force', traps: [[($) => 0.01 * $.k, 'The stretch is 1% of the bond length, not 0.01 Å.']] }),
    ],
    level: 2,
    hints: ['k = nmE₀/r₀² links the stiffness and the depth.', 'A 1% stretch is far inside the range where the bond acts as a spring, so F = k × stretch.'],
    steps: ($, sig) => [String.raw`$E_0 = \dfrac{k r_0^2}{nm} = \dfrac{${$.k}\times ${$.r0}^2}{${nm($)}} = ${sig(($.k * $.r0 ** 2) / nm($))}$ eV`, String.raw`$F = ${$.k}\times 0.01\times ${$.r0} = ${sig($.k * 0.01 * $.r0)}$ eV/Å`],
    second: ($) => { const E0 = root((E) => bond({ E0: E, r0: $.r0, ...SHAPE[$.shape], r: $.r0 }).numeric.k - $.k, 1e-3, 200); const w = mie({ E0, r0: $.r0, ...SHAPE[$.shape] }); return { E: E0, F: (w.F(0.9999 * $.r0) - w.F(1.0001 * $.r0)) * 50 }; },
    cases: [kase('the ion pair', { shape: 'ionic', k: 9, r0: 2.4 }, { E: 5.76, F: 0.216 })],
  }),

  problem({
    id: 'u1.17.derive-k', title: 'Derive the stiffness', guided: false, ...base(...STIFF),
    vars: { shape: shapes(), E: range(1, 6, 0.5, 'eV'), r: range(2, 3.5, 0.1, 'Å') },
    derive: ($) => ({ n: SHAPE[$.shape].n, m: SHAPE[$.shape].m }),
    text: (T) => String.raw`A well $U = -A/x^n + B/x^m$ has its bottom at $x = r$ and depth $E$. Write its curvature at the bottom as a formula in $n$, $m$, $E$ and $r$. Then find the spring constant in N/m for ${T.shape}, $E = ${T.E}$ eV and $r = ${T.r}$ Å. Use 1 eV/Å² = 16.02 N/m.`,
    parts: [
      sym('f', 'n*m*E/r^2', { n: '', m: '', E: '', r: '' }, ($) => (nm($) * $.E) / $.r ** 2, { label: 'k, as a formula' }),
      num('k', ($) => ((nm($) * $.E) / $.r ** 2) * EV_A2, 'N/m', { label: 'k', traps: [[($) => (nm($) * $.E) / $.r ** 2, 'That is in eV/Å². Multiply by 16.02 for N/m.'], [($) => ($.E / $.r ** 2) * EV_A2, 'The two exponents belong in it: k = nmE/r².']] }),
    ],
    level: 3,
    hints: ['Two conditions fix A and B: U′(r) = 0 and U(r) = −E.', 'They give A = mE rⁿ/(m − n) and B = nE rᵐ/(m − n).', 'Differentiate twice, put A and B in, and take out the common factor nmE/((m − n)r²).'],
    steps: ($, sig) => [String.raw`$U'' = -\dfrac{n(n+1)A}{r^{n+2}} + \dfrac{m(m+1)B}{r^{m+2}} = \dfrac{nmE}{(m-n)r^2}\left[-(n+1) + (m+1)\right]$`, String.raw`The bracket is $m - n$, so $k = nmE/r^2 = ${sig((nm($) * $.E) / $.r ** 2)}$ eV/Å², or $${sig(((nm($) * $.E) / $.r ** 2) * EV_A2)}$ N/m.`],
    second: ($) => ({ k: bond({ E0: $.E, r0: $.r, ...SHAPE[$.shape], r: $.r }).numeric.k * EV_A2 }),
    cases: [kase('the narrow model well', { shape: 'narrow', E: 2, r: 2.5 }, { k: 61.52 })],
  }),

  problem({
    id: 'u1.18.modulus', title: 'From one bond to a bar', ...base(...STIFF),
    vars: { k: range(15, 80, 5, 'N/m'), r: range(0.2, 0.35, 0.01, 'nm'), load: choice(['50', '50 MPa'], ['100', '100 MPa'], ['200', '200 MPa']) },
    text: (T) => String.raw`Model a solid as atoms on a cubic grid ${T.r} nm apart, each joined to the next by a bond of stiffness ${T.k} N/m. One bond crosses each square of side ${T.r} nm. Estimate Young's modulus in GPa. By what percent does a bar stretch under ${T.load}?`,
    parts: [
      num('E', ($) => $.k / $.r, 'GPa', { label: 'E', traps: [[($) => $.k / $.r ** 2, 'A stiffness in N/m needs one length to become N/m². E = k/r₀.'], [($) => $.k * $.r, 'Divide by the spacing. A bond per smaller square makes a stiffer solid.']] }),
      num('e', ($) => (Number($.load) * 0.1 * $.r) / $.k, '%', { label: 'stretch', traps: [[($) => (Number($.load) * 0.001 * $.r) / $.k, 'That is the strain as a fraction. Multiply by 100 for percent.'], [($) => (Number($.load) * 100 * $.r) / $.k, 'Put both in the same unit: 1 GPa is 1000 MPa.']] }),
    ],
    level: 2,
    hints: ['Stress is force over the square one bond holds: σ = F/r₀². Strain is stretch over the bond’s length: ε = x/r₀.', 'With F = kx, E = σ/ε = k/r₀.', 'Then ε = σ/E.'],
    steps: ($, sig) => [String.raw`$E = \dfrac{k}{r_0} = \dfrac{${$.k}\ \text{N/m}}{${$.r}\times10^{-9}\ \text{m}} = ${sig($.k / $.r)}$ GPa`, String.raw`$\varepsilon = \dfrac{${$.load}\ \text{MPa}}{${sig(($.k / $.r) * 1000)}\ \text{MPa}} = ${sig((Number($.load) * 0.1 * $.r) / $.k)}$ %`],
    // A 1 mm² bar, 1 m long, counted bond by bond.
    second: ($) => { const across = 1e-6 / ($.r * 1e-9) ** 2; const along = 1 / ($.r * 1e-9); const bar = ($.k * across) / along; return { E: (bar * 1) / 1e-6 / 1e9, e: (100 * Number($.load) * 1e6 * 1e-6) / bar }; },
    cases: [kase('30 N/m at 0.25 nm', { k: 30, r: 0.25, load: '100' }, { E: 120, e: 0.08333 })],
  }),

  problem({
    id: 'u1.36.heat', title: 'Why heat makes it longer', kind: 'conceptual', ...base(...STIFF),
    vars: { well: choice(['real', 'climbs steeply on the inside and gently on the outside, as a real bond’s does'], ['even', 'is a perfect parabola, the same on both sides'], ['odd', 'climbs gently on the inside and steeply on the outside']) },
    text: (T) => `Heat makes two atoms swing back and forth in their well. Suppose the well ${T.well}. As the swing grows, what happens to the average distance between the atoms?`,
    parts: [pick('a', 'the average distance', [
      ['grows', 'grows', 'The atoms swing further on the gentle side. If that is the outside, the average moves out.'],
      ['same', 'stays the same', 'That needs equal swings to both sides, which only an even well gives.'],
      ['falls', 'shrinks', 'That needs the gentle side to be the inside.'],
    ], ($) => ({ real: 'grows', even: 'same', odd: 'falls' })[$.well])],
    level: 1,
    hints: ['Draw a level line a little above the bottom of the well. The atoms swing between the two places it meets the curve.', 'Raise the line. Which end moves further?'],
    steps: ($) => [{ real: 'The outer end moves further than the inner one, so the middle moves out. This is why most solids expand when heated.', even: 'Both ends move by the same amount, so the middle stays. A solid of perfect springs would not expand.', odd: 'The inner end moves further, so the middle moves in.' }[$.well]],
    second: ($) => {
      const w = mie({ E0: 5, r0: 2.4, n: 1, m: 9 });
      const real = (r) => w.U(r) + 5;
      const U = { real, even: (r) => (r - 2.4) ** 2, odd: (r) => real(4.8 - r) }[$.well];
      const mid = (root((r) => U(r) - 0.3, 2.4, 1.9) + root((r) => U(r) - 0.3, 2.4, 2.9)) / 2 - 2.4;
      return { a: mid > 1e-3 ? 'grows' : mid < -1e-3 ? 'falls' : 'same' };
    },
    cases: [kase('a real bond', { well: 'real' }, { a: 'grows' })],
  }),
];

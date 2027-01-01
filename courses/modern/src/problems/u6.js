/** Unit 6 bank: meeting the Schrödinger equation. `second` finds each number another way, most often in SI or by adding up. */
import { A0, RYD } from '@flux/subjects/physics/modern-atoms.js';
import { CL, H, HC, MEC2, QE } from '@flux/subjects/physics/modern-light.js';
import { HBARC } from '@flux/subjects/physics/modern-waves.js';
import { FREE, NAME, atom, barrier, radial } from '@flux/subjects/physics/modern-wells.js';
import { bank, choice, n3, pick, range, val } from './kit.js';
import * as P from './printed.js';

const { list, q } = bank('u6');
export const U6 = list;
const { sqrt, PI, exp, log, sin } = Math;
const ME = 9.1093837139e-31;
const E1 = (L) => (P.HC * P.HC) / (8 * P.MEC2 * L * L);
const E1si = (L) => (H * H) / (8 * ME * (L * 1e-9) ** 2) / QE;
const kappa = (phi) => sqrt(2 * P.MEC2 * phi) / P.HBARC;
const kappaSi = (phi) => (sqrt(2 * ME * phi * QE) / (H / (2 * PI))) * 1e-9;

q('1', '6.1', 'box', 1, {
  title: 'The lowest energy in a box', lab: 'box', varies: 'the place that holds it',
  vars: { w: choice(['d', 'in a thin layer of a chip'], ['m', 'along a long molecule'], ['a', 'between two walls of atoms']), L: range(0.3, 2, 0.05, 'nm') },
  text: (T) => `An electron is shut ${T.w}. Treat it as a box of ${T.L} nm with hard walls. What is its lowest energy? Use hc = 1240 eV nm and mc² = 511,000 eV.`,
  parts: [val('E', 'lowest energy', 'eV', ($) => E1($.L), [[($) => 4 * E1($.L), 'You fitted a whole wave into the box. In the lowest level half a wave fits, so λ = 2L.'], [($) => P.HC / (2 * $.L), 'That is the energy of a photon with this wavelength. An electron needs p²/2m.']])],
  hints: ['Half a wave fits: λ = 2L.', 'E = (hc)²/(8 mc² L²).'],
  steps: ($) => [String.raw`$\lambda = 2\times${$.L} = ${n3(2 * $.L)}$ nm`, String.raw`$E = \frac{(hc/\lambda)^2}{2mc^2} = \frac{${n3(1240 / (2 * $.L))}^2}{2\times511{,}000} = ${n3(E1($.L))}$ eV`],
  second: ($) => ({ E: E1si($.L) }),
  sim: { scenario: 'one', setup(s, $) { s.L = $.L; s.n = 1; s.who = 'electron'; }, read: (x) => ({ E: x.E1 }) },
  cases: [['1 nm', { w: 'd', L: 1 }, { E: 0.376 }]],
});
q('2', '6.1', 'box', 2, {
  title: 'Light that lifts it', lab: 'box', varies: 'the level',
  vars: { n: choice([1, '1'], [2, '2'], [3, '3']), L: range(0.4, 1.8, 0.05, 'nm') },
  text: (T) => `An electron is in level ${T.n} of a box ${T.L} nm long. How much energy takes it to the next level up? Which wavelength of light gives that? Use hc = 1240 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('E', 'energy of the step', 'eV', ($) => (2 * $.n + 1) * E1($.L), [[($) => E1($.L), 'Levels go as n². The steps are not all the same.'], [($) => ($.n + 1) ** 2 * E1($.L), 'That is the height of the upper level. Take the difference.']]),
    val('l', 'wavelength', 'nm', ($) => P.HC / ((2 * $.n + 1) * E1($.L)), [[($) => (2 * $.L) / ($.n + 1), 'That is the wave of the electron. The question is about the light.']]),
  ],
  hints: ['The step is E₁ times (n+1)² − n².', 'For light, λ = hc/E.'],
  steps: ($) => [String.raw`$E_1 = \frac{1240^2}{8\times511{,}000\times${$.L}^2} = ${n3(E1($.L))}$ eV`, String.raw`$(${$.n + 1}^2-${$.n}^2)\,E_1 = ${2 * $.n + 1}\times${n3(E1($.L))} = ${n3((2 * $.n + 1) * E1($.L))}$ eV`, String.raw`$\lambda = ${n3(P.HC / ((2 * $.n + 1) * E1($.L)))}$ nm`],
  second: ($) => { const J = (($.n + 1) ** 2 - $.n ** 2) * E1si($.L) * QE; return { E: J / QE, l: ((H * CL) / J) * 1e9 }; },
  sim: { scenario: 'one', setup(s, $) { s.L = $.L; s.n = $.n; s.who = 'electron'; }, read: (x) => ({ E: x.up, l: x.nm }) },
  cases: [['from 1 to 2 in 1 nm', { n: 1, L: 1 }, { E: 1.128, l: 1099 }]],
});
q('3', '6.1', 'zeropoint', 1, {
  title: 'Why not at rest?', kind: 'conceptual', varies: 'the thing',
  vars: { w: choice(['e', 'An electron in a tiny box'], ['he', 'A helium atom in a small space']) },
  text: (T) => `${T.w} is cooled as far as it can go. It still has some kinetic energy. Why can it not lie still?`,
  parts: [pick('a', 'the reason', [
    ['wave', 'Its wave must fit into the space, so its wavelength cannot be endless and its momentum cannot be zero', 'A particle that lies still at a known place would also break the uncertainty principle.'],
    ['cool', 'No fridge is good enough yet', 'A better fridge does not help. The lowest level is where it ends.'],
    ['walls', 'The walls keep kicking it', 'Walls at the same low temperature have no energy to give.'],
    ['light', 'It keeps taking in light from the room', 'It is so in the dark too.'],
  ], 'wave')],
  hints: ['What is the longest wave that fits?', 'What is the momentum of that wave?'],
  steps: () => ['Zero momentum needs a wave of endless length.', 'The longest that fits has λ = 2L. So p is at least h/2L.', 'This is one reason why helium stays liquid at normal pressure however cold it is.'],
  cases: [['electron', { w: 'e' }, { a: 'wave' }]],
});
q('4', '6.1', 'chance', 3, {
  title: 'Where is it, most likely?', varies: 'the part of the box',
  vars: { n: choice([1, 'the lowest level'], [2, 'level 2'], [3, 'level 3']), pc: choice([10, '10'], [20, '20'], [25, '25'], [30, '30'], [40, '40']) },
  valid: ($) => !($.n === 2 && $.pc === 25),
  derive: ($) => ({ f: $.pc / 100 }),
  text: (T) => `A particle in a box is in ${T.n}. Its wave is √(2/L) sin(nπx/L). What is the chance to find it in the first ${T.pc}% of the box, in percent? How many times the even share is that?`,
  parts: [
    val('p', 'chance', '%', ($) => 100 * ($.f - sin(2 * PI * $.n * $.f) / (2 * PI * $.n)), [[($) => 100 * $.f, 'That would be right if the chance were the same everywhere. It goes as sin².'], [($) => 200 * sin(PI * $.n * $.f) ** 2 * $.f, 'The chance changes along the way, so you must add it up.']]),
    val('r', 'against an even share', '', ($) => 1 - sin(2 * PI * $.n * $.f) / (2 * PI * $.n * $.f)),
  ],
  hints: ['Integrate (2/L) sin²(nπx/L) from 0 to fL. Use sin²u = (1 − cos 2u)/2.', 'You get f − sin(2πnf)/(2πn), with angles in radians.'],
  steps: ($) => [String.raw`$P = f-\frac{\sin 2\pi nf}{2\pi n}$ with $f = ${$.f}$ and $n = ${$.n}$`, String.raw`$P = ${$.f}-\frac{${n3(sin(2 * PI * $.n * $.f))}}{${n3(2 * PI * $.n)}} = ${n3($.f - sin(2 * PI * $.n * $.f) / (2 * PI * $.n))}$`, String.raw`Against an even share of ${$.pc}%: $${n3(1 - sin(2 * PI * $.n * $.f) / (2 * PI * $.n * $.f))}$`],
  second: ($) => { let s = 0; const N = 4000; for (let i = 0; i < N; i++) s += 2 * sin(PI * $.n * $.f * ((i + 0.5) / N)) ** 2 * ($.f / N); return { p: 100 * s, r: s / $.f }; },
  cases: [['the first quarter in the lowest level', { n: 1, pc: 25 }, { p: 9.085, r: 0.3634 }]],
});
q('5', '6.1', 'box', 3, {
  title: 'Electrons along a dye', varies: 'the molecule',
  vars: { N: choice([6, 'six'], [8, 'eight'], [10, 'ten']), L: range(0.9, 1.6, 0.05, 'nm') },
  derive: ($) => ({ m: $.N / 2 }),
  text: (T) => `In a long dye molecule ${T.N} electrons can run along a chain of ${T.L} nm. Treat it as a box. Each level holds two electrons, and they fill it from the bottom. Which level is the highest filled one? What wavelength lifts an electron from there to the next level? Use hc = 1240 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('n', 'highest filled level', '', ($) => $.m, [[($) => $.N, 'Two electrons share a level.']], { tol: 0.001 }),
    val('l', 'wavelength', 'nm', ($) => P.HC / (($.N + 1) * E1($.L)), [[($) => P.HC / (3 * E1($.L)), 'That is the step from level 1 to level 2. Level 2 is full.'], [($) => P.HC / ((2 * $.N + 1) * E1($.L)), 'Two electrons share a level, so the step starts at half that number.']]),
  ],
  hints: ['N electrons fill N/2 levels.', 'The step from n to n+1 is (2n+1) E₁, and 2n = N.'],
  steps: ($) => [String.raw`${$.N} electrons fill ${$.m} levels.`, String.raw`$E_1 = ${n3(E1($.L))}$ eV`, String.raw`$(${$.m + 1}^2-${$.m}^2)E_1 = ${$.N + 1}\times${n3(E1($.L))} = ${n3(($.N + 1) * E1($.L))}$ eV`, String.raw`$\lambda = ${n3(P.HC / (($.N + 1) * E1($.L)))}$ nm. Longer chains take longer waves. That is why dyes of one family differ in color.`],
  second: ($) => ({ n: $.N / 2, l: ((8 * ME * CL * ($.L * 1e-9) ** 2) / (H * ($.N + 1))) * 1e9 }),
  cases: [['six electrons on 1 nm', { N: 6, L: 1 }, { n: 3, l: 471 }]],
});
q('6', '6.2', 'wells', 1, {
  title: 'Why only some energies?', kind: 'conceptual', varies: 'what holds it',
  vars: { w: choice(['w', 'a well with soft walls'], ['n', 'the pull of a nucleus']) },
  text: (T) => `An electron is held by ${T.w}. The Schrödinger equation has a solution for <i>every</i> energy. Yet only a few energies occur. What rules out the others?`,
  parts: [pick('a', 'the reason', [
    ['blow', 'For other energies the wave grows without end far outside. Then it cannot give a chance', 'The chances must add up to one. An endless wave cannot do that.'],
    ['whole', 'The equation contains whole numbers', 'It does not. The whole numbers come out because the wave must fade on both sides.'],
    ['loss', 'The electron loses energy until it has one of them', 'It can never have the others, not even for a moment, as a steady state.'],
    ['meas', 'Our tools can only see some of them', 'The limit is in the electron and not in the tool.'],
  ], 'blow')],
  hints: ['In the lab, look at the right-hand side when the energy is wrong.', 'ψ² is a chance. What must all chances add up to?'],
  steps: () => ['Start a wave that fades on the left. On the right it will in general be a mix of a fading part and a growing part.', 'Only at certain energies is the growing part zero. Those are the levels.'],
  cases: [['a well', { w: 'w' }, { a: 'blow' }]],
});
q('7', '6.2', 'wells', 2, {
  title: 'Soft walls or hard walls?', kind: 'conceptual', lab: 'allowed', varies: 'the level',
  vars: { n: choice([1, 'lowest level'], [2, 'second level']), U: range(4, 9, 0.5, 'eV') },
  text: (T) => `One electron is in a well ${T.U} eV deep and 1 nm wide. Another is in a box of 1 nm with walls that are endlessly high. Compare the ${T.n} of each, measured from the floor.`,
  parts: [pick('a', 'the energies', [
    ['low', 'The level in the well is lower', 'The wave leaks a little into the walls. It has more room, so a longer wavelength and less momentum.'],
    ['high', 'The level in the well is higher', 'For that the wave would have to be squeezed more.'],
    ['same', 'They are the same, since the width is the same', 'The width of the well is the same. The width of the wave is not.'],
  ], 'low')],
  hints: ['In which of the two does the wave take up more room?', 'More room, longer wave. Longer wave, less momentum.'],
  steps: () => ['At a hard wall the wave must be zero. At a soft wall it only starts to fade.', 'So the wave is longer and the energy lower.'],
  sim: { scenario: 'first', setup(s, $) { s.U = $.U; s.E = 0.3; }, read: () => ({}) },
  cases: [['lowest level', { n: 1, U: 5 }, { a: 'low' }]],
});
q('8', '6.2', 'fade', 2, {
  title: 'How far does it leak?', varies: 'the depth',
  vars: { U: range(3, 9, 0.5, 'eV'), E: range(0.3, 2, 0.1, 'eV') },
  derive: ($) => ({ k: kappa($.U - $.E) }),
  text: (T) => `An electron with an energy of ${T.E} eV sits in a well ${T.U} eV deep. Outside, its wave fades as e^(−x/δ) with δ = ħ/√(2m(U − E)). Find δ. The <i>chance</i> ψ² fades too. At 0.1 nm from the edge, what percentage of its value at the edge is left? Use ħc = 197.3 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('d', 'δ', 'nm', ($) => 1 / $.k, [[($) => 1 / kappa($.U), 'What counts is how much the electron lacks: U − E.'], [($) => 1 / kappa($.E), 'E gives the wave inside. Outside use U − E.']]),
    val('p', 'what is left of ψ², in percent', '%', ($) => 100 * exp(-0.2 * $.k), [[($) => 100 * exp(-0.1 * $.k), 'That is ψ. The chance goes as ψ², so the exponent doubles.']]),
  ],
  hints: ['√(2 mc² (U − E)) is in eV. Divide ħc by it.', 'ψ² fades as e^(−2x/δ).'],
  steps: ($) => [String.raw`$U-E = ${n3($.U - $.E)}$ eV`, String.raw`$\delta = \frac{197.3}{\sqrt{2\times511{,}000\times${n3($.U - $.E)}}} = ${n3(1 / $.k)}$ nm`, String.raw`$e^{-2\times0.1/${n3(1 / $.k)}} = ${n3(exp(-0.2 * $.k))}$`],
  second: ($) => { const k = kappaSi($.U - $.E); return { d: 1 / k, p: 100 * exp(-k * 0.1) ** 2 }; },
  cases: [['lacking 4 eV', { U: 5, E: 1 }, { d: 0.0976, p: 12.9 }]],
});
q('9', '6.3', 'tunnel', 1, {
  title: 'What does it pay?', kind: 'conceptual', varies: 'the barrier',
  vars: { w: choice(['gap', 'a gap of empty space between two metals'], ['oxide', 'a thin layer of oxide in a chip']) },
  text: (T) => `An electron of 5 eV tunnels through ${T.w}. To climb over, it would need 9 eV. What is its energy on the far side?`,
  parts: [pick('a', 'energy after', [
    ['same', '5 eV. Tunnelling costs nothing, but it seldom happens', 'The wave behind the barrier is lower. So the chance is smaller. Its wavelength, and so its energy, is the same.'],
    ['less', 'Less than 5 eV. It wore itself out in the barrier', 'The height of the wave fades and not its energy.'],
    ['nine', '9 eV. It borrowed what it needed', 'It never has 9 eV when you look at it on the far side.'],
    ['one', '1 eV', 'That mixes up the energy that it lacks with a loss.'],
  ], 'same')],
  hints: ['Which part of a wave tells its energy: its height or its wavelength?', 'Energy is conserved.'],
  steps: () => ['The barrier is only an electric hill. It takes nothing for good.', 'The height of the wave behind it is small, so few electrons get there. Each has all its energy.'],
  cases: [['a gap', { w: 'gap' }, { a: 'same' }]],
});
q('10', '6.3', 'tunnel', 2, {
  title: 'The needle moves', varies: 'the metal',
  vars: { phi: choice([4.5, 'tungsten, with a work function of 4.5 eV'], [5.1, 'gold, with a work function of 5.1 eV'], [4.0, 'a surface with a work function of 4 eV']), dd: range(0.03, 0.2, 0.01, 'nm') },
  derive: ($) => ({ k: kappa($.phi) }),
  text: (T) => `A needle hangs close above ${T.phi}. The tunnelling current goes as e^(−2κd), with κ = √(2mφ)/ħ. Find κ. By what factor does the current fall when the needle rises by ${T.dd} nm? Use ħc = 197.3 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('k', 'κ', '1/nm', ($) => $.k, [[($) => $.k * sqrt(2), 'Under the root stands 2m and not 4m.'], [($) => $.k / sqrt(2), 'Do not lose the 2 under the root.']]),
    val('f', 'factor by which it falls', '', ($) => exp(2 * $.k * $.dd), [[($) => exp($.k * $.dd), 'The current goes as ψ², so there is a 2 in the exponent.'], [($) => exp(-2 * $.k * $.dd), 'That is the share that is left. The factor of the fall is one over it.']]),
  ],
  hints: ['κ = √(2 mc² φ)/ħc.', 'The factor is e^(2κ × rise).'],
  steps: ($) => [String.raw`$\kappa = \frac{\sqrt{2\times511{,}000\times${$.phi}}}{197.3} = ${n3($.k)}$ per nm`, String.raw`$e^{2\times${n3($.k)}\times${$.dd}} = ${n3(exp(2 * $.k * $.dd))}$`],
  second: ($) => { const k = kappaSi($.phi); const T = (d) => barrier({ phi: $.phi, d }).T; return { k, f: T(1) / T(1 + $.dd) }; },
  cases: [['tungsten, 0.1 nm', { phi: 4.5, dd: 0.1 }, { k: 10.87, f: 8.79 }]],
});
q('11', '6.3', 'tunnel', 3, {
  title: 'How high is the step?', varies: 'the surface',
  vars: { w: choice(['gold', 'gold'], ['gr', 'platinum']), f: range(20, 400, 10, '') },
  derive: ($) => ({ phi: $.w === 'gold' ? 5.1 : 5.6, k: kappa($.w === 'gold' ? 5.1 : 5.6) }),
  text: (T, $) => `A needle moves over ${T.w} at a fixed height. It crosses the edge of a step one atom high, and the current becomes ${T.f} times as large. Take a wall height of φ = ${$.phi} eV. How high is the step? How much would the current change if the needle shook by 0.001 nm, in percent? Use κ = √(2mφ)/ħ, ħc = 197.3 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('h', 'height of the step', 'nm', ($) => log($.f) / (2 * $.k), [[($) => log($.f) / $.k, 'The current goes as e^(−2κd).'], [($) => Math.log10($.f) / (2 * $.k), 'Use the natural logarithm.']]),
    val('p', 'change from shaking', '%', ($) => 100 * (exp(0.002 * $.k) - 1), [[($) => 100 * (exp(0.001 * $.k) - 1), 'There is a 2 in the exponent.']], { tol: 0.03 }),
  ],
  hints: ['Solve e^(2κh) = the ratio.', 'For a tiny change, 2κ × 0.001 nm is nearly the share.'],
  steps: ($) => [String.raw`$\kappa = ${n3($.k)}$ per nm`, String.raw`$h = \frac{\ln ${$.f}}{2\times${n3($.k)}} = ${n3(log($.f) / (2 * $.k))}$ nm`, String.raw`$2\times${n3($.k)}\times0.001 = ${n3(0.002 * $.k)}$, or about ${n3(0.2 * $.k)}%. So heights of a few thousandths of a nanometre can be read.`],
  second: ($) => { const k = kappaSi($.phi); let [a, b] = [0, 1]; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (exp(2 * k * m) < $.f) a = m; else b = m; } return { h: a, p: 100 * (exp(2 * k * 0.001) - 1) }; },
  cases: [['gold, 100 times', { w: 'gold', f: 100 }, { h: 0.199, p: 2.34 }]],
});
q('12', '6.3', 'tunnel', 3, {
  title: 'A memory that leaks', varies: 'the layer',
  vars: { d: range(1.5, 3, 0.1, 'nm'), phi: choice([3, '3'], [3.2, '3.2'], [3.5, '3.5']) },
  derive: ($) => ({ k: kappa($.phi) }),
  text: (T) => `A memory chip keeps a bit as an electron on a tiny island. A wall of oxide ${T.d} nm thick holds it, ${T.phi} eV above its energy. It hits the wall 10¹⁵ times a second. Take the chance to get through as e^(−2κd) per hit. Find that chance, and the average time until it escapes. Use ħc = 197.3 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('T', 'chance per hit', '', ($) => exp(-2 * $.k * $.d), [[($) => exp(-$.k * $.d), 'The chance goes as ψ². Put a 2 in the exponent.']], { tol: 0.06 }),
    val('t', 'average time', 's', ($) => 1e-15 * exp(2 * $.k * $.d), [[($) => 1e15 * exp(-2 * $.k * $.d), 'That is the number of escapes in a second. Turn it over.'], [($) => 1e-15 * exp($.k * $.d), 'Use the chance for ψ².']], { tol: 0.06 }),
  ],
  hints: ['κ = √(2 mc² φ)/ħc comes out per nm.', 'Hits per second times chance per hit gives escapes per second.'],
  steps: ($) => [String.raw`$\kappa = ${n3($.k)}$ per nm, so $2\kappa d = ${n3(2 * $.k * $.d)}$`, String.raw`$T = e^{-${n3(2 * $.k * $.d)}} = ${n3(exp(-2 * $.k * $.d))}$`, String.raw`$t = \frac{1}{10^{15}\times${n3(exp(-2 * $.k * $.d))}} = ${n3(1e-15 * exp(2 * $.k * $.d))}$ s`, 'One nanometre more multiplies the time by many millions. So real memories use thicker layers.'],
  second: ($) => { const k = kappaSi($.phi); return { T: 10 ** ((-2 * k * $.d) / Math.LN10), t: 10 ** (-15 + (2 * k * $.d) / Math.LN10) }; },
  cases: [['2 nm and 3 eV', { d: 2, phi: 3 }, { T: 3.828e-16, t: 2.613 }]],
});
q('13', '6.4', 'numbers', 2, {
  title: 'Count the places', varies: 'the shell',
  vars: { n: choice([2, '2'], [3, '3'], [4, '4'], [5, '5']), l: choice([0, 's (l = 0)'], [1, 'p (l = 1)'], [2, 'd (l = 2)'], [3, 'f (l = 3)']) },
  valid: ($) => $.l < $.n,
  text: (T) => `How many electrons can have n = ${T.n} in one atom? How many of them have waves of the kind ${T.l}?`,
  parts: [
    val('N', 'places with this n', '', ($) => 2 * $.n ** 2, [[($) => $.n ** 2, 'Each wave has room for two electrons, with opposite spins.'], [($) => 2 * $.n, 'For each l there are 2l + 1 waves. Add them all.']], { tol: 0.001 }),
    val('k', 'places of this kind', '', ($) => 2 * (2 * $.l + 1), [[($) => 2 * $.l + 1, 'That counts the waves. Each has room for two electrons.']], { tol: 0.001 }),
  ],
  hints: ['l goes from 0 to n − 1. For each l, m goes from −l to l.', 'Then double for the two spins.'],
  steps: ($) => [String.raw`Kinds: $l=0$ to $${$.n - 1}$. Waves: ${Array.from({ length: $.n }, (_, i) => 2 * i + 1).join(' + ')} = ${$.n ** 2}.`, String.raw`Places: $2\times${$.n ** 2} = ${2 * $.n ** 2}$`, String.raw`With $l=${$.l}$: $2(2\times${$.l}+1) = ${2 * (2 * $.l + 1)}$`],
  second: ($) => { let [N, k] = [0, 0]; for (let l = 0; l < $.n; l++) for (let m = -l; m <= l; m++) for (let s = 0; s < 2; s++) { N++; if (l === $.l) k++; } return { N, k }; },
  cases: [['n = 3, d', { n: 3, l: 2 }, { N: 18, k: 10 }]],
});
q('14', '6.4', 'numbers', 2, {
  title: 'Which set is possible?', kind: 'conceptual', varies: 'the level',
  vars: { n: choice([2, '2'], [3, '3'], [4, '4']) },
  text: (T) => `An electron in hydrogen has n = ${T.n}. Which set of the other numbers can it have?`,
  parts: [pick('a', 'the set', [
    ['ok', 'l = 1, m = −1, spin up', 'l goes up to n − 1, and m goes from −l to l.'],
    ['l', 'l = 4, m = 0, spin up', 'l must be less than n.'],
    ['m', 'l = 1, m = 2, spin down', 'm cannot be larger than l.'],
    ['s', 'l = 0, m = 0, no spin', 'The spin is always there. It is up or down along any direction you measure.'],
  ], 'ok')],
  hints: ['Check l against n.', 'Then check m against l.'],
  steps: ($) => [String.raw`For $n=${$.n}$: $l$ from 0 to ${$.n - 1}, $m$ from $-l$ to $l$, and two spins.`],
  cases: [['n = 2', { n: 2 }, { a: 'ok' }]],
});
q('15', '6.4', 'cloud', 2, {
  title: 'How close to the nucleus?', varies: 'the distance',
  vars: { q: choice([0.5, 'half the Bohr radius'], [1, 'one Bohr radius'], [2, 'twice the Bohr radius'], [3, 'three times the Bohr radius']), who: choice(['h', 'a hydrogen atom in its ground state'], ['m', 'hydrogen in its lowest level']) },
  text: (T) => `The electron of ${T.who} can be anywhere. The chance to find it within a distance r of the nucleus is 1 − e^(−2s)(1 + 2s + 2s²), with s = r/a₀. Find the chance for ${T.q}, in percent. What is that distance in nm? Use a₀ = 0.0529 nm.`,
  parts: [
    val('p', 'chance inside', '%', ($) => 100 * (1 - exp(-2 * $.q) * (1 + 2 * $.q + 2 * $.q ** 2)), [[($) => 100 * exp(-2 * $.q) * (1 + 2 * $.q + 2 * $.q ** 2), 'That is the chance to find it farther out.'], [($) => 100 * (1 - exp(-2 * $.q)), 'Do not drop the bracket.']]),
    val('r', 'the distance', 'nm', ($) => $.q * P.A0, [[($) => 2 * $.q * P.A0 + P.A0, 'Multiply a₀ by the number given.']]),
  ],
  hints: ['Put the number in for s.', 'r = s × a₀.'],
  steps: ($) => [String.raw`$1-e^{-${2 * $.q}}(1+${2 * $.q}+${2 * $.q ** 2}) = ${n3(1 - exp(-2 * $.q) * (1 + 2 * $.q + 2 * $.q ** 2))}$`, String.raw`$r = ${n3($.q * P.A0)}$ nm`, 'Bohr put it at one exact radius. In truth that is only the most likely distance.'],
  second: ($) => { let s = 0; const N = 4000; const R = $.q * A0; for (let i = 0; i < N; i++) s += (radial['1s'](((i + 0.5) / N) * R, A0) * R) / N; return { p: 100 * s, r: R }; },
  cases: [['one Bohr radius', { q: 1, who: 'h' }, { p: 32.3, r: 0.0529 }]],
});
q('16', '6.4', 'spin', 2, {
  title: 'Flip a spin', varies: 'the magnet',
  vars: { w: choice(['lab', 'a laboratory magnet'], ['res', 'a spectrometer']), B: range(0.2, 3, 0.05, 'T') },
  text: (T) => `An electron sits in the field of ${T.w}, ${T.B} T. With its spin one way its energy is μB higher, and the other way μB lower. Here μ = 5.79 × 10⁻⁵ eV/T. What energy flips the spin? What frequency has a photon with that energy, in GHz? Use h = 4.136 × 10⁻¹⁵ eV s.`,
  parts: [
    val('E', 'energy to flip', 'eV', ($) => 2 * P.MUB * $.B, [[($) => P.MUB * $.B, 'From μB below to μB above is 2μB.']]),
    val('f', 'frequency', 'GHz', ($) => ((2 * P.MUB * $.B * P.QE) / P.H) / 1e9, [[($) => ((P.MUB * $.B * P.QE) / P.H) / 1e9, 'The step is 2μB.'], [($) => (2 * P.MUB * $.B * P.QE) / P.H, 'That is in Hz.']]),
  ],
  hints: ['How far apart are the two energies?', 'f = E/h.'],
  steps: ($) => [String.raw`$2\mu B = 2\times5.79\times10^{-5}\times${$.B} = ${n3(2 * P.MUB * $.B)}$ eV`, String.raw`$f = E/h = ${n3((2 * P.MUB * $.B * P.QE) / P.H / 1e9)}$ GHz. These are microwaves.`],
  second: ($) => { const mu = (QE * H) / (4 * PI * ME); return { E: (2 * mu * $.B) / QE, f: (2 * mu * $.B) / H / 1e9 }; },
  cases: [['1 T', { w: 'lab', B: 1 }, { E: 1.158e-4, f: 28 }]],
});
q('17', '6.5', 'pauli', 1, {
  title: 'Why not all in the lowest level?', kind: 'conceptual', varies: 'the element',
  vars: { w: choice(['lithium', 'lithium'], ['sodium', 'sodium']) },
  text: (T) => `Every electron in ${T.w} would have the least energy in the lowest level. Why do they not all go there?`,
  parts: [pick('a', 'the reason', [
    ['pauli', 'No two electrons in an atom can have the same four numbers, so each level soon is full', 'This is Pauli’s exclusion principle. The lowest level has two places.'],
    ['push', 'They repel each other, and that alone keeps them out', 'They do repel. But with that alone, all would still crowd into the lowest level.'],
    ['time', 'They have not had time to fall', 'They would fall in a tiny part of a second if there were room.'],
    ['charge', 'The nucleus can hold only two electrons', 'It holds as many as it has charges.'],
  ], 'pauli')],
  hints: ['How many places are there with n = 1?', 'What makes a place “taken”?'],
  steps: () => ['With n = 1 there is one wave, and two spins. So there are two places.', 'The third electron must go to n = 2. That is why lithium is larger than helium, and a metal.'],
  cases: [['lithium', { w: 'lithium' }, { a: 'pauli' }]],
});
q('18', '6.5', 'shells', 2, {
  title: 'How much nucleus does it feel?', varies: 'the element',
  vars: { Z: choice([3, 'Lithium (Z = 3)'], [11, 'Sodium (Z = 11)'], [12, 'Magnesium (Z = 12)'], [17, 'Chlorine (Z = 17)'], [19, 'Potassium (Z = 19)'], [13, 'Aluminum (Z = 13)']) },
  derive: ($) => ({ I: Number(FREE[$.Z - 1].toPrecision(4)), n: atom({ Z: $.Z }).top }),
  text: (T, $) => `${T.Z} has its outer electron in shell ${$.n}. It takes ${$.I} eV to free it. Use E = 13.6 eV × Z_eff²/n². What charge does that electron feel? How many of the other electrons hide the nucleus, in effect?`,
  parts: [
    val('z', 'charge it feels', '', ($) => $.n * sqrt($.I / P.RYD), [[($) => sqrt($.I / P.RYD), 'Its shell number n comes in too.'], [($) => ($.n * $.n * $.I) / P.RYD, 'Take the square root.']]),
    val('s', 'charges hidden', '', ($) => $.Z - $.n * sqrt($.I / P.RYD), [[($) => $.Z - 1, 'That would hold if the others hid all but one charge. Use your first answer.']]),
  ],
  hints: ['Solve for Z_eff: n √(I/13.6).', 'Hidden = Z − Z_eff.'],
  steps: ($) => { const z = $.n * sqrt($.I / P.RYD); return [String.raw`$Z_{\text{eff}} = ${$.n}\sqrt{${$.I}/13.6} = ${n3(z)}$`, String.raw`$${$.Z}-${n3(z)} = ${n3($.Z - z)}$, out of ${$.Z - 1} other electrons`]; },
  second: ($) => { let [a, b] = [0, 40]; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if ((RYD * m * m) / $.n ** 2 < $.I) a = m; else b = m; } return { z: a, s: $.Z - a }; },
  cases: [['sodium', { Z: 11 }, { z: 1.844, s: 9.156 }]],
});
q('19', '6.5', 'shells', 1, {
  title: 'Who gives it up first?', kind: 'conceptual', varies: 'the pair',
  vars: { p: choice(['na', 'neon (Z = 10) and sodium (Z = 11)'], ['k', 'argon (Z = 18) and potassium (Z = 19)']) },
  text: (T, $) => `Compare ${T.p}. The second has one more charge in its nucleus. Yet it gives up an electron ${$.p === 'na' ? 'four' : 'nearly four'} times as easily. Why?`,
  parts: [pick('a', 'the reason', [
    ['new', 'Its last electron sits in a new shell, farther out, with the full shells hiding the nucleus', 'It feels about two charges instead of many, from farther away.'],
    ['heavy', 'Its atoms are heavier', 'Weight has nothing to do with how hard an electron is held.'],
    ['metal', 'It is a metal, and metals have free electrons', 'This turns cause and effect round. It is a metal because its electron is loose.'],
    ['less', 'Its nucleus pulls more weakly', 'It pulls more strongly, by one charge.'],
  ], 'new')],
  hints: ['How many electrons fit before a row is full?', 'Where does the next one go?'],
  steps: () => ['Neon and argon end a row.', 'The next electron starts a new shell. There it is far out and well screened.'],
  cases: [['neon and sodium', { p: 'na' }, { a: 'new' }]],
});
q('20', '6.5', 'shells', 2, {
  title: 'Electrons in the outer shell', varies: 'the element',
  vars: { Z: choice([5, '5'], [7, '7'], [8, '8'], [15, '15'], [20, '20'], [34, '34'], [35, '35']) },
  derive: ($) => { const a = atom({ Z: $.Z }); return { outer: a.outer, top: a.top }; },
  text: (T) => `An atom has ${T.Z} electrons. The places fill in the order 1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p. What is the number n of its outer shell? How many electrons are in that shell?`,
  parts: [
    val('n', 'outer shell', '', ($) => $.top, [[($) => $.top - 1, 'Count again: s holds 2, p holds 6 and d holds 10.']], { tol: 0.001 }),
    val('k', 'electrons in it', '', ($) => $.outer, [[($) => $.outer + 2, 'Take away the full shells below. The two 1s electrons are not in the outer shell.'], [($) => 8 - $.outer, 'That is how many are missing to eight.']], { tol: 0.001 }),
  ],
  hints: ['s has 2 places, p has 6, d has 10.', 'Fill in order until the electrons are used up. Then look for the largest n.'],
  steps: ($) => [`Filling gives ${atom({ Z: $.Z }).sub.map((s) => `${s.name} with ${s.k}`).join(', ')}.`, `It is ${NAME[$.Z - 1]}: ${$.outer} in shell ${$.top}.`],
  second: ($) => { let k = $.Z; for (const c of [2, 8, 8]) if (k > c) k -= c; if ($.Z > 30) k -= 10; return { n: $.Z <= 2 ? 1 : $.Z <= 10 ? 2 : $.Z <= 18 ? 3 : 4, k }; },
  cases: [['oxygen', { Z: 8 }, { n: 2, k: 6 }], ['bromine', { Z: 35 }, { n: 4, k: 7 }]],
});

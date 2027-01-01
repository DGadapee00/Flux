/** Unit 7 bank: many particles. `second` finds each number another way, most often in SI or by adding up. */
import { CL, H, HC, MEC2, QE } from '@flux/subjects/physics/modern-light.js';
import { KEV, KJ, fermiOf, massOf } from '@flux/subjects/physics/modern-many.js';
import { bank, choice, n3, pick, range, val } from './kit.js';
import * as P from './printed.js';

const { list, q } = bank('u7');
export const U7 = list;
const { sqrt, PI, exp, log } = Math;
const ME = 9.1093837139e-31;
const AMU = 1.66053906892e-27;
const NA = 6.02214076e23;
const mass = (gas) => ({ nitrogen: 28, helium: 4, hydrogen: 2.02, carbon: 44 })[gas] * P.UKG;
const ave = (gas, T) => sqrt((8 * P.KJ * T) / (PI * mass(gas)));
const GAS = choice(['nitrogen', 'nitrogen (28 u)'], ['helium', 'helium (4.00 u)'], ['hydrogen', 'hydrogen (2.02 u)'], ['carbon', 'carbon dioxide (44 u)']);
const METAL = { copper: 8.47, silver: 5.86, gold: 5.9 };

q('1', '7.1', 'speeds', 1, {
  title: 'How fast is the air?', lab: 'gas-speeds', varies: 'the gas',
  vars: { gas: GAS, T: range(200, 900, 10, 'K') },
  text: (T) => `A bottle holds ${T.gas} at ${T.T} K. What is the average speed of its particles? Use v = √(8kT/πm), k = 1.381 × 10⁻²³ J/K and 1 u = 1.661 × 10⁻²⁷ kg.`,
  parts: [val('v', 'average speed', 'm/s', ($) => ave($.gas, $.T), [[($) => sqrt((3 * P.KJ * $.T) / mass($.gas)), 'That is the root of the mean square. It is 8% larger.'], [($) => sqrt((2 * P.KJ * $.T) / mass($.gas)), 'That is the most likely speed.']])],
  hints: ['First the mass in kg.', 'Then put it into the root.'],
  steps: ($) => [String.raw`$m = ${n3(mass($.gas))}$ kg`, String.raw`$v = \sqrt{\frac{8\times1.381\times10^{-23}\times${$.T}}{\pi\times${n3(mass($.gas))}}} = ${n3(ave($.gas, $.T))}$ m/s`],
  second: ($) => ({ v: sqrt((8 * 8.314462618 * $.T) / (PI * massOf($.gas) * NA)) }),
  sim: { scenario: 'air', setup(s, $) { s.gas = $.gas; s.T = $.T; }, read: (x) => ({ v: x.ave }) },
  cases: [['nitrogen at 300 K', { gas: 'nitrogen', T: 300 }, { v: 476 }]],
});
q('2', '7.1', 'speeds', 1, {
  title: 'Two gases in one room', kind: 'conceptual', varies: 'the pair',
  vars: { p: choice(['a', 'helium and some nitrogen'], ['b', 'neon and some oxygen']) },
  text: (T) => `A bottle holds some ${T.p}, at one temperature. Which particles have the larger average kinetic energy of flight?`,
  parts: [pick('a', 'the larger energy', [
    ['same', 'Neither. The averages are equal', 'The average is 3kT/2. The lighter ones make up for their mass with speed.'],
    ['light', 'The lighter ones, since they are faster', 'They are faster, by just enough to have the same energy.'],
    ['heavy', 'The heavier ones, since they have more mass', 'They have more mass and less speed.'],
  ], 'same')],
  hints: ['What does temperature measure?', 'Two things that trade energy for a long time end at the same average.'],
  steps: () => ['Collisions pass energy round until the averages are equal.', 'This is what equal temperature means.'],
  cases: [['helium and nitrogen', { p: 'a' }, { a: 'same' }]],
});
q('3', '7.1', 'speeds', 2, {
  title: 'Energy of one molecule', varies: 'the place',
  vars: { w: choice(['lung', 'In the air of an oven'], ['oven', 'In a gas flame'], ['space', 'In a thin cloud in space']), T: range(100, 2200, 50, 'K') },
  valid: ($) => ({ lung: $.T >= 300 && $.T <= 550, oven: $.T >= 1500, space: $.T <= 1000 })[$.w],
  text: (T) => `${T.w} the temperature is ${T.T} K. What is the average kinetic energy of a molecule’s flight, in eV? How many times would it have to be larger to lift a hydrogen atom by 10.2 eV? Use k = 8.617 × 10⁻⁵ eV/K.`,
  parts: [
    val('K', 'average energy', 'eV', ($) => 1.5 * P.KEV * $.T, [[($) => P.KEV * $.T, 'Flight in three directions gives 3/2 kT.']]),
    val('r', 'times larger', '', ($) => 10.2 / (1.5 * P.KEV * $.T), [[($) => 1.5 * P.KEV * $.T / 10.2, 'Turn it over.'], [($) => 10.2 / (P.KEV * $.T), 'Use the average, 3/2 kT.']]),
  ],
  hints: ['K = 3kT/2.', 'Then 10.2 eV over that.'],
  steps: ($) => [String.raw`$1.5\times8.617\times10^{-5}\times${$.T} = ${n3(1.5 * P.KEV * $.T)}$ eV`, String.raw`$10.2/${n3(1.5 * P.KEV * $.T)} = ${n3(10.2 / (1.5 * P.KEV * $.T))}$. So gas at this temperature does not glow by collisions.`],
  second: ($) => ({ K: (1.5 * KJ * $.T) / QE, r: (10.2 * QE) / (1.5 * KJ * $.T) }),
  cases: [['300 K', { w: 'lung', T: 300 }, { K: 0.03878, r: 263 }]],
});
q('4', '7.1', 'tail', 3, {
  title: 'A few degrees more', varies: 'the process',
  vars: { E: choice([0.5, 'Water dries from a cloth. Each molecule needs about 0.5 eV to leave'], [0.7, 'Food spoils by a reaction that needs 0.7 eV for each molecule'], [1.0, 'A plastic breaks down by a reaction that needs 1.0 eV for each molecule']), a: range(275, 295, 1, 'K'), d: range(8, 20, 1, 'K') },
  text: (T, $) => `${T.E}. The rate goes as e^(−E/kT). Find this factor at ${T.a} K. By what ratio does the rate grow if it gets ${T.d} K warmer? Use k = 8.617 × 10⁻⁵ eV/K.`,
  parts: [
    val('f', 'factor at the lower temperature', '', ($) => exp(-$.E / (P.KEV * $.a)), [[($) => exp(-$.E / (1.5 * P.KEV * $.a)), 'In the exponent stands kT itself.']], { tol: 0.04 }),
    val('r', 'ratio of the rates', '', ($) => exp(($.E / P.KEV) * (1 / $.a - 1 / ($.a + $.d))), [[($) => ($.a + $.d) / $.a, 'The rate does not go as T. It goes as e^(−E/kT).'], [($) => exp(-($.E / P.KEV) * (1 / $.a - 1 / ($.a + $.d))), 'Turn it over: it gets faster.']]),
  ],
  hints: ['Work out E/kT first. It has no unit.', 'The ratio is e to the difference of the two exponents.'],
  steps: ($) => { const x = $.E / P.KEV / $.a; const y = $.E / P.KEV / ($.a + $.d); return [String.raw`$E/kT = ${n3(x)}$, and $e^{-${n3(x)}} = ${n3(exp(-x))}$`, String.raw`Warmer: $E/kT = ${n3(y)}$`, String.raw`Ratio: $e^{${n3(x)}-${n3(y)}} = ${n3(exp(x - y))}$`, 'The average energy grew by a few percent. The tail grew far more.']; },
  second: ($) => { const J = $.E * QE; return { f: exp(-J / (KJ * $.a)), r: exp((J * $.d) / (KJ * $.a * ($.a + $.d))) }; },
  cases: [['0.5 eV, 290 K and 10 K', { E: 0.5, a: 290, d: 10 }, { f: 2.044e-9, r: 1.949 }]],
});
q('5', '7.2', 'fermi', 1, {
  title: 'Is the state taken?', lab: 'occupancy', varies: 'the metal and the side',
  vars: { s: choice([1, 'above'], [-1, 'below']), E: range(0.02, 0.2, 0.01, 'eV'), T: range(200, 1200, 50, 'K') },
  text: (T) => `In a metal at ${T.T} K, a state for one electron lies ${T.E} eV ${T.s} the chemical potential μ. What is the chance that it is filled? Use k = 8.617 × 10⁻⁵ eV/K.`,
  parts: [val('n', 'chance that it is filled', '', ($) => 1 / (exp(($.s * $.E) / (P.KEV * $.T)) + 1), [[($) => 1 / (exp((-$.s * $.E) / (P.KEV * $.T)) + 1), 'That is the chance that it is empty. Watch the sign of E − μ.'], [($) => exp((-$.s * $.E) / (P.KEV * $.T)), 'That is the classical rule. Electrons need the +1.']])],
  hints: ['x = (E − μ)/kT. It is negative below μ.', 'n = 1/(eˣ + 1).'],
  steps: ($) => { const x = ($.s * $.E) / (P.KEV * $.T); return [String.raw`$kT = ${n3(P.KEV * $.T)}$ eV, so $x = ${n3(x)}$`, String.raw`$\frac{1}{e^{${n3(x)}}+1} = ${n3(1 / (exp(x) + 1))}$`]; },
  second: ($) => { const w = exp((-$.s * $.E * QE) / (KJ * $.T)); return { n: w / (1 + w) }; },
  sim: { scenario: 'metal', setup(s, $) { s.E = $.s * $.E; s.T = $.T; s.kind = 'fermi'; }, read: (x) => ({ n: x.n }) },
  cases: [['0.05 eV above at 300 K', { s: 1, E: 0.05, T: 300 }, { n: 0.1263 }]],
});
q('6', '7.2', 'fermi', 3, {
  title: 'How high is the sea?', varies: 'the metal',
  vars: { m: choice(['copper', 'copper'], ['silver', 'silver'], ['gold', 'gold']), T: range(250, 400, 10, 'K') },
  derive: ($) => ({ n: METAL[$.m] }),
  text: (T, $) => `In ${T.m} there are ${$.n} × 10²² free electrons in a cm³. They fill the lowest states up to the Fermi energy, E = (ħc)²(3π²n)^(2/3)/(2mc²). Find it. Find the speed of the fastest electrons as a share of c. Use ħc = 197.3 eV nm and mc² = 511,000 eV. Then find kT at ${T.T} K as a percentage of the Fermi energy, with k = 8.617 × 10⁻⁵ eV/K.`,
  parts: [
    val('E', 'Fermi energy', 'eV', ($) => fermiOf($.n * 1e22), [[($) => fermiOf($.n * 1e22) * 2 ** (2 / 3), 'Each state of motion holds two electrons. The 3 in 3π² has that in it.']]),
    val('b', 'highest speed', 'c', ($) => sqrt((2 * fermiOf($.n * 1e22)) / P.MEC2), [[($) => sqrt(fermiOf($.n * 1e22) / P.MEC2), 'K = mv²/2, so v² = 2K/m.']]),
    val('p', 'kT against it', '%', ($) => (100 * P.KEV * $.T) / fermiOf($.n * 1e22), [[($) => (P.KEV * $.T) / fermiOf($.n * 1e22), 'That is the share. For a percentage, multiply by 100.']]),
  ],
  hints: ['1 cm³ is 10²¹ nm³. So n is tens of electrons in a nm³.', 'β = √(2E/mc²).'],
  steps: ($) => { const d = $.n * 10; const kf = (3 * PI * PI * d) ** (1 / 3); const E = fermiOf($.n * 1e22); return [String.raw`$n = ${n3(d)}$ per nm³, so $(3\pi^2n)^{1/3} = ${n3(kf)}$ per nm`, String.raw`$E = \frac{(197.3\times${n3(kf)})^2}{2\times511{,}000} = ${n3(E)}$ eV`, String.raw`$v/c = \sqrt{2\times${n3(E)}/511{,}000} = ${n3(sqrt((2 * E) / P.MEC2))}$`, String.raw`$kT = ${n3(P.KEV * $.T)}$ eV, which is ${n3((100 * P.KEV * $.T) / E)}%`]; },
  second: ($) => { const hb = H / (2 * PI); const p = hb * (3 * PI * PI * $.n * 1e28) ** (1 / 3); const J = (p * p) / (2 * ME); return { E: J / QE, b: p / ME / CL, p: (100 * KJ * $.T) / J }; },
  cases: [['copper at 300 K', { m: 'copper', T: 300 }, { E: 7.03, b: 0.005246, p: 0.3676 }]],
});
q('7', '7.2', 'fermi', 2, {
  title: 'Lazy electrons', kind: 'conceptual', varies: 'the metal',
  vars: { m: choice(['cu', 'copper'], ['ag', 'silver']) },
  text: (T) => `A piece of ${T.m} has about one free electron for each atom. If they acted like a gas, heating the metal would cost half as much again. In fact the electrons take almost no heat. Why?`,
  parts: [pick('a', 'the reason', [
    ['full', 'Most of them have only filled states within reach, so they cannot take a little energy', 'kT is less than 1% of the depth of the sea. Only those near the top find an empty state.'],
    ['light', 'They are too light to hold energy', 'In a gas the average energy does not depend on the mass.'],
    ['bound', 'They are bound to their atoms', 'Then the metal would not conduct.'],
    ['fast', 'They are at rest when the metal is cold', 'They are fast even at zero temperature. They have no room to be slow.'],
  ], 'full')],
  hints: ['How much energy can warmth offer one electron?', 'What does an electron deep in the sea find at that much more energy?'],
  steps: () => ['To take up kT, an electron needs an empty state a distance kT higher.', 'Deep in the sea those are all taken. Only a share of about kT/E_F can move.'],
  cases: [['copper', { m: 'cu' }, { a: 'full' }]],
});
q('8', '7.2', 'bose', 1, {
  title: 'Who may share a state?', kind: 'conceptual', varies: 'the particle',
  vars: { p: choice(['photon', 'photons'], ['electron', 'electrons'], ['proton', 'protons'], ['he4', 'helium-4 atoms, each built of 2 protons, 2 neutrons and 2 electrons']) },
  text: (T) => `Take many ${T.p}. Can any number of them be in one and the same state?`,
  parts: [pick('a', 'the answer', [
    ['yes', 'Yes. They are bosons', 'Photons are bosons. So is anything built of an even number of spin-½ particles.'],
    ['no', 'No. They are fermions, and one state holds one', 'Electrons, protons and neutrons have spin ½. They obey Pauli’s rule.'],
    ['two', 'Two at most', 'Two electrons fit in one wave because their spins differ. That makes two states.'],
  ], ($) => (['photon', 'he4'].includes($.p) ? 'yes' : 'no'))],
  hints: ['Electrons, protons and neutrons are fermions.', 'For a compound, count them. An even number makes a boson.'],
  steps: ($) => [$.p === 'he4' ? 'Six spin-½ particles: an even number. So the atom is a boson. At 2 K liquid helium-4 shows it: part of it flows without friction.' : $.p === 'photon' ? 'Photons are bosons. That is what makes a laser beam possible.' : 'Spin ½ makes a fermion.'],
  cases: [['photons', { p: 'photon' }, { a: 'yes' }], ['electrons', { p: 'electron' }, { a: 'no' }]],
});
q('9', '7.2', 'bose', 2, {
  title: 'Photons in one state', varies: 'the light',
  vars: { w: choice(['star', 'the surface of a star'], ['spark', 'an electric spark'], ['arc', 'the middle of a welding arc']), T: range(4500, 9000, 100, 'K'), nm: choice([1000, '1000'], [1500, '1500'], [3000, '3000']) },
  derive: ($) => ({ x: P.HC / $.nm / (P.KEV * $.T) }),
  text: (T) => `At ${T.w} it is ${T.T} K. Think of the light there at ${T.nm} nm. Photons have μ = 0. What is hf/kT? How many photons are there on average in one state? Use hc = 1240 eV nm and k = 8.617 × 10⁻⁵ eV/K.`,
  parts: [
    val('x', 'hf/kT', '', ($) => $.x, [[($) => 1 / $.x, 'Turn it over.']]),
    val('n', 'mean number', '', ($) => 1 / (exp($.x) - 1), [[($) => 1 / (exp($.x) + 1), 'Photons are bosons. The sign is minus.'], [($) => exp(-$.x), 'The classical rule is only right for large x.']], { tol: 0.03 }),
  ],
  hints: ['hf = 1240/λ in eV.', 'n = 1/(eˣ − 1).'],
  steps: ($) => [String.raw`$hf = ${n3(P.HC / $.nm)}$ eV and $kT = ${n3(P.KEV * $.T)}$ eV`, String.raw`$x = ${n3($.x)}$`, String.raw`$n = \frac{1}{e^{${n3($.x)}}-1} = ${n3(1 / (exp($.x) - 1))}$. In a laser beam it can be many millions.`],
  second: ($) => { const x = (H * CL) / ($.nm * 1e-9 * KJ * $.T); let s = 0; for (let k = 1; k < 400; k++) s += exp(-k * x); return { x, n: s }; },
  valid: ($) => $.x < 3,
  cases: [['1000 nm at 5800 K', { w: 'star', T: 5800, nm: 1000 }, { x: 2.481, n: 0.0913 }]],
});
q('10', '7.2', 'bose', 3, {
  title: 'Cold enough to merge', varies: 'the atoms',
  vars: { a: choice([86.91, 'rubidium-87 atoms (86.9 u)'], [22.99, 'sodium-23 atoms (23.0 u)']), nK: range(80, 600, 10, 'nK') },
  derive: ($) => { const m = $.a * AMU; return { m, lam: P.H / sqrt(2 * PI * m * P.KJ * $.nK * 1e-9) }; },
  text: (T) => `A cloud of ${T.a} in a magnetic trap is cooled to ${T.nK} nK. Find the typical length of an atom’s wave, λ = h/√(2πmkT), in nm. The atoms fall into one state when there are 2.61 of them in a cube of side λ. How many atoms in a cm³ is that? Use h = 6.626 × 10⁻³⁴ J s, k = 1.381 × 10⁻²³ J/K and 1 u = 1.661 × 10⁻²⁷ kg.`,
  parts: [
    val('l', 'length of the wave', 'nm', ($) => $.lam * 1e9, [[($) => ($.lam * 1e9) / sqrt(1000), 'nK is 10⁻⁹ K.'], [($) => $.lam * 1e9 * sqrt(2 * PI), 'The 2π belongs under the root.']]),
    val('n', 'atoms in a cm³', '', ($) => (2.61 / $.lam ** 3) * 1e-6, [[($) => 2.61 / $.lam ** 3, 'That is for a m³.'], [($) => (1 / $.lam ** 3) * 1e-6, 'The number in the cube is 2.61.']], { tol: 0.04 }),
  ],
  hints: ['m = mass in u × 1.661 × 10⁻²⁷ kg.', 'n = 2.61/λ³. A m³ is 10⁶ cm³.'],
  steps: ($) => [String.raw`$m = ${n3($.m)}$ kg and $kT = ${n3(P.KJ * $.nK * 1e-9)}$ J`, String.raw`$\lambda = ${n3($.lam * 1e9)}$ nm`, String.raw`$n = 2.61/\lambda^3 = ${n3((2.61 / $.lam ** 3) * 1e-6)}$ per cm³. That is a hundred thousand times thinner than air, or more.`],
  second: ($) => { const T = $.nK * 1e-9; const mc2 = ($.a * 931494102.4); const l = HC / sqrt(2 * PI * mc2 * KEV * T); return { l, n: 2.61 / (l * 1e-7) ** 3 }; },
  cases: [['rubidium at 170 nK', { a: 86.91, nK: 170 }, { l: 454, n: 2.79e13 }]],
});
q('11', '7.3', 'laser', 1, {
  title: 'Why not with heat?', kind: 'conceptual', varies: 'the source',
  vars: { w: choice(['oven', 'put it in a very hot oven'], ['flame', 'hold it in a flame']) },
  text: (T) => `Someone wants to lift the atoms in a laser rod with heat alone, and plans to ${T.w}. Can this put more atoms in the upper level than in the lower?`,
  parts: [pick('a', 'the answer', [
    ['no', 'No. With heat the upper level always has fewer, at any temperature', 'The ratio is e^(−E/kT). It is less than one however large T is.'],
    ['hot', 'Yes, if it is hot enough', 'As T grows, the ratio comes close to one. It never passes it.'],
    ['long', 'Yes, if one waits long enough', 'Waiting brings the ratio to e^(−E/kT) and no further.'],
  ], 'no')],
  hints: ['Look at e^(−E/kT) for a huge T.', 'Can it be more than 1?'],
  steps: () => ['Warmth can at best fill both levels equally.', 'So a laser must be pumped another way: with a flash of light, a current or collisions, and through a third level.'],
  cases: [['the oven', { w: 'oven' }, { a: 'no' }]],
});
q('12', '7.3', 'tail', 2, {
  title: 'Lifted by warmth alone', varies: 'the light',
  vars: { nm: choice([694.3, 'A ruby laser gives light of 694.3 nm. Its atoms fall to the ground level'], [10600, 'A carbon dioxide laser gives light of 10,600 nm'], [1064, 'A glass laser gives light of 1064 nm']), T: range(290, 600, 10, 'K') },
  derive: ($) => ({ x: P.HC / $.nm / (P.KEV * $.T) }),
  text: (T) => `${T.nm}. Switch off the pump, and let all of it be at ${T.T} K. How far apart are the two levels of this light, in eV? For each atom in the lower level, how many are in the upper one? Use hc = 1240 eV nm and k = 8.617 × 10⁻⁵ eV/K.`,
  parts: [
    val('E', 'distance of the levels', 'eV', ($) => P.HC / $.nm, [[($) => $.nm / P.HC, 'E = hc/λ.']]),
    val('r', 'upper for each lower', '', ($) => exp(-$.x), [[($) => exp($.x), 'Warmth leaves the upper level emptier. The sign is minus.'], [($) => 1 / $.x, 'The ratio is an exponential.']], { tol: 0.06 }),
  ],
  hints: ['E = 1240/λ.', 'The ratio is e^(−E/kT).'],
  steps: ($) => [String.raw`$E = 1240/${$.nm} = ${n3(P.HC / $.nm)}$ eV`, String.raw`$E/kT = ${n3($.x)}$`, String.raw`$e^{-${n3($.x)}} = ${n3(exp(-$.x))}$`],
  second: ($) => { const J = (H * CL) / ($.nm * 1e-9); return { E: J / QE, r: 10 ** (-J / (KJ * $.T) / Math.LN10) }; },
  cases: [['ruby at 300 K', { nm: 694.3, T: 300 }, { E: 1.786, r: 1e-30 }]],
});
q('13', '7.3', 'laser', 3, {
  title: 'When does it start?', varies: 'the rod',
  vars: { c: choice(['r', 'A red laser rod'], ['g', 'A cell of glowing dye']), L: range(5, 40, 1, 'cm'), R: choice([50, '50'], [80, '80'], [90, '90'], [95, '95']), g: range(0.02, 0.12, 0.01, 'per cm') },
  text: (T) => `${T.c} is ${T.L} cm long. One mirror sends back everything, the other ${T.R}%. Light grows by the factor e^(gL) in one pass. What g is needed for the light to hold steady? The pump gives g = ${T.g} per cm. By what factor does the light change in one round trip?`,
  parts: [
    val('g', 'g needed', '1/cm', ($) => log(100 / $.R) / (2 * $.L), [[($) => log(100 / $.R) / $.L, 'In a round trip the light goes through twice.'], [($) => log($.R) / (2 * $.L), 'R is a share: use R/100, and then 1/R.']]),
    val('f', 'factor for a round trip', '', ($) => ($.R / 100) * exp(2 * $.g * $.L), [[($) => exp(2 * $.g * $.L), 'Some light leaves through the mirror.'], [($) => ($.R / 100) * exp($.g * $.L), 'There and back is two passes.']]),
  ],
  valid: ($) => 2 * $.g * $.L < 4,
  hints: ['Steady means R e^(2gL) = 1.', 'Take the logarithm.'],
  steps: ($) => [String.raw`$g = \frac{\ln(1/${$.R / 100})}{2\times${$.L}} = ${n3(log(100 / $.R) / (2 * $.L))}$ per cm`, String.raw`$${$.R / 100}\times e^{2\times${$.g}\times${$.L}} = ${n3(($.R / 100) * exp(2 * $.g * $.L))}$`, ($.R / 100) * exp(2 * $.g * $.L) > 1 ? 'It is more than 1, so the light grows.' : 'It is less than 1, so the light dies out.'],
  second: ($) => { let [a, b] = [0, 2]; for (let i = 0; i < 60; i++) { const g = (a + b) / 2; if (($.R / 100) * exp(2 * g * $.L) < 1) a = g; else b = g; } let I = $.R / 100; const N = 20000; for (let i = 0; i < 2 * N; i++) { const h = $.L / N; I += h * $.g * (I + (h / 2) * $.g * I); } return { g: a, f: I }; },
  cases: [['10 cm, 50%, 0.1 per cm', { c: 'r', L: 10, R: 50, g: 0.1 }, { g: 0.03466, f: 3.69 }]],
});
q('14', '7.3', 'laser', 2, {
  title: 'Count the photons in a pulse', varies: 'the laser',
  vars: { nm: choice([694.3, 'a ruby laser at 694.3 nm'], [1064, 'a laser at 1064 nm'], [532, 'a green laser at 532 nm']), mJ: range(10, 900, 10, 'mJ'), us: range(50, 900, 50, 'µs') },
  text: (T) => `One pulse of ${T.nm} carries ${T.mJ} mJ and lasts ${T.us} µs. How many photons are in it? What is the power during the pulse, in W? Use hc = 1240 eV nm and 1 eV = 1.602 × 10⁻¹⁹ J.`,
  parts: [
    val('N', 'photons', '', ($) => ($.mJ * 1e-3) / ((P.HC / $.nm) * P.QE), [[($) => ($.mJ * 1e-3) / (P.HC / $.nm), 'Turn the photon’s energy into joules.']], { tol: 0.03 }),
    val('P', 'power', 'W', ($) => ($.mJ * 1000) / $.us, [[($) => $.mJ / $.us, 'mJ over µs gives kW.'], [($) => $.mJ * $.us * 1e-9, 'Divide by the time.']]),
  ],
  valid: ($) => $.mJ !== 1000,
  hints: ['Energy of the pulse over energy of a photon.', 'P = E/t.'],
  steps: ($) => [String.raw`One photon: $1240/${$.nm} = ${n3(P.HC / $.nm)}$ eV $= ${n3((P.HC / $.nm) * P.QE)}$ J`, String.raw`$N = ${n3(($.mJ * 1e-3) / ((P.HC / $.nm) * P.QE))}$`, String.raw`$P = \frac{${n3($.mJ / 1000)}}{${n3($.us * 1e-6)}} = ${n3(($.mJ * 1000) / $.us)}$ W`],
  second: ($) => ({ N: ($.mJ * 1e-3 * $.nm * 1e-9) / (H * CL), P: ($.mJ * 1e-3) / ($.us * 1e-6) }),
  cases: [['ruby, 100 mJ in 500 µs', { nm: 694.3, mJ: 100, us: 500 }, { N: 3.495e17, P: 200 }]],
});
q('15', '7.3', 'laser', 1, {
  title: 'What is special about the twin?', kind: 'conceptual', varies: 'the event',
  vars: { w: choice(['ruby', 'chromium atom in a ruby'], ['neon', 'neon atom in a gas laser']) },
  text: (T) => `A photon passes a lifted ${T.w}. Its energy just fits the jump. The atom falls and gives off a second photon. How does the second one compare with the first?`,
  parts: [pick('a', 'the second photon', [
    ['same', 'Same color, same direction, and in step with it', 'This is stimulated emission. It is what makes the beam narrow and pure.'],
    ['random', 'Same color, but in any direction', 'That is so when an atom falls by itself, with no photon passing.'],
    ['double', 'It has twice the energy', 'It has the energy of the jump.'],
    ['eats', 'There is no second one. The first is taken in', 'That happens with an atom in the lower level.'],
  ], 'same')],
  hints: ['Photons are bosons.', 'Bosons tend to go where others of their kind already are.'],
  steps: () => ['An atom can fall by itself, in any direction. Or a passing photon can set it off.', 'The second way makes a copy. Many rounds of copies make a beam.'],
  cases: [['ruby', { w: 'ruby' }, { a: 'same' }]],
});
q('16', '7.4', 'gap', 1, {
  title: 'Color of an LED', varies: 'the crystal',
  vars: { E: choice([1.43, 'gallium arsenide, with a gap of 1.43 eV'], [2.26, 'gallium phosphide, with a gap of 2.26 eV'], [3.4, 'gallium nitride, with a gap of 3.4 eV'], [1.9, 'a mixed crystal with a gap of 1.9 eV']) },
  text: (T) => `An LED is made of ${T.E}. An electron falls across the gap and gives off one photon. What is its wavelength? Use hc = 1240 eV nm.`,
  parts: [val('l', 'wavelength', 'nm', ($) => P.HC / $.E, [[($) => P.HC * $.E, 'Divide hc by the energy.'], [($) => P.HC / (2 * $.E), 'One photon takes the whole gap.']])],
  hints: ['The photon’s energy is the gap.', 'λ = 1240/E.'],
  steps: ($) => [String.raw`$\lambda = 1240/${$.E} = ${n3(P.HC / $.E)}$ nm${{ 1.43: ': infrared, as in a remote control', 2.26: ': green', 3.4: ': ultraviolet. Mixed with indium it gives blue', 1.9: ': red' }[$.E]}.`],
  second: ($) => ({ l: ((H * CL) / ($.E * QE)) * 1e9 }),
  cases: [['gallium phosphide', { E: 2.26 }, { l: 548.6 }]],
});
q('17', '7.4', 'gap', 2, {
  title: 'See-through or not?', kind: 'conceptual', varies: 'the crystal',
  vars: { c: choice(['dia', 'diamond, with a gap of 5.5 eV'], ['si', 'silicon, with a gap of 1.14 eV'], ['ge', 'germanium, with a gap of 0.67 eV']) },
  text: (T) => `Visible light has 1.7 to 3.3 eV. What does a thick piece of pure ${T.c}, do with it?`,
  parts: [pick('a', 'what happens', [
    ['clear', 'It lets all of it through. It is clear', 'No visible photon can lift an electron over such a gap.'],
    ['dark', 'It takes all of it in. It looks dark and shiny', 'Every visible photon has more than enough for the gap.'],
    ['red', 'It takes in the blue and lets the red through', 'That needs a gap between 1.7 and 3.3 eV.'],
  ], ($) => ($.c === 'dia' ? 'clear' : 'dark'))],
  hints: ['Compare the gap with the smallest and the largest energy of visible photons.', 'A photon is taken in if it has at least the gap.'],
  steps: ($) => [$.c === 'dia' ? '5.5 eV is more than 3.3 eV. Nothing visible is taken in.' : 'The gap is below 1.7 eV. So every visible photon can lift an electron. Infrared with less than the gap goes through.'],
  cases: [['diamond', { c: 'dia' }, { a: 'clear' }], ['silicon', { c: 'si' }, { a: 'dark' }]],
});
q('18', '7.4', 'carriers', 3, {
  title: 'Warm a pure crystal', varies: 'the crystal',
  vars: { E: choice([1.14, 'silicon, with a gap of 1.14 eV'], [0.67, 'germanium, with a gap of 0.67 eV'], [1.43, 'gallium arsenide, with a gap of 1.43 eV']), a: range(280, 310, 5, 'K'), d: range(20, 80, 5, 'K') },
  derive: ($) => ({ b: $.a + $.d }),
  text: (T, $) => `The number of free electrons in a pure crystal goes as T^(3/2) e^(−gap/2kT). Take ${T.E}, and warm it from ${T.a} K to ${$.b} K, that is by ${T.d} K. By what factor does the exponential part alone grow? By what factor does the number of free electrons grow? Use k = 8.617 × 10⁻⁵ eV/K.`,
  parts: [
    val('e', 'the exponential part', '', ($) => exp(($.E / 2 / P.KEV) * (1 / $.a - 1 / $.b)), [[($) => exp(($.E / P.KEV) * (1 / $.a - 1 / $.b)), 'Half the gap stands in the exponent, since each jump makes a pair.'], [($) => exp(-($.E / 2 / P.KEV) * (1 / $.a - 1 / $.b)), 'It grows with warmth. Check the sign.']], { tol: 0.03 }),
    val('n', 'the number', '', ($) => ($.b / $.a) ** 1.5 * exp(($.E / 2 / P.KEV) * (1 / $.a - 1 / $.b)), [[($) => ($.b / $.a) * exp(($.E / P.KEV) * (1 / $.a - 1 / $.b)), 'The power is 3/2, and half the gap stands in the exponent.']], { tol: 0.03 }),
  ],
  hints: ['Work out gap/2kT at both temperatures.', 'Then multiply by (T₂/T₁)^1.5.'],
  steps: ($) => { const x = $.E / 2 / P.KEV / $.a; const y = $.E / 2 / P.KEV / $.b; return [String.raw`Exponents: $${n3(x)}$ and $${n3(y)}$`, String.raw`$e^{${n3(x - y)}} = ${n3(exp(x - y))}$`, String.raw`$(${$.b}/${$.a})^{1.5} = ${n3(($.b / $.a) ** 1.5)}$, so the number grows ${n3(($.b / $.a) ** 1.5 * exp(x - y))} times`]; },
  second: ($) => { const f = (T) => exp((-$.E * QE) / (2 * KJ * T)); return { e: f($.b) / f($.a), n: sqrt((($.b ** 3 * f($.b) ** 2)) / ($.a ** 3 * f($.a) ** 2)) }; },
  cases: [['silicon from 300 to 350 K', { E: 1.14, a: 300, d: 50 }, { e: 23.3, n: 29.4 }]],
});
q('19', '7.4', 'carriers', 2, {
  title: 'A pinch of something else', varies: 'the foreign atom',
  vars: { t: choice(['P', 'phosphorus, which has one outer electron more than silicon'], ['B', 'boron, which has one outer electron less than silicon']), e: choice([14, '10¹⁴'], [15, '10¹⁵'], [16, '10¹⁶'], [17, '10¹⁷']), m: choice([1, '1'], [2, '2'], [5, '5']) },
  derive: ($) => ({ N: $.m * 10 ** $.e }),
  text: (T) => `Silicon at 300 K has 9.65 × 10⁹ free electrons in a cm³, and as many holes. Now ${T.m} × ${T.e} atoms in a cm³ are replaced by ${T.t}. Every one of them gives or takes one electron. How many carriers of the common kind are there in a cm³? How many of the rare kind? Which kind is common?`,
  parts: [
    val('c', 'common kind', 'per cm³', ($) => $.N, [[($) => 2 * $.N, 'Each foreign atom gives one.']]),
    val('r', 'rare kind', 'per cm³', ($) => 9.65e9 ** 2 / $.N, [[() => 9.65e9, 'The product np stays at nᵢ². So the rare kind gets rarer.'], [($) => 9.65e9 / $.N, 'Square the first number.']]),
    pick('k', 'the common kind', [['e', 'electrons', 'Phosphorus gives one electron too many. This is n-type.'], ['h', 'holes', 'Boron leaves one electron missing. This is p-type.']], ($) => ($.t === 'P' ? 'e' : 'h')),
  ],
  hints: ['There are far more foreign atoms than carriers in pure silicon.', 'np = nᵢ².'],
  steps: ($) => [String.raw`Common: $${n3($.N)}$ per cm³, one for each foreign atom`, String.raw`Rare: $\frac{(9.65\times10^9)^2}{${n3($.N)}} = ${n3(9.65e9 ** 2 / $.N)}$ per cm³`, $.t === 'P' ? 'Phosphorus gives electrons: n-type.' : 'Boron takes electrons and leaves holes: p-type.'],
  second: ($) => { const ni = 9.65e9; const c = $.N / 2 + sqrt(($.N / 2) ** 2 + ni * ni); return { c, r: (ni / c) * ni }; },
  cases: [['10¹⁶ of phosphorus', { t: 'P', e: 16, m: 1 }, { c: 1e16, r: 9312, k: 'e' }]],
});
q('20', '7.4', 'carriers', 1, {
  title: 'Warm a metal, warm a semiconductor', kind: 'conceptual', varies: 'the order',
  vars: { o: choice(['m', 'a copper wire'], ['s', 'a rod of pure silicon']) },
  text: (T) => `You warm ${T.o}. What happens to how well it conducts, and why?`,
  parts: [pick('a', 'what happens', [
    ['worse', 'It conducts worse. The number of free electrons stays, and they bump into the shaking atoms more', 'That is how a metal behaves.'],
    ['better', 'It conducts better. Warmth lifts many more electrons over the gap', 'That is how a pure semiconductor behaves. The extra carriers far outweigh the extra bumps.'],
    ['same', 'Nothing changes', 'Metals and semiconductors both change, in opposite ways.'],
  ], ($) => ($.o === 'm' ? 'worse' : 'better'))],
  hints: ['Is there a gap to cross?', 'Does warmth change the number of free charges, or only how freely they move?'],
  steps: ($) => [$.o === 'm' ? 'A metal has all its free electrons already. Warmth only adds bumps.' : 'In silicon 50 degrees more make about 30 times as many carriers.'],
  cases: [['copper', { o: 'm' }, { a: 'worse' }], ['silicon', { o: 's' }, { a: 'better' }]],
});

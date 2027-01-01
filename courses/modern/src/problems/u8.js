/** Unit 8 bank: nuclei and particles. `second` finds each number another way, most often in SI or step by step. */
import { KE2 } from '@flux/subjects/physics/modern-atoms.js';
import { CL, QE } from '@flux/subjects/physics/modern-light.js';
import { AMU, ISO, MU, YEARS, bestZ, bindingOf, hadron } from '@flux/subjects/physics/modern-nuclei.js';
import { bank, choice, n3, pick, range, val } from './kit.js';
import * as P from './printed.js';

const { list, q } = bank('u8');
export const U8 = list;
const { PI, LN2, log, cbrt, exp } = Math;
const UKG = 1.66053906892e-27;
const NA = 6.02214076e23;
const toMeV = (u) => (u * UKG * CL * CL) / QE / 1e6;
const ATOM = { He4: [4, 2, 'helium-4', 4.002603], Fe56: [56, 26, 'iron-56', 55.934936], H3: [3, 1, 'tritium', 3.016049], U235: [235, 92, 'uranium-235', 235.043928], H2: [2, 1, 'deuterium', 2.014102] };
const parts = (k) => ATOM[k][1] * MU.H1 + (ATOM[k][0] - ATOM[k][1]) * MU.n;

q('1', '8.1', 'radius', 1, {
  title: 'How large is the nucleus?', varies: 'the nucleus',
  vars: { A: choice([12, 'carbon-12'], [27, 'aluminum-27'], [56, 'iron-56'], [120, 'tin-120'], [197, 'gold-197'], [238, 'uranium-238']) },
  text: (T) => `What is the radius of a nucleus of ${T.A}? Use R = 1.2 fm × A^(1/3).`,
  parts: [val('R', 'radius', 'fm', ($) => 1.2 * cbrt($.A), [[($) => 1.2 * Math.sqrt($.A), 'Take the cube root. Volume grows as A, so the radius grows as its cube root.'], [($) => (1.2 * $.A) / 3, 'The power 1/3 is a cube root and not a third.']])],
  hints: ['A is the number after the name.', 'Take its cube root first.'],
  steps: ($) => [String.raw`$${$.A}^{1/3} = ${n3(cbrt($.A))}$`, String.raw`$R = 1.2\times${n3(cbrt($.A))} = ${n3(1.2 * cbrt($.A))}$ fm`],
  second: ($) => ({ R: 1.2 * exp(log($.A) / 3) }),
  cases: [['gold', { A: 197 }, { R: 6.98 }]],
});
q('2', '8.1', 'binding', 1, {
  title: 'What holds them together?', kind: 'conceptual', varies: 'the nucleus',
  vars: { w: choice(['he', 'helium'], ['fe', 'iron']) },
  text: (T) => `The protons in the nucleus of ${T.w} push each other apart with a huge electric force. What keeps the nucleus together?`,
  parts: [pick('a', 'the force', [
    ['strong', 'The strong force. It is far stronger at 1 or 2 fm, and it acts on protons and neutrons alike', 'It reaches only the nearest neighbors. That is why very large nuclei do not hold.'],
    ['grav', 'Gravity. The nucleus is so dense', 'Between two protons gravity is about 10³⁶ times weaker than the electric push.'],
    ['elec', 'The electrons around it pull it together', 'They are spread over a space 10,000 times wider. They do not hold it.'],
    ['neut', 'The neutrons cancel the charge of the protons', 'They have no charge to cancel it with. They help by adding strong pull without push.'],
  ], 'strong')],
  hints: ['It must act on neutrons too.', 'It must fade fast, since two atoms do not feel it.'],
  steps: () => ['The force is strong, short in reach, and blind to charge.', 'Neutrons add to the pull and not to the push.'],
  cases: [['helium', { w: 'he' }, { a: 'strong' }]],
});
q('3', '8.1', 'binding', 2, {
  title: 'Weigh the binding', varies: 'the atom',
  vars: { k: choice(['He4', 'helium-4 (Z = 2, 4.002603 u)'], ['Fe56', 'iron-56 (Z = 26, 55.934936 u)'], ['H3', 'tritium, hydrogen-3 (Z = 1, 3.016049 u)'], ['U235', 'uranium-235 (Z = 92, 235.043928 u)']) },
  derive: ($) => ({ A: ATOM[$.k][0], Z: ATOM[$.k][1], dm: parts($.k) - ATOM[$.k][3] }),
  text: (T) => `An atom of ${T.k} weighs less than its parts. A hydrogen atom has 1.007825 u and a neutron 1.008665 u. How much mass is missing, in u? What is the binding energy for each nucleon, in MeV? Use 931.5 MeV for 1 u.`,
  parts: [
    val('m', 'missing mass', 'u', ($) => $.dm, [[($) => $.dm * 931.5, 'That is in MeV.']], { tol: 0.01 }),
    val('e', 'for each nucleon', 'MeV', ($) => ($.dm * P.AMU) / $.A, [[($) => $.dm * P.AMU, 'That is for the whole nucleus. Divide by the number of nucleons.'], [($) => ($.dm * P.AMU) / $.Z, 'Divide by all nucleons and not by the protons only.']]),
  ],
  hints: ['Add Z hydrogen atoms and A − Z neutrons. Take away the atom.', 'Keep all the digits until the last step.'],
  steps: ($) => [String.raw`Parts: $${$.Z}\times1.007825+${$.A - $.Z}\times1.008665 = ${parts($.k).toFixed(6)}$ u`, String.raw`Missing: $${$.dm.toFixed(6)}$ u`, String.raw`$${n3($.dm)}\times931.5/${$.A} = ${n3(($.dm * P.AMU) / $.A)}$ MeV`],
  second: ($) => { const A = ATOM[$.k][0]; const m = $.Z * (MU.H1 - 1) + (A - $.Z) * (MU.n - 1) - (ATOM[$.k][3] - A); return { m, e: toMeV(m) / A }; },
  cases: [['helium', { k: 'He4' }, { m: 0.030377, e: 7.074 }]],
});
q('4', '8.1', 'radius', 2, {
  title: 'Nuclear matter by the spoon', varies: 'the nucleus',
  vars: { A: choice([56, 'iron-56'], [197, 'gold-197'], [238, 'uranium-238']), s: range(0.5, 5, 0.5, 'cm³'), w: choice([5.97e24, 'Earth (5.97 × 10²⁴ kg)'], [7.35e22, 'the Moon (7.35 × 10²² kg)'], [1.99e30, 'the Sun (1.99 × 10³⁰ kg)']) },
  derive: ($) => ({ rho: ($.A * P.UKG) / ((4 / 3) * PI * (1.2e-15 * cbrt($.A)) ** 3) }),
  text: (T) => `Take the density of a nucleus of ${T.A}, from R = 1.2 fm × A^(1/3) and 1.661 × 10⁻²⁷ kg for each nucleon. What is the mass of ${T.s} cm³ of such matter, in tonnes? And if all of ${T.w} were squeezed to this density, what would be the radius of the ball, in metres?`,
  parts: [
    val('t', 'mass', 'tonnes', ($) => ($.rho * $.s * 1e-6) / 1000, [[($) => $.rho * $.s * 1e-6, 'That is in kg.'], [($) => ($.rho * $.s * 1e-2) / 1000, '1 cm³ is 10⁻⁶ m³.']]),
    val('r', 'radius of the ball', 'm', ($) => cbrt((3 * $.w) / (4 * PI * $.rho)), [[($) => cbrt($.w / $.rho), 'That is the side of a cube. A ball has a volume of 4πr³/3.'], [($) => Math.sqrt((3 * $.w) / (4 * PI * $.rho)), 'Take the cube root, and not the square root.']]),
  ],
  hints: ['Mass is A × 1.661 × 10⁻²⁷ kg. Volume is 4πR³/3.', 'The density comes out the same for all nuclei, since A cancels. For the ball, solve M = ρ × 4πr³/3 for r.'],
  steps: ($) => [String.raw`$R = ${n3(1.2 * cbrt($.A))}$ fm`, String.raw`$\rho = \frac{${n3($.A * P.UKG)}}{\tfrac43\pi(${n3(1.2e-15 * cbrt($.A))})^3} = ${n3($.rho)}$ kg/m³`, String.raw`$${n3($.rho)}\times${n3($.s * 1e-6)} = ${n3($.rho * $.s * 1e-6)}$ kg, or $${n3($.rho * $.s * 1e-9)}$ tonnes`, String.raw`$r = \left(\frac{3\times${n3($.w)}}{4\pi\times${n3($.rho)}}\right)^{1/3} = ${n3(cbrt((3 * $.w) / (4 * PI * $.rho)))}$ m`, $.w > 1e29 ? 'A neutron star has a little more mass than the Sun, and it is about this size.' : 'A neutron star is made of such stuff.'],
  second: ($) => { const d = UKG / ((4 / 3) * PI * 1.2e-15 ** 3); return { t: d * $.s * 1e-9, r: 1.2e-15 * cbrt($.w / UKG) }; },
  cases: [['iron, 1 cm³', { A: 56, s: 1, w: 5.97e24 }, { t: 2.294e8, r: 183.8 }]],
});
q('5', '8.1', 'binding', 2, {
  title: 'Where is energy to be had?', kind: 'conceptual', varies: 'the change',
  vars: { w: choice(['u', 'split a uranium nucleus in two'], ['d', 'join two nuclei of deuterium'], ['fe', 'split an iron-56 nucleus in two']) },
  text: (T) => `The binding energy for each nucleon rises steeply up to about A = 60, and then falls slowly. You ${T.w}. Is energy set free?`,
  parts: [pick('a', 'the answer', [
    ['yes', 'Yes. The products are bound harder for each nucleon', 'Any step toward the top of the curve gives energy.'],
    ['no', 'No. The products are bound less hard for each nucleon', 'A step away from the top costs energy.'],
    ['always', 'Yes. Splitting or joining nuclei always gives energy', 'If both ways gave energy, you could go round and round and get it for nothing.'],
  ], ($) => ($.w === 'fe' ? 'no' : 'yes'))],
  hints: ['On which side of the top do you start?', 'Do you move toward the top or away from it?'],
  steps: ($) => [$.w === 'u' ? 'From A = 236 to about 118: up the slope.' : $.w === 'd' ? 'From A = 2 to A = 4: up the steep side.' : 'From A = 56 to 28: down the steep side.'],
  cases: [['uranium', { w: 'u' }, { a: 'yes' }], ['iron', { w: 'fe' }, { a: 'no' }]],
});
q('6', '8.1', 'binding', 3, {
  title: 'Use the formula', varies: 'the nucleus',
  vars: { A: choice([101, '101'], [125, '125'], [151, '151'], [209, '209']), dz: choice([0, 'a'], [1, 'b'], [-1, 'c']) },
  derive: ($) => ({ Z: Math.round(bestZ($.A)) + $.dz, best: bestZ($.A) }),
  text: (T, $) => `A nucleus has A = ${T.A} nucleons and Z = ${$.Z} protons. Its binding energy is 15.8A − 18.3A^(2/3) − 0.714Z²/A^(1/3) − 23.2(A − 2Z)²/A, in MeV. Find the energy for each nucleon. Find what the electric term alone costs each nucleon.`,
  parts: [
    val('e', 'binding for each nucleon', 'MeV', ($) => bindingOf($.A, $.Z) / $.A, [[($) => bindingOf($.A, $.Z), 'Divide by A.'], [($) => bindingOf($.A, $.Z) / $.Z, 'Divide by all nucleons.']]),
    val('c', 'electric cost for each', 'MeV', ($) => (0.714 * $.Z ** 2) / $.A ** (4 / 3), [[($) => (0.714 * $.Z ** 2) / cbrt($.A), 'That is for the whole nucleus.'], [($) => (0.714 * $.Z) / $.A ** (4 / 3), 'Z comes in squared.']]),
  ],
  hints: ['Work out the cube root of A first. Square it for the second term.', 'Divide each term by A.'],
  steps: ($) => [String.raw`Volume: $${n3(15.8 * $.A)}$. Surface: $${n3(18.3 * $.A ** (2 / 3))}$.`, String.raw`Electric: $${n3((0.714 * $.Z ** 2) / cbrt($.A))}$. Neutrons and protons not even: $${n3((23.2 * ($.A - 2 * $.Z) ** 2) / $.A)}$.`, String.raw`Sum: $${n3(bindingOf($.A, $.Z))}$ MeV, or $${n3(bindingOf($.A, $.Z) / $.A)}$ for each`, String.raw`Electric for each: $${n3((0.714 * $.Z ** 2) / $.A ** (4 / 3))}$ MeV`],
  // The charge term from the electric energy of a ball of charge.
  second: ($) => { const R = ((0.6 * KE2) / 0.714) * cbrt($.A); const c = (0.6 * KE2 * $.Z ** 2) / R / $.A; return { e: 15.8 - 18.3 / cbrt($.A) - 23.2 * (1 - (2 * $.Z) / $.A) ** 2 - c, c }; },
  cases: [['A = 125', { A: 125, dz: 0 }, { e: 8.415, c: 3.09 }]],
});
q('7', '8.2', 'halflife', 1, {
  title: 'How much is left?', lab: 'decay-clock', varies: 'the isotope',
  vars: { iso: choice(['tc99', 'technetium-99m, with a half-life of 6.01 hours'], ['rn222', 'radon-222, with a half-life of 3.82 days'], ['h3', 'tritium, with a half-life of 12.3 years'], ['c14', 'carbon-14, with a half-life of 5700 years']), n: range(0.3, 6, 0.1, 'half-lives') },
  text: (T) => `A sample holds ${T.iso}. You wait ${T.n} half-lives. What percentage of it is left?`,
  parts: [val('p', 'left', '%', ($) => 100 * 0.5 ** $.n, [[($) => 100 * (1 - 0.5 ** $.n), 'That is the part that is gone.'], [($) => 100 * exp(-$.n), 'With half-lives the base is 2 and not e.']])],
  hints: ['Each half-life multiplies by one half.', 'Left = 2^(−n).'],
  steps: ($) => [String.raw`$2^{-${$.n}} = ${n3(0.5 ** $.n)}$, or ${n3(100 * 0.5 ** $.n)}%`],
  second: ($) => ({ p: 100 * exp(-LN2 * $.n) }),
  sim: { scenario: 'one', setup(s, $) { s.iso = $.iso; s.n = $.n; }, read: (x) => ({ p: 100 * x.left }) },
  cases: [['two half-lives', { iso: 'c14', n: 2 }, { p: 25 }]],
});
q('8', '8.2', 'halflife', 2, {
  title: 'Date an old thing', varies: 'the find',
  vars: { w: choice(['wood', 'A piece of charcoal from a cave'], ['bone', 'A bone from a grave'], ['cloth', 'A scrap of linen']), p: range(8, 90, 1, '') },
  text: (T) => `${T.w} has ${T.p}% of the carbon-14 that living things have. The half-life is 5700 years. How old is it? What percentage would a find twice as old have?`,
  parts: [
    val('t', 'age', 'years', ($) => (-5700 * log($.p / 100)) / LN2, [[($) => 5700 * (1 - $.p / 100) * 2, 'It does not fall along a straight line.'], [($) => -5700 * log($.p / 100), 'Divide by ln 2.']]),
    val('q', 'twice as old', '%', ($) => $.p ** 2 / 100, [[($) => $.p / 2, 'Twice the time squares the share. It does not halve it.']]),
  ],
  valid: ($) => Math.abs($.p - 50) > 4,
  hints: ['Solve 2^(−t/5700) = the share.', 't = 5700 × ln(1/share)/ln 2.'],
  steps: ($) => [String.raw`$t = 5700\times\frac{\ln(1/${$.p / 100})}{\ln2} = ${n3((-5700 * log($.p / 100)) / LN2)}$ years`, String.raw`Twice the age: $${$.p / 100}^2 = ${n3(($.p / 100) ** 2)}$`],
  second: ($) => { let [a, b] = [0, 60000]; for (let i = 0; i < 60; i++) { const t = (a + b) / 2; if (0.5 ** (t / 5700) > $.p / 100) a = t; else b = t; } return { t: a, q: 100 * 0.5 ** ((2 * a) / 5700) }; },
  cases: [['a quarter', { w: 'wood', p: 25 }, { t: 11400, q: 6.25 }]],
});
q('9', '8.2', 'halflife', 3, {
  title: 'Count the clicks', varies: 'the sample',
  vars: { iso: choice(['h3', 'tritium (3 g for 6.02 × 10²³ atoms, half-life 12.32 years)'], ['c14', 'carbon-14 (14 g for 6.02 × 10²³ atoms, half-life 5700 years)'], ['rn222', 'radon-222 (222 g for 6.02 × 10²³ atoms, half-life 3.82 days)']), ng: range(1, 50, 1, 'ng') },
  derive: ($) => ({ N: ($.ng * 1e-9 * P.NA) / ISO[$.iso].A, lam: LN2 / ISO[$.iso].half }),
  text: (T) => `You have ${T.ng} ng of ${T.iso}. How many atoms is that? How many decay in each second? A year has 3.156 × 10⁷ s and a day 86,400 s.`,
  parts: [
    val('N', 'atoms', '', ($) => $.N, [[($) => $.N * 1e9, 'ng is 10⁻⁹ g.']]),
    val('A', 'decays in a second', '1/s', ($) => $.N * $.lam, [[($) => $.N / ISO[$.iso].half, 'The rate is ln 2 over the half-life.'], [($) => $.N * LN2 / ISO[$.iso].half * ($.iso === 'rn222' ? 86400 : YEARS), 'Turn the half-life into seconds.']], { tol: 0.03 }),
  ],
  hints: ['Grams over the mass of 6.02 × 10²³ atoms.', 'Rate = N ln 2/t½, with t½ in seconds.'],
  steps: ($) => [String.raw`$N = \frac{${n3($.ng * 1e-9)}}{${ISO[$.iso].A}}\times6.02\times10^{23} = ${n3($.N)}$`, String.raw`$t_{1/2} = ${n3(ISO[$.iso].half)}$ s`, String.raw`$\frac{0.693\times${n3($.N)}}{${n3(ISO[$.iso].half)}} = ${n3($.N * $.lam)}$ per second`],
  second: ($) => { const N = ($.ng * 1e-12) / (ISO[$.iso].A * UKG); const dt = ISO[$.iso].half * 1e-5; return { N, A: (N * (1 - 0.5 ** 1e-5)) / dt }; },
  cases: [['10 ng of tritium', { iso: 'h3', ng: 10 }, { N: 2.007e15, A: 3.579e6 }]],
});
q('10', '8.2', 'halflife', 1, {
  title: 'Does it get tired?', kind: 'conceptual', varies: 'the isotope',
  vars: { w: choice(['c', 'carbon-14'], ['r', 'radon-222']) },
  text: (T) => `Two nuclei of ${T.w} lie side by side. One was made yesterday. The other has already lasted three half-lives. Which is more likely to decay in the next hour?`,
  parts: [pick('a', 'the answer', [
    ['same', 'Neither. The chance is the same for both', 'A nucleus keeps no record of its age. That is why the number left falls by the same share each time.'],
    ['old', 'The old one. It is overdue', 'Nothing in it wears out.'],
    ['new', 'The new one. Most decay early', 'More decays happen early, since more nuclei are there. For each one the chance does not change.'],
  ], 'same')],
  hints: ['Does a coin remember its last throws?', 'What kind of curve has the same half-life at every moment?'],
  steps: () => ['If old ones were more likely to go, the curve would not be an exponential.', 'The measured curves are exponentials.'],
  cases: [['carbon', { w: 'c' }, { a: 'same' }]],
});
q('11', '8.2', 'decaykind', 2, {
  title: 'What comes next?', varies: 'the nucleus',
  vars: { s: choice(['ra', 'Radium-226 (Z = 88) sends out an alpha particle'], ['u', 'Uranium-238 (Z = 92) sends out an alpha particle'], ['c', 'Carbon-14 (Z = 6) sends out an electron'], ['h', 'Tritium, hydrogen-3 (Z = 1), sends out an electron'], ['i', 'Iodine-131 (Z = 53) sends out an electron']) },
  derive: ($) => { const [A, Z, a] = { ra: [226, 88, 1], u: [238, 92, 1], c: [14, 6, 0], h: [3, 1, 0], i: [131, 53, 0] }[$.s]; return { A, Z, a }; },
  text: (T) => `${T.s}. How many protons and how many neutrons has the nucleus that is left?`,
  parts: [
    val('p', 'protons', '', ($) => ($.a ? $.Z - 2 : $.Z + 1), [[($) => ($.a ? $.Z - 4 : $.Z - 1), 'An alpha particle holds 2 protons. When an electron leaves, a neutron has become a proton.']], { tol: 0.001 }),
    val('n', 'neutrons', '', ($) => $.A - $.Z - ($.a ? 2 : 1), [[($) => $.A - ($.a ? 4 : 0), 'That is the number of all nucleons. Take away the protons.']], { tol: 0.001 }),
  ],
  hints: ['Alpha: 2 protons and 2 neutrons leave.', 'Beta: one neutron turns into a proton. The sum stays.'],
  steps: ($) => [$.a ? `Protons: ${$.Z} − 2 = ${$.Z - 2}. Neutrons: ${$.A - $.Z} − 2 = ${$.A - $.Z - 2}.` : `Protons: ${$.Z} + 1 = ${$.Z + 1}. Neutrons: ${$.A - $.Z} − 1 = ${$.A - $.Z - 1}.`, 'An antineutrino leaves with each electron. It carries off part of the energy.'].slice(0, $.a ? 1 : 2),
  second: ($) => { const A = $.a ? $.A - 4 : $.A; const p = $.a ? $.Z - 2 : $.Z + 1; return { p, n: A - p }; },
  cases: [['radium', { s: 'ra' }, { p: 86, n: 136 }], ['carbon-14', { s: 'c' }, { p: 7, n: 7 }]],
});
q('12', '8.3', 'reaction', 3, {
  title: 'Who gets the energy?', varies: 'the reaction',
  vars: { s: choice(['ra', 'Radium-226 (226.025408 u) turns into radon-222 (222.017576 u) and a helium atom (4.002603 u)'], ['dt', 'Deuterium (2.014102 u) and tritium (3.016049 u) turn into helium-4 (4.002603 u) and a neutron (1.008665 u)'], ['dd', 'Two deuterium atoms (2.014102 u each) turn into tritium (3.016049 u) and hydrogen (1.007825 u)']), a: range(1, 30, 1, '') },
  derive: ($) => { const [dm, m, M, name] = { ra: [MU.Ra226 - MU.Rn222 - MU.He4, 4, 222, 'the helium nucleus'], dt: [MU.H2 + MU.H3 - MU.He4 - MU.n, 1, 4, 'the neutron'], dd: [2 * MU.H2 - MU.H3 - MU.H1, 1, 3, 'the hydrogen nucleus'] }[$.s]; return { dm, m, M, name, Q: dm * P.AMU }; },
  text: (T, $) => `${T.s}. How much energy is set free, in MeV? The two products fly apart with equal momenta, from rest. Their masses are as ${$.m} to ${$.M}. What energy does the light one get, that is ${$.name}? How much power do ${T.a} × 10¹² such reactions in a second give, in W? Use 931.5 MeV for 1 u and 1 MeV = 1.602 × 10⁻¹³ J.`,
  parts: [
    val('Q', 'energy set free', 'MeV', ($) => $.Q, [[($) => $.dm, 'That is the mass in u. Multiply by 931.5.']]),
    val('K', 'energy of the light one', 'MeV', ($) => ($.Q * $.M) / ($.M + $.m), [[($) => ($.Q * $.m) / ($.M + $.m), 'The light one gets the larger share, since momenta are equal and K = p²/2m.']]),
    val('P', 'power', 'W', ($) => $.a * 1e12 * $.Q * 1e6 * P.QE, [[($) => $.a * 1e12 * $.Q * P.QE, 'An MeV is a million eV.']]),
  ],
  hints: ['Mass before minus mass after, times 931.5 MeV.', 'K = p²/2m. With equal p, the energies are as the other one’s masses.'],
  steps: ($) => [String.raw`Missing mass: $${$.dm.toFixed(6)}$ u`, String.raw`$Q = ${n3($.dm)}\times931.5 = ${n3($.Q)}$ MeV`, String.raw`Light one: $${n3($.Q)}\times\frac{${$.M}}{${$.M + $.m}} = ${n3(($.Q * $.M) / ($.M + $.m))}$ MeV`, String.raw`$${$.a}\times10^{12}\times${n3($.Q)}\times1.602\times10^{-13} = ${n3($.a * 1e12 * $.Q * 1e6 * P.QE)}$ W`],
  second: ($) => { const Q = toMeV($.dm); let [a, b] = [0, Q]; for (let i = 0; i < 60; i++) { const K = (a + b) / 2; if (K + (K * $.m) / $.M < Q) a = K; else b = K; } return { Q, K: a, P: $.a * 1e12 * $.dm * UKG * CL * CL }; },
  cases: [['radium', { s: 'ra', a: 1 }, { Q: 4.871, K: 4.785, P: 0.7804 }], ['deuterium and tritium', { s: 'dt', a: 1 }, { Q: 17.59, K: 14.07, P: 2.818 }]],
});
q('13', '8.3', 'reaction', 2, {
  title: 'The fuel of the Sun', varies: 'the amount',
  vars: { w: choice(['sun', 'the middle of the Sun'], ['star', 'a star like the Sun']), g: range(1, 20, 1, 'g') },
  derive: ($) => ({ lost: ((4 * MU.H1 - MU.He4) / (4 * MU.H1)) * $.g * 1000, E: (4 * MU.H1 - MU.He4) / (4 * MU.H1) * $.g * 1e-3 * P.CL * P.CL }),
  text: (T) => `In ${T.w}, four hydrogen atoms (1.007825 u each) become one helium atom (4.002603 u). Start with ${T.g} g of hydrogen. How much mass is lost in all, in mg? How much energy does that give, in TJ? Use c = 2.998 × 10⁸ m/s.`,
  parts: [
    val('m', 'mass lost', 'mg', ($) => $.lost, [[($) => $.g * 1000 * (4 * MU.H1 - MU.He4), 'Divide by the mass of the four hydrogen atoms.'], [($) => $.lost / 1000, 'That is in g.']]),
    val('E', 'energy', 'TJ', ($) => $.E / 1e12, [[($) => (4 * $.E) / 1e12, 'The share is lost only once for each group of four.'], [($) => $.g * 1e-3 * P.CL * P.CL / 1e12, 'Only 0.7% of the mass is turned into energy.']]),
  ],
  hints: ['Mass before minus mass after.', 'Divide by the mass before. That share of the hydrogen is lost. Then E = mc².'],
  steps: ($) => [String.raw`$4\times1.007825-4.002603 = 0.028697$ u, and $0.028697/4.0313 = 0.712\%$`, String.raw`$${$.g * 1000}\times0.00712 = ${n3($.lost)}$ mg`, String.raw`$E = ${n3($.E)}$ J $= ${n3($.E / 1e12)}$ TJ. That is the heat of about ${n3($.E / 3e10)} tonnes of coal.`],
  second: ($) => { const Q = toMeV(4 * MU.H1 - MU.He4); return { m: (($.g * 1e6) * Q * 1e6 * QE) / (4 * MU.H1 * UKG * CL * CL) / 1e3, E: ((($.g * 1e-3) / (4 * MU.H1 * UKG)) * Q * 1e6 * QE) / 1e12 }; },
  cases: [['1 g', { w: 'sun', g: 1 }, { m: 7.118, E: 0.6398 }]],
});
q('14', '8.3', 'reaction', 2, {
  title: 'Fission in a power plant', varies: 'the plant',
  vars: { w: choice(['plant', 'A power plant'], ['ship', 'The reactor of a large ship']), MW: range(200, 3000, 100, 'MW') },
  derive: ($) => ({ n: ($.MW * 1e6) / (200e6 * P.QE) }),
  text: (T) => `${T.w} makes ${T.MW} MW of heat by fission of uranium-235. Each fission gives 200 MeV. How many nuclei split in each second? How much uranium-235 is used up in a day, in kg? One atom has 235 × 1.661 × 10⁻²⁷ kg, and 1 MeV = 1.602 × 10⁻¹³ J.`,
  parts: [
    val('n', 'fissions in a second', '1/s', ($) => $.n, [[($) => ($.MW * 1e6) / (200 * P.QE), '200 MeV is 200 million eV.']]),
    val('m', 'used in a day', 'kg', ($) => $.n * 86400 * 235 * P.UKG, [[($) => $.n * 235 * P.UKG * 3600, 'That is for an hour.'], [($) => $.n * 86400 * P.UKG, 'Each atom has 235 nucleons.']]),
  ],
  hints: ['Power over the energy of one fission.', 'A day has 86,400 s.'],
  steps: ($) => [String.raw`One fission: $200\times1.602\times10^{-13} = 3.204\times10^{-11}$ J`, String.raw`$\frac{${n3($.MW * 1e6)}}{3.204\times10^{-11}} = ${n3($.n)}$ per second`, String.raw`$${n3($.n)}\times86{,}400\times235\times1.661\times10^{-27} = ${n3($.n * 86400 * 235 * P.UKG)}$ kg. Coal for the same heat would fill many trains.`],
  second: ($) => { const perKg = (200e6 * QE) / (235 * UKG); const m = ($.MW * 1e6 * 86400) / perKg; return { n: m / (235 * UKG) / 86400, m }; },
  cases: [['3000 MW', { w: 'plant', MW: 3000 }, { n: 9.36e19, m: 3.157 }]],
});
q('15', '8.3', 'reaction', 3, {
  title: 'Get them to touch', varies: 'the pair',
  vars: { s: choice(['dt', 'Deuterium (1 proton, 2 nucleons) and tritium (1 proton, 3 nucleons)'], ['pp', 'Two protons'], ['hh', 'Two nuclei of helium-3 (2 protons, 3 nucleons each)']) , f: range(1, 1.5, 0.1, '') },
  derive: ($) => { const [z, a, b] = { dt: [1, 2, 3], pp: [1, 1, 1], hh: [4, 3, 3] }[$.s]; const r = 1.2 * (cbrt(a) + cbrt(b)) * $.f; return { z, r, E: (z * P.KE2) / r }; },
  text: (T, $) => `${T.s} are to fuse. They must come within ${T.f} times the sum of their radii, which is ${n3($.r / $.f)} fm. How much energy does the electric push ask for, in MeV? At what temperature is 3kT/2 as large, in billions of K? Use ke² = 1.44 MeV fm and k = 8.617 × 10⁻¹¹ MeV/K.`,
  parts: [
    val('E', 'energy to get that close', 'MeV', ($) => $.E, [[($) => $.E * $.f, 'They need not come closer than the distance given.'], [($) => $.E / $.r, 'Energy goes as 1/r, not 1/r².']]),
    val('T', 'temperature', '10⁹ K', ($) => $.E / (1.5 * 8.617e-11) / 1e9, [[($) => $.E / 8.617e-11 / 1e9, 'The average energy is 3kT/2.']]),
  ],
  valid: ($) => $.f > 1.05,
  hints: ['E = Z₁Z₂ ke²/r.', 'T = 2E/3k.'],
  steps: ($) => [String.raw`$r = ${n3($.r)}$ fm`, String.raw`$E = \frac{${$.z}\times1.44}{${n3($.r)}} = ${n3($.E)}$ MeV`, String.raw`$T = \frac{2\times${n3($.E)}}{3\times8.617\times10^{-11}} = ${n3($.E / (1.5 * 8.617e-11))}$ K`, 'The middle of the Sun has only 15 million K. Fusion runs there all the same: protons tunnel through the last stretch.'],
  second: ($) => { const J = (8.9875517862e9 * $.z * QE * QE) / ($.r * 1e-15); return { E: J / QE / 1e6, T: (2 * J) / (3 * 1.380649e-23) / 1e9 }; },
  cases: [['deuterium and tritium at 1.2', { s: 'dt', f: 1.2 }, { E: 0.3704, T: 2.866 }]],
});
q('16', '8.3', 'binding', 1, {
  title: 'Why does it go on?', kind: 'conceptual', varies: 'the place',
  vars: { w: choice(['r', 'a reactor'], ['n', 'a natural deposit of uranium long ago']) },
  text: (T) => `In ${T.w} one fission leads to the next, and so on. What carries the reaction from nucleus to nucleus?`,
  parts: [pick('a', 'the carrier', [
    ['n', 'Neutrons. Each fission sets two or three free, and one of them may split another nucleus', 'They have no charge, so nothing pushes them away from the next nucleus.'],
    ['p', 'Protons', 'A nucleus pushes them away.'],
    ['heat', 'Heat', 'Even in a hot reactor kT is less than an eV. Splitting is a matter of MeV.'],
    ['light', 'Gamma rays', 'They leave the core. They do not keep the chain going.'],
  ], 'n')],
  hints: ['What can get into a nucleus with no push against it?', 'Large nuclei have more neutrons for each proton than small ones.'],
  steps: () => ['The pieces of a large nucleus have too many neutrons. Some fly off at once: about 2.5 on average.', 'If on average one of them splits a new nucleus, the reaction runs steadily.'],
  cases: [['a reactor', { w: 'r' }, { a: 'n' }]],
});
q('17', '8.4', 'quarks', 1, {
  title: 'Add up the quarks', varies: 'the particle',
  vars: { k: choice(['duu', 'two up and one down'], ['ddu', 'one up and two down'], ['uuu', 'three up'], ['dds', 'two down and one strange'], ['sss', 'three strange'], ['suu', 'two up and one strange']) },
  derive: ($) => hadron({ kind: 'baryon', a: $.k[0], b: $.k[1], c: $.k[2] }),
  text: (T) => `A particle is made of ${T.k} quarks. Up quarks have a charge of +2/3, down and strange quarks −1/3. What is the charge of the particle, in units of e? What is the charge of its antiparticle?`,
  parts: [
    val('q', 'charge', 'e', ($) => $.Q, [[($) => $.Q + 1, 'Check the signs of the down and strange quarks.']], { tol: 0.001, abs: 0.001 }),
    val('a', 'charge of the antiparticle', 'e', ($) => 0 - $.Q, [[($) => 1 - $.Q, 'Every charge turns round.']], { tol: 0.001, abs: 0.001 }),
  ],
  hints: ['Add the three charges.', 'An antiquark has the opposite charge.'],
  steps: ($) => [String.raw`$${[...$.k].map((f) => (f === 'u' ? String.raw`+\tfrac23` : String.raw`-\tfrac13`)).join('')} = ${$.Q}$. It is the ${$.name}.`, String.raw`Antiparticle: $${0 - $.Q}$`],
  second: ($) => { const u = [...$.k].filter((f) => f === 'u').length; const s = [...$.k].filter((f) => f === 's').length; const Q = (u - (3 - u - s)) / 2 + (1 - s) / 2; return { q: Q, a: 0 - Q }; },
  cases: [['the proton', { k: 'duu' }, { q: 1, a: -1 }]],
});
q('18', '8.4', 'conserve', 2, {
  title: 'Can it happen?', kind: 'conceptual', varies: 'the process',
  vars: { r: choice(['beta', 'a neutron turns into a proton, an electron and an antineutrino'], ['pe', 'a proton turns into a positron and a photon'], ['npi', 'a neutron turns into a proton and a photon'], ['mu', 'a muon turns into an electron, a neutrino and an antineutrino']) },
  text: (T) => `Somebody claims that ${T.r}. Is that possible, as far as charge and baryon number go? Quarks count 1/3 each for baryon number.`,
  parts: [pick('a', 'the verdict', [
    ['ok', 'Yes. Both are the same before and after', 'The process is known, and it has been seen many times.'],
    ['q', 'No. The charge does not add up', 'The charge before must equal the charge after.'],
    ['b', 'No. A baryon disappears', 'A proton or neutron counts one, and the other particles here count zero. So far nobody has seen this number change.'],
  ], ($) => ({ beta: 'ok', pe: 'b', npi: 'q', mu: 'ok' })[$.r])],
  hints: ['Write the charge of each particle below it.', 'Then write 1 below each proton and neutron, and 0 below the rest.'],
  steps: ($) => [{ beta: 'Charge: 0 = 1 − 1 + 0. Baryons: 1 = 1 + 0 + 0.', pe: 'Charge: 1 = 1 + 0. Baryons: 1 before and 0 after.', npi: 'Charge: 0 before and 1 after.', mu: 'Charge: −1 = −1 + 0 + 0. No baryons at all.' }[$.r]],
  cases: [['beta decay', { r: 'beta' }, { a: 'ok' }], ['proton decay', { r: 'pe' }, { a: 'b' }], ['no electron', { r: 'npi' }, { a: 'q' }]],
});
q('19', '8.4', 'quarks', 2, {
  title: 'Where does your weight come from?', varies: 'the amount',
  vars: { w: choice(['man', 'A nurse'], ['dog', 'A runner'], ['horse', 'A student']), m: range(50, 95, 1, 'kg') },
  text: (T) => `The three quarks of a proton have about 9 MeV of rest energy between them. The proton has 938 MeV. ${T.w} weighs ${T.m} kg. Nearly all of that is protons and neutrons, and a neutron is much like a proton here. About how many kg are quark masses? How many kg are motion and field energy inside them?`,
  parts: [
    val('p', 'quark masses', 'kg', ($) => ($.m * 9) / 938, [[($) => ($.m * 27) / 938, 'The 9 MeV are for all three quarks.']]),
    val('k', 'from energy inside', 'kg', ($) => $.m * (1 - 9 / 938), [[($) => ($.m * 9) / 938, 'That is the part from the quark masses.']], { tol: 0.005 }),
  ],
  hints: ['9 over 938.', 'The rest is E = mc² at work.'],
  steps: ($) => [String.raw`$9/938 = 0.96\%$, and $0.0096\times${$.m} = ${n3(($.m * 9) / 938)}$ kg`, String.raw`$${$.m}\times(1-0.0096) = ${n3($.m * (1 - 9 / 938))}$ kg`, 'The Higgs field gives the quarks their mass. It gives only 1% of yours.'],
  second: ($) => ({ p: $.m - ($.m * 929) / 938, k: ($.m * 929) / 938 }),
  cases: [['70 kg', { w: 'man', m: 70 }, { p: 0.6716, k: 69.33 }]],
});
q('20', '8.4', 'quarks', 1, {
  title: 'Why no free quarks?', kind: 'conceptual', varies: 'the particle',
  vars: { w: choice(['p', 'a proton'], ['pi', 'a pion']) },
  text: (T) => `You try to pull one quark out of ${T.w}. You put in more and more energy. What comes out?`,
  parts: [pick('a', 'the result', [
    ['pair', 'New whole particles. The energy makes a new quark and antiquark', 'The pull does not get weaker with distance. So before the quark is free, there is enough energy for a new pair.'],
    ['free', 'A free quark, if you pull hard enough', 'Nobody has ever seen one.'],
    ['none', 'Nothing. Quarks cannot move', 'They move fast inside. What they cannot do is leave alone.'],
    ['photon', 'A beam of light and nothing else', 'The quarks that were there do not vanish.'],
  ], 'pair')],
  hints: ['E = mc²: energy can become new particles.', 'Think of a rubber band that snaps. How many ends are there?'],
  steps: () => ['The strong force between quarks stays as strong when they move apart.', 'Snap the band and each end has a new quark on it. This is why machines give showers of pions and not quarks.'],
  cases: [['a proton', { w: 'p' }, { a: 'pair' }]],
});

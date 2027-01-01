/** Unit 1 bank: the nucleus, its size, its mass, and what it takes to pull it apart. */
import { U_MEV, bindingOf, keyOf, nuclide, qValue } from '@flux/subjects/physics/nuclear-masses.js';
import { E2, FIRST_DARK, HBARC, scatter } from '@flux/subjects/physics/nuclear-nucleus.js';
import { choice, n3, num, pick, range, say, unit } from './kit.js';

const P = unit('u1');
const { PI, asin, cbrt, sin, abs } = Math;
const rad = PI / 180;
const named = (keys) => choice(...keys.map((k) => [k, `${nuclide(k).name}-${nuclide(k).A}`]));
const R = (A) => 1.2 * cbrt(A);
const m6 = (k) => nuclide(k).mass.toFixed(6);
const DATA = 'A hydrogen atom has a mass of 1.007825 u and a neutron 1.008665 u. One u is worth 931.5 MeV.';
const defect = (k) => { const x = nuclide(k); return x.Z * 1.007825 + x.N * 1.008665 - x.mass; };
/** The same with bare protons and a stripped nucleus. */
const bare = (k) => { const x = nuclide(k); return x.Z * 1.00727647 + x.N * 1.008665 - (x.mass - x.Z * 0.00054858); };

const MIX = {
  Cl: { text: 'Chlorine is a mix of chlorine-35 (34.96885 u) and chlorine-37 (36.96590 u). Its average atomic mass is 35.45 u.', a: 34.96885, b: 36.9659, m: 35.45, light: 'chlorine-35' },
  Cu: { text: 'Copper is a mix of copper-63 (62.92960 u) and copper-65 (64.92779 u). Its average atomic mass is 63.546 u.', a: 62.9296, b: 64.92779, m: 63.546, light: 'copper-63' },
  B: { text: 'Boron is a mix of boron-10 (10.01294 u) and boron-11 (11.00931 u). Its average atomic mass is 10.81 u.', a: 10.01294, b: 11.00931, m: 10.81, light: 'boron-10' },
};
const MIRROR = { 13: ['N-13', 'C-13'], 15: ['O-15', 'N-15'], 17: ['F-17', 'O-17'], 23: ['Mg-23', 'Na-23'] };
const lift = ($) => { const [a, b] = MIRROR[$.A]; return (nuclide(a).mass - nuclide(b).mass) * 931.5 + 0.782; };
const ALPHA = { 'Pb-208': 'Hg-204', 'U-238': 'Th-234', 'Ra-226': 'Rn-222' };
const two = (x) => x.toFixed(2);
const SWAP = {
  join: { text: 'Two oxygen-16 nuclei join into sulfur-32', gives: 'yes', from: ['O-16', 'O-16'], to: ['S-32'] },
  split: { text: 'A uranium-238 nucleus splits into two halves of about 119 nucleons', gives: 'yes' },
  iron: { text: 'Two iron-56 nuclei join into one nucleus of 112 nucleons', gives: 'no' },
  helium: { text: 'A helium-4 nucleus splits into two hydrogen-2 nuclei', gives: 'no', from: ['He-4'], to: ['H-2', 'H-2'] },
};

export const U1 = [
  P(4, '1.1', 'size', {
    title: 'How wide is it?',
    vars: { k: named(['Al-27', 'Cu-63', 'Ag-107', 'Au-197', 'U-238']) },
    text: (T) => `Take the radius of a nucleus as 1.2 fm × A^(1/3). Find the radius of ${T.k}. Then compare its volume with that of a single proton, taking 1.2 fm for the proton.`,
    parts: [
      num('value', 'radius', 'fm', ($) => R(nuclide($.k).A), [[($) => 1.2 * nuclide($.k).A, 'The volume grows with A. The radius grows with its cube root.'], [($) => 1.2 * nuclide($.k).A ** 0.5, 'That is the square root. A ball of A equal pieces has a radius that goes as the cube root.'], [($) => 2 * R(nuclide($.k).A), 'That is the diameter.']]),
      num('V', 'volume, in protons', '', ($) => nuclide($.k).A, [[($) => cbrt(nuclide($.k).A), 'That is how many times wider it is. Cube it for the volume.']]),
    ],
    hints: ['A nucleus is a ball of A nucleons packed side by side.', 'So its volume is A times one nucleon’s, and its radius is the cube root of A times one nucleon’s.'],
    steps: ($) => { const { A } = nuclide($.k); return [String.raw`$R = 1.2\times${A}^{1/3} = 1.2\times${n3(cbrt(A))} = ${n3(R(A))}$ fm`, String.raw`$\left(\frac{${n3(R(A))}}{1.2}\right)^3 = ${A}$. The volume counts the nucleons.`]; },
    second: ($) => { const V = nuclide($.k).A * (4 / 3) * PI * 1.2 ** 3; return { value: ((3 * V) / (4 * PI)) ** (1 / 3), V: V / ((4 / 3) * PI * 1.728) }; },
    worked: [{ k: 'Al-27' }, { value: 3.6, V: 27 }],
  }),
  P(5, '1.1', 'size', {
    title: 'Packed tighter?', kind: 'conceptual',
    vars: { ask: choice(['density', 'its density'], ['radius', 'its radius'], ['area', 'its surface area']) },
    text: (T) => `One nucleus has 8 times as many nucleons as another. How does ${T.ask} compare with the smaller one’s?`,
    parts: [pick('a', 'the larger nucleus has', [
      ['1', 'the same', 'Eight times the nucleons fill eight times the volume, so this holds for density. The ball itself is larger.'],
      ['2', '2 times as much', 'Volume is 8 times, so every length is the cube root of 8, which is 2 times.'],
      ['4', '4 times as much', 'Each length doubles, and area goes as length squared.'],
      ['8', '8 times as much', 'That is the volume and the mass. They grow together.'],
    ], ($) => ({ density: '1', radius: '2', area: '4' })[$.ask])],
    hints: ['Nucleons pack side by side. None of them is squeezed by having more around it.', 'Volume goes as A. Work out what that does to a length, then to an area.'],
    steps: ($) => ['Volume is 8 times larger, so each length is 2 times larger and each area is 4 times larger.', { density: 'Mass is 8 times and volume is 8 times. The density is the same. Every nucleus has about 0.14 nucleons in each cubic femtometre.', radius: 'The radius is a length: 2 times.', area: 'The surface is an area: 4 times.' }[$.ask]],
    worked: [{ ask: 'density' }, { a: '1' }],
  }),
  P(6, '1.1', 'size', {
    title: 'A wave short enough', level: 2,
    vars: { k: named(['C-12', 'Ca-40', 'Sn-120', 'Pb-208']) },
    text: (T) => `To see a nucleus with electrons, their wavelength should be no longer than the nucleus is wide. Take R = 1.2 fm × A^(1/3) and hc = 1240 MeV·fm. At these energies the electron’s rest energy does not matter. Find the width of ${T.k} and the electron energy whose wavelength equals it.`,
    parts: [
      num('d', 'width', 'fm', ($) => 2 * R(nuclide($.k).A), [[($) => R(nuclide($.k).A), 'That is the radius. The width is twice that.'], [($) => 2.4 * nuclide($.k).A, 'Use the cube root of A.']]),
      num('E', 'electron energy', 'MeV', ($) => 1240 / (2 * R(nuclide($.k).A)), [[($) => 1240 / R(nuclide($.k).A), 'That matches the radius, not the width.'], [($) => (1240 / (2 * R(nuclide($.k).A))) ** 2 / (2 * 0.511), 'That uses p²/2m. An electron of this energy is far past the speed where that works. Use E = pc.']]),
    ],
    hints: ['Width is twice the radius.', 'For a fast electron E = pc, and p = h/λ. So E = hc/λ.'],
    steps: ($) => { const r = R(nuclide($.k).A); return [String.raw`$d = 2\times1.2\times${nuclide($.k).A}^{1/3} = ${n3(2 * r)}$ fm`, String.raw`$E = \frac{hc}{\lambda} = \frac{1240}{${n3(2 * r)}} = ${n3(1240 / 2 / r)}$ MeV`, 'The electron’s rest energy is 0.511 MeV, so leaving it out was safe.']; },
    second: ($) => { const d = 2.4 * Math.exp(Math.log(nuclide($.k).A) / 3); const p = (6.62607e-34 / (d * 1e-15)) * 2.99792e8; return { d, E: Math.sqrt(p * p + (0.511 * 1.602177e-13) ** 2) / 1.602177e-13 }; },
    worked: [{ k: 'C-12' }, { d: 5.495, E: 225.7 }],
  }),
  P(7, '1.1', 'size', {
    title: 'Name the target', level: 3,
    vars: { A: choice(16, 40, 120, 208), E: range(300, 500, 20, 'MeV') },
    derive: ($) => ({ dark: Number(((2 * asin((FIRST_DARK * HBARC) / (2 * $.E * R($.A)))) / rad).toFixed(1)) }),
    text: (T, $) => `Electrons of ${T.E} MeV strike a thin target of one unknown element. The first dark ring is at ${$.dark}°. For a uniform ball the first dark ring has qR = 4.49, with q = 2E sin(θ/2)/ħc and ħc = 197.3 MeV·fm. Find the radius, then the mass number from R = 1.2 fm × A^(1/3).`,
    parts: [
      num('R', 'radius', 'fm', ($) => (4.4934 * 197.327) / (2 * $.E * sin(($.dark * rad) / 2)), [[($) => (4.4934 * 197.327) / (2 * $.E * sin($.dark * rad)), 'Use half the angle inside the sine.'], [($) => (4.4934 * 197.327) / ($.E * sin(($.dark * rad) / 2)), 'There is a 2 in q = 2E sin(θ/2)/ħc.']]),
      num('A', 'mass number', '', ($) => $.A, [[($) => (4.4934 * 197.327) / (2 * $.E * sin(($.dark * rad) / 2)) / 1.2, 'Cube that. A = (R/1.2)³.']], { tol: 0.05 }),
    ],
    hints: ['Find q at the dark angle first.', 'Then R = 4.49/q, and A = (R/1.2 fm)³.'],
    steps: ($) => { const q = (2 * $.E * sin(($.dark * rad) / 2)) / 197.327; return [String.raw`$q = \frac{2\times${$.E}\times\sin ${n3($.dark / 2)}^\circ}{197.3} = ${n3(q)}$ fm⁻¹`, String.raw`$R = 4.49/${n3(q)} = ${n3(4.4934 / q)}$ fm`, String.raw`$A = (${n3(4.4934 / q)}/1.2)^3 = ${n3((4.4934 / q / 1.2) ** 3, 3)}$. The nearest known target has ${$.A} nucleons.`]; },
    second: ($) => { let [lo, hi] = [1.5, 9]; const f = (r) => scatter({ A: (r / 1.2) ** 3, E: $.E, angle: 90 }).dark; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (!f(m) || f(m) > $.dark) lo = m; else hi = m; } return { R: lo, A: (lo / 1.2) ** 3 }; },
    secondTol: 0.02,
    worked: [{ A: 40, E: 400 }, { R: 4.11, A: 40 }],
  }),
  P(8, '1.1', 'size', {
    title: 'Squeeze it to nuclear density', level: 2,
    vars: { what: choice(['hill', 'a hill of 1.0 × 10¹² kg'], ['earth', 'the Earth, 5.97 × 10²⁴ kg'], ['sun', 'the Sun, 1.99 × 10³⁰ kg']) },
    derive: ($) => ({ M: { hill: 1e12, earth: 5.97e24, sun: 1.99e30 }[$.what] }),
    text: (T) => `Suppose ${T.what}, were packed as tightly as the nucleons in a nucleus. Take R = 1.2 fm × A^(1/3) and 1.66 × 10⁻²⁷ kg for each nucleon. What volume would it fill? What would be the radius of that ball?`,
    parts: [
      num('V', 'volume', 'm³', ($) => ($.M / 1.66e-27) * (4 / 3) * PI * 1.2e-15 ** 3, [[($) => ($.M / 1.66e-27) * 1.2e-15 ** 3, 'That packs cubes of side 1.2 fm. The volume of a ball is (4/3)πR³.'], [($) => ($.M / 1.66e-27) * (4 / 3) * PI * 2.4e-15 ** 3, '1.2 fm is the radius, not the width.']]),
      num('R', 'radius', 'm', ($) => 1.2e-15 * cbrt($.M / 1.66e-27), [[($) => cbrt(($.M / 1.66e-27) * (4 / 3) * PI * 1.2e-15 ** 3), 'That is the side of a cube with this volume.'], [($) => 2.4e-15 * cbrt($.M / 1.66e-27), 'That is the width.']]),
    ],
    hints: ['Count the nucleons: mass divided by 1.66 × 10⁻²⁷ kg.', 'Each one fills (4/3)π(1.2 fm)³. The rule R = 1.2 fm × A^(1/3) then gives the radius at once.'],
    steps: ($) => { const A = $.M / 1.66e-27; return [String.raw`$A = \frac{${n3($.M)}}{1.66\times10^{-27}} = ${n3(A)}$ nucleons`, String.raw`$V = ${n3(A)}\times\tfrac43\pi(1.2\times10^{-15})^3 = ${n3(A * (4 / 3) * PI * 1.728e-45)}$ m³`, String.raw`$R = 1.2\times10^{-15}\times A^{1/3} = ${n3(1.2e-15 * cbrt(A))}$ m`, { hill: 'The hill would be about a tenth of a millimeter across.', earth: 'The Earth would be about 370 m across.', sun: 'That is about 13 km. A star squeezed this far exists. It is a neutron star.' }[$.what]]; },
    second: ($) => { const rho = (208 * 1.66e-27) / ((4 / 3) * PI * (R(208) * 1e-15) ** 3); const V = $.M / rho; return { V, R: ((3 * V) / (4 * PI)) ** (1 / 3) }; },
    worked: [{ what: 'sun' }, { V: 8.68e12, R: 1.275e4 }],
  }),
  P(9, '1.2', 'makeup', {
    title: 'Read the label',
    vars: { k: named(['Co-60', 'Sr-90', 'I-131', 'Cs-137', 'Ra-226', 'U-235']) },
    derive: ($) => ({ Z: nuclide($.k).Z }),
    text: (T, $) => `${T.k[0].toUpperCase() + T.k.slice(1)} has atomic number ${$.Z}. How many neutrons are in the nucleus? How many electrons does the neutral atom have?`,
    parts: [
      num('N', 'neutrons', '', ($) => nuclide($.k).N, [[($) => nuclide($.k).A, 'That is the mass number, which counts protons and neutrons together.'], [($) => nuclide($.k).Z, 'That is the number of protons.']]),
      num('e', 'electrons', '', ($) => nuclide($.k).Z, [[($) => nuclide($.k).A, 'Electrons match the protons, not all the nucleons.'], [($) => nuclide($.k).N, 'Neutrons have no charge, so no electron is needed to balance them.']]),
    ],
    hints: ['The number in the name is A, the count of protons plus neutrons.', 'Neutrons = A − Z. A neutral atom has as many electrons as protons.'],
    steps: ($) => { const x = nuclide($.k); return [String.raw`$N = A - Z = ${x.A} - ${x.Z} = ${x.N}$`, `Electrons: ${x.Z}, one for each proton.`]; },
    second: ($) => { const A = Math.round(nuclide($.k).mass); return { N: A - $.Z, e: $.Z }; },
    worked: [{ k: 'Cs-137' }, { N: 82, e: 55 }],
  }),
  P(10, '1.2', 'makeup', {
    title: 'Same what?', kind: 'conceptual',
    vars: { pair: choice(['iso', 'carbon-12 and carbon-14'], ['bar', 'carbon-14 and nitrogen-14'], ['ton', 'carbon-14 and oxygen-16']) },
    text: (T) => `What do ${T.pair} have in common? Carbon has 6 protons, nitrogen 7 and oxygen 8.`,
    parts: [pick('a', 'the same number of', [
      ['iso', 'protons', 'Then they are isotopes: one element, with the same chemistry and different masses.'],
      ['bar', 'nucleons', 'Then they are isobars. Beta decay can turn one into the other.'],
      ['ton', 'neutrons', 'Then they are isotones. Find N = A − Z for each to check.'],
      ['none', 'nothing: they are different nuclei', 'Work out Z, N and A for both. One of the three matches.'],
    ], ($) => $.pair)],
    hints: ['Write Z, N and A for each.', 'N = A − Z.'],
    steps: ($) => [{ iso: 'Both are carbon, so Z = 6 for each. N is 6 and 8. They are isotopes.', bar: 'Both have A = 14. Z is 6 and 7. They are isobars.', ton: 'N = 14 − 6 = 8, and N = 16 − 8 = 8. They are isotones.' }[$.pair]],
    worked: [{ pair: 'ton' }, { a: 'ton' }],
  }),
  P(11, '1.2', 'makeup', {
    title: 'What is the mix?', level: 2,
    vars: { el: choice(['Cl', 'chlorine'], ['Cu', 'copper'], ['B', 'boron']) },
    text: (T, $) => `${MIX[$.el].text} What percent of the atoms are ${MIX[$.el].light}?`,
    parts: [num('p', 'share of the lighter isotope', '%', ($) => { const x = MIX[$.el]; return (100 * (x.b - x.m)) / (x.b - x.a); }, [[($) => { const x = MIX[$.el]; return (100 * (x.m - x.a)) / (x.b - x.a); }, 'That is the share of the heavier one. The nearer the average is to an isotope, the more of it there is.'], [() => 50, 'The average would then be halfway between the two masses.']], { tol: 0.02 })],
    hints: ['Call the lighter share x. Then the heavier share is 1 − x.', 'The average is x times one mass plus (1 − x) times the other. Solve for x.'],
    steps: ($) => { const x = MIX[$.el]; return [String.raw`$${x.a}\,x + ${x.b}\,(1-x) = ${x.m}$`, String.raw`$x = \frac{${x.b} - ${x.m}}{${x.b} - ${x.a}} = ${n3((x.b - x.m) / (x.b - x.a))}$`]; },
    second: ($) => { const x = MIX[$.el]; let [lo, hi] = [0, 1]; for (let i = 0; i < 50; i++) { const f = (lo + hi) / 2; if (f * x.a + (1 - f) * x.b > x.m) lo = f; else hi = f; } return { p: 100 * lo }; },
    worked: [{ el: 'Cl' }, { p: 75.9 }],
  }),
  P(12, '1.2', 'forces', {
    title: 'Why heavy nuclei need more neutrons', kind: 'conceptual', level: 2,
    text: () => 'Oxygen-16 has equal numbers of protons and neutrons. Lead-208 has 82 protons and 126 neutrons. Why does lead need the extra neutrons?',
    parts: [pick('a', 'the reason', [
      ['glue', 'Every proton pushes on every other, but the strong force reaches only near neighbors. Neutrons add pull and no push.', 'The push adds up across the whole nucleus, and the pull does not. Extra neutrons tip the balance back.'],
      ['cancel', 'The charge of a neutron cancels the charge of a proton', 'A neutron has no charge, so it cancels nothing.'],
      ['heavy', 'Neutrons are heavier, so gravity holds the nucleus together', 'Gravity between two nucleons is about 10³⁶ times weaker than the electric push. It plays no part.'],
      ['room', 'Neutrons are larger and fill the gaps', 'They are the same size as protons.'],
    ], 'glue')],
    hints: ['Which force has a long range, and which has a short one?', 'Count pairs. In a large nucleus a proton is pushed by 81 others. How many neighbors pull on it?'],
    steps: () => ['Each proton is pushed by all 81 others, near or far.', 'Each nucleon is pulled only by those touching it, a dozen or so, however large the nucleus is.', 'So the push gains on the pull as Z grows. Extra neutrons add pull without adding push.'],
    worked: [{}, { a: 'glue' }],
  }),
  P(13, '1.2', 'forces', {
    title: 'Two protons, side by side', level: 2,
    vars: { r: range(1.6, 3.2, 0.2, 'fm') },
    text: (T) => `Two protons sit ${T.r} fm apart, center to center. Take e²/4πε₀ = 1.44 MeV·fm. What is their electric energy? They would push each other apart with this energy if the strong force let go. What is it in joules?`,
    parts: [
      num('U', 'electric energy', 'MeV', ($) => 1.44 / $.r, [[($) => 1.44 / $.r ** 2, 'The force goes as 1/r². The energy goes as 1/r.'], [($) => 1.44 * $.r, 'Closer protons push harder. Divide by the distance.']]),
      num('J', 'the same, in joules', 'J', ($) => (1.44 / $.r) * 1.602e-13, [[($) => (1.44 / $.r) * 1.602e-19, 'That factor is for electronvolts. A MeV is a million of them.']]),
    ],
    hints: ['Electric energy is (e²/4πε₀)/r.', '1 MeV = 1.602 × 10⁻¹³ J.'],
    steps: ($) => [String.raw`$U = \frac{1.44}{${$.r}} = ${n3(1.44 / $.r)}$ MeV`, String.raw`$${n3(1.44 / $.r)}\times1.602\times10^{-13} = ${n3((1.44 / $.r) * 1.602e-13)}$ J`, 'The strong force binds nucleons by about 8 MeV each, so it wins at this range.'],
    second: ($) => { const J = (8.98755e9 * 1.602177e-19 ** 2) / ($.r * 1e-15); return { J, U: J / 1.602177e-13 }; },
    variety: 'two units for one energy',
    worked: [{ r: 2 }, { U: 0.72, J: 1.153e-13 }],
  }),
  P('u1.1.energy', '1.3', 'mass-energy', {
    title: 'Total binding energy', lab: 'binding', level: 1,
    vars: { k: named(['He-4', 'Li-7', 'C-12', 'O-16', 'Al-27', 'Ca-40']) },
    derive: ($) => ({ Z: nuclide($.k).Z, N: nuclide($.k).N, M: m6($.k) }),
    text: (T, $) => `An atom of ${T.k} has ${$.Z} protons, ${$.N} neutrons and a mass of ${$.M} u. ${DATA} Find the missing mass, then the energy that would take the nucleus fully apart.`,
    parts: [
      num('d', 'missing mass', 'u', ($) => defect($.k), [[($) => { const x = nuclide($.k); return x.A * 1.008665 - x.mass; }, 'The protons are not neutrons. Use the mass of hydrogen for each proton.'], [($) => abs(bare($.k) - nuclide($.k).Z * 0.00054858), 'The electrons do not cancel there. Use hydrogen atoms, not bare protons, with the mass of a whole atom.']]),
      num('value', 'binding energy', 'MeV', ($) => defect($.k) * 931.5, [[($) => (defect($.k) * 931.5) / nuclide($.k).A, 'That is the energy for each nucleon. The question asks for the whole nucleus.'], [($) => defect($.k) * 931.5 * nuclide($.k).A, 'The missing mass already counts every nucleon. Do not multiply by A.']]),
    ],
    hints: ['Add up the loose pieces: Z hydrogen atoms and N neutrons.', 'Subtract the atom’s mass. Then turn u into MeV.'],
    steps: ($) => { const free = $.Z * 1.007825 + $.N * 1.008665; return [String.raw`Pieces: $${$.Z}(1.007825) + ${$.N}(1.008665) = ${free.toFixed(6)}$ u`, String.raw`Missing: $${free.toFixed(6)} - ${$.M} = ${defect($.k).toFixed(6)}$ u`, String.raw`$B = ${defect($.k).toFixed(6)}\times931.5 = ${n3(defect($.k) * 931.5)}$ MeV`]; },
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { id: $.k, A: nuclide($.k).A }); }, read: (c) => ({ d: c.defect, value: c.B }) },
    second: ($) => ({ d: bare($.k), value: (bare($.k) * 1.660539e-27 * 2.99792458e8 ** 2) / 1.602177e-13 }),
    worked: [{ k: 'He-4' }, { d: 0.030377, value: 28.3 }],
  }),
  P('u1.2.pernucleon', '1.3', 'mass-energy', {
    title: 'Which is held tighter?', level: 2,
    vars: { a: named(['C-12', 'O-16', 'He-4']), b: named(['Fe-56', 'Ag-107', 'U-238', 'H-3']) },
    text: (T, $) => `The total binding energy of ${T.a} is ${two(bindingOf($.a).B)} MeV. For ${T.b} it is ${two(bindingOf($.b).B)} MeV. Find the binding energy per nucleon of each. In which are the nucleons held more tightly?`,
    parts: [
      num('value', 'first nucleus, per nucleon', 'MeV', ($) => bindingOf($.a).per, [[($) => bindingOf($.a).B / nuclide($.a).Z, 'Neutrons count too. Divide by A.'], [($) => bindingOf($.a).B, 'That is the total. Divide by the number of nucleons.']]),
      num('b', 'second nucleus, per nucleon', 'MeV', ($) => bindingOf($.b).per, [[($) => bindingOf($.b).B / nuclide($.b).Z, 'Neutrons count too. Divide by A.']]),
      pick('c', 'held more tightly', [
        ['a', 'the first', 'Look at the energy for each nucleon. The larger share is the tighter hold.'],
        ['b', 'the second', 'Look at the energy for each nucleon, not the total. A large nucleus always has the larger total.'],
      ], ($) => (bindingOf($.a).per > bindingOf($.b).per ? 'a' : 'b')),
    ],
    hints: ['The number in the name is A, the count of nucleons.', 'Divide each total by its A, then compare.'],
    steps: ($) => { const [a, b] = [bindingOf($.a), bindingOf($.b)]; return [String.raw`$${two(a.B)}/${a.A} = ${n3(a.per)}$ MeV`, String.raw`$${two(b.B)}/${b.A} = ${n3(b.per)}$ MeV`, `The larger share is ${a.per > b.per ? 'the first' : 'the second'} one’s. The total says only that one nucleus has more pieces.`]; },
    second: ($) => ({ value: (bare($.a) * U_MEV) / nuclide($.a).A, b: (bare($.b) * U_MEV) / nuclide($.b).A }),
    worked: [{ a: 'C-12', b: 'U-238' }, { value: 7.68, b: 7.57, c: 'a' }],
  }),
  P('u1.3.masskg', '1.3', 'mass-energy', {
    title: 'Mass that leaves', level: 2,
    vars: { how: choice(['He-4', 'helium-4'], ['C-12', 'carbon-12'], ['Fe-56', 'iron-56']), kg: range(1, 5, 1, 'kg') },
    derive: ($) => ({ d: defect($.how).toFixed(5), M: m6($.how) }),
    text: (T, $) => `Suppose you could build ${T.kg} kg of ${T.how} from loose protons, neutrons and electrons. Each atom ends with a mass of ${$.M} u, and ${$.d} u goes missing as it forms. How much mass leaves in all, in kilograms? How much energy is that, in joules? Take c = 3.00 × 10⁸ m/s.`,
    parts: [
      num('value', 'mass that leaves', 'kg', ($) => ($.kg * $.d) / $.M, [[($) => $.kg * $.d, 'That is for one u of atoms. Divide by the mass of one atom in u.'], [($) => ($.kg * $.d) / nuclide($.how).Z, 'Divide by the mass of the whole atom in u, not by Z.']]),
      num('E', 'energy', 'J', ($) => (($.kg * $.d) / $.M) * 9e16, [[($) => (($.kg * $.d) / $.M) * 3e8, 'The speed of light is squared.'], [($) => $.kg * 9e16, 'That turns all of the mass into energy. Only the missing part leaves.']]),
    ],
    hints: ['What fraction of each atom’s final mass went missing?', 'The same fraction of the whole lump went missing. Then E = mc².'],
    steps: ($) => { const m = ($.kg * $.d) / $.M; return [String.raw`Fraction: $${$.d}/${$.M} = ${n3($.d / $.M)}$`, String.raw`Mass: $${$.kg}\times${n3($.d / $.M)} = ${n3(m)}$ kg`, String.raw`$E = ${n3(m)}\times(3.00\times10^8)^2 = ${n3(m * 9e16)}$ J. Burning a tonne of coal gives about $3\times10^{10}$ J.`]; },
    second: ($) => { const count = $.kg / ($.M * 1.660539e-27); const value = count * bindingOf($.how).kg; return { value, E: count * bindingOf($.how).B * 1.602177e-13 * (3 / 2.99792) ** 2 }; },
    worked: [{ how: 'He-4', kg: 1 }, { value: 0.00759, E: 6.83e14 }],
  }),
  P('u1.concept', '1.3', 'mass-energy', {
    title: 'Total, or per nucleon?', kind: 'conceptual',
    vars: { ask: choice(['all', 'How much energy takes a nucleus fully apart?'], ['tight', 'Which of two nuclei of different sizes is held more tightly?'], ['yield', 'Will joining two light nuclei give energy out?']) },
    text: (T) => `${T.ask} Which number answers that?`,
    parts: [pick('choice', 'the number to use', [
      ['0', 'The total binding energy', 'The total is the bill for taking every nucleon out. A large nucleus always has a large total, so it cannot rank two sizes.'],
      ['1', 'The binding energy divided by the proton number', 'Neutrons are bound too. Nothing useful comes from dividing by Z.'],
      ['2', 'The binding energy divided by the mass number', 'This is how tightly one nucleon is held on average. Energy comes out when nucleons move to where this is larger.'],
    ], ($) => ($.ask === 'all' ? '0' : '2'))],
    hints: ['Is the question about the whole nucleus or about one nucleon’s share?', 'Nucleons are not made or lost in these changes. So what matters is how tightly each one ends up held.'],
    steps: ($) => [$.ask === 'all' ? 'Taking all of it apart costs the total, B.' : 'The count of nucleons stays the same. So compare how tightly each one is held, B/A.'],
    worked: [{ ask: 'tight' }, { choice: '2' }],
  }),
  P(14, '1.3', 'mass-energy', {
    title: 'Mind the electrons', kind: 'conceptual', level: 2,
    vars: { how: choice(['atom', 'the mass of the whole helium-4 atom'], ['bare', 'the mass of the bare helium-4 nucleus']) },
    text: (T) => `You look up ${T.how}, and want the mass defect. What should you use for the two protons?`,
    parts: [pick('a', 'for the protons', [
      ['atom', 'two hydrogen atoms', 'Right with a whole atom: two electrons on each side, and they cancel. With a bare nucleus you would add two electrons that are not there.'],
      ['bare', 'two bare protons', 'Right with a bare nucleus. With a whole atom it leaves two electrons out on one side, an error of 1.02 MeV.'],
      ['any', 'either: electrons weigh almost nothing', 'Two electrons are 0.0011 u, which is 1.02 MeV. That is not small beside 28 MeV.'],
    ], ($) => $.how)],
    hints: ['Count the electrons on each side of the subtraction.', 'They should be the same on both sides.'],
    steps: ($) => [$.how === 'atom' ? 'The helium atom has two electrons. Two hydrogen atoms have two as well. They cancel.' : 'The bare nucleus has no electrons, so the pieces must have none. Use bare protons.', 'Most tables give whole atoms. So most of the time you use hydrogen atoms.'],
    worked: [{ how: 'atom' }, { a: 'atom' }],
  }),
  P(15, '1.3', 'mass-energy', {
    title: 'Does it give energy out?', kind: 'conceptual', level: 2,
    vars: { what: choice(...Object.entries(SWAP).map(([k, x]) => [k, x.text])) },
    text: (T) => `${T.what}. Per nucleon, binding energies are about 1.1 MeV for hydrogen-2, 7.1 for helium-4, 8.0 for oxygen-16, 8.5 for sulfur-32 and for A near 115, 8.8 for iron-56 and 7.6 for uranium-238. Does energy come out?`,
    parts: [pick('a', 'energy', [
      ['yes', 'Yes. The nucleons end up more tightly held.', 'Compare the binding per nucleon before and after. Energy comes out only if it rises.'],
      ['no', 'No. It would have to be put in.', 'Compare the binding per nucleon before and after. Energy goes in only if it falls.'],
      ['same', 'No change, since no nucleon is made or lost', 'The count stays the same. How tightly they are held does not.'],
    ], ($) => SWAP[$.what].gives)],
    hints: ['The number of nucleons does not change.', 'Does each nucleon end up higher or lower on the curve of binding energy?'],
    steps: ($) => [{ join: 'From 8.0 to 8.5 MeV for each of 32 nucleons. About 16 MeV comes out.', split: 'From 7.6 to 8.5 MeV for each of 238 nucleons. About 200 MeV comes out.', iron: 'From 8.8 down to 8.5 MeV. Energy must go in. Iron is at the top.', helium: 'From 7.1 down to 1.1 MeV for each of 4. About 24 MeV must go in.' }[$.what]],
    worked: [{ what: 'iron' }, { a: 'no' }],
  }),
  P(16, '1.3', 'mass-energy', {
    title: 'A kilogram of fuel', level: 3,
    vars: { fuel: choice(['U', 'Uranium-235 splits into two middling nuclei. Binding goes from 7.6 to 8.5 MeV per nucleon.'], ['H', 'Hydrogen-2 and hydrogen-3 join into helium-4 and a free neutron. In all, 17.6 MeV comes out for the 5 nucleons.']), P: range(500, 1500, 250, 'MW') },
    derive: ($) => ({ each: $.fuel === 'U' ? 0.9 : 17.6 / 5 }),
    text: (T) => `${T.fuel} Find the energy from 1.00 kg of this fuel, in joules. For how many days would it drive a ${T.P} MW (thermal) plant? Take 1.66 × 10⁻²⁷ kg for each nucleon and 1.602 × 10⁻¹³ J for a MeV.`,
    parts: [
      num('E', 'energy', 'J', ($) => ($.each * 1.602e-13) / 1.66e-27, [[($) => ($.each * ($.fuel === 'U' ? 235 : 5) * 1.602e-13) / 1.66e-27, 'You counted every nucleon as a whole reaction. Divide by the nucleons in one reaction.'], [($) => $.each * 1.602e-13 * 6.022e23, 'That is for a mole of nucleons, about one gram. A kilogram has a thousand times more.']]),
      num('t', 'time', 'days', ($) => ($.each * 1.602e-13) / 1.66e-27 / ($.P * 1e6) / 86400, [[($) => ($.each * 1.602e-13) / 1.66e-27 / ($.P * 1e6), 'That is in seconds.'], [($) => ($.each * 1.602e-13) / 1.66e-27 / ($.P * 1e6) / 3600, 'That is in hours.']]),
    ],
    hints: ['Find the energy for one nucleon, then count the nucleons in a kilogram.', 'Time is energy divided by power. A day is 86,400 s.'],
    steps: ($) => { const E = ($.each * 1.602e-13) / 1.66e-27; return [$.fuel === 'U' ? String.raw`Each nucleon gives $8.5 - 7.6 = 0.9$ MeV.` : String.raw`Each nucleon gives $17.6/5 = 3.52$ MeV.`, String.raw`Nucleons in 1 kg: $1/1.66\times10^{-27} = 6.02\times10^{26}$`, String.raw`$E = ${n3($.each)}\times1.602\times10^{-13}\times6.02\times10^{26} = ${n3(E)}$ J`, String.raw`$t = \frac{${n3(E)}}{${n3($.P * 1e6)}} = ${n3(E / $.P / 1e6)}$ s, or ${say(E / $.P / 1e6 / 86400)} days`]; },
    second: ($) => { const A = $.fuel === 'U' ? 235 : 5; const moles = 1000 / A; const E = moles * 6.02214e23 * A * $.each * 1.602e-13 * (1.660539 / 1.66); return { E, t: E / ($.P * 8.64e10) }; },
    worked: [{ fuel: 'U', P: 1000 }, { E: 8.69e13, t: 1.005 }],
  }),
  P(17, '1.4', 'separation', {
    title: 'One neutron out', lab: 'pull',
    vars: { k: named(['O-16', 'O-17', 'Ca-41', 'Ca-48', 'Sn-120', 'Pb-208']) },
    derive: ($) => { const x = nuclide($.k); const left = keyOf(x.Z, x.A - 1); return { left: `${x.name}-${x.A - 1}`, M: m6($.k), L: m6(left) }; },
    text: (T, $) => `The atomic masses are ${$.M} u for ${T.k} and ${$.L} u for ${$.left}. A neutron is 1.008665 u, and one u is worth 931.5 MeV. How much energy frees one neutron from ${T.k}?`,
    parts: [num('S', 'neutron separation energy', 'MeV', ($) => ($.L * 1 + 1.008665 - $.M) * 931.5, [[($) => ($.M - $.L) * 931.5, 'The neutron is still on the scales. Add it to what is left.'], [($) => bindingOf($.k).per, 'That is the average over all nucleons. The last neutron is not average.']])],
    hints: ['Before: the whole atom. After: the lighter atom and a free neutron.', 'The pieces weigh more. The difference is the energy you must put in.'],
    steps: ($) => { const d = $.L * 1 + 1.008665 - $.M; return [String.raw`After: $${$.L} + 1.008665 = ${($.L * 1 + 1.008665).toFixed(6)}$ u`, String.raw`Difference: $${d.toFixed(6)}$ u, so $S_n = ${d.toFixed(6)}\times931.5 = ${n3(d * 931.5)}$ MeV`]; },
    sim: { scenario: 'calcium', setup(s, $) { const x = nuclide($.k); Object.assign(s, { el: x.symbol, A: x.A, E: 0 }); }, read: (c) => ({ S: c.S }) },
    second: ($) => ({ S: bindingOf($.k).B - bindingOf(keyOf(nuclide($.k).Z, nuclide($.k).A - 1)).B }),
    worked: [{ k: 'O-16' }, { S: 15.66 }],
  }),
  P(18, '1.4', 'separation', {
    title: 'The sawtooth', kind: 'conceptual',
    vars: { step: choice(['odd', 'tin-118 (68 neutrons) and tin-119 (69 neutrons)'], ['magic', 'lead-208 (126 neutrons) and lead-210 (128 neutrons)']) },
    text: (T) => `It takes less energy to free a neutron from the second of these than from the first: ${T.step}. What is the best reason?`,
    parts: [pick('a', 'the reason', [
      ['odd', 'The last neutron has no partner to pair with', 'This gives the small zigzag all along a chain of isotopes, about 2 to 3 MeV high.'],
      ['magic', 'A shell was just filled, so the last neutron starts a higher level', 'This happens only past 2, 8, 20, 28, 50, 82 and 126. The drop is larger and stays down.'],
      ['push', 'The neutrons push each other away', 'Neutrons have no charge, and the strong force between them pulls.'],
    ], ($) => $.step)],
    hints: ['Look at the neutron numbers. Is one of them magic?', 'The magic numbers are 2, 8, 20, 28, 50, 82 and 126.'],
    steps: ($) => [$.step === 'odd' ? 'Neither 68 nor 69 is magic. The 69th neutron is unpaired, so it is held more loosely.' : 'Both numbers are even, so pairing is the same in each. But 126 fills a shell. Neutrons 127 and 128 must start the next one, which is higher.'],
    worked: [{ step: 'magic' }, { a: 'magic' }],
  }),
  P(19, '1.4', 'separation', {
    title: 'Split a nucleus with light', level: 2,
    vars: { k: choice(['H', 'hydrogen-2'], ['Be', 'beryllium-9']), E: range(2.4, 4, 0.1, 'MeV') },
    derive: ($) => ({ S: $.k === 'H' ? (1.007825 + 1.008665 - 2.014102) * 931.5 : (8.005305 + 1.008665 - 9.012183) * 931.5, m: $.k === 'H' ? '2.014102' : '9.012183', l: $.k === 'H' ? '1.007825' : '8.005305', left: $.k === 'H' ? 'Hydrogen-1' : 'Beryllium-8' }),
    text: (T, $) => `Gamma rays of ${T.E} MeV fall on ${T.k} and knock out a neutron. The atomic mass of ${T.k} is ${$.m} u. ${$.left} is ${$.l} u and a neutron is 1.008665 u. One u is worth 931.5 MeV. What is the least photon energy that can do this? How much energy do the pieces share from this beam?`,
    parts: [
      num('S', 'least energy', 'MeV', ($) => $.S, [[($) => $.S / ($.k === 'H' ? 2 : 9), 'That is the share of one nucleon. Use the whole difference in mass.'], [($) => 2 * $.S, 'The photon pays the difference once.']], { tol: 0.01 }),
      num('K', 'energy the pieces share', 'MeV', ($) => $.E - $.S, [[($) => $.E, 'Some of the photon’s energy pays for the split.'], [($) => $.E + $.S, 'The split costs energy. Subtract it.']], { tol: 0.03 }),
    ],
    hints: ['The pieces weigh more than the whole. That difference is the price.', 'What the photon has left over becomes motion.'],
    steps: ($) => { const d = Number($.l) + 1.008665 - Number($.m); return [String.raw`$${$.l} + 1.008665 - ${$.m} = ${d.toFixed(6)}$ u`, String.raw`$${d.toFixed(6)}\times931.5 = ${n3($.S)}$ MeV`, String.raw`$${$.E} - ${n3($.S)} = ${n3($.E - $.S)}$ MeV`, 'This leaves out the tiny recoil of the whole nucleus, under 0.01 MeV.']; },
    second: ($) => { const S = -qValue([$.k === 'H' ? 'H-2' : 'Be-9'], [$.k === 'H' ? 'H-1' : 'Be-8', 'n-1']); return { S, K: $.E - S }; },
    worked: [{ k: 'H', E: 3 }, { S: 2.224, K: 0.776 }],
  }),
  P(20, '1.4', 'separation', {
    title: 'Will it throw out an alpha?', level: 3,
    vars: { k: named(['Pb-208', 'U-238', 'Ra-226']) },
    derive: ($) => { const y = ALPHA[$.k]; return { left: `${nuclide(y).name}-${nuclide(y).A}`, B: two(bindingOf($.k).B), D: two(bindingOf(y).B) }; },
    text: (T, $) => `The total binding energies are ${$.B} MeV for ${T.k}, ${$.D} MeV for ${$.left} and 28.30 MeV for helium-4. Find the energy released when ${T.k} gives up an alpha particle. Count it as negative if energy must be put in. Could it happen by itself?`,
    parts: [
      num('Q', 'energy released', 'MeV', ($) => Number($.D) + 28.3 - Number($.B), [[($) => Number($.B) - Number($.D) - 28.3, 'The sign is turned round. Energy comes out when the pieces are bound more than the whole.'], [($) => Number($.D) - Number($.B), 'The alpha is bound as well. Add its 28.30 MeV to the products.']], { tol: 0.03 }),
      pick('a', 'by itself', [
        ['yes', 'Yes, as far as energy goes', 'Only if the products are bound more tightly in total, so that Q is positive.'],
        ['no', 'No', 'Only if Q is negative. Then the energy would have to come from somewhere.'],
      ], ($) => (Number($.D) + 28.3 > Number($.B) ? 'yes' : 'no')),
    ],
    hints: ['Binding energy is energy already given up. More binding after means energy came out.', 'Q = (binding after) − (binding before).'],
    steps: ($) => { const q = Number($.D) + 28.3 - Number($.B); return [String.raw`$Q = ${$.D} + 28.30 - ${$.B} = ${two(q)}$ MeV`, `It is positive, so ${nuclide($.k).name}-${nuclide($.k).A} may decay. ${$.k === 'Pb-208' ? 'Yet lead-208 is stable as far as anyone can tell. At only half an MeV the wait is far longer than the age of the universe. Unit 2 shows why.' : 'It does.'}`]; },
    second: ($) => ({ Q: qValue([$.k], [ALPHA[$.k], 'He-4']) }),
    secondTol: 0.02,
    worked: [{ k: 'U-238' }, { Q: 4.27, a: 'yes' }],
  }),
  P(21, '1.4', 'forces', {
    title: 'Size from a pair of mirrors', level: 3,
    vars: { A: choice([13, 'nitrogen-13 and carbon-13'], [15, 'oxygen-15 and nitrogen-15'], [17, 'fluorine-17 and oxygen-17'], [23, 'magnesium-23 and sodium-23']) },
    derive: ($) => { const [a, b] = MIRROR[$.A]; return { a: m6(a), b: m6(b) }; },
    text: (T, $) => `Of the pair ${T.A}, each is the other with protons and neutrons swapped. The strong force treats both alike, so they differ only in electric energy. Their atomic masses are ${$.a} u and ${$.b} u. A neutron outweighs a hydrogen atom by 0.782 MeV. For a uniform ball of charge Ze the electric energy is (3/5)(1.44 MeV·fm)Z²/R. Find the difference in electric energy, then R.`,
    parts: [
      num('dE', 'difference in electric energy', 'MeV', ($) => ($.a - $.b) * 931.5 + 0.782, [[($) => ($.a - $.b) * 931.5, 'The first atom also has one proton where the other has a neutron, which makes it lighter by 0.782 MeV. Add that back.'], [($) => ($.a - $.b) * 931.5 - 0.782, 'The neutron is the heavier one. Its 0.782 MeV is on the other side.']]),
      num('R', 'radius', 'fm', ($) => (0.6 * 1.44 * $.A) / (($.a - $.b) * 931.5 + 0.782), [[($) => (0.6 * 1.44) / (($.a - $.b) * 931.5 + 0.782), 'Z² − (Z − 1)² = 2Z − 1, which is A for these pairs. It is not 1.'], [($) => (1.44 * $.A) / (($.a - $.b) * 931.5 + 0.782), 'A uniform ball has a factor of 3/5.']]),
    ],
    hints: ['Mass difference in MeV = electric energy difference − 0.782 MeV.', 'The charges are Z and Z − 1, and Z² − (Z − 1)² = 2Z − 1 = A. Then solve for R.'],
    steps: ($) => { const m = ($.a - $.b) * 931.5; return [String.raw`$(${$.a} - ${$.b})\times931.5 = ${n3(m)}$ MeV`, String.raw`$\Delta E = ${n3(m)} + 0.782 = ${n3(m + 0.782)}$ MeV`, String.raw`$R = \frac{0.6\times1.44\times${$.A}}{${n3(m + 0.782)}} = ${n3((0.6 * 1.44 * $.A) / (m + 0.782))}$ fm`, String.raw`That is $${n3((0.6 * 1.44 * $.A) / (m + 0.782) / cbrt($.A), 3)}$ fm $\times A^{1/3}$. Scattering gives 1.2. The simple ball leaves out how the last proton sits, so it reads high.`]; },
    second: ($) => { const [a, b] = MIRROR[$.A]; const dE = bindingOf(b).B - bindingOf(a).B; const Z = nuclide(a).Z; let [lo, hi] = [1, 10]; for (let i = 0; i < 60; i++) { const r = (lo + hi) / 2; if ((0.6 * E2 * (Z * Z - (Z - 1) ** 2)) / r > dE) lo = r; else hi = r; } return { dE, R: lo }; },
    worked: [{ A: 15 }, { dE: 3.536, R: 3.665 }],
  }),
];

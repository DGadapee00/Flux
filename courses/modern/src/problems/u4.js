/** Unit 5 bank: the atom. `second` finds each number another way, most often in SI from the start. */
import { A0, FOILS, KE2, RYD, jump, moseley, rutherford, sizeOf } from '@flux/subjects/physics/modern-atoms.js';
import { CL, H, HC, MEC2, QE } from '@flux/subjects/physics/modern-light.js';
import { bank, choice, n3, pick, range, val } from './kit.js';
import * as P from './printed.js';

const { list, q } = bank('u4');
export const U4 = list;
const { sqrt, PI, tan } = Math;
const R1 = P.RYD;
const KC = 8.9875517862e9;
const Rinf = 1.0973731568e7 * (1836.15 / 1837.15);

q('1.photon', '5.2', 'bohr', 1, {
  title: 'Energy of a jump', lab: 'hydrogen', varies: 'the jump',
  vars: { a: choice([3, '3'], [4, '4'], [5, '5'], [6, '6']), b: choice([1, '1'], [2, '2']) },
  text: (T) => `The electron in a hydrogen atom falls from level ${T.a} to level ${T.b}. What is the energy of the photon, in eV? Use 13.6 eV for the ground level.`,
  parts: [val('value', 'photon energy', 'eV', ($) => R1 * (1 / $.b ** 2 - 1 / $.a ** 2), [[($) => R1 * (1 / $.b - 1 / $.a), 'Square the level numbers.'], [($) => R1 / $.a ** 2, 'That is the depth of the upper level. Take the difference of the two.']])],
  hints: ['Level n has energy −13.6 eV/n².', 'The photon takes the whole difference.'],
  steps: ($) => [String.raw`$E = 13.6\left(\frac{1}{${$.b}^2}-\frac{1}{${$.a}^2}\right) = ${n3(R1 * (1 / $.b ** 2 - 1 / $.a ** 2))}$ eV`],
  second: ($) => ({ value: (H * CL * Rinf * (1 / $.b ** 2 - 1 / $.a ** 2)) / QE }),
  sim: { scenario: 'base', setup(s, $) { Object.assign(s, { a: $.a, b: $.b, Z: 1 }); }, read: (x) => ({ value: x.E }) },
  cases: [['4 to 2', { a: 4, b: 2 }, { value: 2.55 }]],
});
q('2.wavelength', '5.2', 'bohr', 1, {
  title: 'Which line is it?', lab: 'hydrogen', varies: 'the jump and the lamp',
  vars: { lamp: choice(['a', 'a hydrogen lamp'], ['b', 'a cloud of hydrogen in space']), a: choice([3, '3'], [4, '4'], [5, '5'], [6, '6']), b: choice([1, '1'], [2, '2']) },
  text: (T) => `In ${T.lamp}, electrons fall from level ${T.a} to level ${T.b}. What is the wavelength of the light? Use 13.6 eV and hc = 1240 eV nm.`,
  parts: [val('value', 'wavelength', 'nm', ($) => P.HC / (R1 * (1 / $.b ** 2 - 1 / $.a ** 2)), [[($) => (P.HC * $.a ** 2) / R1, 'That is the light that frees an electron from the upper level.'], [($) => P.HC / (R1 * (1 / $.b - 1 / $.a)), 'Square the level numbers.']])],
  hints: ['First the energy, then λ = hc/E.', 'E = 13.6 (1/b² − 1/a²) eV, from a down to b.'],
  steps: ($) => { const E = R1 * (1 / $.b ** 2 - 1 / $.a ** 2); return [String.raw`$E = ${n3(E)}$ eV`, String.raw`$\lambda = 1240/${n3(E)} = ${n3(P.HC / E)}$ nm`, $.b === 2 ? ($.a < 7 ? 'It is a Balmer line, and you can see it.' : '') : 'It is a Lyman line, in the ultraviolet.']; },
  second: ($) => ({ value: 1e9 / (Rinf * (1 / $.b ** 2 - 1 / $.a ** 2)) }),
  sim: { scenario: 'base', setup(s, $) { Object.assign(s, { a: $.a, b: $.b, Z: 1 }); }, read: (x) => ({ value: x.nm }) },
  cases: [['3 to 2', { lamp: 'a', a: 3, b: 2 }, { value: 656.5 }]],
});
q('3.upperenergy', '5.2', 'bohr', 1, {
  title: 'How deep is it held?', varies: 'the ion',
  vars: { Z: choice([1, 'a hydrogen atom'], [2, 'a helium ion with one electron, Z = 2'], [3, 'a lithium ion with one electron, Z = 3']), n: choice([2, '2'], [3, '3'], [4, '4'], [5, '5']) },
  text: (T) => `Take ${T.Z}. Its electron is in level ${T.n}. What is the energy of that level, in eV, with zero for a free electron? Use −13.6 eV for the ground level of hydrogen.`,
  parts: [val('value', 'energy of the level', 'eV', ($) => (-RYD * $.Z ** 2) / $.n ** 2, [[($) => (P.RYD * $.Z ** 2) / $.n ** 2, 'The size is right. A held electron has less energy than a free one, so the sign is minus.'], [($) => (-RYD * $.Z ** 2) / $.n, 'The level number comes in as a square.']])],
  hints: ['E = −13.6 eV × Z²/n².', 'Less than free means below zero.'],
  steps: ($) => [String.raw`$E = -13.6\times\frac{${$.Z}^2}{${$.n}^2} = ${n3((-RYD * $.Z ** 2) / $.n ** 2)}$ eV`],
  // Half the electric energy at the Bohr radius.
  second: ($) => ({ value: -($.Z * KE2) / (2 * (A0 * $.n ** 2) / $.Z) }),
  cases: [['helium, level 2', { Z: 2, n: 2 }, { value: -13.6 }]],
});
q('concept', '5.2', 'bohr', 1, {
  title: 'Why lines and not a rainbow?', kind: 'conceptual', varies: 'the gas',
  vars: { g: choice(['h', 'hydrogen'], ['ne', 'neon'], ['hg', 'mercury vapor']) },
  text: (T) => `A tube of ${T.g} at low pressure glows when a current goes through it. Through a grating you see a few sharp lines. A hot wire shows a full rainbow. Why only lines?`,
  parts: [pick('choice', 'the reason', [
    ['levels', 'An electron in an atom can have only certain energies, so only certain differences come out as light', 'Each line is one jump between two levels.'],
    ['orbit', 'The electron gives off light at the rate at which it goes round', 'Then it would lose energy, spiral in, and give a smear of colors.'],
    ['filter', 'The gas makes all colors, and the glass takes out most of them', 'The same glass round a hot wire passes the rainbow.'],
    ['few', 'There are too few atoms to make all the colors', 'A single atom can only make its own lines, and many atoms make the same ones.'],
  ], 'levels')],
  hints: ['What does a sharp color say about the photon’s energy?', 'Where does the photon get it from?'],
  steps: () => ['One color means one photon energy, and that is a difference between two levels.', 'In a hot wire the atoms are packed, and their levels blur into bands.'],
  cases: [['hydrogen', { g: 'h' }, { choice: 'levels' }]],
});
q('5', '5.1', 'rutherford', 1, {
  title: 'Straight at the nucleus', lab: 'rutherford', varies: 'the foil',
  vars: { foil: choice(['gold', 'gold (Z = 79)'], ['silver', 'silver (Z = 47)'], ['aluminum', 'aluminum (Z = 13)']), K: range(4, 8, 0.1, 'MeV') },
  derive: ($) => ({ Z: FOILS[$.foil].Z, b: 0 }),
  // Beyond this an alpha particle reaches the small aluminum nucleus, and the rule fails.
  valid: ($) => $.foil !== 'aluminum' || $.K <= 6,
  text: (T) => `An alpha particle with ${T.K} MeV goes straight at a nucleus of ${T.foil}. It has a charge of 2e. How close does it get, in fm, before it turns back? Use ke² = 1.44 MeV fm.`,
  parts: [val('value', 'closest distance', 'fm', ($) => (2 * $.Z * P.KE2) / $.K, [[($) => ($.Z * P.KE2) / $.K, 'The alpha particle has two charges.'], [($) => sqrt((2 * $.Z * P.KE2) / $.K), 'That would be for force. Energy goes as 1/r, not 1/r².']])],
  hints: ['At the turning point its kinetic energy has become electric energy.', 'K = 2Z ke²/r.'],
  steps: ($) => [String.raw`$r = \frac{2\times${$.Z}\times1.44}{${$.K}} = ${n3((2 * $.Z * P.KE2) / $.K)}$ fm`],
  second: ($) => ({ value: ((KC * 2 * $.Z * QE * QE) / ($.K * 1e6 * QE)) * 1e15 }),
  sim: { scenario: 'head', setup(s, $) { s.foil = $.foil; s.K = $.K; s.b = 0; }, read: (x) => ({ value: x.near }) },
  cases: [['5 MeV on gold', { foil: 'gold', K: 5 }, { value: 45.5 }]],
});
q('6', '5.1', 'rutherford', 1, {
  title: 'What bounced back means', kind: 'conceptual', varies: 'the foil',
  vars: { f: choice(['au', 'gold'], ['pt', 'platinum']) },
  text: (T) => `Fast alpha particles hit a thin ${T.f} foil. Nearly all go through with a tiny turn. About one in 8000 comes back. What does this say about the atom?`,
  parts: [pick('a', 'the atom', [
    ['tiny', 'Its positive charge and nearly all its mass sit in a tiny place. The rest is almost empty', 'Only a small and heavy center can push hard enough to turn one back. Since it is tiny, few come near it.'],
    ['ball', 'It is a hard ball that fills its space', 'Then none would get through.'],
    ['cloud', 'Its positive charge is spread evenly through the atom', 'This was the older idea. The push would never be strong enough to turn one back.'],
    ['elec', 'Its electrons are heavy enough to throw alpha particles back', 'An alpha particle has 7300 times the mass of an electron. It brushes them aside.'],
  ], 'tiny')],
  hints: ['Two facts to explain: most go through, and a few come back.', 'How large must a push be to turn a fast, heavy thing round?'],
  steps: () => ['Most go through: most of the atom is empty.', 'Some come back: where there is something, it is heavy, charged and very small.'],
  cases: [['gold', { f: 'au' }, { a: 'tiny' }]],
});
q('7', '5.1', 'rutherford', 2, {
  title: 'How far off must it aim?', varies: 'the angle',
  vars: { deg: choice([60, '60'], [100, '100'], [120, '120'], [45, '45']), K: range(4.5, 7.5, 0.1, 'MeV'), foil: choice(['gold', 'gold (Z = 79)'], ['silver', 'silver (Z = 47)']) },
  derive: ($) => ({ Z: FOILS[$.foil].Z, D: (2 * FOILS[$.foil].Z * P.KE2) / $.K }),
  text: (T) => `Alpha particles of ${T.K} MeV fly at ${T.foil} nuclei. Find the closest distance for a head-on one. Then find how far off center one must aim to be turned by ${T.deg} degrees. Use ke² = 1.44 MeV fm and tan(θ/2) = r₀/(2b), with r₀ for the head-on distance.`,
  parts: [
    val('r', 'head-on distance', 'fm', ($) => $.D, [[($) => $.D / 2, 'The alpha particle has two charges.']]),
    val('b', 'distance off center', 'fm', ($) => $.D / 2 / tan(($.deg * PI) / 360), [[($) => $.D / tan(($.deg * PI) / 360), 'There is a 2 below: b = r₀/(2 tan(θ/2)).'], [($) => ($.D / 2) * tan(($.deg * PI) / 360), 'A larger angle needs a smaller b.']]),
  ],
  hints: ['r₀ = 2Z ke²/K.', 'Solve tan(θ/2) = r₀/(2b) for b.'],
  steps: ($) => [String.raw`$r_0 = \frac{2\times${$.Z}\times1.44}{${$.K}} = ${n3($.D)}$ fm`, String.raw`$b = \frac{${n3($.D)}}{2\tan${$.deg / 2}^\circ} = ${n3($.D / 2 / tan(($.deg * PI) / 360))}$ fm`],
  // From the numerical path: look for the aim that gives this angle.
  second: ($) => { let [a, b] = [0.1, 400]; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (rutherford({ K: $.K, b: m, foil: $.foil }).deg > $.deg) a = m; else b = m; } return { r: ((KC * 2 * $.Z * QE) / ($.K * 1e6)) * 1e15, b: a }; },
  cases: [['100 degrees on gold at 5 MeV', { deg: 100, K: 5, foil: 'gold' }, { r: 45.5, b: 19.09 }]],
});
q('8', '5.1', 'rutherford', 3, {
  title: 'How many come back?', varies: 'the foil',
  vars: { foil: choice(['gold', 'gold (Z = 79, 5.9 × 10²⁸ atoms in a m³)'], ['silver', 'silver (Z = 47, 5.86 × 10²⁸ atoms in a m³)']), K: range(4.5, 7.5, 0.5, 'MeV'), um: range(0.2, 2, 0.1, 'µm') },
  derive: ($) => ({ ...FOILS[$.foil], b: (FOILS[$.foil].Z * P.KE2) / $.K }),
  text: (T) => `Alpha particles of ${T.K} MeV hit a foil of ${T.foil}, ${T.um} µm thick. Those that aim within b = r₀/2 of a nucleus are turned by more than 90 degrees. Find b. Then find the share of all particles that this is, as “one in how many”. Use ke² = 1.44 MeV fm. r₀ is the head-on distance.`,
  parts: [
    val('b', 'b for 90 degrees', 'fm', ($) => $.b, [[($) => 2 * $.b, 'That is r₀. Take half.']]),
    val('N', 'one in how many', '', ($) => 1 / ($.n * $.um * 1e-6 * PI * ($.b * 1e-15) ** 2), [[($) => 1 / ($.n * $.um * 1e-6 * PI * (2 * $.b * 1e-15) ** 2), 'The radius of each target disk is b, not r₀.'], [($) => 1 / ($.n * $.um * 1e-6 * ($.b * 1e-15) ** 2), 'A disk has an area of πb².']], { tol: 0.03 }),
  ],
  hints: ['r₀ = 2Z ke²/K, and b is half of it.', 'Each nucleus is a disk of area πb². Behind each square metre of foil there are n × thickness of them.'],
  steps: ($) => [String.raw`$b = \frac{${$.Z}\times1.44}{${$.K}} = ${n3($.b)}$ fm`, String.raw`Nuclei behind 1 m²: $${n3($.n)}\times${n3($.um * 1e-6)} = ${n3($.n * $.um * 1e-6)}$`, String.raw`Covered share: $${n3($.n * $.um * 1e-6)}\times\pi(${n3($.b * 1e-15)})^2 = ${n3($.n * $.um * 1e-6 * PI * ($.b * 1e-15) ** 2)}$, or one in $${n3(1 / ($.n * $.um * 1e-6 * PI * ($.b * 1e-15) ** 2))}$`],
  second: ($) => { const r = rutherford({ K: $.K, b: 10, foil: $.foil, um: $.um }); return { b: ((KC * $.Z * QE) / ($.K * 1e6)) * 1e15, N: 1 / r.back }; },
  cases: [['5 MeV on 1 µm of gold', { foil: 'gold', K: 5, um: 1 }, { b: 22.75, N: 10423 }]],
});
q('9', '5.1', 'rutherford', 3, {
  title: 'Close enough to touch?', varies: 'the target',
  vars: { foil: choice(['aluminum', 'aluminum, with Z = 13 and 27 nucleons'], ['silver', 'silver, with Z = 47 and 108 nucleons'], ['gold', 'gold, with Z = 79 and 197 nucleons']), K: range(6, 9, 0.1, 'MeV') },
  derive: ($) => FOILS[$.foil],
  text: (T) => `An alpha particle (4 nucleons) of ${T.K} MeV goes head on at a nucleus of ${T.foil}. Find the sum of the two radii from r = 1.2 fm × A^(1/3). Find the closest distance that the electric push allows. Do the two touch? Use ke² = 1.44 MeV fm.`,
  parts: [
    val('R', 'sum of the radii', 'fm', ($) => sizeOf($.A) + sizeOf(4), [[($) => sizeOf($.A), 'The alpha particle has a size too.'], [($) => 1.2 * ($.A + 4) ** (1 / 3), 'Take the two roots apart, and then add.']]),
    val('d', 'closest distance', 'fm', ($) => (2 * $.Z * P.KE2) / $.K, [[($) => ($.Z * P.KE2) / $.K, 'The alpha particle has two charges.']]),
    pick('t', 'do they touch?', [['yes', 'Yes', 'The electric push stops it only inside the sum of the radii. So they meet first.'], ['no', 'No', 'It turns back before it gets there.']], ($) => ((2 * $.Z * P.KE2) / $.K < sizeOf($.A) + sizeOf(4) ? 'yes' : 'no')),
  ],
  hints: ['The cube root of 4 is 1.587.', 'Compare the two distances.'],
  steps: ($) => [String.raw`$1.2\,(${$.A}^{1/3}+4^{1/3}) = ${n3(sizeOf($.A) + sizeOf(4))}$ fm`, String.raw`$r_0 = \frac{2\times${$.Z}\times1.44}{${$.K}} = ${n3((2 * $.Z * P.KE2) / $.K)}$ fm`, 'For light nuclei the alpha particle can arrive. Then the counts stop following Rutherford’s rule, and that shows the size of the nucleus.'],
  second: ($) => ({ R: 1.2 * (Math.cbrt($.A) + Math.cbrt(4)), d: ((KC * 2 * $.Z * QE) / ($.K * 1e6)) * 1e15 }),
  cases: [['7.7 MeV on aluminum', { foil: 'aluminum', K: 7.7 }, { R: 5.505, d: 4.862, t: 'yes' }]],
});
q('10', '5.2', 'bohrorbit', 2, {
  title: 'Size and speed of an orbit', varies: 'the atom',
  vars: { Z: choice([1, 'hydrogen'], [2, 'a helium ion with one electron (Z = 2)'], [3, 'a lithium ion with one electron (Z = 3)']), n: choice([2, '2'], [3, '3'], [4, '4'], [10, '10']) },
  text: (T) => `In Bohr’s picture of ${T.Z}, the electron is in orbit ${T.n}. Find the radius of the orbit, in nm, and the electron’s speed as a share of c. Use a₀ = 0.0529 nm, and c/137 for the speed in hydrogen’s first orbit.`,
  parts: [
    val('r', 'radius', 'nm', ($) => (P.A0 * $.n ** 2) / $.Z, [[($) => (P.A0 * $.n) / $.Z, 'The radius grows as n², not as n.']]),
    val('v', 'speed', 'c', ($) => $.Z / $.n / 137, [[($) => $.Z / $.n ** 2 / 137, 'Speed goes as 1/n. It is the energy that goes as 1/n².']]),
  ],
  hints: ['r = a₀n²/Z.', 'v = (c/137) Z/n. Check: m v r = nħ.'],
  steps: ($) => [String.raw`$r = \frac{0.0529\times${$.n}^2}{${$.Z}} = ${n3((P.A0 * $.n ** 2) / $.Z)}$ nm`, String.raw`$v/c = \frac{${$.Z}}{137\times${$.n}} = ${n3($.Z / $.n / 137)}$`],
  second: ($) => { const hb = HC / (2 * PI); const r = ($.n * hb) ** 2 / (MEC2 * $.Z * KE2); return { r, v: ($.n * hb) / r / MEC2 }; },
  cases: [['hydrogen, n = 2', { Z: 1, n: 2 }, { r: 0.2117, v: 0.003649 }]],
});
q('11', '5.2', 'bohrorbit', 1, {
  title: 'What Bohr had to assume', kind: 'conceptual', varies: 'the part that is asked',
  vars: { w: choice(['stay', 'A charge that goes in a circle should give off light and lose energy. How did Bohr deal with that?'], ['why', 'Why are only some orbits allowed, in the later view of de Broglie?']) },
  text: (T) => `Rutherford’s atom has electrons round a tiny nucleus. ${T.w}`,
  parts: [pick('a', 'the answer', [
    ['rule', 'He declared that in certain orbits it gives off no light. He gave no cause', 'It was a bold rule that fitted the lines. The cause came later, with waves.'],
    ['fit', 'The electron’s wave must close on itself, so a whole number of waves fits round the orbit', 'This gives 2πr = nλ, and with λ = h/p it is Bohr’s rule mvr = nħ.'],
    ['drag', 'The nucleus feeds it new energy all the time', 'Nothing of the sort is seen. An atom left alone stays as it is for ever.'],
    ['slow', 'The electron is too slow to give off light', 'It moves at c/137 and goes round more than 10¹⁵ times a second. By the old rules the atom would collapse at once.'],
  ], ($) => ($.w === 'stay' ? 'rule' : 'fit'))],
  hints: ['One answer is from 1913 and one is from ten years later.', 'Which of the two gives a reason?'],
  steps: ($) => [$.w === 'stay' ? 'Bohr’s first rule: in the allowed orbits there is no light. Light comes only with a jump.' : String.raw`$2\pi r = n\lambda = nh/p$, so $pr = nh/2\pi = n\hbar$.`],
  cases: [['the missing light', { w: 'stay' }, { a: 'rule' }], ['the waves', { w: 'why' }, { a: 'fit' }]],
});
q('12', '5.3', 'bohr', 2, {
  title: 'Will this light go through?', varies: 'the light',
  vars: { nm: choice([121.6, '121.6'], [102.6, '102.6'], [97.3, '97.3'], [110, '110'], [150, '150']), what: choice(['c', 'a cold cloud of hydrogen'], ['t', 'a tube of cold atomic hydrogen']) },
  derive: ($) => ({ E: P.HC / $.nm }),
  text: (T) => `Ultraviolet light of ${T.nm} nm shines into ${T.what}. All the atoms are in the ground level. What is the energy of one photon? Can the atoms take it in? Use hc = 1240 eV nm and levels at −13.6 eV/n².`,
  parts: [
    val('E', 'photon energy', 'eV', ($) => $.E, [[($) => 13.6 - $.E, 'That is how deep the electron would still be held.'], [($) => $.nm / 1240, 'Turn it over: E = hc/λ.']], { tol: 0.01 }),
    pick('t', 'what happens', [
      ['yes', 'Taken in: the energy matches a jump from level 1', 'The electron goes up by exactly this much.'],
      ['no', 'Not taken in: no level lies at the right height', 'An atom cannot take a part of a photon. So the light goes on.'],
      ['ion', 'Taken in: the electron is set free', 'That takes at least 13.6 eV, or a wave shorter than 91 nm.'],
    ], ($) => ([121.6, 102.6, 97.3].includes($.nm) ? 'yes' : 'no')),
  ],
  hints: ['From level 1, the jumps cost 10.2, 12.09, 12.75, 13.06 … eV.', 'Is the photon’s energy one of them?'],
  steps: ($) => [String.raw`$1240/${$.nm} = ${n3($.E)}$ eV`, [121.6, 102.6, 97.3].includes($.nm) ? String.raw`It matches $13.6\,(1-1/n^2)$ with $n = ${Math.round(1 / sqrt(1 - $.E / R1))}$.` : 'It lies between two of the allowed jumps, or below the first.'],
  second: ($) => ({ E: (H * CL) / ($.nm * 1e-9) / QE }),
  cases: [['121.6 nm', { nm: 121.6, what: 'c' }, { E: 10.2, t: 'yes' }], ['110 nm', { nm: 110, what: 'c' }, { E: 11.27, t: 'no' }]],
});
q('13', '5.3', 'bohr', 3, {
  title: 'Read a level from a line', varies: 'the series',
  vars: { b: choice([2, 'visible light or close to it. So the jump ended in level 2'], [1, 'far ultraviolet light. So the jump ended in level 1'], [3, 'infrared light. So the jump ended in level 3']), up: choice([1, '1'], [2, '2'], [3, '3'], [4, '4']) },
  derive: ($) => { const a = $.b + $.up; return { a, nm: Number(jump({ a, b: $.b }).nm.toPrecision(5)) }; },
  text: (T, $) => `A spectrum of hydrogen has a line at ${$.nm} nm. It is ${T.b}. From which level did the electron fall? How large was its orbit there, in nm? Use hc = 1239.8 eV nm, 13.598 eV and a₀ = 0.0529 nm.`,
  parts: [
    val('a', 'upper level', '', ($) => $.a, [[($) => $.up, 'That is how many steps it fell. Add the level it ended in.']], { tol: 0.01 }),
    val('r', 'radius of its orbit', 'nm', ($) => P.A0 * $.a ** 2, [[($) => P.A0 * $.a, 'The radius grows as n².']]),
  ],
  hints: ['Find the photon’s energy. Add it to the energy of the lower level.', 'The upper level is at −13.6/n². Solve for n.'],
  steps: ($) => { const E = 1239.8 / $.nm; const Eb = -13.598 / $.b ** 2; return [String.raw`Photon: $1239.8/${$.nm} = ${n3(E)}$ eV`, String.raw`Upper level: $${n3(Eb)}+${n3(E)} = ${n3(Eb + E)}$ eV`, String.raw`$n = \sqrt{13.598/${n3(-Eb - E)}} = ${$.a}$`, String.raw`$r = 0.0529\times${$.a}^2 = ${n3(P.A0 * $.a ** 2)}$ nm`]; },
  second: ($) => { const n = 1 / sqrt(1 / $.b ** 2 - 1e9 / (Rinf * $.nm)); const hb = HC / (2 * PI); return { a: n, r: (n * hb) ** 2 / (MEC2 * KE2) }; },
  cases: [['the line at 434 nm', { b: 2, up: 3 }, { a: 5, r: 1.323 }]],
});
q('14', '5.3', 'bohr', 2, {
  title: 'Two routes down', kind: 'conceptual', varies: 'the level',
  vars: { n: choice([3, '3'], [4, '4']) },
  text: (T) => `Many hydrogen atoms are lifted to level ${T.n}. They fall back to level 1, some at once and some by way of other levels. How many different lines can appear?`,
  parts: [pick('a', 'number of lines', [
    ['3', '3', 'From level 3: 3 to 2, 3 to 1 and 2 to 1.'],
    ['6', '6', 'From level 4: three that start at 4, two that start at 3, and one from 2.'],
    ['2', '2', 'Count jumps between every pair of levels.'],
    ['10', '10', 'That is for atoms in level 5.'],
  ], ($) => ($.n === 3 ? '3' : '6'))],
  hints: ['Draw the levels and every arrow down.', 'Each pair of levels gives one line.'],
  steps: ($) => [String.raw`Pairs of ${$.n} levels: $\frac{${$.n}\times${$.n - 1}}{2} = ${($.n * ($.n - 1)) / 2}$`, 'One atom gives only the photons of its own route. It takes many atoms to show all lines.'],
  cases: [['level 3', { n: 3 }, { a: '3' }], ['level 4', { n: 4 }, { a: '6' }]],
});
q('15', '5.4', 'levels', 2, {
  title: 'The dips in the current', lab: 'franck-hertz', varies: 'the setup',
  vars: { s: choice(['class', 'In a classroom tube'], ['old', 'In a tube like the one of 1914']), V: range(6, 29, 0.5, 'V') },
  text: (T) => `${T.s}, electrons cross ${T.V} V through mercury vapor. A mercury atom takes 4.9 eV or nothing. How many times does an electron pay on its way? How much energy has it left at the grid? A collector behind the grid takes only electrons that have more than 1.5 eV there. Does this one arrive?`,
  parts: [
    val('n', 'times it pays', '', ($) => Math.floor($.V / 4.9 + 1e-9), [[($) => $.V / 4.9, 'It can only pay in whole lots.']], { tol: 0.001 }),
    val('left', 'energy left', 'eV', ($) => $.V - 4.9 * Math.floor($.V / 4.9 + 1e-9), [[($) => $.V - 4.9, 'Take away 4.9 for every time it paid.'], [($) => $.V, 'It has paid on the way.']]),
    pick('c', 'the collector', [['yes', 'It arrives', 'It needs more than 1.5 eV at the grid.'], ['no', 'It is turned back', 'That takes 1.5 eV or less at the grid.']], ($) => ($.V - 4.9 * Math.floor($.V / 4.9 + 1e-9) > 1.5 ? 'yes' : 'no')),
  ],
  valid: ($) => { const l = $.V % 4.9; return l > 0.25 && l < 4.7 && Math.abs(l - 1.5) > 0.15; },
  hints: ['Every 4.9 V it can pay once.', 'Compare what is left with what the collector asks for.'],
  steps: ($) => { const n = Math.floor($.V / 4.9); return [String.raw`$${$.V}/4.9 = ${n3($.V / 4.9)}$, so it pays ${n} ${n === 1 ? 'time' : 'times'}.`, String.raw`$${$.V}-${n}\times4.9 = ${n3($.V - n * 4.9)}$ eV`, $.V - n * 4.9 > 1.5 ? 'That is more than 1.5 eV, so it arrives and adds to the current.' : 'That is less than 1.5 eV. So it is turned back, and the current is in a dip.', 'Each atom that was hit falls back and gives off light of 1240/4.9 = 253 nm.']; },
  second: ($) => { let [E, n] = [$.V, 0]; while (E >= 4.9) { E -= 4.9; n++; } return { n, left: E }; },
  sim: { scenario: 'two', setup(s, $) { s.V = $.V; }, read: (x) => ({ left: x.left }) },
  cases: [['12 V', { s: 'class', V: 12 }, { n: 2, left: 2.2, c: 'yes' }], ['15.5 V', { s: 'class', V: 15.5 }, { n: 3, left: 0.8, c: 'no' }]],
});
q('16', '5.4', 'levels', 1, {
  title: 'Why do slow ones lose nothing?', kind: 'conceptual', varies: 'the energy',
  vars: { E: choice([3, '3'], [4.5, '4.5']) },
  text: (T) => `An electron of ${T.E} eV bounces off mercury atoms hundreds of times in a tube. It keeps almost all its energy. Yet one of 5 eV loses nearly all of it in one hit. Why?`,
  parts: [pick('a', 'the reason', [
    ['level', 'The first level above the ground is 4.9 eV up. An atom cannot take a part of that', 'So below 4.9 eV the electron bounces as off a wall. The atom is 370,000 times heavier and hardly moves.'],
    ['miss', 'Slow electrons miss the atoms', 'They hit them hundreds of times.'],
    ['heat', 'They do lose energy, and the cathode gives it back', 'The cathode is far behind. Only the voltage adds energy.'],
    ['weak', 'The atoms take a little at each hit, too little to notice', 'After hundreds of hits it would show.'],
  ], 'level')],
  hints: ['What can an atom do with 3 eV?', 'Think of a vending machine that takes one size of coin.'],
  steps: () => ['The atom can be in its ground level or 4.9 eV higher, with nothing between.', 'This shows levels without any light: with electrons and a meter.'],
  cases: [['3 eV', { E: 3 }, { a: 'level' }]],
});
q('17', '5.4', 'moseley', 2, {
  title: 'Name the metal', varies: 'the metal',
  vars: { Z: choice([24, '24'], [26, '26'], [29, '29'], [42, '42'], [47, '47']), w: choice(['a', 'an old coin'], ['b', 'a piece of scrap metal'], ['c', 'the target of an X-ray tube']) },
  valid: ($) => $.w !== 'a' || [26, 29, 47].includes($.Z),
  derive: ($) => ({ keV: Number(moseley($.Z).toPrecision(4)) }),
  text: (T, $) => `X-rays from ${T.w} have a strong line at ${$.keV} keV. Use Moseley’s rule, E = 10.2 eV × (Z − 1)², to find the atomic number Z. What is the wavelength of the line, in pm? Use hc = 1240 keV pm.`,
  parts: [
    val('Z', 'atomic number', '', ($) => $.Z, [[($) => $.Z - 1, 'Add the 1 back. It stands for the electron that shields the nucleus.'], [($) => sqrt(($.keV * 1000) / 13.6) + 1, 'The factor is 10.2, which is three quarters of 13.6.']], { tol: 0.006 }),
    val('l', 'wavelength', 'pm', ($) => P.HC / $.keV, [[($) => P.HC / $.keV / 1000, 'That is in nm.']]),
  ],
  hints: ['Divide the energy by 10.2 eV and take the root.', 'λ = 1240/E, with E in keV, comes out in pm.'],
  steps: ($) => [String.raw`$Z-1 = \sqrt{${n3($.keV * 1000)}/10.2} = ${n3(sqrt(($.keV * 1000) / (0.75 * P.RYD)))}$, so $Z = ${$.Z}$: ${{ 24: 'chromium', 26: 'iron', 29: 'copper', 42: 'molybdenum', 47: 'silver' }[$.Z]}.`, String.raw`$\lambda = 1240/${$.keV} = ${n3(P.HC / $.keV)}$ pm`],
  second: ($) => { let Z = 1; while (moseley(Z + 1) <= $.keV * 1.0005) Z++; return { Z, l: ((H * CL) / ($.keV * 1000 * QE)) * 1e12 }; },
  cases: [['copper', { Z: 29, w: 'a' }, { Z: 29, l: 155 }]],
});
q('18', '5.3', 'bohr', 3, {
  title: 'Free the electron, and then some', varies: 'the light',
  vars: { n: choice([1, 'in the ground level'], [2, 'in level 2']), nm: range(40, 85, 1, 'nm') },
  text: (T) => `Light of ${T.nm} nm strikes hydrogen atoms whose electrons are ${T.n}. What kinetic energy do the freed electrons have? How long is their de Broglie wave? Use 13.6 eV, hc = 1240 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('K', 'kinetic energy', 'eV', ($) => P.HC / $.nm - R1 / $.n ** 2, [[($) => P.HC / $.nm, 'Part of the photon goes to free the electron.'], [($) => P.HC / $.nm + R1 / $.n ** 2, 'Take the binding away. Do not add it.']]),
    val('l', 'electron’s wavelength', 'nm', ($) => P.HC / sqrt(2 * P.MEC2 * (P.HC / $.nm - R1 / $.n ** 2)), [[($) => P.HC / (P.HC / $.nm - R1 / $.n ** 2), 'That is the rule for photons.']]),
  ],
  hints: ['It is the photoelectric effect with one atom. The work function is 13.6/n² eV.', 'Then λ = hc/√(2mc²K).'],
  steps: ($) => { const K = P.HC / $.nm - R1 / $.n ** 2; return [String.raw`$hf = 1240/${$.nm} = ${n3(P.HC / $.nm)}$ eV`, String.raw`$K = ${n3(P.HC / $.nm)}-${n3(R1 / $.n ** 2)} = ${n3(K)}$ eV`, String.raw`$\lambda = 1240/\sqrt{2\times511{,}000\times${n3(K)}} = ${n3(P.HC / sqrt(2 * P.MEC2 * K))}$ nm`]; },
  second: ($) => { const J = (H * CL) / ($.nm * 1e-9) - H * CL * Rinf / $.n ** 2; return { K: J / QE, l: (H / sqrt(2 * 9.1093837139e-31 * J)) * 1e9 }; },
  cases: [['50 nm from the ground level', { n: 1, nm: 50 }, { K: 11.2, l: 0.3665 }]],
});
q('19', '5.3', 'limits', 2, {
  title: 'Where Bohr’s picture fails', kind: 'conceptual', varies: 'what is asked',
  vars: { w: choice(['he', 'the energies of ordinary helium, with two electrons'], ['str', 'which lines are strong and which are weak']) },
  text: (T) => `Bohr’s model gives hydrogen’s lines very well. It fails for ${T.w}. What is the basic trouble?`,
  parts: [pick('a', 'the trouble', [
    ['orbit', 'Electrons do not run on tracks. What exists is a wave spread over the atom, and the model has none', 'With the wave and its equation, both problems can be worked out.'],
    ['acc', 'The constants were not known well enough', 'They were known well. Better constants do not help.'],
    ['rel', 'The electrons are faster than light in larger atoms', 'They never are. In hydrogen the speed is c/137.'],
    ['nuc', 'It puts the nucleus in the wrong place', 'The nucleus is at the center in both views.'],
  ], 'orbit')],
  hints: ['What did Unit 4 say about an electron’s path?', 'Could you know both the radius and the speed of an orbit exactly?'],
  steps: () => ['A track with a sharp radius and a sharp momentum breaks the uncertainty principle.', 'The Schrödinger equation keeps Bohr’s energies for hydrogen and drops the tracks.'],
  cases: [['helium', { w: 'he' }, { a: 'orbit' }]],
});
q('20', '5.4', 'levels', 2, {
  title: 'Light from a neon tube', varies: 'the tube',
  vars: { V: range(40, 74, 1, 'V'), cm: range(4, 12, 1, 'cm') },
  text: (T) => `A tube filled with neon has ${T.cm} cm between the cathode and the grid. The voltage rises evenly along it, to ${T.V} V. A neon atom takes 18.7 eV or nothing. How many glowing bands appear? How far from the cathode is the first one?`,
  parts: [
    val('n', 'number of bands', '', ($) => Math.floor($.V / 18.7), [[($) => $.V / 18.7, 'Only whole bands. The last stretch is too short for one more.']], { tol: 0.001 }),
    val('x', 'distance of the first', 'cm', ($) => ($.cm * 18.7) / $.V, [[($) => $.cm / Math.floor($.V / 18.7), 'The bands are where the electron has gained 18.7 eV, and there is a rest at the end.'], [($) => ($.cm * $.V) / 18.7, 'Turn the fraction over.']]),
  ],
  valid: ($) => $.V % 18.7 > 1 && $.V % 18.7 < 17.5,
  hints: ['Each cm gives V/length volts.', 'Where has an electron that starts at rest gained 18.7 eV?'],
  steps: ($) => [String.raw`$${$.V}/18.7 = ${n3($.V / 18.7)}$, so there are ${Math.floor($.V / 18.7)} bands.`, String.raw`$x = ${$.cm}\times\frac{18.7}{${$.V}} = ${n3(($.cm * 18.7) / $.V)}$ cm`, 'Turn the voltage up, and the bands move toward the cathode, closer together.'],
  second: ($) => { let [x, E, n, first] = [0, 0, 0, 0]; const h = $.cm / 20000; for (let i = 0; i < 20000; i++) { x += h; E += $.V / 20000; if (E >= 18.7) { E -= 18.7; n++; if (!first) first = x; } } return { n, x: first }; },
  cases: [['50 V over 10 cm', { V: 50, cm: 10 }, { n: 2, x: 3.74 }]],
});

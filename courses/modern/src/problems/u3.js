/** Unit 4 bank: matter as waves. `second` finds each number another way, most often in SI from the start. */
import { CL, H, HC, MEC2, QE } from '@flux/subjects/physics/modern-light.js';
import { HBARC, MASS, ROWS, rings, waveOf } from '@flux/subjects/physics/modern-waves.js';
import { bank, choice, n3, pick, range, val } from './kit.js';
import * as P from './printed.js';

const { list, q } = bank('u3');
export const U3 = list;
const { sqrt, PI, sin, asin, log10 } = Math;
const KG = QE / CL ** 2;
const kg = (ev) => ev * KG;
const HB = H / (2 * PI);
const slow = (V) => P.HC / sqrt(2 * P.MEC2 * V);

q('1.wavelength', '4.1', 'debroglie', 1, {
  title: 'Wavelength of an electron', varies: 'the device',
  vars: { what: choice(['tube', 'an old television tube'], ['gun', 'the electron gun of a small microscope'], ['lab', 'a classroom tube']), V: range(100, 5000, 100, 'V') },
  text: (T) => `Electrons start at rest and cross ${T.V} V in ${T.what}. What is their de Broglie wavelength, in nm? Use hc = 1240 eV nm and mc² = 511,000 eV.`,
  parts: [val('value', 'wavelength', 'nm', ($) => P.HC / sqrt(2 * P.MEC2 * $.V), [[($) => P.HC / $.V, 'That is a photon’s rule. An electron has p = √(2mK).'], [($) => P.HC / sqrt(P.MEC2 * $.V), 'K = p²/2m, so p = √(2mK). Do not lose the 2.']])],
  hints: ['Crossing V volts gives K = V eV.', 'pc = √(2 mc² K), and λ = hc/pc.'],
  steps: ($) => [String.raw`$pc = \sqrt{2\times511{,}000\times${$.V}} = ${n3(sqrt(2 * P.MEC2 * $.V))}$ eV`, String.raw`$\lambda = 1240/${n3(sqrt(2 * P.MEC2 * $.V))} = ${n3(P.HC / sqrt(2 * P.MEC2 * $.V))}$ nm`],
  second: ($) => { const v = sqrt((2 * $.V * QE) / kg(MEC2)); return { value: (H / (kg(MEC2) * v)) * 1e9 }; },
  cases: [['400 V', { what: 'lab', V: 400 }, { value: 0.0613 }]],
});
q('2.speed', '4.1', 'debroglie', 1, {
  title: 'Slow enough to see atoms', varies: 'the particle',
  vars: { who: choice(['neutron', 'neutrons', 1.675e-27], ['electron', 'electrons', 9.109e-31]), nm: range(0.1, 0.4, 0.01, 'nm') },
  derive: ($) => ({ m: $.who === 'neutron' ? 1.675e-27 : 9.109e-31, mt: $.who === 'neutron' ? '1.675 × 10⁻²⁷' : '9.109 × 10⁻³¹' }),
  text: (T, $) => `To see the spacing of atoms, you want ${T.who} with a wavelength of ${T.nm} nm. How fast must they go? Each has a mass of ${$.mt} kg. Use h = 6.626 × 10⁻³⁴ J s.`,
  parts: [val('value', 'speed', 'm/s', ($) => P.H / ($.m * $.nm * 1e-9), [[($) => P.H / ($.m * $.nm), 'Turn nm into metres.'], [($) => ($.nm * 1e-9 * $.m) / P.H, 'Turn the fraction over: v = h/(mλ).']])],
  hints: ['λ = h/p.', 'These are slow enough that p = mv.'],
  steps: ($) => [String.raw`$v = \frac{6.626\times10^{-34}}{${n3($.m)}\times${n3($.nm * 1e-9)}} = ${n3(P.H / ($.m * $.nm * 1e-9))}$ m/s`, $.who === 'neutron' ? 'Neutrons from a reactor that have cooled to room temperature move at about this speed.' : 'That takes only some tens of volts.'],
  second: ($) => { const mc2 = $.m / KG; return { value: (HC / $.nm / mc2) * CL }; },
  cases: [['neutrons at 0.18 nm', { who: 'neutron', nm: 0.18 }, { value: 2198 }]],
});
q('3.momentum', '4.1', 'debroglie', 1, {
  title: 'Momentum from a wavelength', varies: 'the particle',
  vars: { who: choice(['e', 'An electron'], ['n', 'A neutron'], ['h', 'A helium atom']), pm: range(20, 500, 10, 'pm') },
  text: (T) => `${T.who} has a wavelength of ${T.pm} pm. What is its momentum? Use h = 6.626 × 10⁻³⁴ J s.`,
  parts: [val('value', 'momentum', 'kg m/s', ($) => P.H / ($.pm * 1e-12), [[($) => P.H / ($.pm * 1e-9), 'A picometre is 10⁻¹² m.'], [($) => P.H * $.pm * 1e-12, 'Divide h by λ.']])],
  hints: ['λ = h/p, and the kind of particle does not matter.', 'Turn pm into metres first.'],
  steps: ($) => [String.raw`$p = \frac{6.626\times10^{-34}}{${n3($.pm * 1e-12)}} = ${n3(P.H / ($.pm * 1e-12))}$ kg m/s`, 'Any particle with this wavelength has this momentum. A photon too.'],
  second: ($) => ({ value: ((HC / ($.pm / 1000)) * QE) / CL }),
  cases: [['100 pm', { who: 'e', pm: 100 }, { value: 6.626e-24 }]],
});
q('concept', '4.1', 'debroglie', 1, {
  title: 'Who has the longest wave?', kind: 'conceptual', varies: 'what is equal',
  vars: { eq: choice(['v', 'the same speed'], ['K', 'the same kinetic energy']) },
  text: (T) => `An electron, a proton and a helium atom have ${T.eq}. All are slow. Which has the longest wavelength?`,
  parts: [pick('choice', 'the longest wave', [
    ['e', 'The electron', 'It is the lightest, so it has the least momentum. That holds for equal speeds, where p = mv, and for equal energies, where p = √(2mK).'],
    ['he', 'The helium atom', 'It is the heaviest, so it has the most momentum and the shortest wave.'],
    ['same', 'All have the same', 'They would need equal momenta for that.'],
    ['none', 'Only the electron has a wave', 'Neutrons, atoms and whole molecules have all made interference patterns.'],
  ], 'e')],
  hints: ['λ = h/p. Who has the least momentum?', 'Write p with m and the thing that is equal.'],
  steps: () => ['Least momentum, longest wave. The lightest one wins in both cases.'],
  cases: [['equal speeds', { eq: 'v' }, { choice: 'e' }]],
});
q('5', '4.1', 'debroglie', 2, {
  title: 'Why a baseball does not wave', varies: 'the thing',
  vars: { what: choice(['ball', 'A baseball of 0.145 kg', 0.145], ['dust', 'A grain of dust of 10⁻¹² kg', 1e-12], ['cell', 'A blood cell of 9 × 10⁻¹⁴ kg', 9e-14]), v: range(1, 40, 1, 'm/s') },
  derive: ($) => ({ m: { ball: 0.145, dust: 1e-12, cell: 9e-14 }[$.what], V: $.what === 'ball' ? $.v : $.v / 1000 }),
  text: (T, $) => `${T.what} moves at ${$.what === 'ball' ? `${T.v} m/s` : `${$.v} mm/s, which is ${n3($.v / 1000)} m/s`}. What is its wavelength? How many times smaller is that than an atomic nucleus of 10⁻¹⁵ m? Use h = 6.626 × 10⁻³⁴ J s.`,
  parts: [
    val('l', 'wavelength', 'm', ($) => P.H / ($.m * $.V), [[($) => P.H * $.m * $.V, 'Divide h by mv.']]),
    val('r', 'nucleus ÷ wavelength', '', ($) => (1e-15 * $.m * $.V) / P.H, [[($) => P.H / ($.m * $.V) / 1e-15, 'That is the other way up.']]),
  ],
  hints: ['λ = h/(mv).', 'To see fringes, you need slits not much wider than the wave.'],
  steps: ($) => [String.raw`$\lambda = \frac{6.626\times10^{-34}}{${n3($.m)}\times${n3($.V)}} = ${n3(P.H / ($.m * $.V))}$ m`, String.raw`$\frac{10^{-15}}{${n3(P.H / ($.m * $.V))}} = ${n3((1e-15 * $.m * $.V) / P.H)}$`, 'No slit can be that narrow. So nobody will see it bend round a corner.'],
  second: ($) => { const mc2 = $.m / KG; const l = (HC / (mc2 * ($.V / CL))) * 1e-9; return { l, r: 1e-15 / l }; },
  valid: ($) => $.v > 1,
  cases: [['a fast ball at 40 m/s', { what: 'ball', v: 40 }, { l: 1.142e-34, r: 8.753e18 }]],
});
q('6', '4.1', 'debroglie', 3, {
  title: 'Inside an electron microscope', varies: 'the use',
  vars: { use: choice(['virus', 'to picture a virus'], ['cryst', 'to picture rows of atoms'], ['chip', 'to check a computer chip']), kV: range(80, 300, 20, 'kV') },
  text: (T) => `A microscope runs its electrons at ${T.kV} kV ${T.use}. Find the momentum (times c) of an electron by the full rule, and its wavelength. Then find the wavelength that p = √(2mK) would give. Use mc² = 511 keV and hc = 1240 keV pm.`,
  parts: [
    val('p', 'pc', 'keV', ($) => sqrt($.kV * ($.kV + 1022)), [[($) => sqrt(1022 * $.kV), 'That is Newton’s rule. Use (pc)² = E² − (mc²)².'], [($) => $.kV + 511, 'That is the total energy. Take mc² out, as squares.']], { tol: 0.01 }),
    val('l', 'wavelength', 'pm', ($) => P.HC / sqrt($.kV * ($.kV + 1022)), [[($) => P.HC / $.kV, 'That is for a photon.']], { tol: 0.01 }),
    val('n', 'wavelength by the slow rule', 'pm', ($) => P.HC / sqrt(1022 * $.kV), [[($) => P.HC / sqrt($.kV * ($.kV + 1022)), 'That is the full rule again.']], { tol: 0.01 }),
  ],
  hints: ['Unit 2: E = K + mc², and (pc)² = E² − (mc²)².', 'That gives pc = √(K² + 2K mc²).'],
  steps: ($) => { const p = sqrt($.kV * ($.kV + 1022)); return [String.raw`$pc = \sqrt{${$.kV}^2+2\times${$.kV}\times511} = ${n3(p)}$ keV`, String.raw`$\lambda = 1240/${n3(p)} = ${n3(P.HC / p)}$ pm`, String.raw`Slow rule: $1240/\sqrt{2\times511\times${$.kV}} = ${n3(P.HC / sqrt(1022 * $.kV))}$ pm`, 'The wave is some hundred times shorter than an atom is wide. Lenses, and not the wave, set what such a microscope can show.']; },
  second: ($) => { const g = 1 + $.kV / 510.99895; const b = sqrt(1 - 1 / g / g); const m = 9.1093837139e-31; const p = g * m * b * CL; return { p: (p * CL) / QE / 1000, l: (H / p) * 1e12, n: (H / sqrt(2 * m * $.kV * 1000 * QE)) * 1e12 }; },
  cases: [['100 kV', { use: 'virus', kV: 100 }, { p: 335, l: 3.701, n: 3.878 }]],
});
q('7', '4.2', 'electrondiff', 2, {
  title: 'Bounce electrons off a crystal', varies: 'the metal',
  vars: { m: choice(['ni', 'nickel', 0.215], ['cu', 'copper', 0.22], ['ag', 'silver', 0.25]), V: range(50, 120, 2, 'eV') },
  derive: ($) => ({ d: { ni: 0.215, cu: 0.22, ag: 0.25 }[$.m] }),
  text: (T, $) => `Electrons of ${T.V} eV hit a clean face of ${T.m} straight on. Rows of atoms on the face are ${$.d} nm apart. What is the electrons’ wavelength? At what angle from the incoming beam is the first strong reflection? Use hc = 1240 eV nm and mc² = 511,000 eV.`,
  parts: [
    val('l', 'wavelength', 'nm', ($) => slow($.V), [[($) => P.HC / $.V, 'That is the rule for photons.']]),
    val('a', 'angle', 'degrees', ($) => (asin(slow($.V) / $.d) * 180) / PI, [[($) => (asin(slow($.V) / (2 * $.d)) * 180) / PI, 'Here the rows act as a grating: d sin θ = λ. The 2 belongs to Bragg’s rule for planes.']]),
  ],
  hints: ['λ = hc/√(2mc²K).', 'The rows are a grating from PHY 2049: d sin θ = λ.'],
  steps: ($) => { const l = slow($.V); return [String.raw`$\lambda = 1240/\sqrt{2\times511{,}000\times${$.V}} = ${n3(l)}$ nm`, String.raw`$\sin\theta = ${n3(l)}/${$.d} = ${n3(l / $.d)}$, so $\theta = ${n3((asin(l / $.d) * 180) / PI)}^\circ$`, 'Davisson and Germer saw this with nickel in 1927.']; },
  second: ($) => { const l = (H / sqrt(2 * kg(MEC2) * $.V * QE)) * 1e9; let [a, b] = [0, PI / 2]; for (let i = 0; i < 60; i++) { const t = (a + b) / 2; if ($.d * sin(t) < l) a = t; else b = t; } return { l, a: (a * 180) / PI }; },
  cases: [['54 eV on nickel', { m: 'ni', V: 54 }, { l: 0.1669, a: 50.9 }]],
});
q('8', '4.1', 'debroglie', 2, {
  title: 'One wavelength, two energies', varies: 'the second particle',
  vars: { who: choice(['e', 'an electron', 510999], ['n', 'a neutron', 939565000]), nm: range(0.1, 0.5, 0.02, 'nm') },
  derive: ($) => ({ m: $.who === 'e' ? 510999 : 939565420, mt: $.who === 'e' ? '511,000 eV' : '939.6 MeV' }),
  text: (T, $) => `A photon and ${T.who} both have a wavelength of ${T.nm} nm. Find the energy of the photon and the kinetic energy of the other. Use hc = 1240 eV nm and mc² = ${$.mt}.`,
  parts: [
    val('g', 'photon’s energy', 'eV', ($) => P.HC / $.nm, [[($) => (P.HC / $.nm) ** 2 / (2 * $.m), 'That is the rule for a thing with mass. A photon has E = pc.']]),
    val('K', 'kinetic energy of the other', 'eV', ($) => (P.HC / $.nm) ** 2 / (2 * $.m), [[($) => P.HC / $.nm, 'They have the same momentum, and not the same energy.'], [($) => (P.HC / $.nm) ** 2 / $.m, 'K = p²/2m.']]),
  ],
  hints: ['Same wavelength means same momentum: pc = 1240/λ.', 'Photon: E = pc. Slow particle: K = (pc)²/(2mc²).'],
  steps: ($) => { const p = P.HC / $.nm; return [String.raw`$pc = 1240/${$.nm} = ${n3(p)}$ eV. That is the photon’s energy.`, String.raw`$K = \frac{${n3(p)}^2}{2\times${n3($.m)}} = ${n3(p * p / 2 / $.m)}$ eV`, $.who === 'n' ? 'A neutron near 0.18 nm has 0.025 eV, no more than warm air. It can look at a crystal and do no harm.' : 'An X-ray with this wave has thousands of eV, and the electron about a hundred or less.']; },
  second: ($) => { const p = H / ($.nm * 1e-9); return { g: (p * CL) / QE, K: (p * p) / (2 * kg($.m)) / QE }; },
  cases: [['0.2 nm, and an electron', { who: 'e', nm: 0.2 }, { g: 6200, K: 37.6 }]],
});
q('9', '4.2', 'electrondiff', 2, {
  title: 'Read a ring', lab: 'matter-wave', varies: 'which ring',
  vars: { which: choice(['in', 'inner', 0], ['out', 'outer', 1]), kV: range(3, 9, 0.5, 'kV'), L: range(120, 180, 10, 'mm') },
  derive: ($) => ({ d: ROWS[$.which === 'in' ? 0 : 1] }),
  text: (T, $) => `Electrons cross ${T.kV} kV and go through a graphite foil. The screen is ${T.L} mm behind it. The ${T.which} ring comes from rows ${$.d} nm apart. Find the electrons’ wavelength and the radius of this ring. Use hc = 1240 eV nm, mc² = 511,000 eV and 2d sin θ = λ. The beam turns by 2θ.`,
  parts: [
    val('l', 'wavelength', 'pm', ($) => rings($).pm, [[($) => P.HC / $.kV, 'That is for photons of this energy.']]),
    val('R', 'radius', 'mm', ($) => rings($).radii[$.which === 'in' ? 0 : 1], [[($) => $.L * Math.tan(asin(rings($).lam / (2 * $.d))), 'The rows turn the beam by 2θ, not θ.'], [($) => 2 * rings($).radii[$.which === 'in' ? 0 : 1], 'That is the width of the ring. The radius is half.']], { tol: 0.03 }),
  ],
  hints: ['λ = hc/√(2mc²K). The full rule changes it by less than half a percent.', 'For small angles R ≈ 2θL ≈ λL/d.'],
  steps: ($) => { const r = rings($); return [String.raw`$\lambda = ${n3(r.pm)}$ pm`, String.raw`$\sin\theta = \frac{${n3(r.lam)}}{2\times${$.d}} = ${n3(r.lam / 2 / $.d)}$`, String.raw`$R = ${$.L}\tan2\theta = ${n3(r.radii[$.which === 'in' ? 0 : 1])}$ mm`]; },
  second: ($) => { const l = H / sqrt(2 * kg(MEC2) * $.kV * 1000 * QE * (1 + ($.kV * 1000) / (2 * MEC2))); const s = l / ($.d * 1e-9); const c = 1 - (s * s) / 2; return { l: l * 1e12, R: $.L * sqrt(1 / c / c - 1) }; },
  sim: { scenario: 'base', setup(s, $) { s.kV = $.kV; s.L = $.L; }, read: (x) => ({ l: x.pm }) },
  cases: [['the inner ring at 5 kV', { which: 'in', kV: 5, L: 140 }, { l: 17.3, R: 11.4 }]],
});
q('10', '4.2', 'electrondiff', 1, {
  title: 'Turn the knob', kind: 'conceptual', varies: 'the change',
  vars: { k: choice(['V', 'You raise the voltage of a tube that shows electron rings'], ['L', 'You move the screen of a tube that shows electron rings farther from the foil']) },
  text: (T) => `${T.k}. What do the rings do?`,
  parts: [pick('a', 'the rings', [
    ['small', 'They shrink', 'They shrink when the wave gets shorter, and that takes faster electrons.'],
    ['big', 'They grow', 'They grow when the same angles reach over a longer way.'],
    ['same', 'They stay as they are', 'The ring’s radius is near λL/d. Something in it has changed.'],
  ], ($) => ($.k === 'V' ? 'small' : 'big'))],
  hints: ['For small angles R is about λL/d.', 'Which of the three did you change?'],
  steps: ($) => [$.k === 'V' ? 'More voltage, more momentum, shorter λ. So R shrinks.' : 'λ and d stay, so the angles stay. A longer way makes R grow.'],
  cases: [['more voltage', { k: 'V' }, { a: 'small' }], ['a longer way', { k: 'L' }, { a: 'big' }]],
});
q('11', '4.3', 'doubleslit', 1, {
  title: 'How far apart are the fringes?', lab: 'one-by-one', varies: 'the detector',
  vars: { s: choice(['film', 'a photographic film'], ['chip', 'a camera chip']), pm: range(2, 10, 0.5, 'pm'), d: range(250, 1000, 50, 'nm') },
  text: (T) => `Electrons with a wavelength of ${T.pm} pm pass two slits ${T.d} nm apart and land on ${T.s} 1.0 m away. How far apart are the bright fringes, in µm?`,
  parts: [val('f', 'fringe spacing', 'µm', ($) => (1000 * $.pm) / $.d, [[($) => $.d / $.pm, 'λ goes on top, and the slit spacing below.'], [($) => (500 * $.pm) / $.d, 'That is from a bright one to the next dark one.']])],
  hints: ['It is the rule from PHY 2049.', 'Δx = λL/d, with all lengths in metres.'],
  steps: ($) => [String.raw`$\Delta x = \frac{${n3($.pm * 1e-12)}\times1.0}{${n3($.d * 1e-9)}} = ${n3(($.pm * 1e-3) / $.d)}$ m`, String.raw`That is $${n3((1000 * $.pm) / $.d)}$ µm. A magnifying lens for electrons makes it visible.`],
  second: ($) => ({ f: Math.tan(asin(($.pm * 1e-12) / ($.d * 1e-9))) * 1e6 }),
  sim: { scenario: 'many', setup(s, $) { s.pm = $.pm; s.d = $.d; }, read: (x) => ({ f: x.fringe }) },
  cases: [['5 pm and 400 nm', { s: 'film', pm: 5, d: 400 }, { f: 12.5 }]],
});
q('12', '4.3', 'born', 2, {
  title: 'What is waving?', kind: 'conceptual', varies: 'the particles',
  vars: { who: choice(['e', 'electrons'], ['n', 'neutrons'], ['m', 'large molecules']) },
  text: (T) => `You send ${T.who} at two slits, one at a time. Each makes a single dot on the screen. After thousands, the dots form fringes. What does this show?`,
  parts: [pick('a', 'the meaning', [
    ['each', 'Each one is guided by a wave that goes through both slits. The wave gives the chance of landing at each place', 'There was never a second one around to meet. So each alone carries the pattern.'],
    ['pair', 'They disturb one another on the way', 'Only one is on its way at a time.'],
    ['smear', 'Each one is spread out, and a faint copy of the whole pattern lands each time', 'Each makes one dot, whole. No one has seen a part of an electron land.'],
    ['edge', 'They bounce off the edges of the slit they went through', 'Then closing the other slit would change nothing. But it removes the fringes.'],
  ], 'each')],
  hints: ['How many were on the way at any time?', 'What happens to the fringes if you close one slit?'],
  steps: () => ['One dot each: they arrive as particles.', String.raw`Fringes in the sum: the chance $|\psi_1+\psi_2|^2$ has dark places, which one slit alone does not have.`],
  cases: [['electrons', { who: 'e' }, { a: 'each' }]],
});
q('13', '4.3', 'born', 2, {
  title: 'Peeking at the slits', kind: 'conceptual', varies: 'how the path is noted',
  vars: { how: choice(['beam', 'a faint beam of light at the slits that shows which one each electron used'], ['mark', 'a tiny device at one slit that changes a little whenever an electron passes']) },
  text: (T) => `Electrons make fringes behind two slits. Now you add ${T.how}. Nobody looks at its record. What does the screen show after many electrons?`,
  parts: [pick('a', 'the screen', [
    ['none', 'No fringes. One broad patch, the sum of what each slit gives', 'A record of the path exists. Then the chances add, and not the waves.'],
    ['same', 'The same fringes, since nobody looked', 'What counts is that the path left a mark somewhere. A person is not needed.'],
    ['half', 'Fringes half as far apart', 'The spacing λL/d has not changed. The fringes are gone.'],
    ['dark', 'Nothing. The electrons are stopped', 'They pass, and they land. Only their pattern is different.'],
  ], 'none')],
  hints: ['Could someone find out the path later?', 'Add waves when the path is unknown to the whole world. Add chances when it is on record.'],
  steps: () => [String.raw`Without a record: $|\psi_1+\psi_2|^2$. With one: $|\psi_1|^2+|\psi_2|^2$.`, 'The second has no term that changes sign, so it has no dark places.'],
  cases: [['a light beam', { how: 'beam' }, { a: 'none' }]],
});
q('14', '4.3', 'born', 3, {
  title: 'Add the waves, then square', varies: 'the detector',
  vars: { what: choice(['c', 'A small counter'], ['p', 'One pixel of a camera']), a: choice([4, '4'], [9, '9'], [16, '16'], [25, '25']), b: choice([36, '36'], [49, '49'], [64, '64'], [100, '100']) },
  text: (T) => `${T.what} sits behind two slits. With only slit 1 open it gets ${T.a} electrons a second. With only slit 2 open it gets ${T.b}. Now both are open. How many does it get each second if it sits where the two waves are in step? If they are exactly out of step? And if a detector records which slit each one uses?`,
  parts: [
    val('hi', 'in step', '', ($) => (sqrt($.a) + sqrt($.b)) ** 2, [[($) => $.a + $.b, 'First add the waves. Their sizes are the square roots of the counts.']]),
    val('lo', 'out of step', '', ($) => (sqrt($.b) - sqrt($.a)) ** 2, [[($) => $.b - $.a, 'Subtract the waves, and then square.'], [() => 0, 'The two waves are not equal in size, so they cannot cancel all the way.']]),
    val('w', 'with the path recorded', '', ($) => $.a + $.b, [[($) => (sqrt($.a) + sqrt($.b)) ** 2, 'With a record, the waves no longer add.']]),
  ],
  hints: ['The count goes as the square of the wave. So a count of 9 means a wave of size 3.', 'In step: sizes add. Out of step: they subtract. Then square.'],
  steps: ($) => [String.raw`Sizes: $\sqrt{${$.a}} = ${sqrt($.a)}$ and $\sqrt{${$.b}} = ${sqrt($.b)}$`, String.raw`In step: $(${sqrt($.a)}+${sqrt($.b)})^2 = ${(sqrt($.a) + sqrt($.b)) ** 2}$`, String.raw`Out of step: $(${sqrt($.b)}-${sqrt($.a)})^2 = ${(sqrt($.b) - sqrt($.a)) ** 2}$`, String.raw`Recorded: $${$.a}+${$.b} = ${$.a + $.b}$. It is the average of the other two.`],
  second: ($) => { const x = 2 * sqrt($.a * $.b); return { hi: $.a + $.b + x, lo: $.a + $.b - x, w: ($.a + $.b + x + $.a + $.b - x) / 2 }; },
  cases: [['9 and 64', { what: 'c', a: 9, b: 64 }, { hi: 121, lo: 25, w: 73 }]],
});
q('15', '4.3', 'doubleslit', 2, {
  title: 'Fringes from big molecules', varies: 'the molecule',
  vars: { who: choice(['c60', 'C60 molecules, balls of 60 carbon atoms. Each has 721', 721], ['por', 'dye molecules. Each has 515', 515]), v: range(100, 250, 10, 'm/s'), L: choice([1.25, '1.25'], [0.6, '0.60']) },
  derive: ($) => ({ u: $.who === 'c60' ? 721 : 515 }),
  text: (T) => `An oven sends out a beam of ${T.who} mass units and goes at ${T.v} m/s. The beam passes a grating with slits 100 nm apart. How long is the wave of one molecule? How far apart are the fringes ${T.L} m behind the grating? One mass unit is 1.661 × 10⁻²⁷ kg, and h is 6.626 × 10⁻³⁴ J s.`,
  parts: [
    val('l', 'wavelength', 'pm', ($) => (P.H / ($.u * 1.661e-27 * $.v)) * 1e12, [[($) => (P.H / ($.u * 1.661e-27 * $.v)) * 1e9, 'That is in nm. There are 1000 pm in one.']]),
    val('f', 'fringe spacing', 'µm', ($) => ((P.H / ($.u * 1.661e-27 * $.v)) * $.L) / 1e-7 * 1e6, [[($) => ((P.H / ($.u * 1.661e-27 * $.v)) * $.L) / 1e-7 * 1e9, 'Check the step from metres to µm.']]),
  ],
  hints: ['λ = h/(mv).', 'Δx = λL/d, with d = 10⁻⁷ m.'],
  steps: ($) => { const l = P.H / ($.u * 1.661e-27 * $.v); return [String.raw`$\lambda = \frac{6.626\times10^{-34}}{${$.u}\times1.661\times10^{-27}\times${$.v}} = ${n3(l)}$ m`, String.raw`$\Delta x = \frac{${n3(l)}\times${$.L}}{10^{-7}} = ${n3((l * $.L) / 1e-7)}$ m`, 'The molecule is about 1 nm wide, over a hundred times more than its wave. The wave still goes through several slits.']; },
  second: ($) => { const l = (HC / ($.u * 931494102 * ($.v / CL))) * 1000; return { l, f: l * $.L * 10 }; },
  cases: [['C60 at 220 m/s', { who: 'c60', v: 220, L: 1.25 }, { l: 2.515, f: 31.4 }]],
});
q('16', '4.4', 'uncertainty', 2, {
  title: 'The price of a small place', lab: 'spread', varies: 'the particle and the place',
  vars: { who: choice(['electron', 'An electron'], ['proton', 'A proton']), pm: range(20, 200, 10, 'pm') },
  derive: ($) => ({ m: MASS[$.who], mt: $.who === 'electron' ? '511 keV' : '938 MeV' }),
  text: (T, $) => `${T.who} is held so that its place is known to Δx = ${T.pm} pm. What is the least spread of its momentum, as Δp·c? What is the least kinetic energy, taking p equal to that spread? Use ħc = 197.3 eV nm and mc² = ${$.mt}.`,
  parts: [
    val('p', 'Δp·c', 'eV', ($) => (500 * P.HBARC) / $.pm, [[($) => (1000 * P.HBARC) / $.pm, 'The least product is ħ/2, not ħ.'], [($) => (500 * P.HC) / $.pm, 'Use ħ, which is h over 2π.']]),
    val('K', 'least kinetic energy', 'eV', ($) => ((500 * P.HBARC) / $.pm) ** 2 / (2 * $.m), [[($) => ((500 * P.HBARC) / $.pm) ** 2 / $.m, 'K = p²/2m.']]),
  ],
  hints: ['Δx Δp is at least ħ/2.', 'Then K = (pc)²/(2mc²).'],
  steps: ($) => { const p = (500 * P.HBARC) / $.pm; return [String.raw`$\Delta p\,c = \frac{197.3}{2\times${$.pm / 1000}} = ${n3(p)}$ eV`, String.raw`$K = \frac{${n3(p)}^2}{2\times${n3($.m)}} = ${n3(p * p / 2 / $.m)}$ eV`]; },
  second: ($) => { const p = HB / 2 / ($.pm * 1e-12); return { p: (p * CL) / QE, K: (p * p) / 2 / kg($.m) / QE }; },
  sim: { scenario: 'atom', setup(s, $) { s.who = $.who; s.logS = log10($.pm / 1000); s.n = 0; }, read: (x) => ({ p: x.dpc, K: x.Kmin }) },
  cases: [['an electron in 50 pm', { who: 'electron', pm: 50 }, { p: 1973, K: 3.81 }]],
});
q('17', '4.4', 'uncertainty', 3, {
  title: 'Could electrons live in the nucleus?', varies: 'the nucleus',
  vars: { n: choice(['mid', 'a middle-sized nucleus'], ['big', 'a large nucleus'], ['light', 'a light nucleus']), fm: range(1.5, 4, 0.1, 'fm') },
  valid: ($) => ({ light: $.fm <= 2.2, mid: $.fm >= 1.8 && $.fm <= 3.2, big: $.fm >= 2.8 })[$.n],
  text: (T) => `Suppose that an electron and a proton are each held in ${T.n}, with Δx = ${T.fm} fm. Find the least Δp·c, the same for both. Then find the kinetic energy of each, with p equal to Δp. Use ħc = 197.3 MeV fm. Rest energies are 0.511 MeV and 938 MeV. Mind which rule for energy holds.`,
  parts: [
    val('p', 'Δp·c', 'MeV', ($) => P.HBARC / (2 * $.fm), [[($) => P.HBARC / $.fm, 'The least product is ħ/2.']]),
    val('e', 'electron’s energy', 'MeV', ($) => sqrt((P.HBARC / (2 * $.fm)) ** 2 + 0.511 ** 2) - 0.511, [[($) => (P.HBARC / (2 * $.fm)) ** 2 / (2 * 0.511), 'This electron is near light speed. p²/2m fails.']]),
    val('q', 'proton’s energy', 'MeV', ($) => (P.HBARC / (2 * $.fm)) ** 2 / (2 * 938), [[($) => P.HBARC / (2 * $.fm), 'The proton is slow. Use p²/2m.']]),
  ],
  hints: ['Compare pc with mc² for each.', 'For the electron pc is far above mc². So K is √((pc)² + (mc²)²) − mc², close to pc.'],
  steps: ($) => { const p = P.HBARC / (2 * $.fm); return [String.raw`$\Delta p\,c = \frac{197.3}{2\times${$.fm}} = ${n3(p)}$ MeV`, String.raw`Electron: $\sqrt{${n3(p)}^2+0.511^2}-0.511 = ${n3(sqrt(p * p + 0.511 ** 2) - 0.511)}$ MeV`, String.raw`Proton: $\frac{${n3(p)}^2}{2\times938} = ${n3(p * p / 2 / 938)}$ MeV`, 'Electrons from radioactive nuclei mostly have a few MeV or less. So they cannot have been waiting inside. They are made as they leave.']; },
  second: ($) => { const p = HB / 2 / ($.fm * 1e-15); const y = Math.asinh(p / (kg(MEC2) * CL)); return { p: (p * CL) / QE / 1e6, e: 0.51099895 * 2 * Math.sinh(y / 2) ** 2, q: (p * p) / 2 / kg(MASS.proton) / QE / 1e6 }; },
  cases: [['2 fm', { n: 'mid', fm: 2 }, { p: 49.3, e: 48.8, q: 1.297 }]],
});
q('18', '4.4', 'packet', 3, {
  title: 'How fast does it spread?', lab: 'spread', varies: 'the setting',
  vars: { w: choice(['chip', 'A flash sets an electron free in a chip'], ['vac', 'A needle lets one electron go into a vacuum']), sx: range(0.5, 5, 0.1, 'nm'), n: range(1, 4, 0.5) },
  derive: ($) => ({ fs: Number((($.n * 2 * 511000 * $.sx ** 2) / (P.HBARC * 299.8)).toPrecision(4)) }),
  text: (T, $) => `${T.w}. At first its place is spread by ${T.sx} nm. Its momentum has the least spread allowed. Find the spread of its speed. Then find the spread of its place after ${$.fs} fs. Use ħc = 197.3 eV nm, mc² = 511,000 eV and c = 299.8 nm/fs.`,
  parts: [
    val('v', 'spread of speed', 'nm/fs', ($) => (P.HBARC / (2 * $.sx) / 511000) * 299.8, [[($) => (P.HBARC / $.sx / 511000) * 299.8, 'The least product is ħ/2.']]),
    val('x', 'width afterward', 'nm', ($) => $.sx * sqrt(1 + $.n ** 2), [[($) => $.sx * (1 + $.n), 'The two spreads are independent. Add them as squares.'], [($) => $.sx * $.n, 'That is the part from speed alone. Add the width it had at the start, as squares.']], { tol: 0.01 }),
  ],
  hints: ['Δv = Δp/m. In these units, Δv/c = Δp·c/mc².', 'After a time t the speeds have added Δv·t. Combine with the first width as squares.'],
  steps: ($) => { const v = (P.HBARC / (2 * $.sx) / 511000) * 299.8; return [String.raw`$\Delta p\,c = \frac{197.3}{2\times${$.sx}} = ${n3(P.HBARC / 2 / $.sx)}$ eV`, String.raw`$\Delta v = \frac{${n3(P.HBARC / 2 / $.sx)}}{511{,}000}\times299.8 = ${n3(v)}$ nm/fs`, String.raw`$\Delta v\,t = ${n3(v * $.fs)}$ nm`, String.raw`$\sqrt{${$.sx}^2+${n3(v * $.fs)}^2} = ${n3($.sx * sqrt(1 + $.n ** 2))}$ nm`]; },
  second: ($) => { const v = HB / (2 * kg(MEC2) * $.sx * 1e-9); return { v: v * 1e-6, x: Math.hypot($.sx, v * 1e-6 * $.fs) }; },
  sim: { scenario: 'atom', setup(s, $) { s.who = 'electron'; s.logS = log10($.sx); s.n = $.n; }, read: (x) => ({ x: x.wide }) },
  cases: [['1 nm for three spreading times', { w: 'vac', sx: 1, n: 3 }, { v: 0.05789, x: 3.162 }]],
});
q('19', '4.4', 'uncertainty', 2, {
  title: 'Short life, blurred energy', varies: 'the state',
  vars: { s: choice(['atom', 'An excited atom'], ['dye', 'An excited dye molecule']), ns: range(1, 20, 0.5, 'ns'), nm: range(400, 700, 20, 'nm') },
  text: (T) => `${T.s} lives ${T.ns} ns on average and then gives off light of ${T.nm} nm. Take the blur of its energy as ħ/τ. How large is it? What share is it of the photon’s energy? Use ħ = 6.582 × 10⁻¹⁶ eV s and hc = 1240 eV nm.`,
  parts: [
    val('g', 'blur of energy', 'eV', ($) => 6.582e-16 / ($.ns * 1e-9), [[($) => 4.136e-15 / ($.ns * 1e-9), 'Use ħ, not h.'], [($) => 6.582e-16 * $.ns * 1e-9, 'Divide by the life. Short lives blur more.']]),
    val('r', 'blur ÷ photon energy', '', ($) => (6.582e-16 / ($.ns * 1e-9)) / (P.HC / $.nm), [[($) => 6.582e-16 / ($.ns * 1e-9), 'Divide by the energy of the photon.']]),
  ],
  hints: ['ΔE is about ħ/τ.', 'The photon has 1240/λ eV.'],
  steps: ($) => { const g = 6.582e-16 / ($.ns * 1e-9); return [String.raw`$\Delta E = \frac{6.582\times10^{-16}}{${n3($.ns * 1e-9)}} = ${n3(g)}$ eV`, String.raw`Photon: $1240/${$.nm} = ${n3(P.HC / $.nm)}$ eV`, String.raw`Ratio: $${n3(g / (P.HC / $.nm))}$. This is why lines from atoms are so sharp, and still not perfectly sharp.`]; },
  // The same blur as a width in frequency: 1/(2πτ).
  second: ($) => { const f = 1 / (2 * PI * $.ns * 1e-9); return { g: (H * f) / QE, r: f / (CL / ($.nm * 1e-9)) }; },
  cases: [['10 ns at 620 nm', { s: 'dye', ns: 10, nm: 620 }, { g: 6.582e-8, r: 3.291e-8 }]],
});
q('20', '4.4', 'uncertainty', 1, {
  title: 'Is it clumsy measuring?', kind: 'conceptual', varies: 'who speaks',
  vars: { who: choice(['a', 'A friend says: “Every measurement gives the particle a kick. Better tools will get round Heisenberg.”'], ['b', 'A video says: “The particle has an exact place and momentum, and we cannot see both yet.”']) },
  text: (T) => `${T.who} What is the better answer?`,
  parts: [pick('a', 'the answer', [
    ['wave', 'The limit is in the wave itself. A short wave packet is made of many wavelengths, so it has no single momentum', 'It is like a short click of sound, which has no clear pitch. No tool will give it one.'],
    ['tool', 'True. Better tools will fix it', 'The limit holds for the state before anyone measures. Tools have come a long way, and the limit has not moved.'],
    ['small', 'It holds only for electrons', 'It holds for all things. For large ones the limit is far below what we can see.'],
    ['one', 'It means that we can never know a place well', 'You can, as well as you like. The price is a wide spread in momentum.'],
  ], 'wave')],
  hints: ['How would you build a short pulse out of long steady waves?', 'Does a click have a pitch?'],
  steps: () => ['Add waves of many wavelengths, and they agree in one spot and cancel elsewhere. Fewer wavelengths give a wider spot.', 'λ stands for momentum. So a narrow spot and a sharp momentum cannot go together.'],
  cases: [['the friend', { who: 'a' }, { a: 'wave' }]],
});

/** Unit 3 bank: charged particles that stop, photons that are caught or bounce, and shields. */
import { rkDecay } from '@flux/subjects/physics/foundations.js';
import { SHIELDS, beam, compton, massMu, rangeOf } from '@flux/subjects/physics/nuclear-matter.js';
import { choice, n3, num, pick, range, say, unit } from './kit.js';

const P = unit('u3');
const { PI, LN2, exp, log, sqrt, cos, tan, atan, sin } = Math;
const rad = PI / 180;
const solve = (f, a, b) => { let [lo, hi] = [a, b]; const s = Math.sign(f(lo)); for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === s) lo = m; else hi = m; } return (lo + hi) / 2; };
const K = 0.00235;
const POW = 1.757;
const reach = (E) => K * E ** POW;

/** Photon sources: energy in keV. */
const LINE = { Tc: ['technetium-99m', 140.5], Xe: ['iodine-131', 364], pet: ['a positron source', 511], Cs: ['cesium-137', 662], Co: ['cobalt-60', 1333] };
const line = (keys) => choice(...keys.map((k) => [k, `${LINE[k][1]} keV photons from ${LINE[k][0]}`]));
const EK = { lead: 88, tungsten: 69.5, iodine: 33.2 };
/** The coefficient as it would be printed in a table, cm²/g. */
const mass = (mat, E) => Number(massMu(mat, E).toPrecision(3));
const rhoOf = (mat) => SHIELDS[mat].rho;
const wall = (keys) => choice(...keys.map((k) => [k, SHIELDS[k].name]));
const bounce = (E, deg) => E / (1 + (E / 511) * (1 - cos(deg * rad)));

export const U3 = [
  P(4, '3.1', 'stopping', {
    title: 'How deep will it go?',
    vars: { E: range(80, 220, 10, 'MeV'), organ: choice(['lung', 'the lung'], ['liver', 'the liver'], ['prostate', 'the prostate']), d: range(6, 28, 1, 'cm') },
    text: (T) => `Protons go into the body to treat a tumor in ${T.organ}. In water, and in the body, their range is R = 0.00235 cm × E^1.757, with E in MeV. How far do protons of ${T.E} MeV go? What energy is needed to stop ${T.d} cm deep?`,
    lab: 'range',
    parts: [
      num('value', 'range', 'cm', ($) => reach($.E), [[($) => K * $.E * 1.757, 'The 1.757 is a power. Raise E to it.'], [($) => K * $.E ** 2, 'The power is a little under 2.']]),
      num('W', 'energy needed', 'MeV', ($) => ($.d / K) ** (1 / POW), [[($) => $.d / K / POW, 'Undo the power with its inverse: raise to 1/1.757.'], [($) => sqrt($.d / K), 'The power is 1.757, so take the 1.757th root.']]),
    ],
    hints: ['Put the energy in and raise it to the power 1.757.', 'For the second part turn it round: E = (R/0.00235)^(1/1.757).'],
    steps: ($) => [String.raw`$R = 0.00235\times${$.E}^{1.757} = ${n3(reach($.E))}$ cm`, String.raw`$E = \left(\frac{${$.d}}{0.00235}\right)^{1/1.757} = ${n3(($.d / K) ** (1 / POW))}$ MeV`, 'The rule is a fit to the sum over the whole track. It is good to 1% between 70 and 230 MeV.'],
    second: ($) => ({ value: exp(log(K) + POW * log($.E)), W: solve((E) => reach(E) - $.d, 5, 400) }),
    sim: { scenario: 'tumor', setup(s, $) { Object.assign(s, { logE: Math.log10($.E), logD: 1.6 }); }, read: (c) => ({ value: c.R }) },
    labTol: 0.015,
    worked: [{ E: 150, organ: 'prostate', d: 16 }, { value: 15.65, W: 151.9 }],
  }),
  P(5, '3.1', 'stopping', {
    title: 'Same speed, more charge', level: 2,
    vars: { E: range(30, 60, 5, 'MeV'), ion: choice(['alpha', 'An alpha'], ['deuteron', 'A hydrogen-2 nucleus'], ['helion', 'A helium-3 nucleus']) },
    derive: ($) => ({ m: { alpha: 4, deuteron: 2, helion: 3 }[$.ion], z: { alpha: 2, deuteron: 1, helion: 2 }[$.ion], R: Number(rangeOf({ E: $.E }).toPrecision(3)) }),
    text: (T, $) => `A proton of ${T.E} MeV goes ${$.R} cm in water. ${T.ion} has ${$.m} times the mass and ${$.z === 1 ? 'the same charge' : 'twice the charge'}. It goes in at the same speed as the proton. What is its energy? How far does it go?`,
    parts: [
      num('E2', 'its energy', 'MeV', ($) => $.m * $.E, [[($) => $.E, 'The speed is the same, not the energy. At one speed, energy goes as mass.'], [($) => $.m ** 2 * $.E, 'Energy goes as the mass, not as its square.']]),
      num('R2', 'its range', 'cm', ($) => ($.R * $.m) / $.z ** 2, [[($) => ($.z === 1 ? $.R / 2 : $.R * $.m), 'Two things count: more mass means more energy to lose, and more charge means a faster loss.'], [($) => $.R * 1.5, 'Range at one speed goes as mass over charge squared.']]),
    ],
    hints: ['At the same speed, kinetic energy goes as mass.', 'At the same speed, energy lost for each cm goes as charge squared. Range goes as the energy over the loss.'],
    steps: ($) => [String.raw`$E = ${$.m}\times${$.E} = ${$.m * $.E}$ MeV`, String.raw`It loses $${$.z}^2 = ${$.z ** 2}$ times as much for each cm.`, String.raw`$R = ${$.R}\times\frac{${$.m}}{${$.z ** 2}} = ${n3(($.R * $.m) / $.z ** 2)}$ cm`],
    second: ($) => ({ E2: ($.E / 938.272) * 938.272 * $.m, R2: $.ion === 'alpha' ? rangeOf({ what: 'alpha', E: $.E * 3.9726 }) : ($.R * $.m * $.E) / ($.E * $.z * $.z) }),
    secondTol: 0.012,
    worked: [{ E: 50, ion: 'deuteron' }, { E2: 100, R2: 4.44 }],
  }),
  P(6, '3.1', 'stopping', {
    title: 'Inside a smoke detector', level: 3,
    vars: { k: choice(['Am', 'americium-241, which throws out alphas of 5.49 MeV'], ['Pu', 'plutonium-238, which throws out alphas of 5.50 MeV'], ['Ra', 'radium-226, which throws out alphas of 4.78 MeV']), A: range(12, 40, 2, 'kBq') },
    derive: ($) => ({ E: { Am: 5.49, Pu: 5.5, Ra: 4.78 }[$.k] }),
    text: (T) => `A smoke detector holds ${T.A} kBq of ${T.k}. Half of the alphas go out into the air between two plates and stop there. Each pair of an electron and an ion costs 34 eV. How many pairs does one alpha make? What current flows if every pair is collected? The charge of an electron is 1.60 × 10⁻¹⁹ C.`,
    parts: [
      num('n', 'pairs for each alpha', '', ($) => ($.E * 1e6) / 34, [[($) => ($.E * 1e3) / 34, 'A MeV is 10⁶ eV.'], [($) => ($.E * 1e6) / 13.6, 'The price of a pair in air is 34 eV. Some of the energy goes into heat and light.']]),
      num('I', 'current', 'A', ($) => 0.5 * $.A * 1e3 * (($.E * 1e6) / 34) * 1.6e-19, [[($) => $.A * 1e3 * (($.E * 1e6) / 34) * 1.6e-19, 'Only half of the alphas go into the air.'], [($) => 0.5 * $.A * (($.E * 1e6) / 34) * 1.6e-19, 'A kilobecquerel is 1,000 decays a second.']]),
    ],
    hints: ['Divide the alpha’s energy by the price of a pair.', 'Alphas each second, times pairs each, times the charge of an electron.'],
    steps: ($) => { const n = ($.E * 1e6) / 34; return [String.raw`$\frac{${$.E}\times10^6}{34} = ${n3(n)}$ pairs`, String.raw`$\tfrac12\times${$.A}\times10^3 = ${n3(500 * $.A)}$ alphas a second`, String.raw`$I = ${n3(500 * $.A)}\times${n3(n)}\times1.60\times10^{-19} = ${n3(500 * $.A * n * 1.6e-19)}$ A`, 'Smoke catches the ions and the current drops. That sets off the alarm.']; },
    second: ($) => { const J = $.E * 1.6e-13; const pair = 34 * 1.6e-19; return { n: J / pair, I: ((J * $.A * 1e3) / 2 / 34) }; },
    worked: [{ k: 'Am', A: 30 }, { n: 1.615e5, I: 3.875e-10 }],
  }),
  P(7, '3.1', 'stopping', {
    title: 'Is paper enough?', level: 2,
    vars: { R: range(2.6, 6, 0.2, 'cm'), mat: choice(['paper', 'paper (0.80 g/cm³)'], ['foil', 'aluminum foil (2.70 g/cm³)'], ['film', 'plastic film (0.92 g/cm³)']) },
    derive: ($) => ({ rho: { paper: 0.8, foil: 2.7, film: 0.92 }[$.mat] }),
    text: (T) => `Alphas from a source go ${T.R} cm in air, which has a density of 0.001205 g/cm³. For light materials it is close enough to say that what counts is the mass in each square centimeter of the path. What mass is that, in mg/cm²? What thickness of ${T.mat} stops them?`,
    parts: [
      num('m', 'mass in the path', 'mg/cm²', ($) => 1000 * $.R * 0.001205, [[($) => $.R * 0.001205, 'That is in grams. A gram is 1,000 mg.'], [($) => 1000 * $.R * 0.01205, 'The density of air is 0.001205 g/cm³.']]),
      num('x', 'thickness', 'µm', ($) => (1e4 * $.R * 0.001205) / $.rho, [[($) => (1e3 * $.R * 0.001205) / $.rho, 'A centimeter is 10,000 µm.'], [($) => 1e4 * $.R * 0.001205 * $.rho, 'A denser material needs less thickness. Divide by the density.']]),
    ],
    hints: ['Mass in each square centimeter is density times thickness.', 'Set density times thickness the same in the two materials.'],
    steps: ($) => [String.raw`$${$.R}\times0.001205 = ${n3($.R * 0.001205)}$ g/cm², or ${say($.R * 1.205)} mg/cm²`, String.raw`$x = \frac{${n3($.R * 0.001205)}}{${$.rho.toFixed(2)}} = ${n3(($.R * 0.001205) / $.rho)}$ cm, or ${say((12.05 * $.R) / $.rho)} µm`, { paper: 'A sheet of office paper is about 100 µm thick. One sheet will do.', foil: 'Kitchen foil is about 16 µm thick. It takes one to two layers.', film: 'That is about the thickness of a strong plastic bag.' }[$.mat]],
    second: ($) => { const atoms = $.R * 0.001205; return { m: atoms / 1e-3, x: solve((x) => x * 1e-4 * $.rho - atoms, 0, 1e4) }; },
    worked: [{ R: 4, mat: 'paper' }, { m: 4.82, x: 60.25 }],
  }),
  P(8, '3.1', 'stopping', {
    title: 'The end of the track', kind: 'conceptual',
    vars: { ask: choice(['loss', 'the energy it loses in each millimeter'], ['speed', 'its speed'], ['past', 'the chance that it gets through a wall thicker than its range']) },
    text: (T) => `A 150 MeV proton runs through water. As it nears the end of its track, what happens to ${T.ask}?`,
    parts: [pick('a', 'it', [
      ['rises', 'rises steeply', 'A slow proton spends longer beside each electron and pulls harder on it. So the loss climbs as it slows.'],
      ['falls', 'falls to zero', 'The energy goes into tearing electrons off atoms. What is left is less and less speed.'],
      ['none', 'stays at practically nothing', 'Each proton makes many thousands of small pulls, so chance evens out. They all stop at nearly the same depth.'],
      ['half', 'drops by half in each equal step', 'That is how a beam of photons thins out. A proton loses energy bit by bit and then stops.'],
    ], ($) => ({ loss: 'rises', speed: 'falls', past: 'none' })[$.ask])],
    hints: ['Energy lost for each mm goes as 1/v².', 'A proton is slowed by many thousands of small pulls. A photon is taken by one event.'],
    steps: ($) => [{ loss: 'The loss goes as one over speed squared. It climbs to a sharp peak just before the end. This is the Bragg peak.', speed: 'The proton gives its energy to electrons until it has none.', past: 'Protons of one energy have one range, give or take about 1%. Beyond it there are none.' }[$.ask]],
    worked: [{ ask: 'loss' }, { a: 'rises' }],
  }),
  P(9, '3.2', 'photons', {
    title: 'Swallowed whole', level: 2,
    vars: { el: choice(['lead', 'lead, which costs 88.0 keV'], ['tungsten', 'tungsten, which costs 69.5 keV'], ['iodine', 'iodine, which costs 33.2 keV']), E: range(100, 300, 10, 'keV') },
    text: (T) => `A photon of ${T.E} keV is swallowed by one of the innermost electrons of ${T.el} to pull out. How much kinetic energy does the electron leave with? How fast is it, as a fraction of the speed of light? Its rest energy is 511 keV.`,
    parts: [
      num('T', 'kinetic energy', 'keV', ($) => $.E - EK[$.el], [[($) => $.E, 'Some of the energy pays to pull the electron out.'], [($) => $.E + EK[$.el], 'Pulling it out costs energy. Take it away.']]),
      num('v', 'speed', 'c', ($) => sqrt(1 - 1 / (1 + ($.E - EK[$.el]) / 511) ** 2), [[($) => sqrt(1 - 1 / (1 + $.E / 511) ** 2), 'Use the energy the electron has after it is out.'], [($) => 1 - 1 / (1 + ($.E - EK[$.el]) / 511) ** 2, 'That is v²/c². Take the square root.']]),
    ],
    hints: ['The photon is gone. Its energy went into the price and the electron’s motion.', 'γ = 1 + T/511, and v/c = √(1 − 1/γ²).'],
    steps: ($) => { const T = $.E - EK[$.el]; const g = 1 + T / 511; return [String.raw`$T = ${$.E} - ${EK[$.el].toFixed(1)} = ${n3(T)}$ keV`, String.raw`$\gamma = 1 + \frac{${n3(T)}}{511} = ${n3(g)}$`, String.raw`$\frac{v}{c} = \sqrt{1 - \frac{1}{\gamma^2}} = ${n3(sqrt(1 - 1 / g / g))}$`]; },
    second: ($) => { const W = $.E - EK[$.el] + 511; const p = sqrt(W * W - 511 * 511); return { T: W - 511, v: p / W }; },
    worked: [{ el: 'lead', E: 200 }, { T: 112, v: 0.571 }],
  }),
  P(10, '3.2', 'photons', {
    title: 'A photon becomes two particles', level: 2,
    vars: { E: range(1.8, 9, 0.2, 'MeV'), met: choice(['lead', 'a block of lead'], ['detector', 'a large germanium detector'], ['water', 'a tank of water']) },
    text: (T) => `A gamma ray of ${T.E} MeV passes near a nucleus in ${T.met} and turns into an electron and a positron. How much kinetic energy do the two share? The positron then stops, meets an electron, and the two vanish as two photons. If one of those photons escapes and all else stays, how much energy is left behind?`,
    parts: [
      num('T', 'kinetic energy shared', 'MeV', ($) => $.E - 1.022, [[($) => $.E - 0.511, 'Two particles are made. Pay for both.'], [($) => $.E, 'The masses of the two have to come from the photon.']]),
      num('D', 'energy left behind', 'MeV', ($) => $.E - 0.511, [[($) => $.E - 1.022, 'That is if both photons escape.'], [($) => $.E, 'That is if nothing escapes.']]),
    ],
    hints: ['Each of the two has a rest energy of 0.511 MeV.', 'When the positron and an electron vanish, they give back 2 × 0.511 MeV as two equal photons.'],
    steps: ($) => [String.raw`$${$.E} - 2\times0.511 = ${n3($.E - 1.022)}$ MeV`, String.raw`$${$.E} - 0.511 = ${n3($.E - 0.511)}$ MeV`, 'In a detector this makes extra peaks, 0.511 and 1.022 MeV below the full one.'],
    second: ($) => { const T = $.E - 1.022; return { T, D: T + 0.511 }; },
    worked: [{ E: 2.6, met: 'detector' }, { T: 1.578, D: 2.089 }],
  }),
  P(11, '3.2', 'photons', {
    title: 'Which way is it caught?', kind: 'conceptual',
    vars: { s: choice(['xray', 'A 40 keV X-ray goes into lead.'], ['cs', 'A 662 keV gamma ray goes into water.'], ['high', 'An 8 MeV gamma ray goes into lead.']) },
    text: (T) => `${T.s} What is most likely to happen to it first?`,
    parts: [pick('a', 'it is most likely to', [
      ['photo', 'be swallowed whole by an atom, which throws out an electron', 'This wins at low energy and in heavy atoms, where electrons are held tightly.'],
      ['compton', 'bounce off an electron and go on with less energy', 'This wins in the middle, from about 0.1 to several MeV in light materials. There the electron may as well be free.'],
      ['pair', 'turn into an electron and a positron near a nucleus', 'This needs over 1.022 MeV. It wins at several MeV in heavy atoms.'],
      ['slow', 'lose a little energy to every atom it passes', 'That is what a charged particle does. A photon goes on untouched until one event changes it.'],
    ], ($) => ({ xray: 'photo', cs: 'compton', high: 'pair' })[$.s])],
    hints: ['Ask first if it has the 1.022 MeV that a pair costs, and by how much.', 'Then ask how the energy compares with what holds the electrons. In lead that is up to 88 keV. In water it is under 1 keV.'],
    steps: ($) => [{ xray: 'At 40 keV in lead, the electrons are held about as tightly as the photon is strong. They swallow it.', cs: 'Water’s electrons are held by less than 1 keV. To a 662 keV photon they are free, so it bounces.', high: 'At 8 MeV there is plenty to make a pair, and lead’s 82 protons give a strong field to do it in.' }[$.s]],
    worked: [{ s: 'cs' }, { a: 'compton' }],
  }),
  P(12, '3.2', 'photons', {
    title: 'What comes out untouched', kind: 'conceptual',
    vars: { ask: choice(['energy', 'What is the energy of the photons that came straight through?', 'same'], ['number', 'How many of the photons came straight through?', 'less'], ['thick', 'The wall is made twice as thick. Is there a thickness that stops every one?', 'no']) },
    text: (T) => `A narrow beam of 1 MeV photons meets a concrete wall. ${T.ask}`,
    parts: [pick('a', 'the answer is', [
      ['same', 'still 1 MeV, each of them', 'A photon that met nothing has lost nothing. It does not wear down on the way.'],
      ['less', 'fewer than went in, and each one that is missing met an electron or a nucleus', 'A beam thins out by losing members. Each is lost in one event.'],
      ['no', 'no, each layer takes a fraction of what is left', 'A fraction of something always leaves something. You choose how few is few enough.'],
      ['lower', 'each has less energy, and they stop at a set depth', 'That describes a proton or an alpha.'],
    ], ($) => ({ energy: 'same', number: 'less', thick: 'no' })[$.ask])],
    hints: ['A photon is caught or it is not. There is nothing in between for one that came straight through.', 'Think of one thin layer. What does it do to the number, and to each photon?'],
    steps: ($) => [{ energy: 'They met nothing, so they still have 1 MeV. Photons that bounced have less, and they no longer go straight.', number: 'Each event takes one photon out of the beam.', thick: 'Ten half-layers leave a thousandth. Twenty leave a millionth. None leave zero.' }[$.ask]],
    worked: [{ ask: 'energy' }, { a: 'same' }],
  }),
  P(13, '3.3', 'compton', {
    title: 'After the bounce',
    vars: { s: line(['Tc', 'Xe', 'Cs', 'Co']), q: range(30, 150, 5, 'degrees') },
    derive: ($) => ({ E: LINE[$.s][1] }),
    text: (T) => `Some ${T.s} bounce off electrons and turn through ${T.q} degrees. What energy do they have then? How much does the electron get?`,
    lab: 'compton',
    parts: [
      num('E2', 'photon after', 'keV', ($) => bounce($.E, $.q), [[($) => $.E / (1 + ($.E / 511) * (1 + cos($.q * rad))), 'It is 1 − cos θ. No turn must mean no loss.']]),
      num('T', 'electron', 'keV', ($) => $.E - bounce($.E, $.q), [[($) => bounce($.E, $.q), 'That is what the photon keeps.'], [($) => $.E * (1 - cos($.q * rad)) * ($.E / 511), 'That works only for photons far below 511 keV.']]),
    ],
    valid: ($) => { const E = LINE[$.s][1]; const e = bounce(E, $.q); return Math.abs(e / (E - e) - 1) > 0.05 && $.q !== 90 && (E - e) / e > 0.05; },
    hints: ['1/E′ = 1/E + (1 − cos θ)/511, in keV.', 'What the photon lost, the electron has.'],
    steps: ($) => { const e = bounce($.E, $.q); return [String.raw`$1 - \cos${$.q}^\circ = ${n3(1 - cos($.q * rad))}$`, String.raw`$E' = \frac{${$.E}}{1 + \frac{${$.E}}{511}\times${n3(1 - cos($.q * rad))}} = ${n3(e)}$ keV`, String.raw`$T = ${$.E} - ${n3(e)} = ${n3($.E - e)}$ keV`]; },
    second: ($) => { const c = compton({ E: $.E, angle: $.q }); return { E2: c.other, T: $.E - c.other }; },
    sim: { scenario: 'cesium', setup(s, $) { Object.assign(s, { logE: Math.log10($.E), angle: $.q }); }, read: (c) => ({ E2: c.Eout, T: c.T }) },
    worked: [{ s: 'Cs', q: 60 }, { E2: 401.8, T: 260.2 }],
  }),
  P(14, '3.3', 'compton', {
    title: 'The edge in the spectrum', level: 2,
    vars: { s: line(['Xe', 'pet', 'Cs', 'Co']) },
    derive: ($) => ({ E: LINE[$.s][1] }),
    text: (T) => `A small detector looks at ${T.s}. Photons that are caught whole make a peak at the full energy. Others bounce once and leave, and only the electron’s energy stays. What is the most an electron can get? What energy does that photon leave with?`,
    lab: 'compton',
    parts: [
      num('T', 'most for the electron', 'keV', ($) => $.E - $.E / (1 + (2 * $.E) / 511), [[($) => $.E, 'A single bounce never gives the electron everything. Momentum would not balance.'], [($) => $.E - $.E / (1 + $.E / 511), 'That is for 90°. The photon gives the most when it goes straight back.']]),
      num('E2', 'photon that leaves', 'keV', ($) => $.E / (1 + (2 * $.E) / 511), [[($) => $.E / (1 + $.E / 511), 'That is for 90°. Here 1 − cos θ is 2.']]),
    ],
    hints: ['The electron gets the most when the photon is sent straight back.', 'At 180°, 1 − cos θ = 2.'],
    steps: ($) => { const e = $.E / (1 + (2 * $.E) / 511); return [String.raw`$E' = \frac{${$.E}}{1 + 2\times${$.E}/511} = ${n3(e)}$ keV`, String.raw`$T = ${$.E} - ${n3(e)} = ${n3($.E - e)}$ keV`, `So the spectrum has a peak at ${$.E} keV and a shelf that ends at ${say($.E - e)} keV. The gap between them is ${say(e)} keV.`]; },
    second: ($) => { const c = compton({ E: $.E, angle: 180 }); return { T: $.E - c.other, E2: c.other }; },
    sim: { scenario: 'cesium', setup(s, $) { Object.assign(s, { logE: Math.log10($.E), angle: 180 }); }, read: (c) => ({ T: c.T, E2: c.Eout }) },
    worked: [{ s: 'Cs' }, { T: 477.7, E2: 184.3 }],
  }),
  P(15, '3.3', 'compton', {
    title: 'Work back to the start', level: 3,
    vars: { E: range(200, 1400, 50), q: range(30, 120, 5, 'degrees') },
    derive: ($) => ({ F: Number(bounce($.E, $.q).toPrecision(4)) }),
    text: (T, $) => `A photon bounces off an electron and turns through ${T.q} degrees. It then has ${say($.F, 4)} keV. What energy did it have before? At what angle to the photon’s first direction does the electron go off?`,
    parts: [
      num('E', 'energy before', 'keV', ($) => 1 / (1 / $.F - (1 - cos($.q * rad)) / 511), [[($) => 1 / (1 / $.F + (1 - cos($.q * rad)) / 511), 'The photon had more energy before, not less. Take the term away.'], [($) => $.F, 'That is the energy after.']], { tol: 0.03 }),
      num('p', 'angle of the electron', 'degrees', ($) => atan(1 / ((1 + $.E / 511) * tan(($.q / 2) * rad))) / rad, [[($) => 180 - $.q, 'They do not go off back to back. The photon brought momentum with it.']], { tol: 0.03 }),
    ],
    valid: ($) => Math.abs(atan(1 / ((1 + $.E / 511) * tan(($.q / 2) * rad))) / rad / (180 - $.q) - 1) > 0.1,
    hints: ['1/E = 1/E′ − (1 − cos θ)/511.', 'Momentum across the line is E′ sin θ. Momentum along it is E − E′ cos θ. Their ratio is the tangent of the angle.'],
    steps: ($) => { const E = 1 / (1 / $.F - (1 - cos($.q * rad)) / 511); return [String.raw`$\frac{1}{E} = \frac{1}{${n3($.F)}} - \frac{${n3(1 - cos($.q * rad))}}{511}$, so $E = ${n3(E)}$ keV`, String.raw`Across: $${n3($.F)}\sin${$.q}^\circ = ${n3($.F * sin($.q * rad))}$ keV`, String.raw`Along: $${n3(E)} - ${n3($.F)}\cos${$.q}^\circ = ${n3(E - $.F * cos($.q * rad))}$ keV`, String.raw`$\tan\phi = ${n3(($.F * sin($.q * rad)) / (E - $.F * cos($.q * rad)))}$, so $\phi = ${n3(atan(($.F * sin($.q * rad)) / (E - $.F * cos($.q * rad))) / rad)}^\circ$`]; },
    second: ($) => { const E = solve((e) => compton({ E: e, angle: $.q }).Eout - $.F, 100, 2500); return { E, p: compton({ E, angle: $.q }).electron }; },
    worked: [{ E: 650, q: 60 }, { E: 650, p: 37.3 }],
  }),
  P(16, '3.3', 'compton', {
    title: 'Keep it or throw it out?', level: 2,
    vars: { q: range(15, 60, 5, 'degrees'), W: choice([435, '435 keV'], [460, '460 keV']) },
    valid: ($) => Math.abs(bounce(511, $.q) - $.W) > 6,
    text: (T) => `A PET scanner expects photons of 511 keV. One has bounced inside the patient and turned through ${T.q} degrees, so it points to the wrong place. The scanner throws out anything under ${T.W}. What energy does this photon have? Is it thrown out?`,
    parts: [
      num('E2', 'its energy', 'keV', ($) => bounce(511, $.q), [[($) => 511 / (2 + cos($.q * rad)), 'It is 1 − cos θ. For 511 keV, E′ = 511/(2 − cos θ).']]),
      pick('b', 'the scanner', [
        ['keep', 'keeps it, and the picture is blurred', 'This happens when the bounce was gentle. The energy is still above the limit.'],
        ['drop', 'throws it out', 'This happens when the turn was sharp enough to bring the energy under the limit.'],
      ], ($) => (bounce(511, $.q) < $.W ? 'drop' : 'keep')),
      num('L', 'energy lost', 'keV', ($) => 511 - bounce(511, $.q), [[($) => bounce(511, $.q), 'That is what it still has.']]),
    ],
    hints: ['Here E/511 is 1, so E′ = 511/(2 − cos θ).', 'Compare it with the limit.'],
    steps: ($) => { const e = bounce(511, $.q); return [String.raw`$E' = \frac{511}{2 - \cos${$.q}^\circ} = \frac{511}{${n3(2 - cos($.q * rad))}} = ${n3(e)}$ keV`, String.raw`$511 - ${n3(e)} = ${n3(511 - e)}$ keV lost`, e < $.W ? `That is under ${$.W} keV, so it is thrown out.` : `That is over ${$.W} keV, so it is kept. A tighter limit would catch it, but it would also lose good photons.`]; },
    second: ($) => { const c = compton({ E: 510.99895, angle: $.q }); return { E2: c.other, L: 510.99895 - c.other }; },
    worked: [{ q: 45, W: 435 }, { E2: 395.2, b: 'drop', L: 115.8 }],
  }),
  P(17, '3.3', 'compton', {
    title: 'The shift in the wave', kind: 'conceptual', level: 2,
    vars: { ask: choice(['shift', 'The wavelength grows by 2.43 pm. Gamma rays with a hundredth of this wavelength are then turned through the same angle. Their wavelength grows by'], ['share', 'They lose about 5% of their energy. Photons of ten times the energy are then turned through the same angle. The share they lose is'], ['zero', 'Visible light is then turned through the same angle by free electrons. The share of energy it loses is']) },
    text: (T) => `X-rays of 30 keV bounce off electrons and turn through 90°. ${T.ask}`,
    parts: [pick('a', 'the answer', [
      ['same', 'the same amount', 'λ′ − λ = (h/mc)(1 − cos θ). The first wavelength is not in it. Only the angle is.'],
      ['more', 'several times larger', 'The shift in wavelength is fixed. Next to a shorter wave, it is a larger share.'],
      ['less', 'far too small to notice', 'Next to a wave of 500,000 pm, 2.43 pm is nothing. This is why no one saw it with light.'],
      ['hund', 'a hundredth as much', 'The shift does not scale with the wave. It depends on the electron’s mass and the angle.'],
    ], ($) => ({ shift: 'same', share: 'more', zero: 'less' })[$.ask])],
    hints: ['Write the rule with wavelengths: E = hc/λ turns 1/E′ − 1/E into λ′ − λ.', 'The shift depends on the angle only. Then compare it with the wave itself.'],
    steps: ($) => [String.raw`$\lambda' - \lambda = \frac{h}{mc}(1-\cos\theta) = 2.43\ \text{pm}\times(1-\cos\theta)$`, { shift: 'At 90° it is 2.43 pm for every photon.', share: 'At 30 keV the wave is 41 pm long and the shift is 6% of it. At 300 keV the wave is 4.1 pm, and the photon loses 37% of its energy.', zero: 'Visible light is about 500,000 pm long. The shift is 5 parts in a million.' }[$.ask]],
    worked: [{ ask: 'shift' }, { a: 'same' }],
  }),
  P('u3.1.fraction', '3.4', 'attenuation', {
    title: 'How much gets through?',
    vars: { mat: wall(['lead', 'iron', 'concrete', 'water', 'aluminum']), s: line(['pet', 'Cs', 'Co']), n: range(0.6, 3.4, 0.4) },
    derive: ($) => { const E = LINE[$.s][1]; const m = mass($.mat, E); const h = LN2 / (m * rhoOf($.mat)); return { E, m, x: Number(($.n * h).toPrecision(2)) }; },
    text: (T, $) => `A narrow beam of ${T.s} meets ${$.x} cm of ${T.mat}. The mass coefficient is ${$.m} cm²/g, and the density is ${rhoOf($.mat)} g/cm³. What percent comes straight through? How thick is a half-layer?`,
    lab: 'attenuation',
    parts: [
      num('value', 'straight through', '%', ($) => 100 * exp(-$.m * rhoOf($.mat) * $.x), [[($) => 100 - 100 * exp(-$.m * rhoOf($.mat) * $.x), 'That is the percent that was stopped.']]),
      num('h', 'half-layer', 'cm', ($) => LN2 / ($.m * rhoOf($.mat)), [[($) => 1 / ($.m * rhoOf($.mat)), 'That is the mean distance a photon goes, 1/μ. Half are left after ln 2/μ.'], [($) => 2 / ($.m * rhoOf($.mat)), 'Divide ln 2 by μ, not 2.']]),
    ],
    valid: ($) => { const E = LINE[$.s][1]; const f = exp(-mass($.mat, E) * rhoOf($.mat) * Number((($.n * LN2) / (mass($.mat, E) * rhoOf($.mat))).toPrecision(2))); return Math.abs(f - 0.5) > 0.02; },
    hints: ['μ is the mass coefficient times the density. Its unit is 1/cm.', 'Then I/I₀ = e^(−μx), and the half-layer is ln 2/μ.'],
    steps: ($) => { const mu = $.m * rhoOf($.mat); return [String.raw`$\mu = ${$.m}\times${rhoOf($.mat)} = ${n3(mu)}$ per cm`, String.raw`$e^{-${n3(mu)}\times${$.x}} = e^{-${n3(mu * $.x)}} = ${n3(exp(-mu * $.x))}$, or ${say(100 * exp(-mu * $.x))}%`, String.raw`$x_{1/2} = \frac{0.6931}{${n3(mu)}} = ${n3(LN2 / mu)}$ cm`]; },
    second: ($) => { const mu = $.m * rhoOf($.mat); return { value: 100 * rkDecay(mu, $.x, 800), h: solve((x) => rkDecay(mu, x, 200) - 0.5, 1e-3, 100) }; },
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { mat: $.mat, logE: Math.log10($.E), logx: Math.log10($.x) }); }, read: (c) => ({ value: 100 * c.through, h: c.half }) },
    worked: [{ mat: 'lead', s: 'Cs', n: 1.8 }, { value: 28.76, h: 0.5507 }],
  }),
  P('u3.2.transmitted', '3.4', 'attenuation', {
    title: 'Two walls, one after the other', level: 2,
    vars: { N: range(200, 900, 100), a: range(1, 3, 0.5, 'cm'), c: range(6, 24, 2, 'cm'), first: choice(['lead', 'lead first and the concrete behind it'], ['concrete', 'concrete first and the lead behind it']) },
    text: (T) => `A cesium source sends ${T.N} thousand gammas a second at a shield of two slabs: ${T.first}. The lead is ${T.a} cm thick, and its half-layer is 0.55 cm. The concrete is ${T.c} cm thick, and its half-layer is 3.8 cm. How many half-layers is that in all? How many gammas a second come straight through?`,
    parts: [
      num('n', 'half-layers', '', ($) => $.a / 0.55 + $.c / 3.8, [[($) => ($.a + $.c) / (0.55 + 3.8), 'Count the half-layers in each slab by itself, then add.'], [($) => ($.a / 0.55) * ($.c / 3.8), 'Half-layers add. It is the fractions that multiply.']]),
      num('value', 'straight through', 'each second', ($) => $.N * 1e3 * 2 ** -($.a / 0.55 + $.c / 3.8), [[($) => $.N * 1e3 * (2 ** (-$.a / 0.55) + 2 ** (-$.c / 3.8)), 'The second slab acts on what the first let through. Multiply the fractions.'], [($) => $.N * 1e3 * exp(-($.a / 0.55 + $.c / 3.8)), 'With half-layers, use powers of ½. The e goes with μx.']], { tol: 0.03 }),
    ],
    hints: ['Divide each thickness by its own half-layer.', 'Each half-layer halves the count. The order of the slabs does not matter for a narrow beam.'],
    steps: ($) => { const n = $.a / 0.55 + $.c / 3.8; return [String.raw`$\frac{${$.a}}{0.55} + \frac{${$.c}}{3.8} = ${n3($.a / 0.55)} + ${n3($.c / 3.8)} = ${n3(n)}$`, String.raw`$2^{-${n3(n)}} = ${n3(2 ** -n)}$`, String.raw`$${$.N}\times10^3\times${n3(2 ** -n)} = ${n3($.N * 1e3 * 2 ** -n)}$ each second`]; },
    second: ($) => { const f = rkDecay(LN2, $.a / 0.55, 400) * rkDecay(LN2, $.c / 3.8, 800); return { n: -Math.log2(f), value: $.N * 1e3 * f }; },
    worked: [{ N: 500, a: 2, c: 10, first: 'lead' }, { n: 6.268, value: 6489 }],
  }),
  P('u3.3.halfvalue', '3.4', 'attenuation', {
    title: 'Measure a half-layer', level: 2,
    vars: { what: choice(['brick', 'brick'], ['glass', 'lead glass'], ['oak', 'oak'], ['ice', 'ice']), h: range(1.2, 9, 0.6), n: range(0.6, 2.4, 0.6), R0: range(600, 1800, 100) },
    derive: ($) => { const x = Number(($.n * $.h).toPrecision(2)); return { x, R: Math.round($.R0 * 2 ** (-x / $.h)) }; },
    text: (T, $) => `A detector counts ${T.R0} gammas a minute from a source. With ${$.x} cm of ${T.what} in the way it counts ${$.R}. Background has been taken off. How thick is a half-layer of ${T.what}? What thickness would let 1% through?`,
    parts: [
      num('value', 'half-layer', 'cm', ($) => ($.x * LN2) / log($.R0 / $.R), [[($) => $.x / log($.R0 / $.R), 'That is 1/μ. Multiply by ln 2.'], [($) => ($.x * $.R0) / (2 * ($.R0 - $.R)), 'The count does not fall in a straight line. Each layer takes a fraction.']], { tol: 0.03 }),
      num('y', 'for 1%', 'cm', ($) => ($.x * log(100)) / log($.R0 / $.R), [[($) => (50 * $.x * LN2) / log($.R0 / $.R), 'Fifty half-layers would leave next to nothing. Ask how many halvings make 100.'], [($) => ($.x * 2) / log($.R0 / $.R), 'The logarithm of 100 is 4.605 when you use ln. Use one kind of logarithm for both.']], { tol: 0.03 }),
    ],
    hints: ['μ = ln(before/after)/x.', 'The half-layer is ln 2/μ. For 1%, use ln 100/μ.'],
    steps: ($) => { const mu = log($.R0 / $.R) / $.x; return [String.raw`$\mu = \frac{\ln(${n3($.R0)}/${n3($.R)})}{${$.x}} = ${n3(mu)}$ per cm`, String.raw`$\frac{0.6931}{${n3(mu)}} = ${n3(LN2 / mu)}$ cm`, String.raw`$\frac{\ln100}{${n3(mu)}} = \frac{4.605}{${n3(mu)}} = ${n3(log(100) / mu)}$ cm, or 6.64 half-layers`]; },
    second: ($) => { const h = solve((v) => $.R0 * 2 ** (-$.x / v) - $.R, 0.05, 200); return { value: h, y: h * Math.log2(100) }; },
    worked: [{ what: 'brick', h: 4.8, n: 1.2, R0: 1000 }, { value: 4.8, y: 31.9 }],
  }),
  P('u3.concept', '3.4', 'attenuation', {
    title: 'Make the wall thicker', kind: 'conceptual',
    vars: { f: choice([0.1, 'lets a tenth of a narrow beam straight through'], [0.5, 'lets half of a narrow beam straight through'], [0.2, 'lets a fifth of a narrow beam straight through']), m: choice([2, 'twice'], [3, 'three times']) },
    text: (T) => `A wall ${T.f}. You make it ${T.m} as thick. What share comes straight through now?`,
    parts: [pick('choice', 'the share is', [
      ['square', 'the first share times itself', 'This is for twice the thickness. The second half of the wall does to what reaches it what the first half did.'],
      ['cube', 'the first share times itself, and times itself again', 'This is for three times the thickness. Three equal walls, one after another.'],
      ['div', 'the first share divided by how many times thicker the wall is', 'That would need the same number stopped in each layer. But later layers see fewer photons.'],
      ['zero', 'zero', 'Each layer takes a fraction of what reaches it. That always leaves some.'],
    ], ($) => ($.m === 2 ? 'square' : 'cube'))],
    hints: ['Cut the thick wall into walls like the first.', 'What reaches the second one? What does it let through?'],
    steps: ($) => [String.raw`$${$.f}^${$.m} = ${n3($.f ** $.m)}$`, `Each wall lets ${$.f} of what reaches it through. ${$.m === 2 ? 'Two' : 'Three'} in a row let through ${say($.f ** $.m)} of the start.`],
    worked: [{ f: 0.1, m: 2 }, { choice: 'square' }],
  }),
  P(18, '3.4', 'shielding', {
    title: 'The weight of a shield', level: 3,
    vars: { f: choice([10, '10'], [50, '50'], [100, '100'], [1000, '1,000']), mat: wall(['lead', 'concrete', 'iron', 'water']), s: line(['Cs', 'Co']) },
    derive: ($) => ({ m: mass($.mat, LINE[$.s][1]) }),
    text: (T, $) => `A room needs a wall that cuts ${T.s} by a factor of ${T.f}. Use ${T.mat}: ${$.m} cm²/g, and ${rhoOf($.mat)} g/cm³. How thick must it be, for photons that come straight through? What is the mass of each square meter of it?`,
    parts: [
      num('x', 'thickness', 'cm', ($) => log($.f) / ($.m * rhoOf($.mat)), [[($) => Math.log10($.f) / ($.m * rhoOf($.mat)), 'The law uses e, so use the natural logarithm.']]),
      num('M', 'mass of each m²', 'kg', ($) => (10 * log($.f)) / $.m, [[($) => log($.f) / $.m, 'That is in g/cm². There are 10⁴ cm² in a square meter and 10³ g in a kilogram.']]),
    ],
    hints: ['e^(μx) must equal the factor, with μ the mass coefficient times the density.', 'The mass behind each square centimeter is density times thickness.'],
    steps: ($) => { const mu = $.m * rhoOf($.mat); const x = log($.f) / mu; return [String.raw`$\mu = ${$.m}\times${rhoOf($.mat)} = ${n3(mu)}$ per cm`, String.raw`$x = \frac{\ln ${$.f}}{${n3(mu)}} = \frac{${n3(log($.f))}}{${n3(mu)}} = ${n3(x)}$ cm`, String.raw`$${n3(x)}\times${rhoOf($.mat)} = ${n3(x * rhoOf($.mat))}$ g/cm², or ${say(10 * x * rhoOf($.mat))} kg for each square meter`, 'At these energies every material needs about the same mass. Lead saves space, and only a little weight.']; },
    second: ($) => { const x = solve((t) => 1 / $.f - rkDecay($.m * rhoOf($.mat), t, 1500), 1e-3, 400); return { x, M: (x / 100) * rhoOf($.mat) * 1000 }; },
    worked: [{ f: 100, mat: 'concrete', s: 'Cs' }, { x: 25.4, M: 584.4 }],
  }),
  P(19, '3.4', 'attenuation', {
    title: 'Why bone is white', level: 3,
    vars: { part: choice(['arm', 'an arm'], ['leg', 'a leg'], ['hand', 'a hand']), n: range(0, 1, 0.1) },
    derive: ($) => { const o = { arm: [7, 1.5], leg: [13, 2.5], hand: [2.5, 0.6] }[$.part]; return { x: Number((o[0] * (1 + 0.3 * $.n)).toFixed(1)), b: Number((o[1] * (1 + 0.5 * $.n)).toFixed(1)) }; },
    text: (T, $) => `X-rays of 60 keV go through ${T.part} ${$.x} cm thick. Take flesh as water, with μ = 0.206 per cm. Bone has μ = 0.604 per cm. What percent comes straight through where there is flesh only? Where the beam crosses ${$.b} cm of bone and the rest is flesh, how many times fewer get through?`,
    parts: [
      num('f', 'through flesh', '%', ($) => 100 * exp(-0.206 * $.x), [[($) => 100 * exp(-0.604 * $.x), 'That is for bone all the way.'], [($) => 100 * (1 - exp(-0.206 * $.x)), 'That is what is stopped.']]),
      num('r', 'times fewer behind bone', '', ($) => exp((0.604 - 0.206) * $.b), [[($) => exp(0.604 * $.b), 'The bone takes the place of flesh. Only the difference in μ counts.'], [() => 0.604 / 0.206, 'That is the ratio of the coefficients. They sit in an exponent.']]),
    ],
    valid: ($) => { const o = { arm: 1.5, leg: 2.5, hand: 0.6 }[$.part]; return Math.abs(exp(0.398 * Number((o * (1 + 0.5 * $.n)).toFixed(1))) / 2.932 - 1) > 0.05; },
    hints: ['Use e^(−μx) for the flesh.', 'Divide the two beams. The flesh that both cross cancels, and the difference in μ is left.'],
    steps: ($) => [String.raw`$e^{-0.206\times${$.x}} = ${n3(exp(-0.206 * $.x))}$, or ${say(100 * exp(-0.206 * $.x))}%`, String.raw`With bone: $e^{-0.206\times${n3($.x - $.b)} - 0.604\times${$.b}} = ${n3(exp(-0.206 * ($.x - $.b) - 0.604 * $.b))}$`, String.raw`Ratio: $e^{(0.604-0.206)\times${$.b}} = ${n3(exp(0.398 * $.b))}$`, 'Fewer X-rays reach the plate behind bone, so it stays white there. Calcium has more protons than oxygen, and swallows low-energy photons far better.'],
    second: ($) => { const flesh = rkDecay(0.206, $.x, 500); return { f: 100 * flesh, r: flesh / (rkDecay(0.206, $.x - $.b, 500) * rkDecay(0.604, $.b, 500)) }; },
    worked: [{ part: 'leg', n: 0 }, { f: 6.87, r: 2.705 }],
  }),
  P(20, '3.5', 'shielding', {
    title: 'In the hand or in the lung', kind: 'conceptual',
    vars: { where: choice(['in', 'You breathe each of them in as dust.'], ['out', 'Each sits on a bench, a meter away.'], ['bag', 'You carry each in a thin plastic bag in your pocket, for a minute.']) },
    text: (T) => `Three sources send out the same number of particles each second. One gives alphas of 5 MeV, one gives betas of 1 MeV, and one gives gammas of 1 MeV. ${T.where} Which gives the living cells near it the most energy?`,
    parts: [pick('a', 'the worst is', [
      ['alpha', 'the alpha source', 'Inside the body there is no dead skin in the way. The whole 5 MeV is left within a few hundredths of a millimeter.'],
      ['beta', 'the beta source', 'Right at the skin, betas get a few millimeters in and leave all they have. Alphas do not get through the bag, and most gammas go straight through you.'],
      ['gamma', 'the gamma source', 'A meter of air stops alphas and takes little from gammas. Only the gammas reach deep into the body from there.'],
      ['same', 'all three alike', 'The numbers are equal. What gets to the cells, and how much each leaves there, is not.'],
    ], ($) => ({ in: 'alpha', out: 'gamma', bag: 'beta' })[$.where])],
    hints: ['Ask which of them can reach living cells at all.', 'Then ask how much energy each leaves in the first few millimeters.'],
    steps: ($) => [{ in: 'Nothing stands between the dust and the cells. The alphas leave all of their energy in a tiny space.', out: 'Alphas stop after a few centimeters of air. Betas of 1 MeV mostly get across, but stop in the skin and clothes. The gammas go deep.', bag: 'The bag stops the alphas. The betas get out and stop in the skin. Most gammas pass through without a trace.' }[$.where]],
    worked: [{ where: 'in' }, { a: 'alpha' }],
  }),
  P(21, '3.5', 'shielding', {
    title: 'What goes around it?', kind: 'conceptual',
    vars: { s: choice(['P', 'phosphorus-32. It gives betas of up to 1.71 MeV and no gammas'], ['Cs', 'cesium-137 in a steel capsule. It gives gammas of 662 keV'], ['n', 'californium-252. It gives fast neutrons, and some gammas'], ['Po', 'polonium-210. It gives alphas of 5.3 MeV and hardly anything else']) },
    text: (T) => `A source holds ${T.s}. What should the shield be?`,
    parts: [pick('a', 'use', [
      ['plastic', 'a centimeter of plastic, and lead outside it if needed', 'Light atoms stop betas gently. In lead, betas are thrown about and make X-rays.'],
      ['lead', 'lead, a few centimeters thick', 'Heavy and dense, so it catches gammas in the least space.'],
      ['water', 'water or wax, half a meter or more', 'Hydrogen nuclei weigh the same as neutrons, so they take the most in each hit. Neutrons fly through lead.'],
      ['glass', 'the glass of its own bottle', 'A particle that stops in paper needs no more than that.'],
    ], ($) => ({ P: 'plastic', Cs: 'lead', n: 'water', Po: 'glass' })[$.s])],
    hints: ['First name what comes out: heavy and charged, light and charged, a photon, or a neutron.', 'Charged particles stop in a set distance. Photons need many electrons in the way. Neutrons need something their own weight to hit.'],
    steps: ($) => [{ P: 'Plastic first. Lead next to the source would turn part of the betas’ energy into X-rays, which are harder to stop.', Cs: 'Photons: lead. The steel has already stopped the betas.', n: 'Neutrons have no charge and ignore electrons. They lose most when they hit hydrogen.', Po: 'Alphas stop in a few hundredths of a millimeter. The danger is in letting the material out of the bottle.' }[$.s]],
    worked: [{ s: 'P' }, { a: 'plastic' }],
  }),
  P(22, '3.5', 'shielding', {
    title: 'Lead or concrete?', level: 3,
    vars: { n: range(4, 12, 1), s: line(['Cs', 'Co', 'Tc']), area: range(8, 24, 2, 'm²') },
    derive: ($) => { const E = LINE[$.s][1]; return { a: Number((LN2 / (massMu('lead', E) * 11.34)).toPrecision(3)), b: Number((LN2 / (massMu('concrete', E) * 2.3)).toPrecision(3)) }; },
    text: (T, $) => `A wall of ${T.area} m² must have ${T.n} half-layers against ${T.s}. A half-layer of lead (11.34 g/cm³) is ${$.a} cm. One of concrete (2.3 g/cm³) is ${$.b} cm. How thick is the concrete wall? How many times heavier is it than a lead wall that does the same?`,
    parts: [
      num('x', 'concrete', 'cm', ($) => $.n * $.b, [[($) => $.n * $.a, 'That is the lead.'], [($) => 2 ** $.n * $.b, 'Each half-layer adds the same thickness. It is the beam that halves.']]),
      num('r', 'concrete’s mass over lead’s', '', ($) => ($.b * 2.3) / ($.a * 11.34), [[($) => $.b / $.a, 'That compares thickness. Bring in the densities.'], [($) => ($.b * 2.3) / $.a, 'The lead’s density has been left out.']]),
      num('M', 'mass of the concrete', 'tonnes', ($) => ($.area * $.n * $.b * 2.3) / 100, [[($) => ($.area * $.n * $.b) / 100, 'That is the volume in m³. Each one has a mass of 2.3 tonnes.']]),
    ],
    hints: ['Thickness is the number of half-layers times one half-layer.', 'For each square meter, mass goes as thickness times density. A cubic meter of concrete is 2.3 tonnes.'],
    steps: ($) => [String.raw`$${$.n}\times${$.b} = ${n3($.n * $.b)}$ cm of concrete. The lead would be ${say($.n * $.a)} cm.`, String.raw`$\frac{${$.b}\times2.3}{${$.a}\times11.34} = ${n3(($.b * 2.3) / ($.a * 11.34))}$`, String.raw`$${$.area}\times${n3(($.n * $.b) / 100)}\times2.3 = ${n3(($.area * $.n * $.b * 2.3) / 100)}$ tonnes`, { Tc: 'At 140 keV lead swallows photons whole, so it wins by a wide margin.', Cs: 'At 662 keV photons mostly bounce off electrons. Any material does it about equally well for its mass.', Co: 'At over 1 MeV photons mostly bounce off electrons. The two walls have nearly the same mass.' }[$.s]],
    second: ($) => { const x = solve((t) => 2 ** (-t / $.b) - 2 ** -$.n, 0.01, 2000); const lead = $.n * $.a; return { x, r: (x * 2.3) / (lead * 11.34), M: $.area * 1e4 * x * 2.3 * 1e-6 }; },
    worked: [{ n: 7, s: 'Cs', area: 12 }, { x: 26.8, r: 1.41, M: 7.39 }],
  }),
];

/** Unit 2 bank: the law of decay, chains, alpha, beta and gamma decay, and dating. */
import { rkDecay, simpson } from '@flux/subjects/physics/foundations.js';
import { ALPHAS, BETAS, DAY, HALF, HOUR, MIN, YEAR, twoStepNumeric } from '@flux/subjects/physics/nuclear-decay.js';
import { nuclide, qValue } from '@flux/subjects/physics/nuclear-masses.js';
import { choice, n3, num, pick, range, say, unit } from './kit.js';

const P = unit('u2');
const { LN2, PI, cbrt, exp, log, log10, sqrt, round } = Math;
const NA = 6.022e23;
const named = (keys) => choice(...keys.map((k) => [k, `${nuclide(k).name}-${nuclide(k).A}`]));
const nameOf = (k) => `${nuclide(k).name}-${nuclide(k).A}`;
const m6 = (k) => nuclide(k).mass.toFixed(6);
const two = (x) => Number(x.toPrecision(2));
const four = (x) => Number(x.toPrecision(4));

/** Half-lives in the unit a person would use. */
const ISO = {
  'Tc-99m': { name: 'technetium-99m', M: 99, T: 6.007, u: 'hours', s: HOUR },
  'F-18': { name: 'fluorine-18', M: 18, T: 109.7, u: 'minutes', s: MIN },
  'I-131': { name: 'iodine-131', M: 131, T: 8.025, u: 'days', s: DAY },
  'Rn-222': { name: 'radon-222', M: 222, T: 3.822, u: 'days', s: DAY },
  'Co-60': { name: 'cobalt-60', M: 60, T: 5.271, u: 'years', s: YEAR },
  'Cs-137': { name: 'cesium-137', M: 137, T: 30.04, u: 'years', s: YEAR },
  'Ra-226': { name: 'radium-226', M: 226, T: 1600, u: 'years', s: YEAR },
  'Am-241': { name: 'americium-241', M: 241, T: 432.6, u: 'years', s: YEAR },
};
const iso = (keys) => choice(...keys.map((k) => [k, ISO[k].name]));
const secs = ($) => ISO[$.k].T * ISO[$.k].s;
/** Solve f(t) = 0 between a and b, for second routes. */
const solve = (f, a, b) => { let [lo, hi] = [a, b]; const s = Math.sign(f(lo)); for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Math.sign(f(m)) === s) lo = m; else hi = m; } return (lo + hi) / 2; };

const LINES = {
  Ni: { what: 'A nickel-60 nucleus, left excited by the decay of cobalt-60, drops from its level at 2.506 MeV to the one at 1.333 MeV', E: 2.506 - 1.333, A: 60, from: '2.506', to: '1.333' },
  Ni2: { what: 'A nickel-60 nucleus, left excited by the decay of cobalt-60, drops from its level at 1.333 MeV to the lowest one', E: 1.333, A: 60, from: '1.333', to: '0' },
  Ba: { what: 'A barium-137 nucleus, left excited by the decay of cesium-137, drops from its level at 0.662 MeV to the lowest one', E: 0.662, A: 137, from: '0.662', to: '0' },
  Xe: { what: 'A xenon-131 nucleus, left excited by the decay of iodine-131, drops from its level at 0.364 MeV to the lowest one', E: 0.364, A: 131, from: '0.364', to: '0' },
};
const SERIES = {
  'U-238 Pb-206': ['uranium-238', 'lead-206', 238, 92, 206, 82], 'U-235 Pb-207': ['uranium-235', 'lead-207', 235, 92, 207, 82], 'Th-232 Pb-208': ['thorium-232', 'lead-208', 232, 90, 208, 82],
  'U-238 Ra-226': ['uranium-238', 'radium-226', 238, 92, 226, 88], 'Ra-226 Pb-210': ['radium-226', 'lead-210', 226, 88, 210, 82],
};
const PLUS = { 'F-18': 'O-18', 'C-11': 'B-11', 'N-13': 'C-13', 'O-15': 'N-15', 'Na-22': 'Ne-22' };
const dm = (a, b) => nuclide(a).mass - nuclide(b).mass;
const AL = Object.fromEntries(ALPHAS.map((a) => [a.key, a]));

export const U2 = [
  P('u2.1.remaining', '2.1', 'decay-law', {
    title: 'What is left in the vial',
    vars: { k: iso(['Tc-99m', 'F-18', 'I-131', 'Rn-222']), x: range(0.5, 4, 0.25), A0: range(100, 900, 50, 'MBq') },
    derive: ($) => ({ t: two($.x * ISO[$.k].T) }),
    valid: ($) => Math.abs(two($.x * ISO[$.k].T) / ISO[$.k].T - 1) > 0.1,
    text: (T, $) => `A sealed vial holds ${T.k} with an activity of ${T.A0} MBq. Its half-life is ${ISO[$.k].T} ${ISO[$.k].u}. What percent of the atoms is left after ${$.t} ${ISO[$.k].u}? What is the activity then?`,
    lab: 'decay',
    parts: [
      num('value', 'atoms left', '%', ($) => 100 * 2 ** (-$.t / ISO[$.k].T), [[($) => 100 * exp(-$.t / ISO[$.k].T), 'That is e to the minus t/T½. The rate λ is ln 2/T½, or use 2 to the minus t/T½.'], [($) => 100 - 100 * 2 ** (-$.t / ISO[$.k].T), 'That is the percent that has gone.']]),
      num('A', 'activity', 'MBq', ($) => $.A0 * 2 ** (-$.t / ISO[$.k].T), [[($) => $.A0 * exp(-$.t / ISO[$.k].T), 'The half-life and the mean life differ by ln 2.'], [($) => ($.A0 * ISO[$.k].T) / (ISO[$.k].T + $.t), 'Decay is not a slow division. Each half-life halves what is there.']]),
    ],
    hints: ['Count the half-lives that have passed. It need not be a whole number.', 'The fraction left is ½ to that power. The activity follows the atoms.'],
    steps: ($) => { const n = $.t / ISO[$.k].T; const f = 2 ** -n; return [String.raw`$n = \frac{${$.t}}{${ISO[$.k].T}} = ${n3(n)}$ half-lives`, String.raw`$\left(\tfrac12\right)^{${n3(n)}} = ${n3(f)}$, or ${say(100 * f)}%`, String.raw`$A = ${$.A0}\times${n3(f)} = ${n3($.A0 * f)}$ MBq`]; },
    second: ($) => { const f = rkDecay(LN2, $.t / ISO[$.k].T, 800); return { value: 100 * f, A: $.A0 * f }; },
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { iso: $.k, x: $.t / ISO[$.k].T }); }, read: (c) => ({ value: 100 * c.left }) },
    worked: [{ k: 'I-131', x: 2, A0: 400 }, { value: 25.1, A: 100.4 }],
  }),
  P('u2.2.activity', '2.1', 'decay-law', {
    title: 'How busy is a speck?', level: 2,
    vars: { k: iso(['Tc-99m', 'I-131', 'Co-60', 'Cs-137', 'Ra-226', 'Am-241']), m: range(0.2, 2, 0.1, 'µg') },
    text: (T, $) => `A source holds ${T.m} µg of ${T.k}, with a half-life of ${say(ISO[$.k].T, 4)} ${ISO[$.k].u}. Take ${ISO[$.k].M} g for a mole${ISO[$.k].u === 'years' ? ' and 3.156 × 10⁷ s for a year' : ''}. How many atoms is that? How many decay each second?`,
    parts: [
      num('N', 'atoms', '', ($) => ($.m * 1e-6 * NA) / ISO[$.k].M, [[($) => ($.m * 1e-3 * NA) / ISO[$.k].M, 'A microgram is 10⁻⁶ g.'], [($) => $.m * 1e-6 * NA, 'Divide by the grams in a mole first.']]),
      num('value', 'activity', 'Bq', ($) => (LN2 / secs($)) * (($.m * 1e-6 * NA) / ISO[$.k].M), [[($) => ($.m * 1e-6 * NA) / ISO[$.k].M / secs($), 'The chance each second is ln 2 divided by the half-life.'], [($) => (LN2 / ISO[$.k].T) * (($.m * 1e-6 * NA) / ISO[$.k].M), 'Put the half-life in seconds. A becquerel is one decay a second.']]),
    ],
    hints: ['Grams, then moles, then atoms.', 'Then A = λN with λ = ln 2/T½, and T½ in seconds.'],
    steps: ($) => { const o = ISO[$.k]; const N = ($.m * 1e-6 * NA) / o.M; return [String.raw`$N = \frac{${$.m}\times10^{-6}}{${o.M}}\times6.022\times10^{23} = ${n3(N)}$`, String.raw`$T_{1/2} = ${n3(secs($))}$ s, so $\lambda = \frac{0.6931}{${n3(secs($))}} = ${n3(LN2 / secs($))}$ per second`, String.raw`$A = \lambda N = ${n3((LN2 / secs($)) * N)}$ Bq`, 'One curie is 3.7 × 10¹⁰ Bq. It was set to match a gram of radium.']; },
    second: ($) => { const N = ($.m * 1e-9) / (ISO[$.k].M * 1.66054e-27); return { N, value: -N * Math.expm1(-LN2 * (1 / secs($))) }; },
    worked: [{ k: 'Ra-226', m: 1 }, { N: 2.665e15, value: 3.66e4 }],
  }),
  P('u2.3.lambda', '2.1', 'decay-law', {
    title: 'The chance in one second',
    vars: { k: iso(['Tc-99m', 'F-18', 'I-131', 'Rn-222', 'Co-60']) },
    text: (T, $) => `The half-life of ${T.k} is ${ISO[$.k].T} ${ISO[$.k].u}. ${ISO[$.k].u === 'years' ? 'A year is 3.156 × 10⁷ s. ' : ''}What is the chance that one nucleus decays in the next second? What is the mean life, in ${ISO[$.k].u}?`,
    lab: 'decay',
    parts: [
      num('value', 'decay constant', 's⁻¹', ($) => LN2 / secs($), [[($) => 1 / secs($), 'That is one over the half-life. Put ln 2 on top.'], [($) => LN2 / ISO[$.k].T, 'That is the chance in one of the larger units of time. Change the half-life to seconds.']]),
      num('mean', 'mean life', 'same as the half-life', ($) => ISO[$.k].T / LN2, [[($) => ISO[$.k].T * LN2, 'Divide by ln 2. A few atoms last far longer than the half-life, so the mean is above it.'], [($) => ISO[$.k].T, 'That is the half-life. The mean is pulled up by the atoms that last long.']]),
    ],
    hints: ['λ = ln 2/T½, with the half-life in seconds.', 'The mean life is 1/λ, which is T½/ln 2.'],
    steps: ($) => [String.raw`$T_{1/2} = ${n3(secs($))}$ s`, String.raw`$\lambda = \frac{0.6931}{${n3(secs($))}} = ${n3(LN2 / secs($))}$ per second`, String.raw`$\frac{1}{\lambda} = \frac{${ISO[$.k].T}}{0.6931} = ${n3(ISO[$.k].T / LN2)}$ ${ISO[$.k].u}`],
    second: ($) => ({ value: solve((l) => exp(-l * secs($)) - 0.5, 0, 50 / secs($)), mean: simpson((x) => ISO[$.k].T * 2 ** -x, 0, 60, 4000) }),
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { iso: $.k, x: 0 }); }, read: (c) => ({ value: c.lambda }) },
    worked: [{ k: 'Tc-99m' }, { value: 3.205e-5, mean: 8.67 }],
  }),
  P('u2.concept', '2.1', 'decay-law', {
    title: 'Does a nucleus get old?', kind: 'conceptual',
    vars: { ask: choice(['one', 'survives one more half-life'], ['two', 'survives two more half-lives'], ['five', 'survives until a total of five half-lives have passed since the start']) },
    text: (T) => `You follow one nucleus. Three half-lives have passed and it has not decayed yet. What is the chance that it ${T.ask}?`,
    parts: [pick('choice', 'the chance is', [
      ['0', 'zero, because its time is up', 'A half-life is not a limit. It says what share of a crowd is left.'],
      ['1/16', '1 in 16', 'That is the chance a new nucleus lasts four half-lives. This one has already lasted three of them.'],
      ['1/32', '1 in 32', 'That is the chance a new nucleus lasts five. This one has already got through three.'],
      ['1/4', '1 in 4', 'Two half-lives are still to come, and each is a coin toss. What came before does not count.'],
      ['1/2', '1 in 2', 'One half-life is still to come. It is a coin toss, as for a nucleus made today.'],
    ], ($) => ($.ask === 'one' ? '1/2' : '1/4'))],
    hints: ['A nucleus keeps no record of its age.', 'So start the clock now. How many half-lives are still to come?'],
    steps: ($) => ['The chance in each moment is the same for old and new nuclei.', `The three half-lives behind it do not matter. ${$.ask === 'one' ? 'One half-life is ahead: ½.' : 'Two half-lives are ahead: ½ × ½ = ¼.'}`],
    worked: [{ ask: 'one' }, { choice: '1/2' }],
  }),
  P(5, '2.1', 'decay-law', {
    title: 'Find the half-life', level: 2,
    vars: { T: range(2, 60, 1), n: range(0.6, 2.2, 0.2), A0: range(200, 950, 50, 'kBq'), u: choice(['hours', 'hours'], ['days', 'days'], ['min', 'minutes']) },
    derive: ($) => { const t = Math.max(1, round($.n * $.T)); return { t, A: Number(($.A0 * 2 ** (-t / $.T)).toPrecision(3)) }; },
    text: (T, $) => `An unknown source reads ${T.A0} kBq. After ${$.t} ${T.u} it reads ${$.A} kBq. Find its half-life in ${T.u}. Then predict the reading after another ${$.t} ${T.u}.`,
    parts: [
      num('T', 'half-life', 'same as the time', ($) => ($.t * LN2) / log($.A0 / $.A), [[($) => $.t / log($.A0 / $.A), 'That is the mean life. Multiply by ln 2.'], [($) => ($.t * LN2) / log10($.A0 / $.A), 'The ln 2 goes with a natural logarithm. Use ln for both.']], { tol: 0.03 }),
      num('A3', 'next reading', 'kBq', ($) => $.A ** 2 / $.A0, [[($) => 2 * $.A - $.A0 * 0.999, 'That takes away the same amount again. Decay takes away the same fraction.'], [($) => $.A / 2, 'Another equal time has passed, which need not be one half-life.']], { tol: 0.03 }),
    ],
    valid: ($) => { const t = Math.max(1, round($.n * $.T)); return Math.abs(t / $.T - 1) > 0.12; },
    hints: ['The ratio of the two readings is 2 to the power t/T½.', 'Equal times take away equal fractions. So the third reading is to the second as the second is to the first.'],
    steps: ($) => [String.raw`$\ln\frac{${$.A0}}{${$.A}} = ${n3(log($.A0 / $.A))}$`, String.raw`$T_{1/2} = \frac{${$.t}\times0.6931}{${n3(log($.A0 / $.A))}} = ${n3(($.t * LN2) / log($.A0 / $.A))}$`, String.raw`$${$.A}\times\frac{${$.A}}{${$.A0}} = ${n3($.A ** 2 / $.A0)}$ kBq`],
    second: ($) => { const T = solve((x) => $.A0 * 2 ** (-$.t / x) - $.A, $.t / 20, $.t * 20); return { T, A3: $.A0 * rkDecay(LN2, (2 * $.t) / T, 800) }; },
    worked: [{ T: 20, n: 1.6, A0: 800, u: 'days' }, { T: 20, A3: 87.1 }],
  }),
  P(6, '2.1', 'decay-law', {
    title: 'Ready for the scan', level: 3,
    vars: { k: iso(['F-18', 'Tc-99m']), A: range(200, 400, 20, 'MBq'), h: range(1, 9, 0.5, 'hours') },
    text: (T, $) => `A patient needs ${T.A} MBq of ${T.k} at scan time. The dose is made ${T.h} hours earlier. The half-life is ${ISO[$.k].T} ${ISO[$.k].u}. What activity must be made? How many atoms is that?`,
    parts: [
      num('A0', 'activity to make', 'MBq', ($) => $.A * 2 ** (($.h * HOUR) / secs($)), [[($) => $.A * 2 ** ((-$.h * HOUR) / secs($)), 'That is less than the patient needs. Go back in time, so the activity is larger.'], [($) => $.A * exp(($.h * HOUR) / secs($)), 'That treats the half-life as the mean life.']]),
      num('N', 'atoms', '', ($) => ($.A * 1e6 * 2 ** (($.h * HOUR) / secs($)) * secs($)) / LN2, [[($) => ($.A * 2 ** (($.h * HOUR) / secs($)) * secs($)) / LN2, 'A megabecquerel is 10⁶ decays a second.'], [($) => $.A * 1e6 * 2 ** (($.h * HOUR) / secs($)) * secs($), 'N = A/λ, and 1/λ is T½/ln 2.']]),
    ],
    hints: ['Going back one half-life doubles the activity.', 'For the atoms, turn A = λN round: N = A T½/ln 2, in seconds.'],
    steps: ($) => { const n = ($.h * HOUR) / secs($); const A0 = $.A * 2 ** n; return [String.raw`$n = \frac{${$.h}\text{ h}}{T_{1/2}} = ${n3(n)}$ half-lives`, String.raw`$A_0 = ${$.A}\times2^{${n3(n)}} = ${n3(A0)}$ MBq`, String.raw`$N = \frac{${n3(A0 * 1e6)}\times${n3(secs($))}}{0.6931} = ${n3((A0 * 1e6 * secs($)) / LN2)}$ atoms`, `That is ${say((1e9 * (A0 * 1e6 * secs($) * ISO[$.k].M)) / LN2 / NA, 2)} ng. You could not see it.`]; },
    second: ($) => { const A0 = $.A / rkDecay(LN2, ($.h * HOUR) / secs($), 1500); return { A0, N: simpson((x) => A0 * 1e6 * secs($) * 2 ** -x, 0, 60, 6000) }; },
    worked: [{ k: 'Tc-99m', A: 300, h: 6 }, { A0: 599.5, N: 1.87e13 }],
  }),
  P(7, '2.1', 'decay-law', {
    title: 'Short life or long life', kind: 'conceptual',
    vars: { ask: choice(['rate', 'They hold the same number of atoms. Which has the higher activity?'], ['atoms', 'They have the same activity. Which holds more atoms?'], ['later', 'They have the same activity now. Which has the higher activity a month from now?']) },
    text: (T) => `Source X has a half-life of 8 days and source Y has one of 30 years. ${T.ask}`,
    parts: [pick('a', 'the answer is', [
      ['X', 'X, with the short half-life', 'Activity is λN. A short half-life means a large λ, so X wins only when the atoms are equal.'],
      ['Y', 'Y, with the long half-life', 'A long half-life means a small chance for each atom. So it takes more atoms to give the same activity, and they last.'],
      ['same', 'neither, they are equal', 'Two things set the activity: how many atoms, and how likely each is to go. Only one of them is equal here.'],
    ], ($) => ($.ask === 'rate' ? 'X' : 'Y'))],
    hints: ['Write A = λN, with λ = ln 2/T½.', 'Hold equal what the question holds equal. Then ask what the other half-life does.'],
    steps: ($) => [String.raw`$A = \frac{\ln 2}{T_{1/2}}N$`, { rate: 'With equal N, the shorter half-life gives the larger A. That is X.', atoms: 'With equal A, N goes as the half-life. Y holds over a thousand times more atoms.', later: 'After 30 days X has gone through nearly four half-lives and is down to about 7%. Y has hardly changed.' }[$.ask]],
    worked: [{ ask: 'rate' }, { a: 'X' }],
  }),
  P(8, '2.2', 'chain', {
    title: 'Parent and daughter in step', level: 2,
    vars: { pair: choice(['Ra', 'radium-226'], ['Sr', 'strontium-90']), m: range(1, 9, 0.5, 'ng') },
    derive: ($) => ($.pair === 'Ra' ? { M: 226, T1: 1600, T2: 3.822, child: 'radon-222', wait: 'two months', u: 'days', s: DAY } : { M: 90, T1: 28.91, T2: 64.05, child: 'yttrium-90', wait: 'two months', u: 'hours', s: HOUR }),
    text: (T, $) => `${T.m} ng of pure ${T.pair} is sealed in a glass tube for ${$.wait}. It decays with a half-life of ${say($.T1, 4)} years into ${$.child}, whose half-life is ${$.T2} ${$.u}. Take ${$.M} g for a mole and 3.156 × 10⁷ s for a year. What is the activity of the ${$.child} now? How many atoms of it are there?`,
    parts: [
      num('A', 'daughter’s activity', 'Bq', ($) => (LN2 / ($.T1 * YEAR)) * (($.m * 1e-9 * NA) / $.M), [[($) => (LN2 / ($.T2 * $.s)) * (($.m * 1e-9 * NA) / $.M), 'That would be right if all the atoms were daughters. They are nearly all still the parent.'], [($) => (1 / ($.T1 * YEAR)) * (($.m * 1e-9 * NA) / $.M), 'λ is ln 2 over the half-life.']]),
      num('N', 'daughter atoms', '', ($) => (($.m * 1e-9 * NA) / $.M) * (($.T2 * $.s) / ($.T1 * YEAR)), [[($) => ($.m * 1e-9 * NA) / $.M, 'That is the number of parents. Equal activities do not mean equal numbers.'], [($) => (LN2 / ($.T1 * YEAR)) * (($.m * 1e-9 * NA) / $.M) * $.T2 * $.s, 'N = A/λ, and 1/λ is T½/ln 2.']]),
    ],
    hints: ['Two months is many half-lives of the daughter and hardly any of the parent’s. So the daughter decays as fast as it is made.', 'λ₁N₁ = λ₂N₂, so N₂/N₁ = T₂/T₁.'],
    steps: ($) => { const N1 = ($.m * 1e-9 * NA) / $.M; const A = (LN2 / ($.T1 * YEAR)) * N1; return [String.raw`$N_1 = ${n3(N1)}$ atoms of the parent`, String.raw`$A_1 = \frac{0.6931\times${n3(N1)}}{${n3($.T1 * YEAR)}} = ${n3(A)}$ Bq`, String.raw`$A_2 = A_1$, since each daughter decays as soon as the next is made`, String.raw`$N_2 = N_1\frac{T_2}{T_1} = ${n3((N1 * $.T2 * $.s) / ($.T1 * YEAR))}$ atoms`]; },
    second: ($) => { const T1 = ($.T1 * YEAR) / ($.T2 * $.s); const N0 = ($.m * 1e-9 * NA) / $.M; const r = twoStepNumeric({ T1, T2: 1, N0, t: 25 }, 2000); return { A: (r.N2 * LN2) / ($.T2 * $.s), N: r.N2 }; },
    worked: [{ pair: 'Ra', m: 1 }, { A: 36.6, N: 1.742e7 }],
  }),
  P(9, '2.2', 'chain', {
    title: 'Milking the generator', level: 3,
    vars: { A: range(10, 40, 2, 'GBq'), t: range(4, 40, 2, 'hours') },
    text: (T) => `A hospital’s generator holds ${T.A} GBq of molybdenum-99, half-life 65.93 hours. It makes technetium-99m, half-life 6.007 hours. The technetium has just been washed out. What are the activities of the two ${T.t} hours later? Take every molybdenum decay as making technetium-99m. In truth about 88 in 100 do.`,
    lab: 'chain',
    parts: [
      num('A1', 'molybdenum', 'GBq', ($) => $.A * 2 ** (-$.t / 65.93), [[($) => $.A * 2 ** (-$.t / 6.007), 'That uses the technetium’s half-life.'], [($) => $.A, 'The molybdenum fades too, by half in 65.93 hours.']]),
      num('A2', 'technetium', 'GBq', ($) => $.A * (65.93 / (65.93 - 6.007)) * (2 ** (-$.t / 65.93) - 2 ** (-$.t / 6.007)), [[($) => $.A * (1 - 2 ** (-$.t / 6.007)) * 1.1, 'The parent is fading while the daughter grows. Use both exponentials.'], [($) => $.A * (6.007 / (65.93 - 6.007)) * (2 ** (-$.t / 65.93) - 2 ** (-$.t / 6.007)), 'That is the number of atoms on one scale, not the activity. The factor is λ₂/(λ₂ − λ₁).']], { tol: 0.03 }),
    ],
    hints: ['The parent fades by itself. Milking does not change it.', 'A₂ = A₁(0) × λ₂/(λ₂ − λ₁) × (e^(−λ₁t) − e^(−λ₂t)). In half-lives the factor is 65.93/(65.93 − 6.007).'],
    steps: ($) => { const [p, d] = [2 ** (-$.t / 65.93), 2 ** (-$.t / 6.007)]; return [String.raw`$A_1 = ${$.A}\times2^{-${$.t}/65.93} = ${n3($.A * p)}$ GBq`, String.raw`$\frac{\lambda_2}{\lambda_2-\lambda_1} = \frac{65.93}{65.93-6.007} = 1.100$`, String.raw`$A_2 = ${$.A}\times1.100\times(${n3(p)} - ${n3(d)}) = ${n3($.A * 1.10025 * (p - d))}$ GBq`]; },
    second: ($) => { const r = twoStepNumeric({ T1: 65.93, T2: 6.007, t: $.t }, 4000); return { A1: $.A * r.N1, A2: $.A * r.N2 * (65.93 / 6.007) }; },
    sim: { scenario: 'moly', setup(s, $) { s.x = $.t / 6.007; s.m = 0; }, read: (c, s, $) => ({ A1: $.A * c.one, A2: $.A * c.two }) },
    worked: [{ A: 20, t: 24 }, { A1: 15.54, A2: 15.72 }],
  }),
  P(10, '2.2', 'chain', {
    title: 'The best time to milk', level: 3,
    vars: { T1: range(30, 90, 5, 'hours'), T2: range(2, 9, 0.5, 'hours') },
    text: (T) => `A new generator is being planned. Its parent has a half-life of ${T.T1} hours and its daughter one of ${T.T2} hours. How long after milking is the daughter’s activity greatest? What percent of the parent’s starting activity is it then?`,
    parts: [
      num('t', 'time of the peak', 'hours', ($) => log($.T1 / $.T2) / (LN2 / $.T2 - LN2 / $.T1), [[($) => log($.T1 / $.T2) / (1 / $.T2 - 1 / $.T1), 'λ is ln 2/T½. The ln 2 is missing below the line.'], [($) => $.T2, 'After one daughter half-life it is still climbing.']]),
      num('A', 'daughter’s activity', '% of the parent’s at the start', ($) => 100 * 2 ** (-log($.T1 / $.T2) / (LN2 / $.T2 - LN2 / $.T1) / $.T1), [[() => 100, 'The parent has faded a little by then.'], [($) => 100 * 2 ** (-log($.T1 / $.T2) / (LN2 / $.T2 - LN2 / $.T1) / $.T2), 'Use the parent’s half-life. At the peak the two activities are equal.']]),
    ],
    hints: ['At the peak, the daughter is made as fast as it decays. So the two activities are equal there.', 'Setting dN₂/dt = 0 gives t = ln(λ₂/λ₁)/(λ₂ − λ₁).'],
    steps: ($) => { const [a, b] = [LN2 / $.T1, LN2 / $.T2]; const t = log(b / a) / (b - a); return [String.raw`$\lambda_1 = ${n3(a)}$ and $\lambda_2 = ${n3(b)}$ per hour`, String.raw`$t = \frac{\ln(${n3(b / a)})}{${n3(b)} - ${n3(a)}} = ${n3(t)}$ hours`, String.raw`$A_2 = A_1 = 2^{-${n3(t)}/${$.T1}} = ${n3(2 ** (-t / $.T1))}$ of the start, or ${say(100 * 2 ** (-t / $.T1))}%`]; },
    second: ($) => { const [a, b] = [LN2 / $.T1, LN2 / $.T2]; const A2 = (t) => (b / (b - a)) * (exp(-a * t) - exp(-b * t)); const t = solve((x) => b * exp(-b * x) - a * exp(-a * x), 0.01, 20 * $.T2); return { t, A: 100 * A2(t) }; },
    worked: [{ T1: 60, T2: 6 }, { t: 22.14, A: 77.4 }],
  }),
  P(11, '2.2', 'chain', {
    title: 'What settles, and what does not', kind: 'conceptual',
    vars: { pair: choice(['rock', 'uranium-238 (4.46 billion years) into thorium-234 (24 days), in a rock as old as the Earth'], ['moly', 'molybdenum-99 (66 hours) into technetium-99m (6 hours), two days after milking'], ['short', 'iodine-135 (7 hours) into xenon-135 (9 hours), three days after it was made']) },
    text: (T) => `Look at this pair: ${T.pair}. How does the daughter’s activity compare with the parent’s?`,
    parts: [pick('a', 'the daughter’s activity is', [
      ['same', 'equal to the parent’s', 'This needs a parent that hardly fades while the daughter settles. Then each daughter decays as the next one is made.'],
      ['little', 'about a tenth higher, and it stays about a tenth higher', 'This needs a parent that fades slowly but not too slowly. The daughter trails behind it. So its activity belongs to a slightly earlier, stronger parent.'],
      ['grow', 'higher, and the ratio keeps growing', 'This needs a parent that lives less long than its daughter. The parent runs out and the daughter is left.'],
      ['zero', 'close to zero, because the daughter has hardly started', 'Many daughter half-lives have gone by. That is plenty of time to build up.'],
    ], ($) => ({ rock: 'same', moly: 'little', short: 'grow' })[$.pair])],
    hints: ['Compare the two half-lives first. Which one is longer, and by how much?', 'The ratio of activities heads for T₁/(T₁ − T₂) when the parent lives longer.'],
    steps: ($) => [{ rock: 'The parent lives about 70 billion times longer. T₁/(T₁ − T₂) is 1. The activities are equal.', moly: 'T₁/(T₁ − T₂) = 66/(66 − 6) = 1.1. The daughter is a tenth higher, and the two fade together.', short: 'The parent lives less long than the daughter. After three days the iodine has gone through ten half-lives and the xenon through eight. The ratio has no limit.' }[$.pair]],
    worked: [{ pair: 'moly' }, { a: 'little' }],
  }),
  P(12, '2.3', 'q-value', {
    title: 'The alpha’s share', level: 2,
    vars: { k: named(['Ra-226', 'U-238', 'Rn-222', 'Po-210', 'Th-232', 'Pu-238']) },
    derive: ($) => { const o = AL[$.k]; return { left: o.left, A: o.A, d: nuclide($.k).mass - nuclide(o.left).mass - 4.002603 }; },
    text: (T, $) => `${T.k[0].toUpperCase() + T.k.slice(1)} (${m6($.k)} u) throws out an alpha and becomes ${nameOf($.left)} (${m6($.left)} u). Helium-4 is 4.002603 u, and one u is worth 931.5 MeV. How much energy is released? How much of it does the alpha carry?`,
    parts: [
      num('Q', 'energy released', 'MeV', ($) => $.d * 931.5, [[($) => ($.d + 2 * 0.000549) * 931.5, 'The electrons already balance in atomic masses. Do not correct for two of them.'], [($) => $.d * 938.3, 'One u is 931.5 MeV. The proton’s mass is 938.3.']], { tol: 0.005 }),
      num('K', 'alpha’s energy', 'MeV', ($) => ($.d * 931.5 * $.A) / ($.A + 4), [[($) => $.d * 931.5, 'That is the total. The heavy nucleus kicks back and takes a little.'], [($) => ($.d * 931.5 * 4) / ($.A + 4), 'That is the recoiling nucleus’s share. The light piece gets most of the energy.']], { tol: 0.006 }),
    ],
    hints: ['Q is the mass that goes missing, times 931.5 MeV.', 'The two pieces have equal momentum. So energy goes as one over mass, and the alpha gets (A − 4)/A of it, with A for the parent.'],
    steps: ($) => [String.raw`$${m6($.k)} - ${m6($.left)} - 4.002603 = ${$.d.toFixed(6)}$ u`, String.raw`$Q = ${$.d.toFixed(6)}\times931.5 = ${n3($.d * 931.5)}$ MeV`, String.raw`$K_\alpha = ${n3($.d * 931.5)}\times\frac{${$.A}}{${$.A + 4}} = ${n3(($.d * 931.5 * $.A) / ($.A + 4))}$ MeV`],
    second: ($) => { const Q = qValue([$.k], [$.left, 'He-4']); const [m, M] = [3727.379, nuclide($.left).mass * 931.494]; const W = m + M + Q; return { Q, K: (W * W + m * m - M * M) / (2 * W) - m }; },
    worked: [{ k: 'Ra-226' }, { Q: 4.871, K: 4.785 }],
  }),
  P(13, '2.3', 'tunnel', {
    title: 'How thick is the wall?', level: 2,
    vars: { k: named(['Ra-226', 'U-238', 'Rn-222', 'Po-212', 'Th-230', 'Po-214']) },
    derive: ($) => { const o = AL[$.k]; const r = 1.2 * (cbrt(o.A) + cbrt(4)); return { Z: o.Z, A: o.A, Q: Number(o.Q.toFixed(2)), r, left: o.left }; },
    text: (T, $) => `${T.k[0].toUpperCase() + T.k.slice(1)} releases ${$.Q} MeV when it throws out an alpha. What is left is ${nameOf($.left)}, with ${$.Z} protons. The alpha feels the wall from R = 1.2 fm × (A^(1/3) + 4^(1/3)), with A = ${$.A}. Use e²/4πε₀ = 1.44 MeV·fm. How high is the wall at R? At what distance does the alpha come out of it?`,
    lab: 'alpha',
    parts: [
      num('V', 'top of the wall', 'MeV', ($) => (2 * $.Z * 1.44) / $.r, [[($) => ($.Z * 1.44) / $.r, 'The alpha has charge 2.'], [($) => (2 * $.Z * 1.44) / (1.2 * cbrt($.A)), 'Add the alpha’s own radius. The centers are that far apart when the surfaces touch.']]),
      num('b', 'outer edge', 'fm', ($) => (2 * $.Z * 1.44) / $.Q, [[($) => (2 * ($.Z + 2) * 1.44) / $.Q, 'Use the protons of what is left. The alpha’s own two have gone with it.'], [($) => (2 * $.Z * 1.44) / $.Q - $.r, 'That is the thickness. The question asks for the distance from the center.']], { tol: 0.012 }),
    ],
    labTol: 0.01,
    hints: ['The electric energy of charges 2 and Z at a distance r is 2Z × 1.44/r.', 'The alpha comes out where that energy has fallen to Q.'],
    steps: ($) => [String.raw`$R = 1.2(${$.A}^{1/3} + 4^{1/3}) = ${n3($.r)}$ fm`, String.raw`$V = \frac{2\times${$.Z}\times1.44}{${n3($.r)}} = ${n3((2 * $.Z * 1.44) / $.r)}$ MeV`, String.raw`$b = \frac{2\times${$.Z}\times1.44}{${$.Q}} = ${n3((2 * $.Z * 1.44) / $.Q)}$ fm`, `The alpha has ${$.Q} MeV and the wall is ${say((2 * $.Z * 1.44) / $.r)} MeV high. In everyday physics it would never get out.`],
    second: ($) => { const k = 8.98755e9 * 1.602177e-19 ** 2; const J = 1.602177e-13; return { V: (2 * $.Z * k) / ($.r * 1e-15) / J, b: solve((r) => (2 * $.Z * k) / (r * 1e-15) / J - $.Q, 5, 200) }; },
    sim: { scenario: 'radium', setup(s, $) { Object.assign(s, { id: $.k, Q: $.Q }); }, read: (c) => ({ V: c.height, b: c.out }) },
    worked: [{ k: 'Ra-226' }, { V: 27.0, b: 50.86 }],
  }),
  P(14, '2.3', 'tunnel', {
    title: 'Knocking on the wall', level: 3,
    vars: { G: range(32, 78, 1), d: range(5, 20, 1), way: choice(['less', 'lower'], ['more', 'higher']) },
    valid: ($) => ($.way === 'less' ? $.G - $.d >= 30 : $.G + $.d <= 90),
    text: (T) => `Inside a heavy nucleus an alpha hits the wall 2.4 × 10²¹ times a second. Each time, its chance to get through is e^(−G), with G = ${T.G}. What is the half-life, in seconds? A second nucleus has a G that is ${T.d} ${T.way}. What is its half-life?`,
    parts: [
      num('T', 'first half-life', 's', ($) => (LN2 * exp($.G)) / 2.4e21, [[($) => exp($.G) / 2.4e21, 'That is the mean life. Multiply by ln 2.'], [($) => (LN2 * 10 ** $.G) / 2.4e21, 'The chance is e to the minus G, not 10 to the minus G.']], { tol: 0.03 }),
      num('S', 'second half-life', 's', ($) => (LN2 * exp($.G + ($.way === 'less' ? -1 : 1) * $.d)) / 2.4e21, [[($) => ((LN2 * exp($.G)) / 2.4e21) * (1 + (($.way === 'less' ? -1 : 1) * $.d) / $.G), 'G sits in an exponent. A change in G multiplies the life by e to that change.'], [($) => (LN2 * exp($.G + ($.way === 'less' ? 1 : -1) * $.d)) / 2.4e21, 'That goes the wrong way. A lower G means a better chance, so a shorter life.']], { tol: 0.03 }),
    ],
    hints: ['The chance to decay in one second is the number of tries times the chance at each try. That is λ.', 'T½ = ln 2/λ. For the second one, multiply by e to the change in G.'],
    steps: ($) => { const s = $.way === 'less' ? -1 : 1; const T = (LN2 * exp($.G)) / 2.4e21; return [String.raw`$e^{-${$.G}} = ${n3(exp(-$.G))}$`, String.raw`$\lambda = 2.4\times10^{21}\times${n3(exp(-$.G))} = ${n3(2.4e21 * exp(-$.G))}$ per second`, String.raw`$T_{1/2} = \frac{0.6931}{\lambda} = ${n3(T)}$ s`, String.raw`$${n3(T)}\times e^{${s * $.d}} = ${n3(T * exp(s * $.d))}$ s`]; },
    second: ($) => { const f = (G) => 10 ** (log10(LN2) + G / Math.LN10 - 21 - log10(2.4)); return { T: f($.G), S: f($.G + ($.way === 'less' ? -$.d : $.d)) }; },
    worked: [{ G: 73, d: 12, way: 'less' }, { T: 1.46e10, S: 8.97e4 }],
  }),
  P(15, '2.3', 'tunnel', {
    title: 'One fifth more energy', kind: 'conceptual',
    vars: { ask: choice(['life', 'its half-life'], ['top', 'the height of its electric wall'], ['edge', 'the distance at which the alpha leaves the wall'], ['speed', 'the speed of the alpha far away']) },
    text: (T) => `Radium-226 throws out an alpha with 4.87 MeV released. Radium-224 does the same with 5.79 MeV. Compare ${T.ask} for radium-224 with the same thing for radium-226.`,
    parts: [pick('a', 'for radium-224 it is', [
      ['tiny', 'smaller by a factor of 100,000 or more', 'Only something that depends on e to a large number can change this much. That is the chance to get through the wall, and the half-life with it.'],
      ['less', 'smaller by about 16%', 'The wall ends where the electric energy has fallen to Q. That distance goes as 1/Q: 4.87/5.79 = 0.84.'],
      ['same', 'the same, within 1%', 'The height depends on the charge and the radius. Both nuclei leave radon behind, and 2 neutrons in 222 hardly change the radius.'],
      ['more', 'larger by about 9%', 'Energy goes as speed squared, so speed goes as the square root: √(5.79/4.87) = 1.09.'],
    ], ($) => ({ life: 'tiny', top: 'same', edge: 'less', speed: 'more' })[$.ask])],
    hints: ['Write down what each thing depends on: the charges, the radius, or Q.', 'Then ask how: as a square root, as one over, or in an exponent.'],
    steps: ($) => [{ life: 'The half-life goes as e to the G, and G drops by about 12. Radium-226 lasts 1,600 years and radium-224 under 4 days.', top: 'V = 2Z × 1.44/R. Z is 86 in both, and R changes by about 0.2%.', edge: 'b = 2Z × 1.44/Q. Q is larger, so b is smaller: 4.87/5.79 = 0.84.', speed: '½mv² is the energy, so v goes as its square root: 1.09.' }[$.ask]],
    worked: [{ ask: 'life' }, { a: 'tiny' }],
  }),
  P(16, '2.4', 'q-value', {
    title: 'The price of a positron', level: 3,
    vars: { k: named(Object.keys(PLUS)) },
    derive: ($) => ({ to: PLUS[$.k], d: dm($.k, PLUS[$.k]) }),
    text: (T, $) => `${T.k[0].toUpperCase() + T.k.slice(1)} (${m6($.k)} u, whole atom) turns into ${nameOf($.to)} (${m6($.to)} u). It can capture one of its own electrons, or it can throw out a positron. An electron’s mass is 0.511 MeV, and one u is worth 931.5 MeV. How much energy does capture release? What is the most energy a positron can have?`,
    parts: [
      num('C', 'released by capture', 'MeV', ($) => $.d * 931.5, [[($) => $.d * 931.5 - 1.022, 'Capture uses up an electron that the atom already has. Atomic masses count it, so there is nothing to pay.'], [($) => $.d * 931.5 + 0.511, 'The captured electron’s mass is already in the atomic mass.']], { tol: 0.008 }),
      num('K', 'most a positron can have', 'MeV', ($) => $.d * 931.5 - 1.022, [[($) => $.d * 931.5, 'The new atom has one electron too many, and a positron has been made. That costs two electron masses.'], [($) => $.d * 931.5 - 0.511, 'Pay for two: the positron, and the electron the new atom no longer needs.']], { tol: 0.012 }),
    ],
    hints: ['For capture, compare the two atoms as they stand.', 'For a positron, take away 2 × 0.511 MeV. The most energy goes to the positron when the neutrino gets almost none.'],
    steps: ($) => [String.raw`$${m6($.k)} - ${m6($.to)} = ${$.d.toFixed(6)}$ u`, String.raw`$Q = ${$.d.toFixed(6)}\times931.5 = ${n3($.d * 931.5)}$ MeV`, String.raw`$K_{\max} = ${n3($.d * 931.5)} - 1.022 = ${n3($.d * 931.5 - 1.022)}$ MeV`],
    second: ($) => { const q = qValue([$.k], [$.to]); const nu = (k) => nuclide(k).mass * 931.49410 - nuclide(k).Z * 0.51099895; return { C: q, K: nu($.k) - nu($.to) - 0.51099895 }; },
    worked: [{ k: 'F-18' }, { C: 1.655, K: 0.633 }],
  }),
  P(17, '2.4', 'beta', {
    title: 'What the neutrino took', level: 2,
    vars: { k: named(['P-32', 'Y-90', 'Sr-90', 'C-14']), f: range(0.2, 0.85, 0.05) },
    derive: ($) => ({ Q: BETAS[$.k] * 1000, T: round($.f * BETAS[$.k] * 1000) }),
    text: (T, $) => `Each decay of ${T.k} releases ${say($.Q, 4)} keV. In one of them the electron comes out with ${say($.T, 4)} keV. An electron’s rest energy is 511 keV. How much energy did the neutrino take? How fast is the electron, as a fraction of the speed of light?`,
    lab: 'beta',
    parts: [
      num('nu', 'neutrino’s energy', 'keV', ($) => $.Q - $.T, [[($) => $.Q - $.T + 511, 'The electron’s rest energy is not part of Q. The masses have already paid for it.']]),
      num('v', 'speed', 'c', ($) => sqrt(1 - 1 / (1 + $.T / 511) ** 2), [[($) => sqrt((2 * $.T) / 511), 'That is ½mv². It fails once the energy is a good part of 511 keV.'], [($) => 1 - 1 / (1 + $.T / 511) ** 2, 'That is v²/c². Take the square root.']]),
    ],
    valid: ($) => Math.abs(round($.f * BETAS[$.k] * 1000) / (BETAS[$.k] * 500) - 1) > 0.05,
    hints: ['The two share Q. The heavy nucleus takes next to nothing.', 'γ = 1 + T/511, and v/c = √(1 − 1/γ²).'],
    steps: ($) => { const g = 1 + $.T / 511; return [String.raw`$${n3($.Q)} - ${n3($.T)} = ${n3($.Q - $.T)}$ keV`, String.raw`$\gamma = 1 + \frac{${n3($.T)}}{511} = ${n3(g)}$`, String.raw`$\frac{v}{c} = \sqrt{1 - \frac{1}{${n3(g)}^2}} = ${n3(sqrt(1 - 1 / g / g))}$`]; },
    second: ($) => { const p = sqrt($.T * ($.T + 1022)); return { nu: $.Q * (1 - $.T / $.Q), v: p / ($.T + 511) }; },
    sim: { scenario: 'phosphorus', setup(s, $) { Object.assign(s, { id: $.k, part: $.T / $.Q }); }, read: (c) => ({ nu: 1000 * c.rest, v: c.speed }) },
    worked: [{ k: 'P-32', f: 0.4 }, { nu: 1027, v: 0.904 }],
  }),
  P(18, '2.4', 'beta', {
    title: 'Which way will it go?', kind: 'conceptual', level: 2,
    vars: { k: choice(['C-14', 'Carbon-14 has 6 protons and 8 neutrons. Its atom is 0.157 MeV heavier than nitrogen-14, and lighter than boron-14.'], ['O-15', 'Oxygen-15 has 8 protons and 7 neutrons. Its atom is 2.75 MeV heavier than nitrogen-15, and lighter than fluorine-15.'], ['Be-7', 'Beryllium-7 has 4 protons and 3 neutrons. Its atom is 0.862 MeV heavier than lithium-7, and lighter than boron-7.'], ['Ca-40', 'Calcium-40 has 20 protons and 20 neutrons. Its atom is lighter than both potassium-40 and scandium-40.']) },
    text: (T) => `${T.k} What can it do by beta decay?`,
    parts: [pick('a', 'it can', [
      ['minus', 'turn a neutron into a proton and throw out an electron', 'This works when the atom with one more proton is lighter.'],
      ['both', 'throw out a positron, or capture an electron', 'Both work when the atom with one fewer proton is lighter by more than 1.022 MeV.'],
      ['capture', 'capture an electron, and nothing else', 'This is what is left when the atom with one fewer proton is lighter, but by less than 1.022 MeV. There is not enough to make a positron.'],
      ['none', 'nothing, it stays as it is', 'This needs both neighbors with the same number of nucleons to be heavier.'],
    ], ($) => ({ 'C-14': 'minus', 'O-15': 'both', 'Be-7': 'capture', 'Ca-40': 'none' })[$.k])],
    hints: ['A nucleus can only go to an atom that is lighter than itself.', 'A positron costs 1.022 MeV more than capture does.'],
    steps: ($) => [{ 'C-14': 'Nitrogen-14 has one more proton and is lighter. A neutron turns into a proton.', 'O-15': 'Nitrogen-15 has one fewer proton and is lighter by 2.75 MeV. That is over 1.022 MeV, so both ways are open.', 'Be-7': 'Lithium-7 has one fewer proton and is lighter, but by 0.862 MeV. That is under 1.022 MeV, so only capture works.', 'Ca-40': 'Both neighbors are heavier. There is nowhere lower to go in one step.' }[$.k]],
    worked: [{ k: 'Be-7' }, { a: 'capture' }],
  }),
  P(19, '2.4', 'makeup', {
    title: 'Count the steps in a chain', level: 2,
    vars: { s: choice(...Object.entries(SERIES).map(([k, v]) => [k, `${v[0]} to ${v[1]}`])) },
    derive: ($) => { const [a, b, A0, Z0, A1, Z1] = SERIES[$.s]; return { a, b, A0, Z0, A1, Z1, na: (A0 - A1) / 4, nb: 2 * ((A0 - A1) / 4) - (Z0 - Z1) }; },
    text: (T, $) => `A chain of decays runs from ${T.s}. The first has ${$.Z0} protons and the last has ${$.Z1}. Every step throws out an alpha or an electron. How many alphas come out on the way? How many electrons?`,
    parts: [
      num('a', 'alphas', '', ($) => $.na, [[($) => $.A0 - $.A1, 'That is the nucleons lost. An alpha takes four at a time.'], [($) => ($.Z0 - $.Z1) / 2, 'That counts only protons. Some protons are won back in beta decays.']]),
      num('b', 'electrons', '', ($) => $.nb, [[($) => $.Z0 - $.Z1, 'That is the net loss of charge. The alphas took more, and each electron gave one back.'], [($) => 2 * $.na, 'That is the charge the alphas took. Compare it with the charge that was lost.']]),
    ],
    hints: ['Only an alpha changes the number of nucleons.', 'The alphas take two protons each. An electron leaving turns a neutron into a proton, so it gives one back.'],
    steps: ($) => [String.raw`$\frac{${$.A0} - ${$.A1}}{4} = ${$.na}$ alphas`, String.raw`The alphas take $2\times${$.na} = ${2 * $.na}$ protons. The charge fell by $${$.Z0} - ${$.Z1} = ${$.Z0 - $.Z1}$.`, String.raw`$${2 * $.na} - ${$.Z0 - $.Z1} = ${$.nb}$ electrons`],
    second: ($) => { const n0 = $.A0 - $.Z0; const n1 = $.A1 - $.Z1; /* neutrons: 2a + b, protons: 2a − b */ return { a: (n0 - n1 + $.Z0 - $.Z1) / 4, b: (n0 - n1 - ($.Z0 - $.Z1)) / 2 }; },
    worked: [{ s: 'U-238 Pb-206' }, { a: 8, b: 6 }],
  }),
  P(20, '2.5', 'gamma', {
    title: 'A photon from a nucleus', level: 3,
    vars: { k: choice(...Object.entries(LINES).map(([k, v]) => [k, v.what])) },
    derive: ($) => LINES[$.k],
    text: (T, $) => `${T.k}. Use hc = 1240 MeV·fm, and ${$.A} × 931.5 MeV for the rest energy of the nucleus. What is the photon’s wavelength? The nucleus kicks back. How much energy does it take?`,
    parts: [
      num('l', 'wavelength', 'fm', ($) => 1240 / $.E, [[($) => 197.3 / $.E, 'That is ħc/E, which is the wavelength divided by 2π.'], [($) => 1240 / (Number($.from) + Number($.to) + 0.3), 'The photon’s energy is the gap between the two levels.']]),
      num('r', 'recoil', 'eV', ($) => (1e6 * $.E ** 2) / (2 * $.A * 931.5), [[($) => (1e6 * $.E ** 2) / ($.A * 931.5), 'Energy is p²/2M. The 2 is missing.'], [($) => (1e6 * $.E ** 2) / (2 * 0.511), 'That is an electron’s mass. The whole nucleus takes the kick.']]),
    ],
    hints: ['The photon’s energy is the gap between the levels. Then λ = hc/E.', 'The photon carries a momentum E/c, and the nucleus gets the same. Its energy is (pc)²/(2Mc²).'],
    steps: ($) => [String.raw`$E = ${$.from} - ${$.to} = ${n3($.E)}$ MeV`, String.raw`$\lambda = \frac{1240}{${n3($.E)}} = ${n3(1240 / $.E)}$ fm`, String.raw`$\frac{${n3($.E)}^2}{2\times${$.A}\times931.5} = ${n3($.E ** 2 / (2 * $.A * 931.5))}$ MeV, or ${say((1e6 * $.E ** 2) / (2 * $.A * 931.5))} eV`, 'The photon has nearly all of the gap. But a kick of a few electronvolts is enough to break a molecule.'],
    second: ($) => { const e = 1.602177e-19; const p = ($.E * 1e6 * e) / 2.99792458e8; return { l: (6.62607e-34 / p) * 1e15, r: (p * p) / (2 * $.A * 1.66054e-27) / e }; },
    worked: [{ k: 'Ba' }, { l: 1873, r: 1.717 }],
  }),
  P(21, '2.5', 'gamma', {
    title: 'What is left afterward', kind: 'conceptual',
    vars: { how: choice(['alpha', 'throws out an alpha'], ['minus', 'throws out an electron'], ['plus', 'throws out a positron'], ['capture', 'captures one of its electrons'], ['gamma', 'sends out a gamma ray']) },
    text: (T) => `A nucleus with Z protons and A nucleons ${T.how}. What is left?`,
    parts: [pick('a', 'the new nucleus has', [
      ['alpha', 'Z − 2 protons and A − 4 nucleons', 'An alpha is two protons and two neutrons. Nothing else takes nucleons away.'],
      ['minus', 'Z + 1 protons and A nucleons', 'A neutron has become a proton. The charge that left was negative, so the nucleus is one more positive.'],
      ['plus', 'Z − 1 protons and A nucleons', 'A proton has become a neutron. A positive charge left, or a negative one came in.'],
      ['gamma', 'Z protons and A nucleons', 'Only energy has gone. A photon has no charge and is not a nucleon.'],
    ], ($) => ($.how === 'capture' ? 'plus' : $.how))],
    hints: ['Charge is the same before and after. So is the number of nucleons.', 'Write down what left, or what came in. Then see what the nucleus must have.'],
    steps: ($) => [{ alpha: 'It loses 2 protons and 2 neutrons.', minus: 'A neutron turns into a proton. The electron takes away one negative charge.', plus: 'A proton turns into a neutron. The positron takes away one positive charge.', capture: 'A proton and the electron become a neutron and a neutrino. The change is the same as for a positron.', gamma: 'The nucleus drops to a lower level. Its protons and neutrons stay as they were.' }[$.how]],
    worked: [{ how: 'capture' }, { a: 'plus' }],
  }),
  P(22, '2.5', 'gamma', {
    title: 'Read the detector', kind: 'conceptual', level: 2,
    vars: { see: choice(['alpha', 'one sharp line at 5.30 MeV, and a sheet of paper removes it'], ['beta', 'a smooth spread from zero to 1.71 MeV, and a few millimeters of plastic remove it'], ['gamma', 'two sharp lines at 1.17 and 1.33 MeV, and a book in the way hardly changes them']) },
    text: (T) => `A detector sorts what comes from a source by energy. It shows ${T.see}. What is being sent out?`,
    parts: [pick('a', 'the detector sees', [
      ['alpha', 'alphas', 'Two pieces fly apart, so the energy is the same each time: a sharp line. An alpha stops in a sheet of paper.'],
      ['beta', 'electrons from beta decay', 'Three pieces share the energy, so the electron’s part is different each time: a smooth spread.'],
      ['gamma', 'gamma rays', 'Each line is the gap between two levels. Photons of this energy go through a book.'],
      ['nu', 'neutrinos', 'They would share the energy too. But they pass through the detector and leave nothing.'],
    ], ($) => $.see)],
    hints: ['A sharp line means two pieces, or a jump between two levels. A spread means three pieces.', 'Then use what stops it.'],
    steps: ($) => [{ alpha: 'A sharp line, and paper stops it: alphas. This one is polonium-210.', beta: 'A spread with a top end: electrons, with unseen neutrinos taking what is left. This one is phosphorus-32.', gamma: 'Sharp lines that go through a book: gamma rays. These two come from nickel-60, after cobalt-60 decays.' }[$.see]],
    worked: [{ see: 'beta' }, { a: 'beta' }],
  }),
  P(23, '2.6', 'dating', {
    title: 'How old is the wood?', level: 2,
    vars: { thing: choice(['beam', 'a beam from a buried house'], ['boat', 'a plank from a sunken boat'], ['coal', 'charcoal from a hearth'], ['seed', 'seeds from a jar']), f: range(10, 88, 2, '%') },
    valid: ($) => Math.abs($.f - 50) > 3,
    text: (T) => `The carbon in ${T.thing} has ${T.f}% of the activity of carbon in living wood. The half-life of carbon-14 is 5,700 years. How old is it? What percent will be left 1,000 years from now?`,
    parts: [
      num('t', 'age', 'years', ($) => (5700 * log(100 / $.f)) / LN2, [[($) => 5700 * log(100 / $.f), 'That treats the half-life as the mean life. Divide by ln 2.'], [($) => (5700 * (100 - $.f)) / 50, 'The loss is not steady. The same fraction goes in each year, not the same amount.']]),
      num('p', 'left in 1,000 years', '%', ($) => $.f * 2 ** (-1000 / 5700), [[($) => 100 * 2 ** (-1000 / 5700), 'Start from what is left today, not from living wood.'], [($) => $.f * exp(-1000 / 5700), 'That treats the half-life as the mean life.']]),
    ],
    hints: ['The fraction left is ½ to the power t/T½. Turn it round with a logarithm.', 'In the next 1,000 years it loses the same fraction as in any other 1,000.'],
    steps: ($) => [String.raw`$\ln\frac{100}{${$.f}} = ${n3(log(100 / $.f))}$`, String.raw`$t = \frac{5700}{0.6931}\times${n3(log(100 / $.f))} = ${n3((5700 * log(100 / $.f)) / LN2)}$ years`, String.raw`$${$.f}\times2^{-1000/5700} = ${$.f}\times${n3(2 ** (-1000 / 5700))} = ${n3($.f * 2 ** (-1000 / 5700))}$ percent`],
    second: ($) => ({ t: solve((t) => 100 * 2 ** (-t / 5700) - $.f, 0, 60000), p: $.f * rkDecay(LN2 / 5700, 1000, 400) }),
    worked: [{ thing: 'boat', f: 70 }, { t: 2933, p: 61.98 }],
  }),
  P(24, '2.6', 'dating', {
    title: 'A little new carbon', level: 3,
    vars: { T: range(26000, 56000, 2000), c: choice([0.5, '0.5%'], [1, '1%'], [2, '2%']), what: choice(['bone', 'bone'], ['shell', 'shell'], ['peat', 'peat']) },
    text: (T, $) => `A piece of ${T.what} is ${say($.T)} years old. Before it is measured, ${T.c} of its carbon is replaced by modern carbon from handling. The half-life of carbon-14 is 5,700 years. What percent of a living thing’s carbon-14 does the laboratory find? What age does that give?`,
    parts: [
      num('f', 'found', '%', ($) => (100 - $.c) * 2 ** (-$.T / 5700) + $.c, [[($) => 100 * 2 ** (-$.T / 5700), 'That is the clean sample. Add what the new carbon brings.'], [($) => 100 * 2 ** (-$.T / 5700) * (1 + $.c / 100), 'The new carbon is a share of the sample’s carbon, and it is at full strength. It adds its own percent.']]),
      num('t', 'age it seems to have', 'years', ($) => (5700 * log(100 / ((100 - $.c) * 2 ** (-$.T / 5700) + $.c))) / LN2, [[($) => $.T * (1 - $.c / 100), 'A little new carbon does far more than that in an old sample, because so little of the old carbon-14 is left.'], [($) => 5700 * log(100 / ((100 - $.c) * 2 ** (-$.T / 5700) + $.c)), 'That treats the half-life as the mean life.']]),
    ],
    hints: ['Most of the carbon is old and has ½ to the power t/T½ left. The rest is new and has all of it.', 'Add the two parts. Then date the mixture as if it were clean.'],
    steps: ($) => { const g = 100 * 2 ** (-$.T / 5700); const f = ((100 - $.c) * g) / 100 + $.c; return [String.raw`Clean: $100\times2^{-${n3($.T / 5700)}} = ${n3(g)}$ percent`, String.raw`Mixed: $${(1 - $.c / 100).toFixed(3)}\times${n3(g)} + ${$.c} = ${n3(f)}$ percent`, String.raw`$t = \frac{5700}{0.6931}\ln\frac{100}{${n3(f)}} = ${n3((5700 * log(100 / f)) / LN2)}$ years`, 'This is why laboratories clean samples with acid and alkali before they measure, and why the method stops near 50,000 years.']; },
    second: ($) => { const f = 100 * (($.c / 100) + (1 - $.c / 100) * rkDecay(LN2, $.T / 5700, 2000)); return { f, t: solve((t) => 100 * 2 ** (-t / 5700) - f, 0, 90000) }; },
    worked: [{ T: 40000, c: 1, what: 'bone' }, { f: 1.764, t: 33200 }],
  }),
  P(25, '2.6', 'dating', {
    title: 'Two clocks in one crystal', level: 3,
    vars: { r: range(0.05, 0.9, 0.05), what: choice(['granite', 'a granite'], ['ash', 'a layer of volcanic ash'], ['sand', 'a grain of old sand']) },
    text: (T) => `A zircon crystal from ${T.what} took in uranium when it formed, and no lead. Now it has ${T.r} lead-206 atoms for each uranium-238 atom. The half-life of uranium-238 is 4.463 billion years. How old is the crystal? It also holds uranium-235, half-life 0.704 billion years, which ends as lead-207. How many lead-207 atoms should there be for each uranium-235 atom?`,
    parts: [
      num('t', 'age', 'billion years', ($) => (4.463 * log(1 + $.r)) / LN2, [[($) => 4.463 * log(1 + $.r), 'That treats the half-life as the mean life. Divide by ln 2.'], [($) => (4.463 * $.r) / LN2, 'The uranium was more plentiful in the past. Use ln(1 + ratio).']], { tol: 0.015 }),
      num('q', 'lead-207 for each uranium-235', '', ($) => 2 ** ((4.463 * log(1 + $.r)) / LN2 / 0.704) - 1, [[($) => $.r, 'That is the ratio for the slower clock. Uranium-235 goes over six times as fast.'], [($) => 1 - 2 ** ((-4.463 * log(1 + $.r)) / LN2 / 0.704), 'That is the share of the uranium that has gone. The question asks for lead over the uranium left.']], { tol: 0.03 }),
    ],
    hints: ['Each lead atom was once a uranium atom. So the uranium at the start was 1 + the ratio, for each one left.', 'The crystal has one age. Put it in the same law with the other half-life.'],
    steps: ($) => { const t = (4.463 * log(1 + $.r)) / LN2; return [String.raw`$t = \frac{4.463}{0.6931}\ln(1 + ${$.r}) = ${n3(t)}$ billion years`, String.raw`$2^{${n3(t)}/0.704} - 1 = ${n3(2 ** (t / 0.704) - 1)}$`, 'If the crystal had lost lead along the way, the two clocks would not agree. So this method checks itself.']; },
    second: ($) => { const t = solve((x) => (1 - 2 ** (-x / 4.463)) / 2 ** (-x / 4.463) - $.r, 0, 12); const left = rkDecay(LN2, t / 0.704, 2000); return { t, q: (1 - left) / left }; },
    worked: [{ r: 0.5, what: 'granite' }, { t: 2.611, q: 12.07 }],
  }),
  P(26, '2.6', 'dating', {
    title: 'Pick a clock', kind: 'conceptual',
    vars: { thing: choice(['hearth', 'charcoal from a hearth thought to be 9,000 years old'], ['rock', 'a crystal thought to be 3 billion years old'], ['water', 'well water thought to have fallen as rain 25 years ago']) },
    text: (T) => `You want the age of ${T.thing}. Which nuclide should you measure?`,
    parts: [pick('a', 'measure', [
      ['C', 'carbon-14, half-life 5,700 years', 'It is in all that lived. It works from a few hundred years to about 50,000.'],
      ['U', 'uranium-238, half-life 4.46 billion years', 'It changes too little to see in less than about a million years. In old rock it is ideal.'],
      ['H', 'hydrogen-3, half-life 12.3 years', 'It is in rain. After a century or so there is hardly any left.'],
      ['I', 'iodine-131, half-life 8 days', 'It is gone within a few months, so it can date none of these.'],
    ], ($) => ({ hearth: 'C', rock: 'U', water: 'H' })[$.thing])],
    hints: ['A clock is no use if nothing has changed yet, or if nothing is left.', 'So look for a half-life not too far from the age.'],
    steps: ($) => [{ hearth: '9,000 years is about 1.6 half-lives of carbon-14. A third is left, which is easy to measure.', rock: '3 billion years is about two thirds of a half-life of uranium-238. Carbon-14 would have gone long ago.', water: '25 years is two half-lives of hydrogen-3. A quarter is left.' }[$.thing]],
    worked: [{ thing: 'hearth' }, { a: 'C' }],
  }),
];

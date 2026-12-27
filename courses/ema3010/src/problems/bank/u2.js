/**
 * Unit 2 bank: empty sites, flux, soaking in, and temperature. Original problems with staged hints and named traps,
 * each checked by a lab (`sim`) or by a second route (`second`). A problem a lab would answer names no lab.
 */
import { CARBON_IN_GAMMA, carburize, erf, temperatureFor } from '@flux/subjects/matsci/diffusion.js';
import { KB } from '@flux/subjects/matsci/vacancies.js';
import { sci } from '../../ui/format.js';
import { choice, kase, num, problem, range, sym } from '../kit.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const base = (ch, topics, principles, lab) => ({ exam: 'u2', ch, topics, principles, ...(lab ? { lab, src: 'Flux, written for its lab' } : { src: 'Flux' }) });
const EMPTY = ['2.1', ['vacancy'], ['equilibrium-defects']];
const FLOW = ['2.2', ['flux'], ['flux']];
const SOAK = ['2.3', ['diffusion'], ['diffusion']];
const HEAT = ['2.4', ['diffusion-temperature'], ['arrhenius']];
const { PI, abs, exp, log, sqrt } = Math;
const three = (x) => Number(x.toPrecision(3));
/** Where f crosses zero between lo and hi, by halving. */
const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };
/** Steps a sum: the area under f from a to b. */
const area = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = (f(a) + f(b)) / 2; for (let i = 1; i < n; i++) s += f(a + i * h); return s * h; };

/** Temperatures by name, in °C. */
export const CELSIUS = { six: 600, eight: 800, thousand: 1000 };
export const frac = (Q, T) => Math.exp(-Q / (KB * T));
/** The carburizing problem: furnace temperatures (°C), D, and the hours to reach 0.6 wt% at a depth. */
export const FURNACE = { nine: 900, thousand: 1000 };
export const Z_HALF = 0.4769;
export const DIFF = ($, kelvin = true) => 2.3e-5 * Math.exp(-148e3 / (8.314 * (FURNACE[$.temp] + (kelvin ? 273 : 0))));
export const caseHours = ($, D = DIFF($), two = 2) => ($.depth ** 2 / (two * two * Z_HALF ** 2 * D)) / 3600;

const BLOCK = { cu: [8.96, 63.55], al: [2.7, 26.98], ag: [10.49, 107.87] };
const sitesOf = ($) => (BLOCK[$.metal][0] * 6.022e23) / BLOCK[$.metal][1];
/** ln of the share where cQ + kT(c ln c − c) is lowest, found by trying smaller and smaller steps in ln c. */
const minimumByLog = (Q, T) => { const g = (u) => { const c = exp(u); return c * Q + KB * T * (c * u - c); }; let [lo, hi] = [-60, -1]; for (let i = 0; i < 200; i++) { const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]; if (g(a) < g(b)) hi = b; else lo = a; } return root((u) => g(u + 1e-4) - g(u - 1e-4), lo - 0.5, hi + 0.5); };
/** Two counts of empty sites, rounded the way a paper would give them. */
const COUNTS = [[0.9, 900, 1100], [0.75, 700, 900], [1.05, 1000, 1150], [0.65, 650, 850]].map(([Q, T1, T2]) => ({ T1, T2, c1: 1 / three(exp(Q / (KB * T1))), c2: 1 / three(exp(Q / (KB * T2))) }));
const fromCounts = ($) => { const { c1, c2, T1, T2 } = COUNTS[$.m]; const Q = (KB * log(c2 / c1)) / (1 / T1 - 1 / T2); return { Q, at: (T) => c2 * exp((Q / KB) * (1 / T2 - 1 / T)) }; };
/** Steady flow through layers in a row, each [D, thickness]: what crosses them all, for a total drop in concentration. */
const throughLayers = (layers, drop) => drop / layers.reduce((s, [D, L]) => s + L / D, 0);
const DW = { 7: 2.4e-11, 8: 1.2e-10 };
const wall = ($) => (DW[$.T] * ($.hi - $.lo)) / $.L;
const PIPE = { a: { D: 2e-8, C: 0.002 }, b: { D: 5e-10, C: 0.06 } };
const pipe = ($) => (PIPE[$.metal].D * PIPE[$.metal].C) / $.wall;
const DC = { 9: 5.91e-12, 95: 1.1e-11 };
const levelAt = ($) => 1 - 0.8 * erf($.x / (2 * sqrt(DC[$.T] * $.hours * 3600)));
const speed = ($) => 0.4769 * sqrt((Number($.c) * 1e-12) / ($.h * 3600)) * 3.6e9;
const PAIRS = {
  c: { D0: CARBON_IN_GAMMA.D0, Q: CARBON_IN_GAMMA.Qd, text: 'carbon in hot iron, D₀ = 2.3 × 10⁻⁵ m²/s and Q = 148 kJ/mol' },
  cu: { D0: 7.8e-5, Q: 211e3, text: 'copper atoms moving in copper, D₀ = 7.8 × 10⁻⁵ m²/s and Q = 211 kJ/mol' },
  ni: { D0: 2.7e-5, Q: 256e3, text: 'nickel atoms moving in copper, D₀ = 2.7 × 10⁻⁵ m²/s and Q = 256 kJ/mol' },
};
const dAt = ($) => PAIRS[$.pair].D0 * exp(-PAIRS[$.pair].Q / (8.314 * ($.TC + 273.15)));
const RATES = [[200e3, 3e-5, 900, 1200], [235e3, 6e-5, 1000, 1250], [180e3, 1.5e-5, 850, 1100], [260e3, 2.5e-5, 1050, 1300]].map(([Q, D0, T1, T2]) => ({ T1, T2, D1: three(D0 * exp(-Q / (8.314 * T1))), D2: three(D0 * exp(-Q / (8.314 * T2))) }));
const fromRates = ($) => { const r = RATES[$.m]; const Q = (8.314 * log(r.D2 / r.D1)) / (1 / r.T1 - 1 / r.T2); return { Q, D0: r.D2 * exp(Q / (8.314 * r.T2)) }; };
const need = ($) => $.depth ** 2 / (4 * 0.4769 ** 2 * Number($.hours) * 3600);
const furnace = ($) => 148e3 / (8.314 * log(2.3e-5 / need($))) - 273.15;
const slower = ($) => exp((148e3 / 8.314) * (1 / (Number($.now) - $.drop + 273.15) - 1 / (Number($.now) + 273.15)));
const SELF = { cu: [1.2, 0.8], al: [0.7, 0.6], fe: [1.6, 1.0] };

export default [
  problem({
    id: 'u2.1.fraction',
    title: 'How many sites are empty?',
    exam: 'u2',
    ch: '2.1',
    lab: 'vacancy',
    src: 'Flux, written for the Vacancy lab',
    topics: ['vacancy'],
    principles: ['equilibrium-defects'],
    vars: { temp: choice(['six', '600 °C'], ['eight', '800 °C'], ['thousand', '1000 °C']), Q: range(0.6, 1.4, 0.1, 'eV') },
    text: (T) => `A metal’s vacancy formation energy is ${T.Q} eV. What fraction of its lattice sites are empty in equilibrium at ${T.temp}? Use k = 8.617 × 10⁻⁵ eV/K.`,
    parts: [num('c', ($) => frac($.Q, CELSIUS[$.temp] + 273), '', { label: 'c*', abs: 0, tol: 0.02 })],
    level: 1,
    hints: ['Convert the temperature to kelvin first.', 'c* ≈ exp(−Q_v/kT).'],
    steps: ($) => [String.raw`$T = ${CELSIUS[$.temp] + 273}$ K, $Q_v/kT = ${Number(($.Q / (KB * (CELSIUS[$.temp] + 273))).toPrecision(3))}$, so $c^* =$ ${sci(frac($.Q, CELSIUS[$.temp] + 273))}`],
    sim: {
      scenario: 'hot',
      setup(s, $) {
        Object.assign(s, { Q: $.Q, T: CELSIUS[$.temp] + 273 });
      },
      read: (c) => ({ c: c.c }),
    },
    cases: [kase('1.0 eV at 800 °C', { temp: 'eight', Q: 1 }, { c: 2.009e-5 })],
  }),

  problem({
    id: 'u2.2.never-zero',
    title: 'Can a crystal be free of vacancies?',
    exam: 'u2',
    ch: '2.1',
    kind: 'conceptual',
    lab: 'vacancy',
    src: 'Flux, written for the Vacancy lab',
    topics: ['vacancy'],
    principles: ['equilibrium-defects'],
    vars: { how: choice(['anneal', 'is annealed slowly for a very long time'], ['pure', 'is made perfectly pure']) },
    text: (T) => `A metal held at 700 °C ${T.how}. Does its vacancy fraction reach zero?`,
    parts: [
      pick('zero', 'its vacancy fraction', [
        ['yes', 'yes: given time, the defects anneal out', 'Annealing removes the excess vacancies a quench leaves, down to the equilibrium fraction, not below it.'],
        ['no', 'no: it settles at c* = exp(−Q/kT), not zero', 'The free energy is lowest with some vacancies present, at any temperature above absolute zero.'],
      ], () => 'no'),
    ],
    level: 1,
    hints: ['Where is the free energy g(c) lowest?', 'g dips below zero for small c before it rises.'],
    steps: () => ['The entropy of mixing lowers g at small c faster than Q_v raises it, so equilibrium holds c* > 0.'],
    sim: {
      scenario: 'hot',
      setup(s) {
        Object.assign(s, { Q: 1, T: 973 });
      },
      read: (c) => ({ zero: c.c > 0 ? 'no' : 'yes' }),
    },
    cases: [kase('annealed', { how: 'anneal' }, { zero: 'no' })],
  }),

  problem({
    id: 'u2.3.case-time',
    title: 'How long in the furnace?',
    exam: 'u2',
    ch: '2.3',
    lab: 'diffusion',
    src: 'Flux, written for the Diffusion lab',
    topics: ['diffusion'],
    principles: ['diffusion'],
    vars: { temp: choice(['nine', '900 °C'], ['thousand', '1000 °C']), depth: range(0.2, 1.0, 0.2, 'mm', 1e-3) },
    text: (T) => `A steel part at 0.2 wt% carbon is carburized at ${T.temp} with its surface held at 1.0 wt%. How many hours until the carbon is 0.6 wt% at ${T.depth} mm below the surface? For carbon in austenite D₀ = 2.3 × 10⁻⁵ m²/s and Q = 148 kJ/mol; R = 8.314 J/mol·K, and erf(0.4769) = 0.5.`,
    parts: [num('t', ($) => caseHours($), 'h', { label: 't' })],
    level: 3,
    hints: [
      '(C_s − C)/(C_s − C₀) = erf(x/2√(Dt)). Here that is 0.4/0.8 = 0.5, so x/2√(Dt) = 0.4769.',
      'Find D = D₀ exp(−Q/RT) with T in kelvin, then t = x²/(4 × 0.4769² D).',
    ],
    steps: ($) => {
      const D = DIFF($);
      return [
        String.raw`$D = 2.3\times10^{-5}\exp\!\left(-\dfrac{148000}{8.314(${FURNACE[$.temp] + 273})}\right) = ${(D * 1e12).toPrecision(4)}\times10^{-12}$ m²/s`,
        String.raw`$t = \dfrac{x^2}{4(0.4769)^2 D} = ${Number(caseHours($).toPrecision(3))}$ h`,
      ];
    },
    sim: {
      scenario: 'base',
      setup(s, $) {
        Object.assign(s, { TC: FURNACE[$.temp], hours: 1 });
      },
      read: (c, s, $) => ({ t: ($.depth / c.depth) ** 2 }),
    },
    cases: [kase('0.4 mm at 900 °C', { temp: 'nine', depth: 0.4 }, { t: 8.26 })],
  }),

  problem({
    id: 'u2.4.root-t',
    title: 'Time or temperature?',
    exam: 'u2',
    ch: '2.3',
    kind: 'conceptual',
    lab: 'diffusion',
    src: 'Flux, written for the Diffusion lab',
    topics: ['diffusion'],
    principles: ['diffusion'],
    vars: { change: choice(['twice', 'the part stays in twice as long'], ['four', 'the part stays in four times as long'], ['hotter', 'the furnace runs at 1000 °C instead of 900 °C, for the same time']) },
    text: (T) => `A steel part is carburized at 900 °C. By about what factor does the case depth change if ${T.change}?`,
    parts: [
      pick('f', 'the depth', [
        ['1.4', 'about 1.4 times', 'Depth goes as √t, so twice the time gives √2.'],
        ['1.8', 'about 1.8 times', 'A hotter furnace multiplies D by exp(Q/R · (1/T₁ − 1/T₂)), here 3.3, and the depth by √3.3.'],
        ['2', 'twice', 'Depth goes as √t: four times the time doubles it.'],
        ['4', 'four times', 'Depth does not grow in step with time: it goes as √t.'],
      ], ($) => ({ twice: '1.4', four: '2', hotter: '1.8' })[$.change]),
    ],
    level: 1,
    hints: ['The depth is a fixed multiple of √(Dt).', 'Time enters under the root; temperature enters through D = D₀ exp(−Q/RT).'],
    steps: ($) => [{ twice: '√2 ≈ 1.4.', four: '√4 = 2.', hotter: 'D(1000 °C)/D(900 °C) = 3.3, and √3.3 ≈ 1.8.' }[$.change]],
    sim: {
      scenario: 'base',
      read: (c, s, $) => {
        const other = carburize({ TC: $.change === 'hotter' ? s.TC + 100 : s.TC, hours: s.hours * ({ twice: 2, four: 4, hotter: 1 }[$.change]) });
        const r = other.depth / c.depth;
        const opts = [1.4, 1.8, 2, 4];
        const best = opts.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a));
        return { f: String(best) };
      },
    },
    cases: [kase('twice as long', { change: 'twice' }, { f: '1.4' })],
  }),

  problem({
    id: 'u2.9.count', title: 'Empty sites in a coin', ...base(...EMPTY),
    vars: { metal: choice(['cu', 'copper (8.96 g/cm³, 63.55 g/mol)'], ['al', 'aluminum (2.70 g/cm³, 26.98 g/mol)'], ['ag', 'silver (10.49 g/cm³, 107.87 g/mol)']), Q: range(0.7, 1.1, 0.05, 'eV'), T: range(700, 900, 50, 'K') },
    text: (T) => `A cube of ${T.metal} is 1 cm on a side and rests at ${T.T} K. Suppose each empty site costs ${T.Q} eV. How many lattice sites does it have? How many of them are empty? Use N_A = 6.022 × 10²³ /mol and k = 8.617 × 10⁻⁵ eV/K.`,
    parts: [
      num('N', ($) => sitesOf($), '', { label: 'sites', abs: 0, traps: [[($) => 6.022e23 / BLOCK[$.metal][1], 'That is the atoms in one gram. The cube’s mass is its density times 1 cm³.'], [($) => 6.022e23 * BLOCK[$.metal][0], 'That treats a gram as a mole. Divide by the molar mass.']] }),
      num('n', ($) => sitesOf($) * exp(-$.Q / (KB * $.T)), '', { label: 'empty sites', abs: 0, tol: 0.03, traps: [[($) => sitesOf($) * exp(-$.Q / (2 * KB * $.T)), 'There is no 2 here. Each empty site is made on its own, so it costs Q once.'], [($) => exp(-$.Q / (KB * $.T)), 'That is the share of sites. Multiply by the number of sites.']] }),
    ],
    level: 1,
    hints: ['Sites = density × volume × N_A ÷ molar mass.', 'Empty share = exp(−Q/kT).'],
    steps: ($, sig) => [`The cube holds ${sci(sitesOf($))} sites.`, `Q/kT = ${sig($.Q / (KB * $.T))}, so the share is ${sci(exp(-$.Q / (KB * $.T)))}.`, `Multiply: ${sci(sitesOf($) * exp(-$.Q / (KB * $.T)))} empty sites.`],
    second: ($) => { const [rho, A] = BLOCK[$.metal]; const N = 1 / (A / 6.022e23 / rho); return { N, n: N * exp(minimumByLog($.Q, $.T)) }; },
    cases: [kase('copper, 1.0 eV at 800 K', { metal: 'cu', Q: 1, T: 800 }, { N: 8.49e22, n: 4.255e16 })],
  }),

  problem({
    id: 'u2.10.temperature-for', title: 'How hot for one in a million?', ...base(...EMPTY),
    vars: { share: choice(['5', 'one site in 100,000'], ['6', 'one site in a million'], ['4', 'one site in 10,000']), Q: range(0.8, 1.2, 0.05, 'eV') },
    text: (T) => `Each empty site in a metal costs ${T.Q} eV. At what temperature, in kelvin, is ${T.share} empty at rest? Use k = 8.617 × 10⁻⁵ eV/K.`,
    parts: [num('T', ($) => $.Q / (KB * Number($.share) * log(10)), 'K', { label: 'T', traps: [[($) => $.Q / (KB * Number($.share)), 'Use the natural logarithm. ln 10⁻⁶ is −13.8, not −6.'], [($) => $.Q / (KB * Number($.share) * log(10)) - 273.15, 'That is in °C. The question asks for kelvin.']] })],
    level: 2,
    hints: ['Set exp(−Q/kT) equal to the share and take the natural logarithm of both sides.', 'T = Q/(k ln(1/share)).'],
    steps: ($, sig) => [`ln of the share is −${sig(Number($.share) * log(10))}, so Q/kT = ${sig(Number($.share) * log(10))}.`, `T = ${$.Q}/(8.617 × 10⁻⁵ × ${sig(Number($.share) * log(10))}) = ${sig($.Q / (KB * Number($.share) * log(10)))} K.`],
    second: ($) => ({ T: root((T) => exp(-$.Q / (KB * T)) - 10 ** -Number($.share), 200, 3000) }),
    cases: [kase('one in a million at 1 eV', { share: '6', Q: 1 }, { T: 840 })],
  }),

  problem({
    id: 'u2.11.two-counts', title: 'The cost of an empty site, from two counts', ...base(...EMPTY),
    vars: { m: choice(...COUNTS.map((x, i) => [String(i), `one site in ${three(1 / x.c1).toLocaleString('en-US')} at ${x.T1} K, and one in ${three(1 / x.c2).toLocaleString('en-US')} at ${x.T2} K`])) },
    text: (T) => `A metal is found to have ${T.m} empty. What does one empty site cost, in eV? And what share would be empty at 1200 K, in parts per million? Use k = 8.617 × 10⁻⁵ eV/K.`,
    parts: [
      num('Q', ($) => fromCounts($).Q, 'eV', { label: 'Q', traps: [[($) => (KB * log(COUNTS[$.m].c2 / COUNTS[$.m].c1)) / (1 / COUNTS[$.m].T1 - 1 / COUNTS[$.m].T2) / log(10), 'That uses the logarithm to base 10. The exponential needs the natural one.'], [($) => KB * log(COUNTS[$.m].c2 / COUNTS[$.m].c1) * (COUNTS[$.m].T2 - COUNTS[$.m].T1), 'Take the difference of 1/T, not of T.']] }),
      num('c', ($) => 1e6 * fromCounts($).at(1200), '', { label: 'parts per million', tol: 0.04, traps: [[($) => (1e6 * COUNTS[$.m].c2 * 1200) / COUNTS[$.m].T2, 'The share does not go in step with temperature. It goes as exp(−Q/kT).'], [($) => 1e6 * COUNTS[$.m].c2 * (COUNTS[$.m].c2 / COUNTS[$.m].c1) ** 2, 'Equal steps in T do not multiply the share by equal factors. Equal steps in 1/T do.']] }),
    ],
    level: 3,
    hints: ['Divide one count by the other. What is in front of the exponential goes.', 'ln(c₂/c₁) = (Q/k)(1/T₁ − 1/T₂).', 'Then go from the hotter count to 1200 K with the same formula.'],
    steps: ($, sig) => { const x = COUNTS[$.m]; const q = fromCounts($); return [String.raw`$Q = \dfrac{k\ln(c_2/c_1)}{1/T_1 - 1/T_2} = \dfrac{(8.617\times10^{-5})(${sig(log(x.c2 / x.c1))})}{1/${x.T1} - 1/${x.T2}} = ${sig(q.Q)}$ eV`, `From ${x.T2} K to 1200 K the share goes up by exp(${sig((q.Q / KB) * (1 / x.T2 - 1 / 1200))}), to ${sig(1e6 * q.at(1200))} parts per million.`]; },
    second: ($) => { const x = COUNTS[$.m]; const Q = root((q) => exp((-q / KB) * (1 / x.T2 - 1 / x.T1)) - x.c2 / x.c1, 0.1, 3); const A = x.c1 * exp(Q / (KB * x.T1)); return { Q, c: 1e6 * A * exp(-Q / (KB * 1200)) }; },
    cases: [kase('about 0.9 eV', { m: '0' }, { Q: 0.9, c: 166 })],
  }),

  problem({
    id: 'u2.12.quench', title: 'Cooled fast, cooled slowly', kind: 'conceptual', ...base(...EMPTY),
    vars: { way: choice(['fast', 'dropped into cold water'], ['slow', 'left in the furnace, which cools over two days']) },
    text: (T) => `A copper bar rests at 1000 °C, then is ${T.way}. At room temperature, how many of its sites are empty?`,
    parts: [pick('n', 'the empty sites', [
      ['many', 'nearly as many as at 1000 °C', 'An empty site goes away only when atoms move to fill it, and that takes time while the metal is hot. Cooled in a second or two, most stay.'],
      ['few', 'close to the few that belong at room temperature', 'With days to cool, the count follows the temperature down most of the way. Only near the end do atoms move too slowly.'],
      ['none', 'none: cold metal has no empty sites', 'The lowest free energy has some sites empty at any temperature above absolute zero.'],
    ], ($) => ($.way === 'fast' ? 'many' : 'few'))],
    level: 1,
    hints: ['The resting count changes with temperature. How does the real count follow it?', 'A site is filled when atoms move. What does cold do to that?'],
    steps: ($) => [$.way === 'fast' ? 'There is no time for atoms to move back into the sites, so the hot count is frozen in.' : 'The count has time to settle at each temperature while the bar is hot, so it goes down with it.'],
    second: ($) => ({ n: { fast: 'many', slow: 'few' }[$.way] }),
    cases: [kase('quenched', { way: 'fast' }, { n: 'many' })],
  }),

  problem({
    id: 'u2.13.derive', title: 'Derive the resting share', guided: false, ...base(...EMPTY),
    vars: { Q: range(0.8, 1.4, 0.05, 'eV'), t: choice(['900', '900 K'], ['1000', '1000 K'], ['1200', '1200 K']) },
    derive: ($) => ({ k: KB, T: Number($.t) }),
    text: (T) => String.raw`While few sites are empty, the free energy of a crystal is close to $g = cQ + kT(c\ln c - c)$ for each site. Find the share $c$ where $g$ is lowest, as a formula in $Q$, $k$ and $T$. Then find how many sites there are to each empty one, for $Q = ${T.Q}$ eV at ${T.t}. Use $k = 8.617\times10^{-5}$ eV/K.`,
    parts: [
      sym('f', 'exp(-Q/(k*T))', { Q: '', k: '', T: '' }, ($) => exp(-$.Q / (KB * Number($.t))), { label: 'c, as a formula' }),
      num('n', ($) => exp($.Q / (KB * Number($.t))), '', { label: 'sites to each empty one', tol: 0.03, traps: [[($) => exp($.Q / (KB * Number($.t)) - 1), 'The −c in the bracket matters. The slope of c ln c is ln c + 1, and the −c takes the 1 away.'], [($) => $.Q / (KB * Number($.t)), 'That is the exponent, Q/kT. Raise e to it.']] }),
    ],
    level: 3,
    hints: ['At the lowest point the slope dg/dc is zero.', 'The slope of c ln c is ln c + 1.', 'You should reach Q + kT ln c = 0.'],
    steps: ($, sig) => [String.raw`$\dfrac{dg}{dc} = Q + kT(\ln c + 1 - 1) = Q + kT\ln c = 0$`, String.raw`$c = e^{-Q/kT}$, and $Q/kT = ${sig($.Q / (KB * Number($.t)))}$`, `One site in ${sci(exp($.Q / (KB * Number($.t))))} is empty.`],
    second: ($) => ({ n: exp(-minimumByLog($.Q, Number($.t))) }),
    cases: [kase('1 eV at 1000 K', { Q: 1, t: '1000' }, { n: 109640 })],
  }),

  problem({
    id: 'u2.14.plate', title: 'Carbon through a steel wall', ...base(...FLOW),
    vars: { T: choice(['7', '700 °C, where D = 2.4 × 10⁻¹¹ m²/s'], ['8', '800 °C, where D = 1.2 × 10⁻¹⁰ m²/s']), L: range(1, 5, 0.5, 'mm', 1e-3), hi: range(0.8, 1.4, 0.1, 'kg/m³'), lo: range(0.2, 0.6, 0.1, 'kg/m³') },
    text: (T) => `An iron sheet ${T.L} mm thick is held at ${T.T}. Gas keeps the carbon at one face at ${T.hi} kg/m³ and at the other face at ${T.lo} kg/m³. After a while nothing changes with time. How much carbon crosses each square metre in one hour, in milligrams?`,
    parts: [num('m', ($) => wall($) * 3600 * 1e6, 'mg', { label: 'carbon, for 1 m²', abs: 0, traps: [[($) => (wall($) * 3600 * 1e6 * $.hi) / ($.hi - $.lo), 'The flow follows the difference between the faces, not the higher one alone.'], [($) => wall($) * 1e6, 'That is for one second. An hour has 3600.']] })],
    level: 1,
    hints: ['When nothing changes with time, the carbon falls in a straight line from face to face.', 'J = D × (difference) ÷ (thickness), in kg for each m² and second.'],
    steps: ($, sig) => [`J = D ΔC/L = ${sci(wall($))} kg/(m² s).`, `In 3600 s that is ${sig(wall($) * 3600 * 1e6)} mg for each square metre.`],
    second: ($) => ({ m: throughLayers([[DW[$.T], $.L]], $.hi - $.lo) * 3600 * 1e6 }),
    cases: [kase('2 mm at 700 °C', { T: '7', L: 2, hi: 1.2, lo: 0.2 }, { m: 43.2 })],
  }),

  problem({
    id: 'u2.15.leak', title: 'Hydrogen leaks through a pipe', ...base(...FLOW),
    vars: { metal: choice(['a', 'iron, where hydrogen has D = 2.0 × 10⁻⁸ m²/s and dissolves to 0.0020 kg/m³ at the inner wall'], ['b', 'nickel, where hydrogen has D = 5.0 × 10⁻¹⁰ m²/s and dissolves to 0.060 kg/m³ at the inner wall']), wall: range(2, 8, 1, 'mm', 1e-3), A: range(5, 40, 5, 'm²') },
    text: (T) => `A pipe with ${T.A} m² of wall carries hot hydrogen. The wall is ${T.wall} mm of ${T.metal}. Outside, the hydrogen is swept away, so there is none at the outer face. How fast does hydrogen cross each square metre, in µg each second? How much is lost in a day, in grams?`,
    parts: [
      num('J', ($) => pipe($) * 1e9, 'µg', { label: 'J, each second for 1 m²', abs: 0, traps: [[($) => PIPE[$.metal].D * PIPE[$.metal].C * 1e9, 'Divide by the thickness of the wall. A thicker wall has a gentler slope.'], [($) => pipe($) * 1e6, 'One kilogram is 10⁹ µg.']] }),
      num('m', ($) => pipe($) * $.A * 86400 * 1e3, 'g', { label: 'lost in a day', abs: 0, traps: [[($) => pipe($) * 86400 * 1e3, 'That is for one square metre. The pipe has more.'], [($) => pipe($) * $.A * 3600 * 1e3, 'That is one hour. A day has 86,400 s.']] }),
    ],
    level: 2,
    hints: ['J = DC/L, because the outer face is at zero.', 'Loss = J × area × time.'],
    steps: ($, sig) => [`J = ${sci(PIPE[$.metal].D)} × ${PIPE[$.metal].C}/${sci($.wall)} = ${sci(pipe($))} kg/(m² s), which is ${sig(pipe($) * 1e9)} µg.`, `Times ${$.A} m² and 86,400 s: ${sig(pipe($) * $.A * 86400 * 1e3)} g.`],
    second: ($) => { const J = throughLayers([[PIPE[$.metal].D, $.wall / 2], [PIPE[$.metal].D, $.wall / 2]], PIPE[$.metal].C); return { J: J * 1e9, m: J * $.A * 86400 * 1e3 }; },
    cases: [kase('4 mm of iron, 10 m²', { metal: 'a', wall: 4, A: 10 }, { J: 10, m: 8.64 })],
  }),

  problem({
    id: 'u2.16.how-thick', title: 'How thick must the wall be?', ...base(...FLOW),
    vars: { metal: choice(['a', 'iron, where hydrogen has D = 2.0 × 10⁻⁸ m²/s and dissolves to 0.0020 kg/m³ at the hot face'], ['b', 'nickel, where hydrogen has D = 5.0 × 10⁻¹⁰ m²/s and dissolves to 0.060 kg/m³ at the hot face']), J: range(2, 12, 1, 'µg', 1e-9) },
    text: (T) => `A tank wall is made of ${T.metal}. The other face holds none. The rules allow at most ${T.J} µg of hydrogen each second through a square metre. How thick must the wall be at least, in mm?`,
    parts: [num('L', ($) => (PIPE[$.metal].D * PIPE[$.metal].C * 1e3) / $.J, 'mm', { label: 'thickness', abs: 0, traps: [[($) => (PIPE[$.metal].D * PIPE[$.metal].C * 1e3) / $.J / 2, 'No half is needed. The hydrogen falls in a straight line over the whole thickness.'], [($) => (PIPE[$.metal].D * PIPE[$.metal].C) / $.J, 'That is in metres.']] })],
    level: 2,
    hints: ['J = DC/L when the far face is at zero.', 'Solve for L. Put J in kg: 1 µg is 10⁻⁹ kg.'],
    steps: ($, sig) => [`L = DC/J = ${sci(PIPE[$.metal].D * PIPE[$.metal].C)}/${sci($.J)} = ${sig((PIPE[$.metal].D * PIPE[$.metal].C * 1e3) / $.J)} mm.`],
    second: ($) => ({ L: 1e3 * root((L) => $.J - throughLayers([[PIPE[$.metal].D, L]], PIPE[$.metal].C), 1e-6, 1) }),
    cases: [kase('iron, 5 µg', { metal: 'a', J: 5 }, { L: 8 })],
  }),

  problem({
    id: 'u2.17.two-layers', title: 'A wall of two layers', kind: 'conceptual', ...base(...FLOW),
    vars: { slow: choice(['left', 'the left layer has a tenth of the diffusivity of the right one'], ['right', 'the right layer has a tenth of the diffusivity of the left one']) },
    text: (T) => `Two layers of the same thickness are pressed into one wall. Carbon has been flowing through it from left to right for so long that nothing changes any more. In this wall ${T.slow}. Take the carbon to be the same on both sides of the joint. You plot carbon against depth. What does the graph look like?`,
    parts: [pick('g', 'the graph', [
      ['steep-left', 'two straight lines, steeper in the left layer', 'The same flow crosses both layers, so D times the slope is the same in both. The slower layer needs the steeper slope.'],
      ['steep-right', 'two straight lines, steeper in the right layer', 'The same flow crosses both layers, so D times the slope is the same in both. The slower layer needs the steeper slope.'],
      ['one', 'one straight line across both layers', 'One slope in both layers would mean ten times the flow in one of them. Carbon would then pile up at the joint, and the graph would still be changing.'],
      ['curve', 'a curve that flattens toward the right', 'That is carbon still soaking in. Once nothing changes with time, each layer has one slope.'],
    ], ($) => `steep-${$.slow}`)],
    level: 2,
    hints: ['Nothing changes with time, so no carbon piles up anywhere. What does that say about the flow in the two layers?', 'J = D × slope is the same in both.'],
    steps: ($) => [`J = D × slope is the same everywhere. The ${$.slow} layer has a tenth of the D, so it has ten times the slope.`],
    second: ($) => { const D = $.slow === 'left' ? [1, 10] : [10, 1]; const J = throughLayers([[D[0], 1], [D[1], 1]], 1); const drop = D.map((d) => J / d); return { g: abs(drop[0] - drop[1]) < 1e-9 ? 'one' : drop[0] > drop[1] ? 'steep-left' : 'steep-right' }; },
    cases: [kase('slow on the left', { slow: 'left' }, { g: 'steep-left' })],
  }),

  problem({
    id: 'u2.18.level', title: 'How much carbon at this depth?', ...base(...SOAK),
    vars: { T: choice(['9', '900 °C, where D = 5.91 × 10⁻¹² m²/s'], ['95', '950 °C, where D = 1.10 × 10⁻¹¹ m²/s']), hours: range(3, 12, 1, 'h'), x: range(0.3, 0.8, 0.05, 'mm', 1e-3) },
    valid: ($) => { const y = $.x / (2 * sqrt(DC[$.T] * $.hours * 3600)); return y > 0.3 && y < 1; },
    text: (T) => `Steel with 0.20% carbon sits in a furnace at ${T.T}. The gas holds its surface at 1.00% carbon. After ${T.hours} hours, how far does carbon typically reach, √(Dt), in mm? And how much carbon is there ${T.x} mm below the surface, in percent? The error function has these values: erf 0.2 = 0.223, erf 0.4 = 0.428, erf 0.6 = 0.604, erf 0.8 = 0.742, erf 1.0 = 0.843.`,
    parts: [
      num('L', ($) => 1e3 * sqrt(DC[$.T] * $.hours * 3600), 'mm', { label: '√(Dt)', traps: [[($) => 1e3 * sqrt(DC[$.T] * $.hours), 'Put the time in seconds.'], [($) => 2e3 * sqrt(DC[$.T] * $.hours * 3600), 'The 2 belongs in the argument of the error function. The question asks for √(Dt).']] }),
      num('C', ($) => levelAt($), '%', { label: 'carbon', tol: 0.03, traps: [[($) => 0.2 + 0.8 * erf($.x / (2 * sqrt(DC[$.T] * $.hours * 3600))), 'The error function starts at 0, at the surface, where the carbon is 1.00%. Take it away from the surface value.'], [($) => 1 - 0.8 * erf($.x / sqrt(DC[$.T] * $.hours * 3600)), 'The argument is x/2√(Dt).']] }),
    ],
    level: 2,
    hints: ['Find √(Dt) with the time in seconds. Then find x/2√(Dt).', '(C_s − C)/(C_s − C₀) = erf(x/2√(Dt)).', 'Read between the two nearest values in the table.'],
    steps: ($, sig) => { const L = sqrt(DC[$.T] * $.hours * 3600); const y = $.x / (2 * L); return [`√(Dt) = ${sig(L * 1e3)} mm.`, `x/2√(Dt) = ${sig(y)}, and erf of that is about ${sig(erf(y))}.`, `C = 1.00 − 0.80 × ${sig(erf(y))} = ${sig(levelAt($))}%.`]; },
    second: ($) => { const L = sqrt(DC[$.T] * $.hours * 3600); return { L: L * 1e3, C: 1 - (0.8 * 2 * area((u) => exp(-u * u), 0, $.x / (2 * L))) / sqrt(PI) }; },
    cases: [kase('0.4 mm after 4 h at 900 °C', { T: '9', hours: 4, x: 0.4 }, { L: 0.2917, C: 0.4658 })],
  }),

  problem({
    id: 'u2.19.scale', title: 'The same furnace, a deeper case', ...base(...SOAK),
    vars: { t: range(2, 6, 0.5, 'h'), x: range(0.2, 0.4, 0.05, 'mm'), goal: choice(['1.5', 'half as deep again'], ['2', 'twice as deep'], ['3', 'three times as deep']) },
    text: (T) => `In ${T.t} hours a furnace puts 0.60% carbon ${T.x} mm deep in a steel part. The customer wants it ${T.goal}. The steel, the gas and the temperature stay the same. How many hours does it need in all?`,
    parts: [num('t', ($) => $.t * Number($.goal) ** 2, 'h', { label: 'time in all', traps: [[($) => $.t * Number($.goal), 'Depth does not go in step with time. It goes as the root of the time.'], [($) => $.t * (Number($.goal) ** 2 - 1), 'That is the extra time. The question asks for all of it.']] })],
    level: 1,
    hints: ['The level is the same, so x/2√(Dt) must be the same in both runs.', 'With D the same, x²/t stays the same.'],
    steps: ($, sig) => [`Depth goes as √t, so time goes as depth squared: ${$.t} × ${$.goal}² = ${sig($.t * Number($.goal) ** 2)} h.`],
    second: ($) => { const at = (h) => carburize({ TC: 900, hours: h, C0: 0.2, Cs: 1, Cx: 0.6 }).depth; const want = at($.t) * Number($.goal); return { t: root((h) => at(h) - want, 0.1, 200) }; },
    cases: [kase('twice as deep as 4 h', { t: 4, x: 0.3, goal: '2' }, { t: 16 })],
  }),

  problem({
    id: 'u2.20.derive-speed', title: 'Derive how fast the case moves', guided: false, ...base(...SOAK),
    vars: { c: choice(['5.91', '5.91 × 10⁻¹² m²/s'], ['11', '1.10 × 10⁻¹¹ m²/s'], ['19.5', '1.95 × 10⁻¹¹ m²/s']), h: range(1, 12, 1, 'h') },
    derive: ($) => ({ z: 0.4769, t: $.h * 3600, D: Number($.c) * 1e-12 }),
    text: (T) => String.raw`One carbon level sits where $x/2\sqrt{Dt} = z$, with $z$ a fixed number. Find the speed $dx/dt$ at which that level moves in, as a formula in $z$, $D$ and $t$. Then find it in µm each hour, for $z = 0.4769$ and $D = $ ${T.c}, after ${T.h} hours.`,
    parts: [
      sym('f', 'z*sqrt(D/t)', { z: '', D: 'm^2/s', t: 's' }, ($) => $.z * sqrt($.D / $.t), { unit: 'm/s', label: 'speed, as a formula' }),
      num('v', ($) => speed($), 'µm', { label: 'speed, in each hour', traps: [[($) => 2 * speed($), 'That is the average speed since the start, x/t. The level has slowed since, and moves at half of that now.'], [($) => speed($) / 3600, 'That is in µm each second.']] }),
    ],
    level: 3,
    hints: ['Solve for x first: x = 2z√(Dt).', 'The slope of √t is 1/(2√t).'],
    steps: ($, sig) => [String.raw`$x = 2z\sqrt{Dt}$, so $\dfrac{dx}{dt} = 2z\sqrt D\cdot\dfrac{1}{2\sqrt t} = z\sqrt{\dfrac Dt}$`, `Now ${sci(speed($) / 3.6e9)} m/s, or ${sig(speed($))} µm each hour. The level slows as it goes in.`],
    second: ($) => { const x = (t) => 2 * 0.4769 * sqrt(Number($.c) * 1e-12 * t); return { v: ((x($.h * 3600 + 1) - x($.h * 3600 - 1)) / 2) * 3.6e9 }; },
    cases: [kase('900 °C after 4 h', { c: '5.91', h: 4 }, { v: 34.78 })],
  }),

  problem({
    id: 'u2.21.d-at', title: 'Find the diffusivity', ...base(...HEAT),
    vars: { pair: choice(...Object.entries(PAIRS).map(([k, p]) => [k, p.text])), TC: range(700, 1000, 25, '°C') },
    text: (T) => `For ${T.pair}. What is D at ${T.TC} °C, in m²/s? Use R = 8.314 J/(mol K).`,
    parts: [num('D', ($) => dAt($), 'm²/s', { label: 'D', abs: 0, tol: 0.03, traps: [[($) => PAIRS[$.pair].D0 * exp(-PAIRS[$.pair].Q / (8.314 * $.TC)), 'Put the temperature in kelvin.'], [($) => PAIRS[$.pair].D0 * exp(-PAIRS[$.pair].Q / 1000 / (8.314 * ($.TC + 273.15))), 'Q is in kJ and R in J. Multiply Q by 1000.']] })],
    level: 1,
    hints: ['D = D₀ exp(−Q/RT), with T in kelvin.', 'Q in J/mol, to match R.'],
    steps: ($, sig) => [`T = ${sig($.TC + 273.15)} K, so Q/RT = ${sig(PAIRS[$.pair].Q / (8.314 * ($.TC + 273.15)))}.`, `D = ${sci(PAIRS[$.pair].D0)} × exp(−${sig(PAIRS[$.pair].Q / (8.314 * ($.TC + 273.15)))}) = ${sci(dAt($))} m²/s.`],
    second: ($) => ({ D: 10 ** (log(PAIRS[$.pair].D0) / log(10) - PAIRS[$.pair].Q / (8.314 * ($.TC + 273.15) * log(10))) }),
    cases: [kase('carbon in hot iron at 900 °C', { pair: 'c', TC: 900 }, { D: 5.92e-12 })],
  }),

  problem({
    id: 'u2.22.two-rates', title: 'Two measurements, two constants', ...base(...HEAT),
    vars: { m: choice(...RATES.map((r, i) => [String(i), `${sci(r.D1)} m²/s at ${r.T1} K and ${sci(r.D2)} m²/s at ${r.T2} K`])) },
    text: (T) => `The diffusivity of a metal in copper is ${T.m}. Find the energy of a jump, Q, in kJ/mol. Then find D₀, in units of 10⁻⁵ m²/s. Use R = 8.314 J/(mol K).`,
    parts: [
      num('Q', ($) => fromRates($).Q / 1e3, 'kJ/mol', { label: 'Q', traps: [[($) => fromRates($).Q / 1e3 / log(10), 'That used the logarithm to base 10. Use the natural one.'], [($) => fromRates($).Q / 8.314 / 1e3, 'That is Q/R. Multiply by R.']] }),
      num('D0', ($) => fromRates($).D0 * 1e5, '', { label: 'D₀, in 10⁻⁵ m²/s', tol: 0.08, traps: [[($) => RATES[$.m].D2 * 1e5, 'That is D at the hotter temperature. Divide it by exp(−Q/RT).'], [($) => RATES[$.m].D2 * exp(fromRates($).Q / (8.314 * RATES[$.m].T1)) * 1e5, 'That joins the rate at one temperature to the other temperature. Keep each pair together.']] }),
    ],
    level: 3,
    hints: ['Divide the two rates. D₀ goes.', 'ln(D₂/D₁) = (Q/R)(1/T₁ − 1/T₂).', 'Then D₀ = D₂ exp(Q/RT₂). Keep four figures in Q: the exponential makes a small slip large.'],
    steps: ($, sig) => { const r = RATES[$.m]; const f = fromRates($); return [String.raw`$Q = \dfrac{8.314\,\ln(D_2/D_1)}{1/${r.T1} - 1/${r.T2}} = ${sig(f.Q / 1e3)}$ kJ/mol`, `D₀ = D₂ exp(${sig(f.Q / (8.314 * r.T2))}) = ${sci(f.D0)} m²/s.`]; },
    second: ($) => { const r = RATES[$.m]; const Q = root((q) => exp((-q / 8.314) * (1 / r.T2 - 1 / r.T1)) - r.D2 / r.D1, 1e4, 6e5); return { Q: Q / 1e3, D0: r.D1 * exp(Q / (8.314 * r.T1)) * 1e5 }; },
    cases: [kase('about 200 kJ/mol', { m: '0' }, { Q: 200, D0: 3 })],
  }),

  problem({
    id: 'u2.23.furnace', title: 'Choose the furnace temperature', ...base('2.4', ['diffusion-temperature'], ['arrhenius']),
    vars: { depth: range(0.4, 0.8, 0.05, 'mm', 1e-3), hours: choice(['6', 'a six-hour shift'], ['8', 'an eight-hour shift'], ['12', 'a twelve-hour shift']) },
    valid: ($) => { const T = temperatureFor({ depth: $.depth, hours: Number($.hours) }); return T > 860 && T < 1060; },
    text: (T) => `Gears of 0.20% carbon steel must reach 0.60% carbon ${T.depth} mm deep in ${T.hours}. The gas holds the surface at 1.00%. What diffusivity does that take, in 10⁻¹² m²/s? What furnace temperature gives it, in °C? Use erf(0.4769) = 0.5, D₀ = 2.3 × 10⁻⁵ m²/s, Q = 148 kJ/mol and R = 8.314 J/(mol K).`,
    parts: [
      num('D', ($) => need($) * 1e12, '', { label: 'D, in 10⁻¹² m²/s', traps: [[($) => 4 * need($) * 1e12, 'The argument is x/2√(Dt), and the 2 is squared as well.'], [($) => need($) * 1e12 * 0.4769, 'Square the 0.4769 too: D = x²/(4z²t).']] }),
      num('T', ($) => furnace($), '°C', { label: 'temperature', tol: 0.01, traps: [[($) => furnace($) + 273.15, 'That is in kelvin.'], [($) => 148e3 / (8.314 * log(2.3e-5 / (4 * need($)))) - 273.15, 'That used a D four times too large. The 2 in x/2√(Dt) is squared.']] }),
    ],
    level: 3,
    hints: ['Half the carbon difference is left at that depth, so x/2√(Dt) = 0.4769.', 'D = x²/(4 × 0.4769² t), with x in metres and t in seconds.', 'T = Q/(R ln(D₀/D)), then to °C.'],
    steps: ($, sig) => [`D = (${sci($.depth)})²/(4 × 0.4769² × ${Number($.hours) * 3600}) = ${sci(need($))} m²/s.`, `T = 148,000/(8.314 × ln(${sig(2.3e-5 / need($))})) = ${sig(furnace($) + 273.15)} K, or ${sig(furnace($))} °C.`],
    second: ($) => { const T = temperatureFor({ depth: $.depth, hours: Number($.hours) }); return { T, D: 1e12 * root((D) => 1 - 0.8 * erf($.depth / (2 * sqrt(D * Number($.hours) * 3600))) - (1 - 0.8 * erf(0.4769)), 1e-13, 1e-9) }; },
    cases: [kase('0.6 mm in 8 h', { depth: 0.6, hours: '8' }, { D: 13.74, T: 969 })],
  }),

  problem({
    id: 'u2.24.trade', title: 'A cooler furnace, a longer shift', ...base(...HEAT),
    vars: { now: choice(['900', '900 °C'], ['950', '950 °C'], ['1000', '1000 °C']), drop: range(30, 70, 10, '°C'), hours: range(2, 8, 1, 'h') },
    text: (T) => `A case takes ${T.hours} hours at ${T.now}. To keep the grains fine, the shop wants to run ${T.drop} °C cooler. By what factor does D go down? How many hours give the same case? Use Q = 148 kJ/mol and R = 8.314 J/(mol K).`,
    parts: [
      num('f', ($) => slower($), '', { label: 'D before ÷ D after', traps: [[($) => 1 / slower($), 'The question asks how many times smaller D gets, so the number is above 1.'], [($) => exp((148e3 / 8.314) * (1 / (Number($.now) - $.drop) - 1 / Number($.now))), 'Put both temperatures in kelvin.']] }),
      num('t', ($) => $.hours * slower($), 'h', { label: 'hours', traps: [[($) => $.hours * sqrt(slower($)), 'The case depends on Dt. If D is halved, t must double, with no root.'], [($) => $.hours / slower($), 'A cooler furnace needs longer, not less.']] }),
    ],
    level: 2,
    hints: ['Divide the two diffusivities. D₀ goes.', 'The same case needs the same Dt.'],
    steps: ($, sig) => [`D goes down by exp((148,000/8.314)(1/${sig(Number($.now) - $.drop + 273.15)} − 1/${sig(Number($.now) + 273.15)})) = ${sig(slower($))}.`, `Dt must stay the same, so t = ${$.hours} × ${sig(slower($))} = ${sig($.hours * slower($))} h.`],
    second: ($) => { const at = (TC, hours) => carburize({ TC, hours, C0: 0.2, Cs: 1, Cx: 0.6 }); const now = Number($.now); const t = root((h) => at(now - $.drop, h).depth - at(now, $.hours).depth, 0.1, 200); return { f: at(now, 1).D / at(now - $.drop, 1).D, t }; },
    cases: [kase('900 to 850 °C', { now: '900', drop: 50, hours: 4 }, { f: 1.965, t: 7.86 })],
  }),

  problem({
    id: 'u2.25.which-way', title: 'Two ways through iron', kind: 'conceptual', ...base(...HEAT),
    vars: { atom: choice(['c', 'Carbon, whose atoms are small enough to sit between the iron atoms'], ['ni', 'Nickel, whose atoms are the size of iron’s and sit on the same sites']), pure: choice(['empty', 'has been cooled so fast that far more of its sites are empty than belong there']) },
    text: (T) => `${T.atom}, is spreading through a piece of iron. A second piece ${T.pure}. Both are at the same temperature. In which piece does this element move faster?`,
    parts: [pick('w', 'it moves', [
      ['second', 'much faster in the second piece', 'An atom on a lattice site can move only into an empty neighbour. More empty sites give it more chances.'],
      ['same', 'about as fast in both', 'An atom between the sites always has an empty gap next to it. It does not wait for an empty site.'],
      ['first', 'faster in the first piece', 'Extra empty sites do not get in the way of either kind of atom.'],
    ], ($) => ($.atom === 'c' ? 'same' : 'second'))],
    level: 1,
    hints: ['Where does the atom sit, and where can it jump to?', 'Does it need an empty lattice site next to it?'],
    steps: ($) => [$.atom === 'c' ? 'Carbon jumps from gap to gap between the iron atoms. The gaps are nearly all free, so empty lattice sites hardly matter.' : 'Nickel must wait for an empty site beside it. More empty sites, more jumps.'],
    second: ($) => ({ w: { c: 'same', ni: 'second' }[$.atom] }),
    cases: [kase('carbon', { atom: 'c', pure: 'empty' }, { w: 'same' })],
  }),

  problem({
    id: 'u2.26.self', title: 'Make a gap, then jump into it', ...base('2.4', ['diffusion-temperature', 'vacancy'], ['arrhenius', 'equilibrium-defects']),
    vars: { m: choice(['cu', 'copper, where an empty site costs 1.2 eV and a jump into it costs 0.8 eV'], ['al', 'aluminum, where an empty site costs 0.7 eV and a jump into it costs 0.6 eV'], ['fe', 'iron, where an empty site costs 1.6 eV and a jump into it costs 1.0 eV']), T: range(700, 850, 50, 'K') },
    text: (T) => `In ${T.m}, the metal’s own atoms move only into empty sites. Take these round numbers. What is the energy Q in D = D₀ exp(−Q/kT), in eV? By what factor does D grow from ${T.T} K to a temperature 50 K higher? Use k = 8.617 × 10⁻⁵ eV/K.`,
    parts: [
      num('Q', ($) => SELF[$.m][0] + SELF[$.m][1], 'eV', { label: 'Q', traps: [[($) => SELF[$.m][1], 'That is the jump alone. An empty site has to be there first, and that has its own cost.'], [($) => SELF[$.m][0], 'That is the empty site alone. The atom must still jump into it.']] }),
      num('f', ($) => exp(((SELF[$.m][0] + SELF[$.m][1]) / KB) * (1 / $.T - 1 / ($.T + 50))), '', { label: 'factor', tol: 0.03, traps: [[($) => exp((SELF[$.m][1] / KB) * (1 / $.T - 1 / ($.T + 50))), 'The number of empty sites goes up with temperature too. Use both energies.'], [($) => ($.T + 50) / $.T, 'D does not go in step with T. It goes as exp(−Q/kT).']] }),
    ],
    level: 2,
    hints: ['D goes as the chance that the next site is empty, times the chance of a jump.', 'Two exponentials multiplied: the energies add.'],
    steps: ($, sig) => { const [a, b] = SELF[$.m]; return [String.raw`$D\propto e^{-${a}/kT}\,e^{-${b}/kT}$, so $Q = ${sig(a + b)}$ eV.`, `The factor is exp((${sig(a + b)}/k)(1/${$.T} − 1/${$.T + 50})) = ${sig(exp(((a + b) / KB) * (1 / $.T - 1 / ($.T + 50))))}.`]; },
    second: ($) => { const [a, b] = SELF[$.m]; const D = (T) => exp(-a / (KB * T)) * exp(-b / (KB * T)); return { f: D($.T + 50) / D($.T), Q: -KB * ((log(D(1000)) - log(D(500))) / (1 / 1000 - 1 / 500)) }; },
    cases: [kase('copper from 800 K', { m: 'cu', T: 800 }, { Q: 2, f: 5.51 })],
  }),

  problem({
    id: 'u2.27.two-profiles', title: 'Two curves on one graph', kind: 'conceptual', ...base(...SOAK),
    vars: { r: choice(['2', '0.20 mm deep on curve A and 0.40 mm deep on curve B'], ['3', '0.15 mm deep on curve A and 0.45 mm deep on curve B'], ['1.5', '0.20 mm deep on curve A and 0.30 mm deep on curve B']) },
    text: (T) => `Two steel parts went through the same furnace at the same temperature, for different times. A graph shows carbon against depth for both. Both curves start at 1.0% at the surface and flatten out at 0.2%. The 0.6% level is ${T.r}. How long was part B in the furnace, compared with part A?`,
    parts: [pick('t', 'part B was in for', [
      ['1.5', 'one and a half times as long', 'Depth does not go in step with time. It goes as the root of the time.'],
      ['2', 'twice as long', 'Twice the time gives 1.4 times the depth.'],
      ['2.25', '2.25 times as long', 'That is 1.5 squared, so it fits a level that lies 1.5 times as deep.'],
      ['4', 'four times as long', 'That is 2 squared, so it fits a level that lies twice as deep.'],
      ['9', 'nine times as long', 'That is 3 squared, so it fits a level that lies three times as deep.'],
    ], ($) => String(Number($.r) ** 2))],
    level: 1,
    hints: ['How many times deeper is the level on curve B?', 'Depth goes as √t, so time goes as depth squared.'],
    steps: ($) => [`The level is ${$.r} times as deep, so the time is ${$.r}² = ${Number($.r) ** 2} times as long.`],
    second: ($) => { const at = (h) => carburize({ TC: 900, hours: h, C0: 0.2, Cs: 1, Cx: 0.6 }).depth; const f = root((h) => at(h) / at(1) - Number($.r), 1, 20); return { t: String(Math.round(f * 100) / 100) }; },
    cases: [kase('twice as deep', { r: '2' }, { t: '4' })],
  }),
];

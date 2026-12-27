/**
 * Unit 6 bank (id u5): chains, softening, glass, composites, corrosion and choosing a material. Original problems with
 * staged hints and named traps, each checked against the lab (`sim`) or a second route (`second`). The first six are
 * the old ones, with their traps in ../coaching/u5.js. A problem a lab would answer names no lab.
 */
import { choice, kase, num, problem, range, sym } from '../kit.js';
import { compositeClosed, ply } from '@flux/subjects/matsci/composite.js';
import { PS, modulus } from '@flux/subjects/matsci/polymer.js';
import { Qover, SODA } from '@flux/subjects/matsci/glass.js';
import { COUPLE, F, METAL, galvanicClosed, mmPerYear } from '@flux/subjects/matsci/galvanic.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

/** Number-average molecular weight; `w` reproduces quoting M̄_w and `m0` forgetting the repeat mass. */
export const numberAvg = ($, w = false, m0 = PS.m0) => (m0 / (1 - Number($.p))) * (w ? 1 + Number($.p) : 1);

/** log₁₀ η at T °C from the annealing point; `k` adds to °C and `sign` reproduces flipping the bracket. */
export const logEta = ($, k = 273.15, sign = 1) => Math.log10(SODA.etaA) + (sign * Qover * (1 / (Number($.T) + k) - 1 / (SODA.Ta + k))) / Math.LN10;

/** Corrosion rate (mm/yr) at area ratio r from the equal-area rate; `pow` reproduces the traps. */
export const EQUAL_RATE = 0.0662;
export const ratioRate = ($, pow = COUPLE.bc / (COUPLE.ba + COUPLE.bc)) => EQUAL_RATE * Number($.r) ** pow;

const base = (ch, topics, principles, lab) => ({ exam: 'u5', ch, topics, principles, ...(lab ? { lab, src: 'Flux, written for its lab' } : { src: 'Flux' }) });
const CHAINS = ['6.1', ['polymers'], ['chain-lengths']];
const SOFT = ['6.2', ['glass-transition'], ['polymers']];
const GLASS = ['6.3', ['glass'], ['glass']];
const FIBRE = ['6.4', ['composites'], ['composites']];
const RUST = ['6.5', ['corrosion'], ['corrosion']];
const PICK = ['6.6', ['selection'], ['selection']];
const { abs, cbrt, log, log10, sqrt } = Math;
const K0 = 273.15;
const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };
const three = (x) => Number(x.toPrecision(3));

/** Batches as [number of chains, mass in kg/mol]. */
const BATCH = { a: { text: '6 chains of 20 kg/mol, 3 of 50 kg/mol and 1 of 200 kg/mol', n: [6, 3, 1], M: [20, 50, 200] }, b: { text: '5 chains of 10 kg/mol, 4 of 40 kg/mol and 1 of 300 kg/mol', n: [5, 4, 1], M: [10, 40, 300] }, c: { text: '8 chains of 30 kg/mol, 1 of 60 kg/mol and 1 of 400 kg/mol', n: [8, 1, 1], M: [30, 60, 400] } };
const sums = ($) => { const { n, M } = BATCH[$.b]; const of = (k) => n.reduce((t, x, i) => t + x * M[i] ** k, 0); return { N: of(0), m: of(1), mm: of(2), k: M.length, plain: M.reduce((a, b) => a + b) / M.length }; };
/** Two samples of one plastic: M in kg/mol, T_g in °C. */
const PAIRS = { a: { M1: 5, T1: 80, M2: 20, T2: 95 }, b: { M1: 4, T1: 85, M2: 12, T2: 105 }, c: { M1: 10, T1: 52, M2: 40, T2: 61 } };
const foxK = ($) => { const { M1, T1, M2, T2 } = PAIRS[$.p]; return (T2 - T1) / (1 / M1 - 1 / M2); };
/** Glasses by the two heats, in °C, where log₁₀ η is 12 and 6.6. */
const GLASSES = { a: { T1: 546, T2: 726 }, b: { T1: 560, T2: 820 }, c: { T1: 435, T2: 630 } };
const qr = ($) => { const { T1, T2 } = GLASSES[$.g]; return (5.4 * log(10)) / (1 / (T1 + K0) - 1 / (T2 + K0)); };
const DISH = { soda: { E: 70, a: 9, nu: 0.22, text: 'window glass, with E = 70 GPa, α = 9.0 × 10⁻⁶ per °C and ν = 0.22' }, boro: { E: 63, a: 3.3, nu: 0.2, text: 'borosilicate glass, with E = 63 GPa, α = 3.3 × 10⁻⁶ per °C and ν = 0.20' }, silica: { E: 73, a: 0.55, nu: 0.17, text: 'fused silica, with E = 73 GPa, α = 0.55 × 10⁻⁶ per °C and ν = 0.17' } };
const perDegree = ($) => { const g = DISH[$.g]; return (g.E * 1000 * g.a * 1e-6) / (1 - g.nu); };
const MIX = { glass: { Ef: 72, Em: 3.5, text: 'glass fibres (72 GPa) in epoxy (3.5 GPa)' }, carbon: { Ef: 230, Em: 3.5, text: 'carbon fibres (230 GPa) in epoxy (3.5 GPa)' }, steel: { Ef: 200, Em: 25, text: 'steel fibres (200 GPa) in concrete (25 GPa)' } };
const along = ($) => ($.f / 100) * MIX[$.m].Ef + (1 - $.f / 100) * MIX[$.m].Em;
const critical = ($) => ($.s * 1e9 * $.d * 1e-6) / (2 * $.t * 1e6) * 1000;
/** Stiffness in GPa, density in g/cm³. */
const STOCK = { steel: { E: 205, rho: 7.85, text: 'steel' }, alu: { E: 70, rho: 2.7, text: 'aluminum' }, carbon: { E: 139, rho: 1.56, text: 'carbon in epoxy, along its fibres' }, wood: { E: 11, rho: 0.45, text: 'spruce, along its grain' } };
const JOBS = { tie: { p: 1, text: 'a rod that is only pulled' }, beam: { p: 1 / 2, text: 'a solid square bar that bends' }, panel: { p: 1 / 3, text: 'a flat panel that bends, of a given length and width' } };
const merit = (job, m) => STOCK[m].E ** JOBS[job].p / STOCK[m].rho;
const PANS = { copper: { k: 400, rho: 8.96, text: 'copper (400 W/m·K, 8.96 g/cm³)' }, alu: { k: 240, rho: 2.7, text: 'aluminum (240 W/m·K, 2.70 g/cm³)' }, iron: { k: 50, rho: 7.2, text: 'cast iron (50 W/m·K, 7.20 g/cm³)' }, stainless: { k: 15, rho: 7.9, text: 'stainless steel (15 W/m·K, 7.90 g/cm³)' } };
const reach = (k, t) => 1000 * sqrt((k * t) / 1000 / 50);

export default [
  problem({
    id: 'u5.1.mn',
    title: 'The number average',
    exam: 'u5',
    ch: '6.1',
    lab: 'chains',
    src: 'Flux, written for the Chains lab',
    topics: ['polymers'],
    principles: ['chain-lengths'],
    vars: { p: choice(['0.99', '0.99'], ['0.995', '0.995'], ['0.999', '0.999']) },
    text: (T) => `Polystyrene chains (repeat unit 104 g/mol) each add one more unit with probability ${T.p}, so they follow the Flory distribution. What is the number-average molecular weight, in g/mol?`,
    parts: [num('Mn', ($) => numberAvg($), 'g/mol', { label: 'M̄_n' })],
    level: 1,
    hints: ['The average chain has 1/(1 − p) units.', 'Multiply by the repeat unit’s mass.'],
    steps: ($) => [String.raw`$\bar M_n = 104/(1 - ${$.p}) = ${Number(numberAvg($).toPrecision(4))}$ g/mol`],
    sim: { scenario: 'long', setup(s, $) { s.lx = -Math.log10(1 - Number($.p)); }, read: (c) => ({ Mn: c.Mn }) },
    cases: [kase('p = 0.99', { p: '0.99' }, { Mn: 10400 })],
  }),

  problem({
    id: 'u5.2.melt',
    title: 'Does it melt?',
    exam: 'u5',
    ch: '6.2',
    kind: 'conceptual',
    lab: 'chains',
    src: 'Flux, written for the Chains lab',
    topics: ['glass-transition'],
    principles: ['polymers'],
    vars: { T: choice(['120', 'from 80 °C to 120 °C'], ['130', 'from 70 °C to 130 °C']) },
    text: (T) => `An amorphous polystyrene with long chains is heated ${T.T}. What happens to its stiffness?`,
    parts: [
      pick('a', 'the stiffness', [
        ['thousand', 'it falls by a thousandfold or more, gradually', 'Through T_g the chains start to slide; tangles keep it a rubber.'],
        ['melt', 'it melts at one sharp temperature', 'An amorphous polymer has no lattice to melt; it softens through a range.'],
        ['little', 'it falls a little, as a metal’s does', 'Through T_g the change is orders of magnitude.'],
      ], () => 'thousand'),
    ],
    level: 1,
    hints: ['Where is T_g for long-chain polystyrene?', 'What frees up at T_g?'],
    steps: () => ['T_g ≈ 100 °C: the modulus falls from GPa to MPa across it.'],
    sim: { scenario: 'long', setup() {}, read: (c, s, $) => ({ a: modulus(160 - Number($.T), c) / modulus(Number($.T), c) > 300 ? 'thousand' : 'little' }) },
    cases: [kase('80 to 120', { T: '120' }, { a: 'thousand' })],
  }),
  problem({
    id: 'u5.3.viscosity',
    title: 'Viscosity below the softening point',
    exam: 'u5',
    ch: '6.3',
    lab: 'chains',
    src: 'Flux, written for the Chains lab',
    topics: ['glass'],
    principles: ['glass'],
    vars: { T: choice(['400', '400 °C'], ['450', '450 °C'], ['500', '500 °C'], ['600', '600 °C']) },
    text: (T) => `Soda-lime glass has η = 10¹² Pa·s at 546 °C, and its viscosity follows η = η₀exp(Q/RT) with Q/R = 56 540 K. What is log₁₀ of its viscosity in Pa·s at ${T.T}?`,
    parts: [num('le', ($) => logEta($), '', { label: 'log₁₀ η' })],
    level: 2,
    hints: ['ln(η/η₁) = (Q/R)(1/T − 1/T₁), with T in kelvin.', 'Divide by ln 10 to get log₁₀.'],
    steps: ($) => [String.raw`$\log_{10}\eta = 12 + \frac{56540}{\ln 10}\left(\frac{1}{${(Number($.T) + 273.15).toFixed(2)}} - \frac{1}{819.15}\right) = ${Number(logEta($).toPrecision(4))}$`],
    sim: { scenario: 'anneal', setup(s, $) { s.T = Number($.T); }, read: (c) => ({ le: c.le }) },
    cases: [kase('500 °C', { T: '500' }, { le: 13.78 })],
  }),

  problem({
    id: 'u5.4.window',
    title: 'Thick at the bottom',
    exam: 'u5',
    ch: '6.3',
    kind: 'conceptual',
    lab: 'chains',
    src: 'Flux, written for the Chains lab',
    topics: ['glass'],
    principles: ['glass'],
    vars: { age: choice(['300', 'a 300-year-old'], ['800', 'an 800-year-old']) },
    text: (T) => `Some panes in ${T.age} window are thicker at the bottom. Why?`,
    parts: [
      pick('a', 'the reason', [
        ['made', 'they were made uneven and fitted thick edge down', 'At room temperature glass would need about 10⁵⁰ years to sink even 0.1 mm.'],
        ['flow', 'the glass has flowed down over the centuries', 'Its viscosity is so high that no flow could show in the age of the universe.'],
        ['heat', 'summer sun softens it each year', 'Even 60 °C is hundreds of kelvin below the glass transition.'],
      ], () => 'made'),
    ],
    level: 1,
    hints: ['How long does the pane take to sink at room temperature?', 'Compare it with the window’s age.'],
    steps: () => ['Flow at room temperature is far too slow; the panes came out uneven.'],
    sim: { scenario: 'room', setup() {}, read: (c) => ({ a: c.ly > 10 ? 'made' : 'flow' }) },
    cases: [kase('300 years', { age: '300' }, { a: 'made' })],
  }),
  problem({
    id: 'u5.5.ratio',
    title: 'A small anode',
    exam: 'u5',
    ch: '6.5',
    lab: 'couple',
    src: 'Flux, written for the Galvanic lab',
    topics: ['corrosion'],
    principles: ['corrosion'],
    vars: { r: choice(['10', '10 times'], ['30', '30 times'], ['100', '100 times']) },
    text: (T) => `Steel joined to an equal area of copper in aerated water corrodes at 0.0662 mm/yr. Both reactions follow Tafel lines: 60 mV per decade for the steel, 120 mV per decade for oxygen on the copper. How fast does the steel corrode when the copper has ${T.r} its area, in mm/yr?`,
    parts: [num('v', ($) => ratioRate($), 'mm/yr', { label: 'rate' })],
    level: 3,
    hints: ['At the balance, (E − E_a)/b_a + (E − E_c)/b_c = log₁₀(A_c/A_a) + const.', 'So log i_a grows by b_c/(b_a + b_c) for each decade of area ratio.'],
    steps: ($) => [String.raw`$\text{rate} = 0.0662 \times ${$.r}^{0.12/0.18} = ${Number(ratioRate($).toPrecision(3))}$ mm/yr`],
    second: ($) => ({ v: galvanicClosed({ lr: Math.log10(Number($.r)) }).rate * (EQUAL_RATE / galvanicClosed({ lr: 0 }).rate) }),
    cases: [kase('100 times', { r: '100' }, { v: 1.426 })],
  }),

  problem({
    id: 'u5.6.paint',
    title: 'Which to paint',
    exam: 'u5',
    ch: '6.5',
    kind: 'conceptual',
    lab: 'couple',
    src: 'Flux, written for the Galvanic lab',
    topics: ['corrosion'],
    principles: ['corrosion'],
    vars: { pair: choice(['cu', 'steel bolted to copper'], ['ss', 'carbon steel bolted to stainless steel']) },
    text: (T) => `A joint of ${T.pair} will sit in seawater, and the carbon steel is the anode. If you can paint only one metal, which should it be?`,
    parts: [
      pick('a', 'paint', [
        ['cathode', 'the cathode', 'Painting it shrinks the cathode area, and so the current the anode must supply.'],
        ['anode', 'the anode', 'A scratch leaves a tiny anode beside the whole cathode: it corrodes far faster than bare steel.'],
      ], () => 'cathode'),
    ],
    level: 2,
    hints: ['The anode’s current density grows with A_c/A_a.', 'What does a scratch in paint on the anode leave?'],
    steps: () => ['Paint the cathode: it lowers A_c/A_a. Painting the anode raises it at every scratch.'],
    sim: { scenario: 'equal', setup() {}, read: (c, s) => ({ a: galvanicClosed({ lr: s.lr + 2 }).rate > c.rate ? 'cathode' : 'anode' }) },
    cases: [kase('steel and copper', { pair: 'cu' }, { a: 'cathode' })],
  }),

  // 6.1 Chains and their lengths
  problem({
    id: 'u5.7.averages', title: 'Two averages from one batch', ...base(...CHAINS),
    vars: { b: choice(...Object.entries(BATCH).map(([k, v]) => [k, v.text])) },
    text: (T) => `A small sample of a polymer holds ${T.b}. Find its number average mass and its weight average mass, in kg/mol.`,
    parts: [
      num('n', ($) => sums($).m / sums($).N, 'kg/mol', { label: 'number average', traps: [[($) => sums($).plain, 'Count the chains of each length. There are more short ones.'], [($) => sums($).mm / sums($).m, 'That is the weight average.']] }),
      num('w', ($) => sums($).mm / sums($).m, 'kg/mol', { label: 'weight average', traps: [[($) => sums($).m / sums($).N, 'That is the number average. Weigh each chain by its own mass.'], [($) => sqrt(sums($).mm / sums($).N), 'Divide the sum of nM² by the sum of nM, with no root.']] }),
    ],
    level: 2,
    hints: ['The number average is the whole mass over the number of chains.', 'For the weight average, pick a gram of the sample at random. How heavy is the chain it belongs to?'],
    steps: ($, sig) => { const q = sums($); return [`${sig(q.m)} over ${q.N} chains is ${sig(q.m / q.N)} kg/mol`, `ΣnM²/ΣnM = ${sig(q.mm)}/${sig(q.m)} = ${sig(q.mm / q.m)} kg/mol`]; },
    // From the shares by mass: 1/M_n = Σ w/M and M_w = Σ w M.
    second: ($) => { const { n, M } = BATCH[$.b]; const all = n.reduce((t, x, i) => t + x * M[i], 0); const w = n.map((x, i) => (x * M[i]) / all); return { n: 1 / w.reduce((t, x, i) => t + x / M[i], 0), w: w.reduce((t, x, i) => t + x * M[i], 0) }; },
    cases: [kase('6, 3 and 1', { b: 'a' }, { n: 47, w: 106 })],
  }),
  problem({
    id: 'u5.8.derive-mw', title: 'Derive the weight average', guided: false, ...base(...CHAINS),
    vars: { p: range(0.9, 0.99, 0.01, ''), m: choice(['104', '104 g/mol'], ['28', '28 g/mol'], ['100', '100 g/mol']) },
    text: (T) => String.raw`Each unit of a chain is followed by another one with probability $p$. So a share $(1-p)p^{i-1}$ of the chains has $i$ units. A unit has the mass $m$. Find the weight average mass $\sum n_iM_i^2/\sum n_iM_i$, as a formula in $m$ and $p$. Then find it for a unit of ${T.m} and p = ${T.p}. You may use $\sum i\,p^{i-1} = 1/(1-p)^2$ and $\sum i^2p^{i-1} = (1+p)/(1-p)^3$.`,
    parts: [
      sym('f', 'm*(1 + p)/(1 - p)', { m: '', p: '' }, ($) => (Number($.m) * (1 + $.p)) / (1 - $.p), { label: 'weight average, as a formula' }),
      num('w', ($) => (Number($.m) * (1 + $.p)) / (1 - $.p), 'g/mol', { label: 'its value', traps: [[($) => Number($.m) / (1 - $.p), 'That is the number average.'], [($) => (1 + $.p) / (1 - $.p), 'That counts units. Multiply by the mass of one.']] }),
    ],
    derive: ($) => ({ m: Number($.m), p: $.p }),
    level: 3,
    hints: ['Put M = i m in both sums.', 'The top is m²(1 − p) times the second sum. The bottom is m(1 − p) times the first.'],
    steps: ($, sig) => [String.raw`$\dfrac{m^2(1-p)(1+p)/(1-p)^3}{m(1-p)/(1-p)^2} = m\,\dfrac{1+p}{1-p}$`, `With the numbers, ${sig((Number($.m) * (1 + $.p)) / (1 - $.p))} g/mol, nearly twice the number average.`],
    second: ($) => { let [a, b] = [0, 0]; for (let i = 1; i < 6000; i++) { const n = (1 - $.p) * $.p ** (i - 1); a += n * i * i; b += n * i; } return { w: (Number($.m) * a) / b }; },
    cases: [kase('p = 0.99', { p: 0.99, m: '104' }, { w: 20696 })],
  }),
  problem({
    id: 'u5.9.stray', title: 'A pinch of other chains', kind: 'conceptual', ...base(...CHAINS),
    vars: { add: choice(['short', 'a hundred times shorter'], ['long', 'a hundred times longer']) },
    text: (T) => `All the chains in a kilogram of plastic have the same length. You mix in 10 g of chains that are ${T.add}. Which average changes most?`,
    parts: [pick('a', 'the one that changes most is', [
      ['short', 'the number average', 'Ten grams of short chains is a great many chains. It doubles the count, or nearly.'],
      ['long', 'the weight average', 'A few huge chains hold little of the count, and each gram of them counts for its great mass.'],
      ['same', 'neither, because 10 g is only 1%', 'One percent of the mass can be half of the chains, or be a hundred times as long as the rest.'],
    ], ($) => $.add)],
    level: 2,
    hints: ['Count the chains you added, next to those already there.', 'The weight average counts each gram by the length of its chain.'],
    steps: () => ['1% by mass at a hundredth of the length is as many chains as before, so the number average halves.', '1% by mass at a hundred times the length adds 1 to the weight average for each 1 that was there, so it doubles.'],
    second: ($) => { const x = $.add === 'short' ? 0.01 : 100; const w = 0.01 / 1.01; const [n, m] = [1 / (1 - w + w / x), 1 - w + w * x]; return { a: abs(log(n)) > abs(log(m)) ? 'short' : 'long' }; },
    cases: [kase('short ones', { add: 'short' }, { a: 'short' })],
  }),
  problem({
    id: 'u5.10.coil', title: 'A long chain in a small ball', ...base(...CHAINS),
    vars: { M: range(50, 600, 50, 'kg/mol') },
    text: (T) => `A chain of polyethylene has a mass of ${T.M} kg/mol. Each unit has a mass of 28 g/mol and adds 0.25 nm to the chain. Left alone, the chain wanders like a walk of 1.4 nm steps, each in a random direction. How long is the chain when pulled straight, in µm? How far apart are its ends when it is left alone, in nm?`,
    parts: [
      num('L', ($) => (($.M * 1000) / 28) * 0.25e-3, 'µm', { label: 'pulled straight', traps: [[($) => ($.M * 1000 * 0.25e-3), 'Divide by the mass of a unit first, to count the units.'], [($) => (($.M * 1000) / 28) * 1.4e-3, 'Each unit adds 0.25 nm. The 1.4 nm is a step of the walk, which holds several units.']] }),
      num('R', ($) => sqrt((($.M * 1000) / 28) * 0.25 * 1.4), 'nm', { label: 'end to end, left alone', traps: [[($) => sqrt(($.M * 1000) / 28) * 0.25, 'The walk’s steps are 1.4 nm, not one unit long.'], [($) => sqrt((($.M * 1000) / 28) * 0.25 / 1.4), 'That is the root of the number of steps. Multiply by the length of a step.']] }),
    ],
    level: 2,
    hints: ['Count the units, then multiply by 0.25 nm.', 'A walk of n steps of length b ends about b√n from its start.', 'The number of steps is the straight length over 1.4 nm.'],
    steps: ($, sig) => { const L = (($.M * 1000) / 28) * 0.25; return [`${sig(($.M * 1000) / 28)} units make ${sig(L / 1000)} µm`, `${sig(L / 1.4)} steps of 1.4 nm: 1.4 × √${sig(L / 1.4)} = ${sig(sqrt(L * 1.4))} nm`]; },
    // Adds the square of each step, since the cross terms average to nothing.
    second: ($) => { const units = $.M / 0.028; let R2 = 0; const n = (units * 0.25) / 1.4; for (let i = 0; i < Math.floor(n); i++) R2 += 1.96; R2 += 1.96 * (n - Math.floor(n)); return { L: units * 2.5e-4, R: sqrt(R2) }; },
    cases: [kase('300 kg/mol', { M: 300 }, { L: 2.68, R: 61.2 })],
  }),
  problem({
    id: 'u5.11.reacted', title: 'How complete must a reaction be?', ...base(...CHAINS),
    vars: { m: choice(['113', 'nylon 6, with 113 g/mol for each unit'], ['96', 'a polyester, with 96 g/mol for each unit'], ['104', 'a polymer with 104 g/mol for each unit']), M: range(10, 40, 5, 'kg/mol') },
    text: (T) => `Fibres need ${T.m}, with a number average mass of ${T.M} kg/mol. The chains grow as ends meet and join, and a share p of all the ends has joined. What p is needed, in %?`,
    parts: [num('p', ($) => 100 * (1 - Number($.m) / ($.M * 1000)), '%', { tol: 0.0005, label: 'p', traps: [[($) => (100 * Number($.m)) / ($.M * 1000), 'That is the share that has not joined yet.'], [($) => 100 * (1 - 1 / $.M), 'One minus p is the unit’s mass over the chain’s. Use the unit’s mass here.']] })],
    level: 2,
    hints: ['The mean number of units is 1/(1 − p).', 'Solve M̄_n = m₀/(1 − p) for p.'],
    steps: ($) => [`1 − p = ${$.m}/${$.M * 1000} = ${three(Number($.m) / ($.M * 1000))}`, `p = ${(100 * (1 - Number($.m) / ($.M * 1000))).toFixed(2)}%. At 98% the chains have only 50 units.`],
    second: ($) => ({ p: 100 * root((p) => Number($.m) / (1 - p) - $.M * 1000, 0, 0.99999) }),
    cases: [kase('nylon at 20 kg/mol', { m: '113', M: 20 }, { p: 99.435 })],
  }),

  // 6.2 Softening
  problem({
    id: 'u5.12.tg', title: 'Where a short-chain plastic softens', ...base(...SOFT, 'chains'),
    vars: { n: choice(['20', '20'], ['50', '50'], ['100', '100'], ['200', '200'], ['400', '400']) },
    text: (T) => String.raw`Polystyrene with endless chains softens at 100 °C. For shorter chains $T_g = T_{g,\infty} - K/\bar M_n$ with K = 1.0 × 10⁵ °C·g/mol. A unit has 104 g/mol. A batch has ${T.n} units a chain, on average. Where does it soften?`,
    parts: [num('T', ($) => 100 - 1e5 / (104 * Number($.n)), '°C', { label: 'T_g', traps: [[($) => 100 - 1e5 / (104 * Number($.n)) / 2, 'Use the number average. It is 104 g/mol times the units, not twice that.'], [($) => 100 + 1e5 / (104 * Number($.n)), 'Ends loosen the plastic, so shorter chains soften sooner.']] })],
    level: 1,
    hints: ['Find the average mass of a chain.', 'Take K over that mass away from 100 °C.'],
    steps: ($, sig) => [`M̄_n = 104 × ${$.n} = ${104 * Number($.n)} g/mol`, `T_g = 100 − ${sig(1e5 / (104 * Number($.n)))} = ${sig(100 - 1e5 / (104 * Number($.n)))} °C`],
    sim: { scenario: 'long', setup(s, $) { s.lx = log10(Number($.n)); }, read: (c) => ({ T: c.Tg }) },
    cases: [kase('100 units', { n: '100' }, { T: 90.4 })],
  }),
  problem({
    id: 'u5.13.two-samples', title: 'Two samples of one plastic', ...base(...SOFT),
    vars: { p: choice(...Object.entries(PAIRS).map(([k, v]) => [k, `${v.M1} kg/mol softens at ${v.T1} °C, and one of ${v.M2} kg/mol at ${v.T2} °C`])) },
    text: (T) => String.raw`A sample of a plastic with a number average mass of ${T.p}. Both follow $T_g = T_{g,\infty} - K/\bar M_n$. Find K, in °C·kg/mol. Then find where the plastic softens when its chains are as long as you like.`,
    parts: [
      num('K', foxK, '°C·kg/mol', { label: 'K', traps: [[($) => { const q = PAIRS[$.p]; return (q.T2 - q.T1) / (q.M2 - q.M1); }, 'T_g is a straight line in 1/M, not in M.'], [($) => { const q = PAIRS[$.p]; return (q.T2 - q.T1) * q.M1; }, 'The longer sample is not endless. It has a 1/M of its own.']] }),
      num('T', ($) => PAIRS[$.p].T1 + foxK($) / PAIRS[$.p].M1, '°C', { label: 'with endless chains', traps: [[($) => PAIRS[$.p].T2, 'That is the longer sample. Endless chains soften later still.'], [($) => PAIRS[$.p].T1 - foxK($) / PAIRS[$.p].M1, 'Add the drop back on.']] }),
    ],
    level: 3,
    hints: ['Write the formula for each sample and subtract. The unknown T_g,∞ drops out.', 'Put K back into either one.'],
    steps: ($, sig) => { const q = PAIRS[$.p]; return [`K = (${q.T2} − ${q.T1})/(1/${q.M1} − 1/${q.M2}) = ${sig(foxK($))} °C·kg/mol`, `T_g,∞ = ${q.T1} + ${sig(foxK($))}/${q.M1} = ${sig(q.T1 + foxK($) / q.M1)} °C`]; },
    second: ($) => { const q = PAIRS[$.p]; const T = root((x) => (x - q.T1) * q.M1 - (x - q.T2) * q.M2, q.T2, 400); return { T, K: (T - q.T2) * q.M2 }; },
    cases: [kase('5 and 20 kg/mol', { p: 'a' }, { K: 100, T: 100 })],
  }),
  problem({
    id: 'u5.14.heat-it', title: 'Three plastics in an oven', kind: 'conceptual', ...base('6.2', ['glass-transition'], ['polymers']),
    vars: { what: choice(['cup', 'A clear polystyrene cup, with separate chains, is put in an oven at 150 °C.'], ['band', 'A rubber band at 20 °C is far above its transition. Sulfur links join its chains into one net. It is warmed to 60 °C.'], ['glue', 'Cured epoxy glue is one tight net of links. It is heated to 40 °C above its transition.']) },
    text: (T) => `${T.what} What happens?`,
    parts: [pick('a', 'the plastic', [
      ['cup', 'softens, then flows, and can be shaped again', 'Nothing but tangles joins the chains, so they can slide past each other.'],
      ['band', 'stays a rubber and springs back', 'It was past its transition already, and the links keep the chains from sliding away.'],
      ['glue', 'gets softer but keeps its shape, however long you wait', 'Its parts can move, but the tight net cannot flow. More heat chars it.'],
      ['melt', 'turns to liquid at one sharp temperature', 'That needs a crystal. These chains are in no order.'],
    ], ($) => $.what)],
    level: 1,
    hints: ['Is it above or below its transition when you start?', 'Are the chains joined to each other?'],
    steps: () => ['The transition says when the parts of a chain can move. Links between chains say whether whole chains can slide away.'],
    second: ($) => { const { linked, start } = { cup: { linked: false, start: 'glass' }, band: { linked: true, start: 'rubber' }, glue: { linked: true, start: 'glass' } }[$.what]; return { a: !linked ? 'cup' : start === 'rubber' ? 'band' : 'glue' }; },
    cases: [kase('the cup', { what: 'cup' }, { a: 'cup' })],
  }),
  problem({
    id: 'u5.15.soften', title: 'From a pipe to a hose', ...base(...SOFT),
    vars: { w: range(10, 40, 5, '%'), Tp: choice(['-80', '−80 °C'], ['-100', '−100 °C'], ['-60', '−60 °C']) },
    text: (T) => String.raw`Hard PVC pipe softens at 85 °C. A garden hose is the same PVC with an oily liquid mixed in, whose own transition is at ${T.Tp}. A mixture with shares $w_1$ and $w_2$ by mass follows $1/T_g = w_1/T_{g1} + w_2/T_{g2}$, in kelvin. Where does PVC with ${T.w}% of the liquid soften, in °C?`,
    parts: [num('T', ($) => 1 / ((1 - $.w / 100) / (85 + K0) + $.w / 100 / (Number($.Tp) + K0)) - K0, '°C', { abs: 0.5, label: 'T_g', traps: [[($) => (1 - $.w / 100) * 85 + ($.w / 100) * Number($.Tp), 'It is the reciprocals that average, in kelvin.'], [($) => 1 / ((1 - $.w / 100) / 85 + $.w / 100 / Number($.Tp)), 'Put both temperatures in kelvin first.']] })],
    level: 2,
    hints: ['Turn both temperatures into kelvin.', 'Average 1/T by mass, then turn it over.'],
    steps: ($, sig) => { const g = (1 - $.w / 100) / (85 + K0) + $.w / 100 / (Number($.Tp) + K0); return [`1/T_g = ${three(1 - $.w / 100)}/358.15 + ${three($.w / 100)}/${(Number($.Tp) + K0).toFixed(2)} = ${sig(g)} per K`, `T_g = ${sig(1 / g)} K, or ${sig(1 / g - K0)} °C`]; },
    second: ($) => { const [a, b, w] = [85 + K0, Number($.Tp) + K0, $.w / 100]; return { T: (a * b) / ((1 - w) * b + w * a) - K0 }; },
    cases: [kase('30% at −80 °C', { w: 30, Tp: '-80' }, { T: 11.9 })],
  }),

  // 6.3 Glass
  problem({
    id: 'u5.16.derive-sag', title: 'Derive how long a pane takes', guided: false, ...base(...GLASS),
    vars: { e: choice(['12', '10¹²'], ['13', '10¹³'], ['14', '10¹⁴']), H: range(0.5, 2, 0.25, 'm'), mm: choice(['0.1', '0.1 mm'], ['0.5', '0.5 mm'], ['1', '1 mm']) },
    text: (T) => String.raw`A pane of height $h$ stands on its edge. At a depth $z$ below its top the glass carries $\rho gz$, and glass squeezed by a stress $\sigma$ shortens at a rate $\sigma/3\eta$. How long does the top take to sink by $\Delta$? Give a formula. Write n for $\eta$, d for $\Delta$ and r for $\rho$. Then find the time for a viscosity of ${T.e} Pa·s, a height of ${T.H} m and a drop of ${T.mm}, with ρ = 2500 kg/m³ and g = 9.81 m/s².`,
    parts: [
      sym('f', '6*n*d/(r*g*h^2)', { n: '', d: '', r: '', g: '', h: '' }, ($) => (6 * 10 ** Number($.e) * Number($.mm) * 1e-3) / (2500 * 9.81 * $.H ** 2), { label: 't, as a formula' }),
      num('t', ($) => (6 * 10 ** Number($.e) * Number($.mm) * 1e-3) / (2500 * 9.81 * $.H ** 2) / 3600, 'h', { label: 'the time', traps: [[($) => (3 * 10 ** Number($.e) * Number($.mm) * 1e-3) / (2500 * 9.81 * $.H ** 2) / 3600, 'Only the foot carries the whole weight. Add up from the top.'], [($) => (2 * 10 ** Number($.e) * Number($.mm) * 1e-3) / (2500 * 9.81 * $.H ** 2) / 3600, 'The rate is σ/3η.']] }),
    ],
    derive: ($) => ({ n: 10 ** Number($.e), d: Number($.mm) * 1e-3, r: 2500, g: 9.81, h: $.H }),
    level: 3,
    hints: ['A slice dz at depth z shortens at ρgz dz/3η.', 'Add up the slices from 0 to h. The integral of z is h²/2.', 'Divide the drop by that speed.'],
    steps: ($, sig) => [String.raw`speed $= \int_0^h \dfrac{\rho gz}{3\eta}\,dz = \dfrac{\rho gh^2}{6\eta}$, so $t = \dfrac{6\eta\Delta}{\rho gh^2}$`, `With the numbers, ${sig((6 * 10 ** Number($.e) * Number($.mm) * 1e-3) / (2500 * 9.81 * $.H ** 2) / 3600)} h.`],
    second: ($) => { let v = 0; const n = 2000; for (let i = 0; i < n; i++) v += (2500 * 9.81 * ((i + 0.5) / n) * $.H * ($.H / n)) / (3 * 10 ** Number($.e)); return { t: (Number($.mm) * 1e-3) / v / 3600 }; },
    cases: [kase('10¹² Pa·s, 1 m, 0.1 mm', { e: '12', H: 1, mm: '0.1' }, { t: 6.8 })],
  }),
  problem({
    id: 'u5.17.two-heats', title: 'A glass from two measurements', ...base(...GLASS),
    vars: { g: choice(...Object.entries(GLASSES).map(([k, v]) => [k, `10¹² Pa·s at ${v.T1} °C and 10⁶·⁶ Pa·s at ${v.T2} °C`])) },
    text: (T) => String.raw`A glass has a viscosity of ${T.g}. It follows $\eta = \eta_0e^{Q/RT}$ between them. Find Q, in kJ/mol. At what temperature is the viscosity 10⁸ Pa·s, right for slumping a sheet into a mould?`,
    parts: [
      num('Q', ($) => (qr($) * 8.314) / 1000, 'kJ/mol', { label: 'Q', traps: [[($) => (qr($) * 8.314) / 1000 / log(10), 'The factor is a power of ten. Multiply by ln 10.'], [($) => qr($) / 1000, 'That is Q/R. Multiply by 8.314 J/mol·K.']] }),
      num('T', ($) => 1 / (1 / (GLASSES[$.g].T1 + K0) - (4 * log(10)) / qr($)) - K0, '°C', { tol: 0.005, label: 'slumps at', traps: [[($) => GLASSES[$.g].T1 + (4 / 5.4) * (GLASSES[$.g].T2 - GLASSES[$.g].T1), 'log η is a straight line in 1/T, not in T.'], [($) => 1 / (1 / (GLASSES[$.g].T1 + K0) - (4 * log(10)) / qr($)), 'That is in kelvin.']] }),
    ],
    level: 3,
    hints: ['ln η is a straight line in 1/T, with slope Q/R.', 'The two viscosities are 5.4 powers of ten apart.', 'From 10¹² to 10⁸ is 4 powers of ten: 4/5.4 of the way along 1/T.'],
    steps: ($, sig) => { const q = GLASSES[$.g]; return [`Q/R = 5.4 × 2.303/(1/${(q.T1 + K0).toFixed(0)} − 1/${(q.T2 + K0).toFixed(0)}) = ${sig(qr($))} K`, `Q = ${sig((qr($) * 8.314) / 1000)} kJ/mol`, `1/T is 4/5.4 of the way from the first to the second, which gives ${sig(1 / (1 / (q.T1 + K0) - (4 * log(10)) / qr($)) - K0)} °C`]; },
    second: ($) => { const q = GLASSES[$.g]; const [a, b] = [1 / (q.T1 + K0), 1 / (q.T2 + K0)]; const B = root((x) => x * (a - b) - log(10 ** 5.4), 1, 1e6); return { Q: B * 8.314e-3, T: 1 / (a + (4 / 5.4) * (b - a)) - K0 }; },
    cases: [kase('soda-lime', { g: 'a' }, { Q: 470, T: 673 })],
  }),
  problem({
    id: 'u5.18.temper', title: 'A car’s side window', kind: 'conceptual', ...base(...GLASS),
    vars: { q: choice(['strong', 'A side window was cooled fast by jets of air when it was made. Why does it hold several times the load of plain glass?'], ['cut', 'You try to cut a finished side window to size with a glass cutter. It bursts into crumbs. Why?']) },
    text: (T) => T.q,
    parts: [pick('a', 'because', [
      ['strong', 'its surface is squeezed, so a scratch there is held shut', 'The skin froze first. The middle then shrank and pulled the skin tight. A pull must undo the squeeze before it can open a crack.'],
      ['cut', 'the cut reached the middle, which is stretched all the time', 'The middle pays for the squeezed skin. A crack that gets there runs through the whole pane.'],
      ['crystal', 'fast cooling lines its atoms up into a crystal', 'Fast cooling does the reverse. It leaves no time for order.'],
      ['clean', 'the jets of air take its scratches away', 'The scratches are still there. They are held shut.'],
    ], ($) => $.q)],
    level: 2,
    hints: ['Which part of the pane goes hard first?', 'The stresses inside a pane with no load on it must add up to nothing.'],
    steps: () => ['The skin sets first, and the middle shrinks later. That leaves the skin squeezed and the middle stretched.'],
    // A skin of 20% on each side at −100 MPa needs the middle to carry the balance, and it is a pull.
    second: ($) => { const middle = (100 * 0.4) / 0.6; return { a: middle > 0 ? $.q : 'clean' }; },
    cases: [kase('strong', { q: 'strong' }, { a: 'strong' })],
  }),
  problem({
    id: 'u5.19.dish', title: 'A hot dish in the sink', ...base('6.3', ['glass'], ['glass']),
    vars: { g: choice(...Object.entries(DISH).map(([k, v]) => [k, v.text])), s: range(30, 60, 5, 'MPa') },
    text: (T) => String.raw`You put a hot dish under cold water. Its skin cools at once by $\Delta T$ and wants to shrink, and the rest holds it. That pulls the skin with a stress $E\alpha\Delta T/(1-\nu)$. The dish is ${T.g}. What stress does each degree bring, in MPa? The dish cracks at ${T.s} MPa. How large a drop can it take?`,
    parts: [
      num('k', perDegree, 'MPa/°C', { label: 'stress for each degree', traps: [[($) => (DISH[$.g].E * DISH[$.g].a) / 1000, 'The skin is held in two directions. Divide by 1 − ν.'], [($) => (perDegree($) * (1 - DISH[$.g].nu)) / (1 + DISH[$.g].nu), 'It is 1 − ν under the line.']] }),
      num('T', ($) => $.s / perDegree($), '°C', { label: 'the largest drop', traps: [[($) => ($.s * 1000) / (DISH[$.g].E * DISH[$.g].a), 'Divide by the stress for each degree that you found, with its 1 − ν.'], [($) => $.s * perDegree($), 'Divide the stress it can take by the stress each degree brings.']] }),
    ],
    level: 2,
    hints: ['Put E in MPa. Then the stress comes out in MPa.', 'The drop is the stress it can take over the stress for each degree.'],
    steps: ($, sig) => [`${DISH[$.g].E * 1000} × ${DISH[$.g].a} × 10⁻⁶/${three(1 - DISH[$.g].nu)} = ${sig(perDegree($))} MPa/°C`, `${$.s}/${sig(perDegree($))} = ${sig($.s / perDegree($))} °C`],
    // Hooke's law with an equal pull both ways and no strain along the skin.
    second: ($) => { const g = DISH[$.g]; const pull = root((s) => (s - g.nu * s) / (g.E * 1000) - g.a * 1e-6, 0, 100); return { k: pull, T: $.s / pull }; },
    cases: [kase('window glass at 50 MPa', { g: 'soda', s: 50 }, { k: 0.808, T: 61.9 })],
  }),

  // 6.4 Composites
  problem({
    id: 'u5.20.bounds', title: 'Along and across', ...base(...FIBRE, 'composite'),
    vars: { m: choice(['glass', MIX.glass.text], ['carbon', MIX.carbon.text]), f: range(30, 65, 5, '%') },
    text: (T) => `A block has straight ${T.m}. The fibres fill ${T.f}% of it. How stiff is it when you pull along the fibres? How stiff when you pull across them?`,
    parts: [
      num('a', along, 'GPa', { label: 'along', traps: [[($) => ($.f / 100) * MIX[$.m].Em + (1 - $.f / 100) * MIX[$.m].Ef, 'The shares are swapped.'], [($) => sqrt(MIX[$.m].Ef * MIX[$.m].Em), 'Weigh each stiffness by its share of the volume.']] }),
      num('c', ($) => 1 / ($.f / 100 / MIX[$.m].Ef + (1 - $.f / 100) / MIX[$.m].Em), 'GPa', { label: 'across', traps: [[along, 'Across the fibres the two sit one after another. Their stretches add, not their stiffnesses.'], [($) => $.f / 100 / MIX[$.m].Ef + (1 - $.f / 100) / MIX[$.m].Em, 'That is one over the stiffness. Turn it over.']] }),
    ],
    level: 1,
    hints: ['Along: both stretch by the same amount, so the stiffnesses add by volume.', 'Across: both carry the same stress, so 1/E adds by volume.'],
    steps: ($, sig) => { const { Ef, Em } = MIX[$.m]; const f = $.f / 100; return [`Along: ${f} × ${Ef} + ${three(1 - f)} × ${Em} = ${sig(along($))} GPa`, `Across: 1/(${f}/${Ef} + ${three(1 - f)}/${Em}) = ${sig(1 / (f / Ef + (1 - f) / Em))} GPa`]; },
    sim: { scenario: 'along', setup(s, $) { Object.assign(s, { kind: $.m, f: $.f }); }, read: (c) => ({ a: c.E1, c: c.E2 }) },
    cases: [kase('glass, half', { m: 'glass', f: 50 }, { a: 37.75, c: 6.68 })],
  }),
  problem({
    id: 'u5.21.share', title: 'Who carries the load?', ...base(...FIBRE),
    vars: { m: choice(...Object.entries(MIX).map(([k, v]) => [k, v.text])), f: range(10, 60, 10, '%'), s: range(20, 100, 20, 'MPa') },
    text: (T) => `A bar has ${T.m}, all along its length. They fill ${T.f}% of it. The bar is pulled along them at ${T.s} MPa. What is the stress in the fibres? What percentage of the load do they carry?`,
    parts: [
      num('s', ($) => ($.s * MIX[$.m].Ef) / along($), 'MPa', { label: 'stress in the fibres', traps: [[($) => $.s / ($.f / 100), 'The matrix carries some too.'], [($) => ($.s * MIX[$.m].Em) / along($), 'That is the stress in the matrix.']] }),
      num('p', ($) => ($.f * MIX[$.m].Ef) / along($), '%', { label: 'of the load', traps: [[($) => $.f, 'That is their share of the volume. They are stiffer, so they carry more than that.'], [($) => 100 - ($.f * MIX[$.m].Ef) / along($), 'That is what the matrix carries.']] }),
    ],
    level: 2,
    hints: ['Find the stiffness of the bar, and from it the stretch.', 'The fibres have the same stretch. Their stress is E_f times it.', 'Load is stress times area.'],
    steps: ($, sig) => [`E = ${sig(along($))} GPa, so the bar stretches by ${sig($.s / along($) / 10)}%`, `In the fibres: ${sig(($.s * MIX[$.m].Ef) / along($))} MPa`, `Their share: ${three($.f / 100)} × ${sig(($.s * MIX[$.m].Ef) / along($))}/${$.s} = ${sig(($.f * MIX[$.m].Ef) / along($))}%`],
    // Balance the forces for a guess at the fibres' stress.
    second: ($) => { const { Ef, Em } = MIX[$.m]; const f = $.f / 100; const x = root((q) => f * q + ((1 - f) * q * Em) / Ef - $.s, 0, 1e5); return { s: x, p: (100 * f * x) / $.s }; },
    cases: [kase('glass, 50%, 60 MPa', { m: 'glass', f: 50, s: 60 }, { s: 114.4, p: 95.4 })],
  }),
  problem({
    id: 'u5.22.lay', title: 'Which way should the fibres run?', kind: 'conceptual', ...base(...FIBRE),
    vars: { job: choice(['rod', 'a bicycle spoke, which is only pulled'], ['shaft', 'a drive shaft, a tube that is only twisted'], ['hull', 'a flat deck that may be pulled in any direction']) },
    text: (T) => `You make ${T.job}, out of carbon fibre and epoxy. How do you lay the fibres?`,
    parts: [pick('a', 'I lay them', [
      ['rod', 'all along its length', 'Every fibre lies along the pull and takes its full share.'],
      ['shaft', 'at 45° to its length, half each way', 'A twist pulls the wall along one diagonal and squeezes it along the other.'],
      ['hull', 'in layers that point several ways', 'Each direction then has some fibres along it. The deck is less stiff than the best and far stiffer than the worst.'],
      ['ring', 'round it, at 90° to its length', 'Pull or twist, that leaves the epoxy to do the work.'],
    ], ($) => $.job)],
    level: 2,
    hints: ['In which direction is the material pulled?', 'Draw a square on the wall of the part and load it. Which diagonal gets longer?'],
    steps: () => ['Fibres help only along their length, so lay them along the pull. A twist pulls at 45°.'],
    second: ($) => {
      if ($.job === 'hull') return { a: 'hull' };
      const p = ply({ kind: 'carbon', f: 0.6 });
      const slack = (deg) => { const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]; return 4 * c * c * s * s * ((1 + 2 * p.nu) / p.E1 + 1 / p.E2) + (c * c - s * s) ** 2 / p.G; };
      const best = [0, 45, 90].sort((x, y) => ($.job === 'rod' ? compositeClosed({ kind: 'carbon', f: 0.6, deg: y }).E - compositeClosed({ kind: 'carbon', f: 0.6, deg: x }).E : slack(x) - slack(y)))[0];
      return { a: { 0: 'rod', 45: 'shaft', 90: 'ring' }[best] };
    },
    cases: [kase('the shaft', { job: 'shaft' }, { a: 'shaft' })],
  }),
  problem({
    id: 'u5.23.derive-across', title: 'Derive the stiffness across', guided: false, ...base(...FIBRE),
    vars: { m: choice(...Object.entries(MIX).map(([k, v]) => [k, v.text])), pc: range(20, 60, 10, '%') },
    text: (T) => String.raw`Layers of fibre and matrix are stacked, and the stack is pulled across the layers. Each layer carries the whole pull. A share $f$ of the height is fibre, with stiffness $F$, and the rest is matrix, with stiffness $M$. Find the stiffness of the stack, as a formula in $f$, $F$ and $M$. Then find it for ${T.m}, with ${T.pc}% of fibre.`,
    parts: [
      sym('e', '1/(f/F + (1 - f)/M)', { f: '', F: '', M: '' }, ($) => 1 / ($.pc / 100 / MIX[$.m].Ef + (1 - $.pc / 100) / MIX[$.m].Em), { label: 'E, as a formula' }),
      num('v', ($) => 1 / ($.pc / 100 / MIX[$.m].Ef + (1 - $.pc / 100) / MIX[$.m].Em), 'GPa', { label: 'its value', traps: [[($) => along({ m: $.m, f: $.pc }), 'That is a pull along the layers, where they stretch together.'], [($) => 1 / ((1 - $.pc / 100) / MIX[$.m].Ef + $.pc / 100 / MIX[$.m].Em), 'The shares are swapped.']] }),
    ],
    derive: ($) => ({ f: $.pc / 100, F: MIX[$.m].Ef, M: MIX[$.m].Em }),
    level: 3,
    hints: ['Call the stress σ. How much does the fibre part stretch, for each metre of the stack?', 'Add the two stretches: σf/F + σ(1 − f)/M.', 'The stiffness is σ over the whole stretch.'],
    steps: ($, sig) => [String.raw`stretch $= \sigma\left(\dfrac fF + \dfrac{1-f}{M}\right)$, so $E = \dfrac{1}{f/F + (1-f)/M}$`, `With the numbers, ${sig(1 / ($.pc / 100 / MIX[$.m].Ef + (1 - $.pc / 100) / MIX[$.m].Em))} GPa.`],
    second: ($) => { const { Ef, Em } = MIX[$.m]; let e = 0; for (let i = 0; i < 100; i++) e += 0.01 / (i < $.pc ? Ef : Em); return { v: 1 / e }; },
    cases: [kase('glass, 50%', { m: 'glass', pc: 50 }, { v: 6.68 })],
  }),
  problem({
    id: 'u5.24.enough', title: 'Enough fibre to match aluminum', ...base(...FIBRE),
    vars: { E: range(50, 90, 5, 'GPa') },
    text: (T) => `A bar must have a stiffness of ${T.E} GPa along its length. You use carbon fibres (230 GPa, 1.80 g/cm³) in epoxy (3.5 GPa, 1.20 g/cm³), all along the bar. What percentage of the volume must be fibre? What is the bar’s density?`,
    parts: [
      num('f', ($) => (100 * ($.E - 3.5)) / 226.5, '%', { label: 'fibre', traps: [[($) => (100 * $.E) / 230, 'The epoxy helps a little. Its share is 1 − f.'], [($) => 100 - (100 * ($.E - 3.5)) / 226.5, 'That is the share of epoxy.']] }),
      num('r', ($) => 1.2 + (0.6 * ($.E - 3.5)) / 226.5, 'g/cm³', { tol: 0.01, label: 'density', traps: [[($) => 1.8 - (0.6 * ($.E - 3.5)) / 226.5, 'The shares are swapped.'], [() => 1.5, 'Weigh each density by its share.']] }),
    ],
    level: 2,
    hints: ['Set fE_f + (1 − f)E_m equal to the stiffness you need, and solve for f.', 'Density adds by volume, like the stiffness along.'],
    steps: ($, sig) => [`f = (${$.E} − 3.5)/(230 − 3.5) = ${sig(($.E - 3.5) / 226.5)}`, `ρ = ${sig(($.E - 3.5) / 226.5)} × 1.80 + ${sig(1 - ($.E - 3.5) / 226.5)} × 1.20 = ${sig(1.2 + (0.6 * ($.E - 3.5)) / 226.5)} g/cm³`],
    second: ($) => { const f = root((x) => ply({ kind: 'carbon', f: x }).E1 - $.E, 0, 1); return { f: 100 * f, r: ply({ kind: 'carbon', f }).rho }; },
    cases: [kase('70 GPa', { E: 70 }, { f: 29.4, r: 1.376 })],
  }),
  problem({
    id: 'u5.25.short', title: 'How short may a fibre be?', ...base(...FIBRE),
    vars: { s: range(2, 4, 0.5, 'GPa'), d: choice(['7', '7 µm'], ['10', '10 µm'], ['14', '14 µm']), t: range(20, 50, 10, 'MPa'), n: choice(['2', 'twice'], ['4', 'four times'], ['10', 'ten times']) },
    text: (T) => `Moulded plastic holds short glass fibres ${T.d} across. They break at ${T.s} GPa, and the plastic grips their sides with a shear stress of up to ${T.t} MPa. How long must a fibre be before a pull can break it rather than drag it out? The fibres are ${T.n} that long. What percentage of its strength does each one lend, on average over its length?`,
    parts: [
      num('l', ($) => critical({ ...$, d: Number($.d) }), 'mm', { label: 'shortest useful length', traps: [[($) => critical({ ...$, d: Number($.d) }) / 2, 'The grip must build up from both ends.'], [($) => critical({ ...$, d: Number($.d) }) * 2, 'Set the pull on the section, σπd²/4, against the grip on the sides, τπd times half the length.']] }),
      num('p', ($) => 100 * (1 - 1 / (2 * Number($.n))), '%', { label: 'of its strength, on average', traps: [[($) => 100 * (1 - 1 / Number($.n)), 'The two end parts are not idle. Their stress climbs from nothing, so they carry half on average.'], [($) => 100 / Number($.n), 'That is the share of the length in which the stress is still building up.']] }),
    ],
    level: 3,
    hints: ['Balance the pull in the middle of the fibre against the grip on one half of it.', 'σπd²/4 = τπd(l/2).', 'The stress climbs in a straight line from each end and is flat between. Average that.'],
    steps: ($, sig) => [`l = σd/2τ = ${$.s * 1000} × ${$.d}/(2 × ${$.t}) µm = ${sig(critical({ ...$, d: Number($.d) }))} mm`, `The two ends take up 1/${$.n} of the length and carry half on average: 1 − 1/(2 × ${$.n}) = ${sig(100 * (1 - 1 / (2 * Number($.n))))}%`],
    // Follow the stress in from the ends, slice by slice.
    second: ($) => { const d = Number($.d) * 1e-3; const [s, t] = [$.s * 1000, $.t]; const at = (x) => (4 * t * x) / d; const half = root((x) => at(x) - s, 0, 10); const L = 2 * half * Number($.n); let sum = 0; const n = 4000; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n) * L; sum += Math.min(s, at(Math.min(x, L - x))) / n; } return { l: 2 * half, p: (100 * sum) / s }; },
    cases: [kase('3 GPa, 10 µm, 30 MPa', { s: 3, d: '10', t: 30, n: '2' }, { l: 0.5, p: 75 })],
  }),

  // 6.5 Corrosion
  problem({
    id: 'u5.26.faraday', title: 'From a current to a depth', ...base(...RUST),
    vars: { m: choice(['iron', 'steel (iron, 55.85 g/mol, 2 electrons an atom, 7.87 g/cm³)'], ['zinc', 'zinc (65.38 g/mol, 2 electrons an atom, 7.14 g/cm³)'], ['aluminium', 'aluminum (26.98 g/mol, 3 electrons an atom, 2.70 g/cm³)']), i: choice(['0.05', '0.05 A/m²'], ['0.2', '0.20 A/m²'], ['0.5', '0.50 A/m²']), t: range(2, 10, 2, 'mm') },
    text: (T) => `A plate of ${T.m} dissolves evenly in water, and a current of ${T.i} leaves it. Take F = 96 485 C/mol and a year as 3.156 × 10⁷ s. How much does it lose each year? How many years does a wall of ${T.t} mm last?`,
    parts: [
      num('v', ($) => mmPerYear($.m, Number($.i)), 'mm/yr', { label: 'lost each year', traps: [[($) => mmPerYear($.m, Number($.i)) * METAL[$.m].n, 'Each atom gives up more than one electron. Divide by that number.'], [($) => mmPerYear($.m, Number($.i)) * METAL[$.m].rho, 'Divide the mass lost by the density.']] }),
      num('y', ($) => $.t / mmPerYear($.m, Number($.i)), 'yr', { label: 'the wall lasts', traps: [[($) => $.t / mmPerYear($.m, Number($.i)) / METAL[$.m].n, 'Your rate leaves out how many electrons each atom gives up.'], [($) => $.t * mmPerYear($.m, Number($.i)), 'Divide the thickness by the rate.']] }),
    ],
    level: 2,
    hints: ['Find the charge that leaves each square metre in a year.', 'Moles of metal are the charge over nF.', 'Mass over density is a volume, and for one square metre that is a depth.'],
    steps: ($, sig) => { const { M, n, rho } = METAL[$.m]; const q = Number($.i) * 3.156e7; return [`${sig(q)} C from each m² in a year`, `${sig((q * M) / (n * F))} g, which is ${sig((q * M) / (n * F * rho * 1000))} mm deep`, `${$.t} mm lasts ${sig($.t / mmPerYear($.m, Number($.i)))} years`]; },
    // Counting atoms, one or more electrons at a time.
    second: ($) => { const { M, n, rho } = METAL[$.m]; const atoms = (Number($.i) * 3.156e7) / (n * 1.602177e-19); const v = (atoms * (M / 6.02214e23)) / rho / 1000; return { v, y: $.t / v }; },
    cases: [kase('steel at 0.5 A/m²', { m: 'iron', i: '0.5', t: 6 }, { v: 0.58, y: 10.3 })],
  }),
  problem({
    id: 'u5.27.blocks', title: 'Blocks that rust in its place', ...base(...RUST),
    vars: { I: range(1, 6, 0.5, 'A'), y: range(2, 5, 1, 'yr') },
    text: (T) => `Blocks of a more active metal are bolted to a ship’s hull. They dissolve and keep the steel supplied with ${T.I} A of current. The blocks must last ${T.y} yr. How many kilograms of zinc does that use up (65.38 g/mol, 2 electrons an atom)? How many of aluminum (26.98 g/mol, 3 electrons)? Take F = 96 485 C/mol and a year as 3.156 × 10⁷ s.`,
    parts: [
      num('z', ($) => ($.I * $.y * 3.156e7 * 65.38) / (2 * F) / 1000, 'kg', { label: 'zinc', traps: [[($) => ($.I * $.y * 3.156e7 * 65.38) / F / 1000, 'Each zinc atom gives two electrons.'], [($) => ($.I * 3.156e7 * 65.38) / (2 * F) / 1000 / $.y, 'More years need more zinc. Multiply.']] }),
      num('a', ($) => ($.I * $.y * 3.156e7 * 26.98) / (3 * F) / 1000, 'kg', { label: 'aluminum', traps: [[($) => ($.I * $.y * 3.156e7 * 26.98) / (2 * F) / 1000, 'Each aluminum atom gives three electrons.'], [($) => ($.I * $.y * 3.156e7 * 26.98) / F / 1000, 'Divide by the three electrons that each atom gives.']] }),
    ],
    level: 2,
    hints: ['Charge is current times time.', 'Moles of metal are the charge over nF.'],
    steps: ($, sig) => { const q = $.I * $.y * 3.156e7; return [`Charge: ${sig(q)} C`, `Zinc: ${sig(q)} × 65.38/(2 × 96485) g = ${sig((q * 65.38) / (2 * F) / 1000)} kg`, `Aluminum: ${sig((q * 26.98) / (3 * F) / 1000)} kg`]; },
    second: ($) => { const e = ($.I * $.y * 3.156e7) / 1.602177e-19 / 6.02214e23; return { z: (e / 2) * 0.06538, a: (e / 3) * 0.02698 }; },
    cases: [kase('2 A for 2 years', { I: 2, y: 2 }, { z: 42.8, a: 11.77 })],
  }),
  problem({
    id: 'u5.28.scratch', title: 'A scratch in the coat', kind: 'conceptual', ...base(...RUST),
    vars: { coat: choice(['zn', 'zinc'], ['sn', 'tin'], ['cu', 'copper']) },
    text: (T) => `A steel sheet has a thin coat of ${T.coat}. A scratch goes through to the steel, and the sheet gets wet. In water iron gives up electrons more easily than tin or copper, and zinc more easily than iron. What dissolves?`,
    parts: [pick('a', 'what dissolves is', [
      ['coat', 'the coat, and the steel in the scratch is kept', 'The coat is the more active metal, so it feeds the steel with electrons.'],
      ['steel', 'the steel in the scratch, and fast', 'The steel is the more active metal, and the scratch is tiny beside the coat round it.'],
      ['none', 'neither, because the coat keeps the water off', 'The scratch lets the water reach both metals.'],
    ], ($) => ($.coat === 'zn' ? 'coat' : 'steel'))],
    level: 1,
    hints: ['Which of the two metals gives up electrons more easily?', 'That one is the anode, and the anode dissolves.'],
    steps: () => ['Zinc is more active than iron, so a zinc coat protects even where it is broken. Tin and copper protect only while they are whole.'],
    second: ($) => ({ a: { zn: -0.76, sn: -0.14, cu: 0.34 }[$.coat] < -0.44 ? 'coat' : 'steel' }),
    cases: [kase('zinc', { coat: 'zn' }, { a: 'coat' })],
  }),
  problem({
    id: 'u5.29.film', title: 'Three skins of oxide', kind: 'conceptual', ...base(...RUST),
    vars: { m: choice(['al', 'Aluminum is one of the most active metals, yet a bare window frame of it stands in the rain for decades. Why?'], ['ss', 'A stainless steel tank holds warm salt water. Most of it stays bright, but after a year it leaks through a few tiny holes. Why?'], ['fe', 'A bare iron gate rusts year after year until it falls apart. Why does its oxide not save it?']) },
    text: (T) => T.m,
    parts: [pick('a', 'the reason is that', [
      ['al', 'its oxide grips the metal and seals it', 'The film is a few nanometres thick, and it heals itself where it is scratched.'],
      ['ss', 'chloride breaks the film in spots, and each spot is a small anode', 'The bright metal all round is a large cathode, so a hole goes deep fast.'],
      ['fe', 'its oxide takes up more room, cracks and flakes off', 'Water and oxygen get through to fresh metal.'],
      ['noble', 'the metal has nothing to gain by giving up electrons', 'It has a great deal to gain. Something stands in the way, or fails to.'],
    ], ($) => $.m)],
    level: 2,
    hints: ['What covers each metal after a minute in air?', 'Does the film stay whole?'],
    steps: () => ['A film that is thin, tight and quick to heal protects the metal under it. Chloride makes holes in one, and rust never forms one.'],
    second: ($) => { const film = { al: { seals: true, salt: false }, ss: { seals: true, salt: true }, fe: { seals: false, salt: false } }[$.m]; return { a: !film.seals ? 'fe' : film.salt ? 'ss' : 'al' }; },
    cases: [kase('aluminum', { m: 'al' }, { a: 'al' })],
  }),

  // 6.6 Choosing a material
  problem({
    id: 'u5.30.derive-tie', title: 'Derive the lightest rod', guided: false, ...base(...PICK),
    vars: { m: choice(...Object.entries(STOCK).map(([k, v]) => [k, `${v.text} (E = ${v.E} GPa, ρ = ${v.rho} g/cm³)`])), L: range(1, 3, 0.5, 'm'), mn: range(10, 50, 10, 'MN/m') },
    text: (T) => String.raw`A rod of length $L$ is pulled. It must have a stiffness $S = EA/L$, and you may choose its area $A$. Find its mass, as a formula in $S$, $L$, $E$ and the density. Write r for $\rho$. Then find it for ${T.m}, with a length of ${T.L} m and a stiffness of ${T.mn} MN/m.`,
    parts: [
      sym('f', 'S*L^2*r/E', { S: '', L: '', r: '', E: '' }, ($) => ($.mn * 1e6 * $.L ** 2 * STOCK[$.m].rho * 1000) / (STOCK[$.m].E * 1e9), { label: 'mass, as a formula' }),
      num('w', ($) => ($.mn * 1e6 * $.L ** 2 * STOCK[$.m].rho * 1000) / (STOCK[$.m].E * 1e9), 'kg', { label: 'its value', traps: [[($) => ($.mn * 1e6 * $.L * STOCK[$.m].rho * 1000) / (STOCK[$.m].E * 1e9), 'A longer rod needs more area too. The length counts twice.'], [($) => ($.mn * 1e6 * $.L ** 2 * STOCK[$.m].rho) / (STOCK[$.m].E * 1e9), 'One g/cm³ is 1000 kg/m³.']] }),
    ],
    derive: ($) => ({ S: $.mn * 1e6, L: $.L, r: STOCK[$.m].rho * 1000, E: STOCK[$.m].E * 1e9 }),
    level: 3,
    hints: ['What area does the stiffness ask for?', 'The mass is ρAL.', 'Put A = SL/E into it.'],
    steps: ($, sig) => [String.raw`$A = SL/E$, so the mass is $\rho AL = SL^2\rho/E$`, `With the numbers, ${sig(($.mn * 1e6 * $.L ** 2 * STOCK[$.m].rho * 1000) / (STOCK[$.m].E * 1e9))} kg. Only ρ/E depends on the material.`],
    second: ($) => { const { E, rho } = STOCK[$.m]; const A = root((a) => (E * 1e9 * a) / $.L - $.mn * 1e6, 0, 10); return { w: rho * 1000 * A * $.L }; },
    cases: [kase('steel, 2 m, 20 MN/m', { m: 'steel', L: 2, mn: 20 }, { w: 3.06 })],
  }),
  problem({
    id: 'u5.31.rank', title: 'Light and stiff', ...base(...PICK),
    vars: { job: choice(...Object.entries(JOBS).map(([k, v]) => [k, v.text])), m: choice(['alu', 'aluminum'], ['wood', 'spruce']) },
    text: (T) => String.raw`You want the lightest part for a given stiffness. The part is ${T.job}. The best material has the largest $E/\rho$ for a rod that is pulled, $E^{1/2}/\rho$ for a bar that bends and $E^{1/3}/\rho$ for a panel that bends. The choices are steel (205 GPa, 7.85 g/cm³), aluminum (70 GPa, 2.70 g/cm³), carbon in epoxy (139 GPa along its fibres, 1.56 g/cm³) and spruce (11 GPa along its grain, 0.45 g/cm³). Which is lightest? How heavy is the part in ${T.m}, as a percentage of the same part in steel?`,
    parts: [
      pick('b', 'the lightest is', [['steel', 'steel', 'It is stiffest of all and also heaviest.'], ['alu', 'aluminum', 'It comes close to steel in a pull and beats it in bending, but others do better.'], ['carbon', 'carbon in epoxy', 'It is stiff and light. For a rod it is best by far.'], ['wood', 'spruce', 'Its low density lets a panel be thick, and in bending thickness counts for more than anything.']], ($) => ({ tie: 'carbon', beam: 'carbon', panel: 'wood' })[$.job]),
      num('r', ($) => (100 * merit($.job, 'steel')) / merit($.job, $.m), '%', { label: 'of the steel part’s mass', traps: [[($) => (100 * STOCK[$.m].rho) / 7.85, 'That compares equal sizes. The part must be equally stiff, so its size changes.'], [($) => (100 * merit($.job, $.m)) / merit($.job, 'steel'), 'The larger number is the lighter part. Turn the ratio over.']] }),
    ],
    level: 2,
    hints: ['Work out the right number for each material.', 'The mass goes as one over that number.'],
    steps: ($, sig) => [Object.entries(STOCK).map(([k, v]) => `${v.text.split(',')[0]} ${sig(merit($.job, k))}`).join(' · '), `${sig(merit($.job, 'steel'))}/${sig(merit($.job, $.m))} = ${sig((100 * merit($.job, 'steel')) / merit($.job, $.m))}%`],
    // Size each part for the same stiffness (E t for a rod, E t² by section area for a bar, E t³ for a panel), then weigh it.
    second: ($) => { const power = { tie: 1, beam: 2, panel: 3 }[$.job]; const mass = (k) => STOCK[k].rho * root((t) => STOCK[k].E * t ** power - 100, 0, 1000); return { b: Object.keys(STOCK).sort((x, y) => mass(x) - mass(y))[0], r: (100 * mass($.m)) / mass('steel') }; },
    cases: [kase('an aluminum panel', { job: 'panel', m: 'alu' }, { b: 'wood', r: 49.2 })],
  }),
  problem({
    id: 'u5.32.pan', title: 'A pan that heats evenly', ...base(...PICK),
    vars: { m: choice(['copper', PANS.copper.text], ['alu', PANS.alu.text]), t: range(2, 4, 0.5, 'mm') },
    text: (T) => String.raw`Heat from a small flame spreads sideways through a pan’s base, and leaks into the food as it goes. It gets about $\sqrt{kt/h}$ from the flame, where $t$ is the thickness and h = 50 W/m²·K. A base is made of ${T.m} and is ${T.t} mm thick. How far does the heat get, in mm? How thick must cast iron (50 W/m·K) be to spread it as far?`,
    parts: [
      num('d', ($) => reach(PANS[$.m].k, $.t), 'mm', { label: 'the heat gets', traps: [[($) => (1000 * PANS[$.m].k * $.t) / 1000 / 50, 'Take the root.'], [($) => 1000 * sqrt((PANS[$.m].k * $.t) / 50), 'Put the thickness in metres.']] }),
      num('i', ($) => ($.t * PANS[$.m].k) / 50, 'mm', { label: 'cast iron must be', traps: [[($) => $.t * sqrt(PANS[$.m].k / 50), 'It is k times t that must match, with no root.'], [($) => ($.t * 50) / PANS[$.m].k, 'Iron conducts worse, so it must be thicker.']] }),
    ],
    level: 2,
    hints: ['Put t in metres before you take the root.', 'The two pans match when k times t is the same.'],
    steps: ($, sig) => [`√(${PANS[$.m].k} × ${$.t / 1000}/50) = ${sig(reach(PANS[$.m].k, $.t) / 1000)} m`, `${PANS[$.m].k} × ${$.t}/50 = ${sig(($.t * PANS[$.m].k) / 50)} mm of iron. No one could lift that pan.`],
    second: ($) => { const d = root((x) => (50 * x * x) / PANS[$.m].k - $.t / 1000, 0, 5); return { d: d * 1000, i: 1000 * root((t) => sqrt(t) - d, 0, 1) }; },
    cases: [kase('aluminum, 3 mm', { m: 'alu', t: 3 }, { d: 120, i: 14.4 })],
  }),
  problem({
    id: 'u5.33.pan-parts', title: 'One pan, three materials', kind: 'conceptual', ...base(...PICK),
    vars: { part: choice(['base', 'the thick layer in the base, which must spread the heat and stay light'], ['face', 'the thin face that touches tomato sauce, which is an acid'], ['grip', 'the grip, which a bare hand holds and which must not go soft on a hot stove']) },
    text: (T) => `You choose the materials for a frying pan, one part at a time. What do you use for ${T.part}?`,
    parts: [pick('a', 'I use', [
      ['base', 'aluminum', 'It conducts well and is a third as heavy as copper.'],
      ['face', 'stainless steel', 'Its film of oxide holds in acid food. It conducts badly, but a thin face hardly slows the heat.'],
      ['grip', 'a plastic whose chains are linked into one net', 'It hardly conducts, and the links keep it from flowing when it is hot.'],
      ['ps', 'polystyrene', 'It goes soft near 100 °C.'],
    ], ($) => $.part)],
    level: 1,
    hints: ['Say what this part must do, and what would rule a material out.', 'Which property would fail first?'],
    steps: () => ['Say what the part must do. Strike out what cannot do it. Rank what is left.'],
    // Strike out by limits, then rank by what the part needs.
    second: ($) => { const M = { base: { k: 240 / 2.7, acid: false, hot: 500 }, face: { k: 15 / 7.9, acid: true, hot: 800 }, grip: { k: 0.2, acid: true, hot: 200 }, ps: { k: 0.15, acid: true, hot: 95 } }; const ids = Object.keys(M).filter((k) => M[k].hot > 150); if ($.part === 'base') return { a: ids.sort((x, y) => M[y].k - M[x].k)[0] }; if ($.part === 'face') return { a: ids.filter((k) => M[k].acid).sort((x, y) => M[y].k - M[x].k)[0] }; return { a: ids.sort((x, y) => M[x].k - M[y].k)[0] }; },
    cases: [kase('the base', { part: 'base' }, { a: 'base' })],
  }),
];

/**
 * Unit 5 bank (id u4): crack energy, toughness, fatigue life, crack growth, creep and creep life. Original problems
 * with staged hints and named traps, each checked against the lab (`sim`) or a second route (`second`). The first six
 * are the old ones, with their traps in ../coaching/u4.js. A problem a lab would answer names no lab.
 */
import { choice, kase, num, problem, range, sym } from '../kit.js';
import { sci } from '../../ui/format.js';
import { ALLOYS } from '@flux/subjects/matsci/fracture.js';
import { PART, parisClosed } from '@flux/subjects/matsci/fatigue.js';
import { ALLOY, creepClosed } from '@flux/subjects/matsci/creep.js';

const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

/** Critical half-length in mm; `pi` and `with` reproduce the traps. */
export const critA = ($, pi = Math.PI, stress = ($$) => Number($$.sigma)) => ((ALLOYS[$.alloy].KIc / stress($)) ** 2 / pi) * 1000;

/** Paris-law life; `Y` and `unit` (crack depth to metres) reproduce the traps. */
export const parisLife = ($, Y = PART.Y, unit = 1e-3) => {
  const ds = Number($.ds);
  const a0 = Number($.a0) * unit;
  const ac = (PART.KIc / (Y * ds)) ** 2 / Math.PI;
  const e = 1 - PART.m / 2;
  return (ac ** e - a0 ** e) / (PART.C * (Y * ds * Math.sqrt(Math.PI)) ** PART.m * e);
};

/** Steady creep rate in units of 10⁻⁸ per second; `kelvin` and `n` reproduce the traps. */
export const creepRate = ($, kelvin = 273.15, n = ALLOY.n) => ALLOY.A * Number($.sigma) ** n * Math.exp(-ALLOY.Q / (ALLOY.R * (Number($.T) + kelvin))) * 1e8;

const base = (ch, topics, principles, lab) => ({ exam: 'u4', ch, topics, principles, ...(lab ? { lab, src: 'Flux, written for its lab' } : { src: 'Flux' }) });
const ENERGY = ['5.1', ['crack-energy'], ['crack-energy']];
const TOUGH = ['5.2', ['toughness'], ['toughness']];
const LIFE = ['5.3', ['fatigue-life'], ['fatigue-life']];
const GROW = ['5.4', ['crack-growth'], ['fatigue']];
const CREEP = ['5.5', ['creep'], ['creep']];
const LAST = ['5.6', ['creep-life'], ['creep-life']];
const { PI, abs, exp, log, log10, sqrt } = Math;
const root = (f, lo, hi) => { const up = f(hi) > 0; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if ((f(m) > 0) === up) hi = m; else lo = m; } return (lo + hi) / 2; };
const three = (x) => Number(x.toPrecision(3));

/** Brittle solids: E in GPa and the energy of one new face, in J/m². */
const BRITTLE = { glass: { E: 70, g: 4, text: 'window glass, with E = 70 GPa and γ = 4 J/m²' }, alumina: { E: 380, g: 20, text: 'alumina, with E = 380 GPa and γ = 20 J/m²' }, silicon: { E: 160, g: 3, text: 'silicon, with E = 160 GPa and γ = 3 J/m²' } };
/** The longest safe a, in µm, at a pull in MPa. */
const safeA = ($) => (1e6 * 2 * BRITTLE[$.m].E * 1e9 * BRITTLE[$.m].g) / (PI * ($.s * 1e6) ** 2);
const METALS = { steel: { K: 50, E: 205, text: '4340 steel, with a toughness of 50 MPa√m and E = 205 GPa' }, al: { K: 24, E: 72, text: '7075 aluminum, with a toughness of 24 MPa√m and E = 72 GPa' }, mild: { K: 150, E: 205, text: 'mild steel, with a toughness of 150 MPa√m and E = 205 GPa' } };
const PLATES = { al: { K: 24, sy: 495, text: '7075 aluminum (toughness 24 MPa√m, yield strength 495 MPa)' }, ti: { K: 55, sy: 910, text: 'a titanium alloy (toughness 55 MPa√m, yield strength 910 MPa)' }, st: { K: 50, sy: 1470, text: '4340 steel (toughness 50 MPa√m, yield strength 1470 MPa)' } };
const canTake = ($) => PLATES[$.m].K / sqrt((PI * $.a) / 1000);
/** A tank wall: hoop stress in MPa, and K for a crack as long each way as the wall is thick. */
const TANK = { tough: { K: 100, text: 'a steel with a toughness of 100 MPa√m' }, hard: { K: 45, text: 'a stronger steel with a toughness of 45 MPa√m' }, al: { K: 30, text: 'an aluminum alloy with a toughness of 30 MPa√m' } };
const hoop = ($) => ($.p * 600) / $.t;
const leakK = ($) => hoop($) * sqrt((PI * $.t) / 1000);
/** Smooth steel and aluminum: S = A N^(−b), in MPa. */
const LINES = { a: { S1: 500, N1: 3e4, S2: 380, N2: 5e5 }, b: { S1: 420, N1: 1e4, S2: 260, N2: 1e6 }, c: { S1: 600, N1: 2e4, S2: 450, N2: 3e5 } };
const words = (n) => n.toLocaleString('en-US');
const slope = (L) => log(L.S1 / L.S2) / log(L.N2 / L.N1);
const lifeFrom = ($) => { const L = LINES[$.L]; return L.N1 * (L.S1 / $.S) ** (1 / slope(L)); };
const goodman = ($) => { const [m, a] = [($.hi + $.lo) / 2, ($.hi - $.lo) / 2]; return { m, a, z: a / (1 - m / 800) }; };
const BLOCK = { truck: { text: 'a truck axle, in one trip', n: [20, 400, 5000], N: [2e4, 1e6, 5e7] }, crane: { text: 'a crane hook, in one day', n: [4, 60, 300], N: [8e3, 4e5, 6e6] }, wing: { text: 'a wing fitting, in one flight', n: [1, 15, 400], N: [1e4, 5e5, 4e7] } };
const harm = ($) => BLOCK[$.b].n.reduce((sum, n, i) => sum + n / BLOCK[$.b].N[i], 0);
/** Growth: C = 1e-11 and m = 3, with K in MPa√m, for an edge crack (1.12). Depth in mm, stress in MPa. */
const dKof = (ds, a) => 1.12 * ds * sqrt((PI * a) / 1000);
const cyclesBetween = (ds, a1, a2) => (2 * ((a1 / 1000) ** -0.5 - (a2 / 1000) ** -0.5)) / (1e-11 * (1.12 * ds * sqrt(PI)) ** 3);
const deepest = (ds, K = 60) => (1000 / PI) * (K / (1.12 * ds)) ** 2;
const bySimpson = (ds, a1, a2, n = 2000) => { const f = (y) => { const a = exp(y); return a / (1e-11 * (1.12 * ds * sqrt(PI * a)) ** 3); }; const [lo, h] = [log(a1 / 1000), log(a2 / a1) / n]; let s = f(lo) + f(lo + n * h); for (let i = 1; i < n; i++) s += f(lo + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; };
const STRIAE = { a: { k1: 15, r1: 0.04, k2: 30, r2: 0.32 }, b: { k1: 12, r1: 0.05, k2: 24, r2: 0.6 }, c: { k1: 10, r1: 0.02, k2: 30, r2: 0.7 }, d: { k1: 20, r1: 0.1, k2: 40, r2: 1.1 } };
const mOf = (v) => log(v.r2 / v.r1) / log(v.k2 / v.k1);
/** Creep tests at one temperature: rates in 10⁻⁸ per second. */
const TESTS = { a: { s1: 100, r1: 0.3, s2: 200, r2: 9.6 }, b: { s1: 80, r1: 0.5, s2: 160, r2: 7.2 }, c: { s1: 150, r1: 0.4, s2: 250, r2: 6.1 } };
const nOf = (v) => log(v.r2 / v.r1) / log(v.s2 / v.s1);
const MELT = { lead: { Tm: 601, at: 20, text: 'a lead pipe strapped to a wall, at 20 °C' }, bulb: { Tm: 3695, at: 2500, text: 'a tungsten lamp filament, at 2500 °C' }, al: { Tm: 933, at: 20, text: 'an aluminum window frame, at 20 °C' }, solder: { Tm: 456, at: 80, text: 'a tin–lead solder joint in warm electronics, at 80 °C' }, bridge: { Tm: 1811, at: 30, text: 'a steel bridge, at 30 °C' } };
const LMTEST = { a: { T: 950, h: 120, text: 'lasts 120 hours at 950 °C' }, b: { T: 1000, h: 45, text: 'lasts 45 hours at 1000 °C' }, c: { T: 900, h: 300, text: 'lasts 300 hours at 900 °C' } };
const LMP = ($) => (LMTEST[$.x].T + 273.15) * (20 + log10(LMTEST[$.x].h));

export default [
  problem({
    id: 'u4.1.critical',
    title: 'How long a crack it takes',
    exam: 'u4',
    ch: '5.2',
    lab: 'griffith',
    src: 'Flux, written for the Crack lab',
    topics: ['toughness'],
    principles: ['toughness'],
    vars: { alloy: choice(['aluminium', '7075 aluminum (K_Ic = 24 MPa√m, σ_y = 495 MPa)'], ['titanium', 'Ti-6Al-4V (K_Ic = 55 MPa√m, σ_y = 910 MPa)'], ['steel', '4340 steel (K_Ic = 50 MPa√m, σ_y = 1470 MPa)']), sigma: choice(['150', '150 MPa'], ['250', '250 MPa'], ['400', '400 MPa']) },
    text: (T) => `A wide plate of ${T.alloy} carries ${T.sigma} across a through crack. How long can the crack’s half-length a grow before the plate breaks, in mm?`,
    parts: [num('a', ($) => critA($), 'mm', { label: 'a_c' })],
    level: 2,
    hints: ['It breaks when σ√(πa) reaches K_Ic.', 'a_c = (1/π)(K_Ic/σ)².'],
    steps: ($) => [String.raw`$a_c = \frac{1}{\pi}\left(\frac{${ALLOYS[$.alloy].KIc}}{${$.sigma}}\right)^2 = ${Number(critA($).toPrecision(3))}$ mm`],
    sim: { scenario: 'holds', setup(s, $) { Object.assign(s, { alloy: $.alloy, sigma: Number($.sigma) }); }, read: (c) => ({ a: c.ac * 1000 }) },
    cases: [kase('aluminum at 150 MPa', { alloy: 'aluminium', sigma: '150' }, { a: 8.149 })],
  }),

  problem({
    id: 'u4.2.safety',
    title: 'Half of yield',
    exam: 'u4',
    ch: '5.2',
    kind: 'conceptual',
    lab: 'griffith',
    src: 'Flux, written for the Crack lab',
    topics: ['toughness'],
    principles: ['toughness'],
    vars: { amm: choice(['0.5', '0.5 mm'], ['3', '3 mm']) },
    text: (T) => `A 4340 steel plate (K_Ic = 50 MPa√m, σ_y = 1470 MPa) runs at 735 MPa, a safety factor of 2 on yield. It has a through crack of half-length ${T.amm}. Does it hold?`,
    parts: [
      pick('a', 'the plate', [
        ['holds', 'it holds', 'K = σ√(πa) is below K_Ic.'],
        ['breaks', 'it breaks', 'K = σ√(πa) has reached K_Ic, whatever the margin on yield.'],
      ], ($) => (735 * Math.sqrt(Math.PI * Number($.amm) / 1000) >= 50 ? 'breaks' : 'holds')),
    ],
    level: 2,
    hints: ['Find K = σ√(πa) with a in metres.', 'Compare it with K_Ic, not the stress with σ_y.'],
    steps: ($) => [String.raw`$K = 735\sqrt{\pi \times ${Number($.amm) / 1000}} = ${(735 * Math.sqrt(Math.PI * Number($.amm) / 1000)).toFixed(1)}$ MPa√m against 50`],
    sim: { scenario: 'safety', setup(s, $) { s.amm = Number($.amm); }, read: (c) => ({ a: c.breaks ? 'breaks' : 'holds' }) },
    cases: [kase('3 mm', { amm: '3' }, { a: 'breaks' })],
  }),
  problem({
    id: 'u4.3.paris',
    title: 'Cycles to failure',
    exam: 'u4',
    ch: '5.4',
    lab: 'paris',
    src: 'Flux, written for the Fatigue lab',
    topics: ['crack-growth'],
    principles: ['fatigue'],
    vars: { ds: choice(['100', '100 MPa'], ['150', '150 MPa'], ['200', '200 MPa']), a0: choice(['1', '1 mm'], ['2', '2 mm']) },
    text: (T) => `A steel part with an edge crack ${T.a0} deep is cycled from 0 to ${T.ds}. Take Y = 1.12, C = 10⁻¹¹ m/cycle and m = 3 with ΔK in MPa√m, and K_Ic = 60 MPa√m. How many cycles until it breaks?`,
    parts: [num('N', ($) => parisLife($), 'cycles', { label: 'N_f' })],
    level: 3,
    hints: ['First find a_c, where Yσ_max√(πa) = K_Ic.', 'Integrate da/C(ΔK)^m from a₀ to a_c.'],
    steps: ($) => [String.raw`$a_c = \frac1\pi\left(\frac{60}{1.12 \times ${$.ds}}\right)^2$`, String.raw`$N_f = ${Number(parisLife($).toPrecision(3))}$ cycles`],
    sim: { scenario: 'fifth', setup(s, $) { Object.assign(s, { ds: Number($.ds), a0mm: Number($.a0) }); }, read: (c) => ({ N: c.N }) },
    cases: [kase('100 MPa, 1 mm', { ds: '100', a0: '1' }, { N: 723861 })],
  }),

  problem({
    id: 'u4.4.half',
    title: 'Half the stress',
    exam: 'u4',
    ch: '5.4',
    kind: 'conceptual',
    lab: 'paris',
    src: 'Flux, written for the Fatigue lab',
    topics: ['crack-growth'],
    principles: ['fatigue'],
    vars: { ds: choice(['200', 'from 200 MPa to 100 MPa'], ['100', 'from 100 MPa to 50 MPa']) },
    text: (T) => `A cracked steel part (Paris exponent m = 3) has its stress range halved, ${T.ds}. What happens to its fatigue life?`,
    parts: [
      pick('a', 'the life', [
        ['eight', 'it grows about eightfold or more', 'Growth per cycle falls as Δσ³, and the crack can grow deeper before it runs.'],
        ['two', 'it doubles', 'The growth law is a power law in ΔK, with m = 3.'],
        ['forever', 'it lasts forever', 'Below yield the crack still grows every cycle; only below a threshold ΔK does it stop.'],
      ], () => 'eight'),
    ],
    level: 2,
    hints: ['da/dN ∝ ΔK³ ∝ Δσ³.', 'Where does the crack run now?'],
    steps: () => ['Life ∝ 1/Δσ³ at the start, and a_c grows fourfold: about 8.5 times longer.'],
    sim: { scenario: 'fifth', setup(s, $) { s.ds = Number($.ds) / 2; }, read: (c, s) => ({ a: c.N / parisClosed({ ds: 2 * s.ds, a0mm: s.a0mm }).N > 6 ? 'eight' : 'two' }) },
    cases: [kase('200 to 100', { ds: '200' }, { a: 'eight' })],
  }),
  problem({
    id: 'u4.5.creep',
    title: 'A steady creep rate',
    exam: 'u4',
    ch: '5.5',
    lab: 'creep',
    src: 'Flux, written for the Creep lab',
    topics: ['creep'],
    principles: ['creep'],
    vars: { T: choice(['800', '800 °C'], ['850', '850 °C'], ['900', '900 °C']), sigma: choice(['150', '150 MPa'], ['200', '200 MPa'], ['250', '250 MPa']) },
    text: (T) => `A nickel superalloy creeps as ε̇ = Aσ⁵exp(−Q/RT) with A = 2.82 × 10⁻⁶ per second (σ in MPa), Q = 300 kJ/mol and R = 8.314 J/(mol·K). What is its steady creep rate at ${T.T} and ${T.sigma}, in units of 10⁻⁸ per second?`,
    parts: [num('r', ($) => creepRate($), '× 10⁻⁸ /s', { label: 'ε̇' })],
    level: 2,
    hints: ['Put T in kelvin.', 'The stress is raised to the fifth power.'],
    steps: ($) => [String.raw`$\dot\varepsilon = 2.82 \times 10^{-6}\,(${$.sigma})^5 e^{-300000/(8.314 \times ${Number($.T) + 273.15})} = ${Number(creepRate($).toPrecision(3))} \times 10^{-8}$ /s`],
    sim: { scenario: 'base', setup(s, $) { Object.assign(s, { TC: Number($.T), sigma: Number($.sigma) }); }, read: (c) => ({ r: c.rate * 1e8 }) },
    cases: [kase('850 °C, 200 MPa', { T: '850', sigma: '200' }, { r: 1.0063 })],
  }),

  problem({
    id: 'u4.6.hotter',
    title: 'A hundred kelvin',
    exam: 'u4',
    ch: '5.5',
    kind: 'conceptual',
    lab: 'creep',
    src: 'Flux, written for the Creep lab',
    topics: ['creep'],
    principles: ['creep'],
    vars: { TC: choice(['850', 'from 750 °C to 850 °C'], ['950', 'from 850 °C to 950 °C']) },
    text: (T) => `A superalloy turbine part runs at a quarter of its yield strength. Its temperature rises ${T.TC}, at the same stress. What happens to its creep life?`,
    parts: [
      pick('a', 'the life', [
        ['ten', 'it falls about tenfold or more', 'The rate carries exp(−Q/RT); with Q = 300 kJ/mol, 100 K near 1100 K multiplies it by more than ten.'],
        ['little', 'it falls by about 10%', 'The temperature enters through an exponential, not in proportion.'],
        ['none', 'no change: the stress is below yield', 'Hot metals creep below yield.'],
      ], () => 'ten'),
    ],
    level: 1,
    hints: ['ε̇ ∝ exp(−Q/RT).', 'Compare exp(−Q/RT) at the two temperatures.'],
    steps: () => ['The rate rises, and the life falls, by more than tenfold over 100 K.'],
    sim: { scenario: 'base', setup(s, $) { s.TC = Number($.TC); }, read: (c, s) => ({ a: c.lifeH / creepClosed({ TC: s.TC - 100, sigma: s.sigma }).lifeH < 0.15 ? 'ten' : 'little' }) },
    cases: [kase('to 950', { TC: '950' }, { a: 'ten' })],
  }),

  // 5.1 The energy of a crack
  problem({
    id: 'u4.7.pile-up', title: 'Stress at the end of a slot', ...base(...ENERGY),
    vars: { a: range(4, 20, 2, 'mm'), r: choice(['0.05', '0.05 mm'], ['0.2', '0.2 mm'], ['1', '1 mm']), s: range(20, 60, 10, 'MPa') },
    text: (T) => `A wide sheet has a slot through it, square to the pull. The slot reaches ${T.a} mm each way from its middle, and its ends are rounded to a radius of ${T.r}. The sheet is pulled at ${T.s} MPa. The stress at the slot’s ends is 1 + 2√(a/ρ) times the pull. What is that factor, and what is the stress there?`,
    parts: [
      num('k', ($) => 1 + 2 * sqrt($.a / $.r), '', { label: 'factor', traps: [[($) => 2 * sqrt($.a / $.r), 'Add the 1: with no slot the factor is 1.'], [($) => 1 + (2 * $.a) / $.r, 'Take the root of a/ρ.']] }),
      num('s', ($) => $.s * (1 + 2 * sqrt($.a / $.r)), 'MPa', { label: 'stress at the ends', traps: [[($) => $.s * (1 + 2 * sqrt((2 * $.a) / $.r)), 'a is measured from the middle of the slot to its end, not from end to end.'], [($) => 3 * $.s, 'Three is for a round hole, where a and ρ are equal.']] }),
    ],
    level: 1,
    hints: ['a is the reach from the middle, and ρ is the radius of the end.', 'Multiply the pull by the factor.'],
    steps: ($, sig) => [`1 + 2√(${$.a}/${$.r}) = ${sig(1 + 2 * sqrt($.a / $.r))}`, `Times ${$.s} MPa gives ${sig($.s * (1 + 2 * sqrt($.a / $.r)))} MPa.`],
    // The same ellipse by its half-width b = √(aρ): the factor is 1 + 2a/b.
    second: ($) => { const k = 1 + (2 * $.a) / sqrt($.a * $.r); return { k, s: k * $.s }; },
    cases: [kase('a 16 mm slot', { a: 16, r: '1', s: 40 }, { k: 9, s: 360 })],
  }),
  problem({
    id: 'u4.8.longest-flaw', title: 'The longest scratch it can carry', ...base(...ENERGY),
    vars: { m: choice(...Object.entries(BRITTLE).map(([k, v]) => [k, v.text])), s: range(40, 120, 10, 'MPa') },
    text: (T) => `A plate of ${T.m} for each new face, carries ${T.s} MPa. A crack of half-length a lets go πσ²a²/E of energy and costs 4aγ, for each metre of thickness. How long can a be before the crack runs, in µm?`,
    parts: [num('a', safeA, 'µm', { label: 'longest a', traps: [[($) => 2 * safeA($), 'Balance the slopes, not the amounts. The energy let go changes by 2πσ²a/E for each step in a.'], [($) => safeA($) / 2, 'A crack has two faces at each of two ends, so it costs 4aγ.']] })],
    level: 2,
    hints: ['The crack runs once a small step lets go more than it costs.', 'Set 2πσ²a/E equal to 4γ.'],
    steps: ($) => [String.raw`$a = \dfrac{2E\gamma}{\pi\sigma^2} = \dfrac{2(${BRITTLE[$.m].E}\times10^9)(${BRITTLE[$.m].g})}{\pi(${$.s}\times10^6)^2}$`, `That is ${three(safeA($))} µm.`],
    second: ($) => { const { E, g } = BRITTLE[$.m]; const net = (a) => 4 * a * g - (PI * ($.s * 1e6) ** 2 * a * a) / (E * 1e9); const h = 1e-9; return { a: 1e6 * root((a) => net(a - h) - net(a + h), 1e-8, 1e-1) }; },
    cases: [kase('glass at 50 MPa', { m: 'glass', s: 50 }, { a: 71.3 })],
  }),
  problem({
    id: 'u4.9.derive-griffith', title: 'Derive the pull that breaks glass', guided: false, ...base(...ENERGY),
    vars: { m: choice(...Object.entries(BRITTLE).map(([k, v]) => [k, v.text])), c: range(20, 100, 10, 'µm') },
    text: (T) => String.raw`For each metre of thickness, a crack of half-length $a$ in a wide plate lets go $\pi\sigma^2a^2/E$ of elastic energy, and its faces cost $4a\gamma$. Find the pull $\sigma$ at which the crack starts to run, as a formula in $E$, $\gamma$ and $a$. Write g for $\gamma$. Then find it for ${T.m} for each new face, with a = ${T.c} µm.`,
    parts: [
      sym('f', 'sqrt(2*E*g/(pi*a))', { E: 'Pa', g: 'J/m^2', a: 'm' }, ($) => sqrt((2 * BRITTLE[$.m].E * 1e9 * BRITTLE[$.m].g) / (PI * $.c * 1e-6)), { unit: 'Pa', label: 'σ, as a formula' }),
      num('s', ($) => sqrt((2 * BRITTLE[$.m].E * 1e9 * BRITTLE[$.m].g) / (PI * $.c * 1e-6)) / 1e6, 'MPa', { label: 'the pull', traps: [[($) => sqrt((4 * BRITTLE[$.m].E * 1e9 * BRITTLE[$.m].g) / (PI * $.c * 1e-6)) / 1e6, 'That sets the two energies equal. The crack runs earlier, where their slopes are equal.'], [($) => sqrt((BRITTLE[$.m].E * 1e9 * BRITTLE[$.m].g) / (PI * $.c * 1e-6)) / 1e6, 'The new surface has two faces.']] }),
    ],
    derive: ($) => ({ E: BRITTLE[$.m].E * 1e9, g: BRITTLE[$.m].g, a: $.c * 1e-6 }),
    level: 3,
    hints: ['Let a grow by a little. How much more is let go, and how much more is paid?', 'The slope of a² is 2a.', 'Solve 2πσ²a/E = 4γ for σ.'],
    steps: ($, sig) => [String.raw`$\dfrac{2\pi\sigma^2a}{E} = 4\gamma$, so $\sigma = \sqrt{\dfrac{2E\gamma}{\pi a}}$`, `With the numbers, ${sig(sqrt((2 * BRITTLE[$.m].E * 1e9 * BRITTLE[$.m].g) / (PI * $.c * 1e-6)) / 1e6)} MPa.`],
    second: ($) => { const { E, g } = BRITTLE[$.m]; const a = $.c * 1e-6; const net = (x, s) => 4 * x * g - (PI * s * s * x * x) / (E * 1e9); return { s: root((s) => net(a * 0.9999, s) - net(a * 1.0001, s), 1e5, 1e10) / 1e6 }; },
    cases: [kase('glass, 50 µm', { m: 'glass', c: 50 }, { s: 59.7 })],
  }),
  problem({
    id: 'u4.10.fibre', title: 'Thin fibres are strong', kind: 'conceptual', ...base(...ENERGY),
    vars: { what: choice(['thin', 'A glass fibre thinner than a hair breaks at 3000 MPa. A rod of the same glass breaks at 60 MPa. Why is the fibre so much stronger?'], ['touch', 'A fresh glass fibre holds 3000 MPa. Once it has been rubbed between two fingers it holds a tenth of that. What did the rubbing do?'], ['acid', 'A glass rod breaks at 60 MPa. After acid has dissolved a thin layer all round it, it holds ten times as much. What did the acid do?']) },
    text: (T) => T.what,
    parts: [pick('w', 'the reason is that', [
      ['thin', 'a thin fibre has no room for a long crack', 'The longest flaw sets the strength, and a flaw cannot be longer than the fibre is thick.'],
      ['touch', 'it left small scratches in the surface', 'Each scratch is a crack. The strength goes as one over the root of its length.'],
      ['acid', 'it took the scratches away with the surface', 'With the longest flaws gone, the next longest are far shorter.'],
      ['bonds', 'the bonds between its atoms changed', 'The bonds are the same in both. What differs is the longest flaw.'],
    ], ($) => $.what)],
    level: 1,
    hints: ['What sets the strength of a solid that cannot yield?', 'Think about the longest crack in each piece.'],
    steps: () => ['Glass breaks from its longest flaw. The bonds are the same in every case.'],
    // A hundred times shorter flaw gives ten times the strength, by the energy balance.
    second: ($) => { const s = (a) => sqrt((2 * 70e9 * 4) / (PI * a)); return { w: abs(s(1e-8) / s(1e-6) - 10) < 1e-9 ? $.what : 'bonds' }; },
    cases: [kase('the thin fibre', { what: 'thin' }, { w: 'thin' })],
  }),
  problem({
    id: 'u4.11.where-energy-goes', title: 'Where a metal spends its energy', ...base('5.1', ['crack-energy', 'toughness'], ['crack-energy', 'toughness']),
    vars: { m: choice(...Object.entries(METALS).map(([k, v]) => [k, v.text])), g: range(1, 2, 0.25, 'J/m²') },
    text: (T) => `A crack runs in ${T.m}. The energy it takes for each square metre of crack is G = K²/E. Find G in kJ/m². The two new faces cost ${T.g} J/m² each. How many times more energy goes in than the faces cost?`,
    parts: [
      num('G', ($) => (METALS[$.m].K * 1e6) ** 2 / (METALS[$.m].E * 1e9) / 1000, 'kJ/m²', { label: 'G', traps: [[($) => (METALS[$.m].K * 1e6) / (METALS[$.m].E * 1e9) * 1000, 'Square the toughness.'], [($) => (PI * (METALS[$.m].K * 1e6) ** 2) / (METALS[$.m].E * 1e9) / 1000, 'The π is already inside K.']] }),
      num('n', ($) => (METALS[$.m].K * 1e6) ** 2 / (METALS[$.m].E * 1e9) / (2 * $.g), 'times', { label: 'more than the faces', traps: [[($) => (METALS[$.m].K * 1e6) ** 2 / (METALS[$.m].E * 1e9) / $.g, 'A crack makes two faces.'], [($) => (METALS[$.m].K * 1e6) ** 2 / (METALS[$.m].E * 1e9) / 1000 / (2 * $.g), 'Put G in joules before you divide.']] }),
    ],
    level: 2,
    hints: ['Use K in Pa√m and E in Pa. G then comes out in J/m².', 'The faces cost 2γ.'],
    steps: ($, sig) => { const G = (METALS[$.m].K * 1e6) ** 2 / (METALS[$.m].E * 1e9); return [`G = (${METALS[$.m].K} × 10⁶)²/(${METALS[$.m].E} × 10⁹) = ${sig(G)} J/m²`, `Over ${2 * $.g} J/m² that is ${sig(G / (2 * $.g))} times. The rest goes into slip round the tip.`]; },
    // From the energy balance: πσ²a = G E at the pull that breaks a 1 m crack.
    second: ($) => { const s = (METALS[$.m].K * 1e6) / sqrt(PI); const G = (PI * s * s) / (METALS[$.m].E * 1e9); return { G: G / 1000, n: G / $.g / 2 }; },
    cases: [kase('4340 steel', { m: 'steel', g: 2 }, { G: 12.2, n: 3049 })],
  }),

  // 5.2 Toughness
  problem({
    id: 'u4.12.can-take', title: 'What can a cracked plate take?', ...base(...TOUGH, 'griffith'),
    vars: { m: choice(...Object.entries(PLATES).map(([k, v]) => [k, v.text])), a: range(2, 20, 1, 'mm') },
    text: (T) => `A wide plate of ${T.m} has a crack through it. The crack is found by X-ray to reach ${T.a} mm each way from its middle. What pull breaks the plate? What percentage of the yield strength is that?`,
    parts: [
      num('s', canTake, 'MPa', { label: 'breaks at', traps: [[($) => PLATES[$.m].K / sqrt($.a / 1000), 'Keep the π: K = σ√(πa).'], [($) => PLATES[$.m].K / sqrt((2 * PI * $.a) / 1000), 'a is half of the crack’s length, and that is what was given.']] }),
      num('p', ($) => (100 * canTake($)) / PLATES[$.m].sy, '%', { label: 'of the yield strength', traps: [[($) => 100 - (100 * canTake($)) / PLATES[$.m].sy, 'That is what is missing. The question asks what is left.'], [($) => canTake($) / PLATES[$.m].sy, 'Multiply by 100 for a percentage.']] }),
    ],
    level: 1,
    hints: ['It breaks when σ√(πa) reaches the toughness.', 'Put a in metres.'],
    steps: ($, sig) => [`σ = ${PLATES[$.m].K}/√(π × ${$.a / 1000}) = ${sig(canTake($))} MPa`, `Over ${PLATES[$.m].sy} MPa that is ${sig((100 * canTake($)) / PLATES[$.m].sy)}%.`],
    sim: { scenario: 'holds', setup(s, $) { Object.assign(s, { alloy: { al: 'aluminium', ti: 'titanium', st: 'steel' }[$.m], amm: $.a }); }, read: (c) => ({ s: c.sc, p: (100 * c.sc) / c.sy }) },
    cases: [kase('aluminum, 10 mm', { m: 'al', a: 10 }, { s: 135.4, p: 27.4 })],
  }),
  problem({
    id: 'u4.13.which-alloy', title: 'Which alloy forgives a crack?', kind: 'conceptual', ...base(...TOUGH),
    vars: { rule: choice(['half', 'each part is made as light as it can be, so every alloy carries half of its own yield strength'], ['same', 'the part is already drawn, so every alloy carries the same 300 MPa']) },
    text: (T) => `You choose between three alloys. Steel A has a toughness of 50 MPa√m and yields at 1470 MPa. Steel B has 120 and 700. Aluminum C has 35 and 325. In this job ${T.rule}. Which two properties, or which one, tell you the longest crack each can carry?`,
    parts: [
      pick('w', 'look at', [
        ['ratio', 'the toughness over the yield strength', 'If the pull goes up with the yield strength, the longest crack goes as (toughness over yield strength) squared.'],
        ['tough', 'the toughness alone', 'With the pull fixed, the longest crack goes as the toughness squared, and yield strength plays no part.'],
        ['yield', 'the yield strength alone', 'Yield strength says when smooth metal slips. It does not say when a crack runs.'],
      ], ($) => ($.rule === 'half' ? 'ratio' : 'tough')),
      pick('worst', 'the shortest crack breaks', [
        ['A', 'steel A', 'At half its yield strength it carries 735 MPa on a toughness of only 50.'],
        ['B', 'steel B', 'It has the highest toughness and a modest yield strength, so it carries the longest crack either way.'],
        ['C', 'aluminum C', 'At one fixed pull the least toughness gives the shortest crack.'],
      ], ($) => ($.rule === 'half' ? 'A' : 'C')),
    ],
    level: 2,
    hints: ['Write a = (K/σ)²/π for each alloy.', 'What is σ in this job? Does it change from alloy to alloy?'],
    steps: ($) => [$.rule === 'half' ? 'At half of yield, a goes as (K/σ_y)²: 0.034² for A, 0.171² for B and 0.108² for C.' : 'At 300 MPa for all, a goes as K²: 50², 120² and 35².'],
    second: ($) => { const A = { A: [50, 1470], B: [120, 700], C: [35, 325] }; const len = (k) => (A[k][0] / ($.rule === 'half' ? A[k][1] / 2 : 300)) ** 2 / PI; const worst = Object.keys(A).sort((x, y) => len(x) - len(y))[0]; return { w: $.rule === 'half' ? 'ratio' : 'tough', worst }; },
    cases: [kase('at half of yield', { rule: 'half' }, { w: 'ratio', worst: 'A' })],
  }),
  problem({
    id: 'u4.14.leak-first', title: 'Will the tank leak or burst?', ...base(...TOUGH),
    vars: { m: choice(...Object.entries(TANK).map(([k, v]) => [k, v.text])), p: range(4, 10, 1, 'MPa'), t: range(12, 30, 3, 'mm') },
    valid: ($) => abs(leakK($) / TANK[$.m].K - 1) > 0.04,
    text: (T) => `A round gas tank of radius 600 mm has walls ${T.t} mm thick, of ${T.m}. It holds gas at ${T.p} MPa, so its wall carries a stress of pr/t. A crack grows from the inside. When it comes through, it is as long each way as the wall is thick. Find the stress in the wall, and K at that moment. Does the tank leak, or does it burst?`,
    parts: [
      num('s', hoop, 'MPa', { label: 'stress in the wall', traps: [[($) => hoop($) / 2, 'That is the stress along the tank. Round the tank it is pr/t.'], [($) => 2 * hoop($), 'Use the radius, not the width across.']] }),
      num('K', leakK, 'MPa√m', { label: 'K when it comes through', traps: [[($) => hoop($) * sqrt($.t / 1000), 'Keep the π under the root.'], [($) => hoop($) * sqrt((PI * $.t) / 2000), 'The crack reaches a whole wall thickness each way, so a = t.']] }),
      pick('w', 'the tank', [
        ['leak', 'leaks, and gives a warning', 'K is below the toughness when the crack comes through, so it stops there and gas escapes.'],
        ['burst', 'bursts', 'K passes the toughness before the crack is through, so it runs along the tank with no warning.'],
      ], ($) => (leakK($) < TANK[$.m].K ? 'leak' : 'burst')),
    ],
    level: 3,
    hints: ['The stress in the wall is pr/t.', 'Set a = t in K = σ√(πa), with t in metres.', 'Compare K with the toughness.'],
    steps: ($, sig) => [`σ = ${$.p} × 600/${$.t} = ${sig(hoop($))} MPa`, `K = ${sig(hoop($))}√(π × ${$.t / 1000}) = ${sig(leakK($))} MPa√m, against ${TANK[$.m].K}.`],
    // Half the tank cut open: the pressure on 2r is held by two walls. Then compare lengths, not K.
    second: ($) => { const s = ($.p * 2 * 600) / (2 * $.t); const ac = (1000 / PI) * (TANK[$.m].K / s) ** 2; return { s, K: TANK[$.m].K * sqrt($.t / ac), w: ac > $.t ? 'leak' : 'burst' }; },
    cases: [kase('tough steel, 20 mm at 6', { m: 'tough', p: 6, t: 24 }, { s: 150, K: 41.2, w: 'leak' })],
  }),
  problem({
    id: 'u4.15.cold-ship', title: 'The ship that split at the dock', kind: 'conceptual', ...base(...TOUGH),
    vars: { q: choice(['ship', 'In January 1943 a new welded cargo ship split almost in two while it lay at its dock in calm water. Steel plates like its own bend well in a warm workshop. What had changed?'], ['weld', 'Ships built from riveted plates had cracks too, and they stopped at the edge of a plate. In an all-welded hull they ran right round. Why?'], ['fcc', 'Tanks for liquid nitrogen, at −196 °C, are made of aluminum or of austenitic stainless steel, and never of ordinary steel. Why?']) },
    text: (T) => T.q,
    parts: [pick('w', 'the best reason is that', [
      ['ship', 'the cold made the steel brittle', 'BCC steel needs heat to help its dislocations move. In the cold its toughness is only a fraction of what it is when warm.'],
      ['weld', 'a welded hull is one piece of metal, so nothing stops a crack', 'A crack that reaches the edge of a riveted plate has no metal ahead of it.'],
      ['fcc', 'FCC metals keep their toughness in the cold', 'Slip in an FCC metal needs little help from heat, so it has no sharp change from tough to brittle.'],
      ['load', 'the load went above the yield strength', 'The stresses were far below yield. A crack does not wait for yield.'],
    ], ($) => $.q)],
    level: 1,
    hints: ['Which crystal structure does ordinary steel have?', 'Ask what a crack needs in order to keep going, and what could stop it.'],
    steps: ($) => [{ ship: 'Below its transition temperature a BCC steel takes far less energy to break.', weld: 'Welding made the hull continuous, so one crack could cross all of it.', fcc: 'Aluminum and austenitic steel are FCC and stay tough.' }[$.q]],
    second: ($) => ({ w: { ship: 'ship', weld: 'weld', fcc: 'fcc' }[$.q] }),
    cases: [kase('the ship', { q: 'ship' }, { w: 'ship' })],
  }),
  problem({
    id: 'u4.16.from-test', title: 'From a test plate to a part', ...base(...TOUGH),
    vars: { a: range(5, 15, 1, 'mm'), s: choice(['180', '180 MPa'], ['240', '240 MPa'], ['310', '310 MPa']), a2: range(1, 4, 0.5, 'mm') },
    text: (T) => `A wide test plate with a crack reaching ${T.a} mm each way from its middle breaks at ${T.s}. What is the toughness of the metal? A part of the same metal has a crack reaching ${T.a2} mm each way. What pull breaks it?`,
    parts: [
      num('K', ($) => $.s * sqrt((PI * $.a) / 1000), 'MPa√m', { label: 'toughness', traps: [[($) => $.s * sqrt(PI * $.a), 'Put a in metres.'], [($) => $.s * sqrt($.a / 1000), 'Keep the π: K = σ√(πa).']] }),
      num('s', ($) => $.s * sqrt($.a / $.a2), 'MPa', { label: 'the part breaks at', traps: [[($) => ($.s * $.a) / $.a2, 'The pull goes as one over the root of the length.'], [($) => $.s * sqrt($.a2 / $.a), 'A shorter crack can take more, not less.']] }),
    ],
    level: 2,
    hints: ['At the moment it breaks, K is the toughness.', 'The toughness is the same in both, so σ√a is too.'],
    steps: ($, sig) => [`K = ${$.s}√(π × ${$.a / 1000}) = ${sig($.s * sqrt((PI * $.a) / 1000))} MPa√m`, `σ = ${$.s}√(${$.a}/${$.a2}) = ${sig($.s * sqrt($.a / $.a2))} MPa`],
    second: ($) => { const K = root((k) => ((k / $.s) ** 2 / PI) * 1000 - $.a, 0.1, 500); return { K, s: K / sqrt((PI * $.a2) / 1000) }; },
    cases: [kase('10 mm at 240', { a: 10, s: '240', a2: 2.5 }, { K: 42.5, s: 480 })],
  }),

  // 5.3 Fatigue life
  problem({
    id: 'u4.17.straight-line', title: 'Read a life from two tests', ...base(...LIFE),
    vars: { L: choice(...Object.entries(LINES).map(([k, v]) => [k, `one breaks after ${words(v.N1)} cycles at ${v.S1} MPa, and one after ${words(v.N2)} cycles at ${v.S2} MPa`])), S: range(300, 400, 10, 'MPa') },
    valid: ($) => $.S < LINES[$.L].S1 && $.S !== LINES[$.L].S2,
    text: (T) => `Two smooth bars of one alloy are bent back and forth: ${T.L}. Between them the life follows S = A/N^b, a straight line on log axes. Find b. How many cycles does a bar last at ${T.S} MPa, if the line goes on that far?`,
    parts: [
      num('b', ($) => slope(LINES[$.L]), '', { label: 'b', traps: [[($) => 1 / slope(LINES[$.L]), 'Turn it over: b is the change in log S over the change in log N.'], [($) => log10(LINES[$.L].S1 - LINES[$.L].S2) / log10(LINES[$.L].N2 / LINES[$.L].N1), 'Divide the stresses before taking the logarithm.']] }),
      num('N', lifeFrom, 'cycles', { label: 'life', tol: 0.05, traps: [[($) => { const L = LINES[$.L]; return L.N1 + ((L.N2 - L.N1) * (L.S1 - $.S)) / (L.S1 - L.S2) ; }, 'The line is straight on log axes, not on plain ones.'], [($) => { const L = LINES[$.L]; return L.N1 * ($.S / L.S1) ** (1 / slope(L)); }, 'A smaller stress gives a longer life.']] }),
    ],
    level: 2,
    hints: ['b = log(S₁/S₂)/log(N₂/N₁).', 'N = N₁(S₁/S)^(1/b), where the raised part is one over b.'],
    steps: ($, sig) => { const L = LINES[$.L]; return [`b = log(${L.S1}/${L.S2})/log(${words(L.N2)}/${words(L.N1)}) = ${sig(slope(L))}`, `N = ${words(L.N1)} × (${L.S1}/${$.S}) to the power 1/b = ${sci(lifeFrom($))} cycles`]; },
    second: ($) => { const L = LINES[$.L]; const [x1, x2, y1, y2] = [L.N1, L.N2, L.S1, L.S2].map(log10); const b = (y1 - y2) / (x2 - x1); return { b, N: 10 ** (x1 + ((y1 - log10($.S)) * (x2 - x1)) / (y1 - y2)) }; },
    cases: [kase('the second pair at 330', { L: 'b', S: 330 }, { b: 0.1041, N: 101360 })],
  }),
  problem({
    id: 'u4.18.mean', title: 'A bolt that is already tight', ...base(...LIFE),
    vars: { lo: range(0, 300, 50, 'MPa'), hi: choice(['400', '400 MPa'], ['500', '500 MPa'], ['550', '550 MPa']) },
    valid: ($) => $.hi > $.lo + 90 && abs(goodman({ hi: Number($.hi), lo: $.lo }).z - 350) > 8,
    text: (T) => `The stress in a steel part goes from ${T.lo} MPa to ${T.hi} and back, for ever. The steel breaks at 800 MPa in one pull. Swinging about zero, it lasts for ever below an amplitude of 350 MPa. Find the mean and the amplitude. Then find the amplitude about zero that does the same harm, by Goodman’s rule: divide by 1 − (mean over 800). Does the part last?`,
    parts: [
      num('m', ($) => (Number($.hi) + $.lo) / 2, 'MPa', { label: 'mean', traps: [[($) => (Number($.hi) - $.lo) / 2, 'That is the amplitude. The mean is half of the sum.'], [($) => Number($.hi) - $.lo, 'That is the whole range.']] }),
      num('z', ($) => goodman({ hi: Number($.hi), lo: $.lo }).z, 'MPa', { label: 'amplitude about zero', traps: [[($) => { const g = goodman({ hi: Number($.hi), lo: $.lo }); return g.a * (1 - g.m / 800); }, 'A mean pull does harm, so the equal amplitude is larger. Divide.'], [($) => { const g = goodman({ hi: Number($.hi), lo: $.lo }); return (2 * g.a) / (1 - g.m / 800); }, 'The amplitude is half of the range.']] }),
      pick('ok', 'the part', [
        ['yes', 'lasts', 'Its equal amplitude is under 350 MPa.'],
        ['no', 'breaks in time', 'Its equal amplitude is over 350 MPa, so it has a finite life.'],
      ], ($) => (goodman({ hi: Number($.hi), lo: $.lo }).z < 350 ? 'yes' : 'no')),
    ],
    level: 2,
    hints: ['The mean is half of the sum. The amplitude is half of the difference.', 'Divide the amplitude by 1 − mean/800, then compare with 350.'],
    steps: ($, sig) => { const g = goodman({ hi: Number($.hi), lo: $.lo }); return [`Mean ${sig(g.m)} MPa, amplitude ${sig(g.a)} MPa.`, `${sig(g.a)}/(1 − ${sig(g.m)}/800) = ${sig(g.z)} MPa, against 350.`]; },
    // The straight line from (800, 0) through the point (mean, amplitude) meets the mean = 0 axis at the same value.
    second: ($) => { const hi = Number($.hi); const m = $.lo + (hi - $.lo) / 2; const a = hi - m; const z = root((y) => y - a - (y * m) / 800, 0, 5000); return { m, z, ok: z < 350 ? 'yes' : 'no' }; },
    cases: [kase('100 to 500', { lo: 100, hi: '500' }, { m: 300, z: 320, ok: 'yes' })],
  }),
  problem({
    id: 'u4.19.miner', title: 'Three kinds of bump', ...base(...LIFE),
    vars: { b: choice(...Object.entries(BLOCK).map(([k, v]) => [k, `${v.text}, it takes ${v.n[0]} large load${v.n[0] > 1 ? 's' : ''}, ${v.n[1]} middling ones and ${words(v.n[2])} small ones. It would last ${words(v.N[0])} of the large, ${words(v.N[1])} of the middling or ${words(v.N[2])} of the small alone`])), sf: range(2, 5, 1, '') },
    text: (T) => `This is ${T.b}. Suppose each load uses up its own share of the life. How much of the life does one such round use, in parts per million? How many rounds until it breaks? If you retire it ${T.sf} times sooner than that, after how many rounds?`,
    parts: [
      num('d', ($) => 1e6 * harm($), 'parts per million', { label: 'used in one round', traps: [[($) => 1e6 * (BLOCK[$.b].n.reduce((s, n) => s + n, 0) / BLOCK[$.b].N.reduce((s, n) => s + n, 0)), 'Divide first and then add. Each kind of load has its own life.'], [($) => (1e6 * BLOCK[$.b].n[0]) / BLOCK[$.b].N[0], 'The middling and the small loads use up life too.']] }),
      num('r', ($) => 1 / harm($) / $.sf, 'rounds', { label: 'retire after', traps: [[($) => 1 / harm($), 'That is when it breaks. Retire it sooner.'], [($) => $.sf / harm($), 'Divide by the safety factor.']] }),
    ],
    level: 2,
    hints: ['A load that would break it after N cycles uses 1/N of the life each time.', 'Add n/N for the three kinds. It breaks when the total is 1.'],
    steps: ($, sig) => [`Σ n/N = ${sig(1e6 * harm($))} parts per million`, `1/that = ${sig(1 / harm($))} rounds, and over ${$.sf} it is ${sig(1 / harm($) / $.sf)}.`],
    second: ($) => { const { n, N } = BLOCK[$.b]; const all = N[0] * N[1] * N[2]; const top = n[0] * N[1] * N[2] + n[1] * N[0] * N[2] + n[2] * N[0] * N[1]; return { d: (1e6 * top) / all, r: all / top / $.sf }; },
    cases: [kase('the truck', { b: 'truck', sf: 3 }, { d: 1500, r: 222.2 })],
  }),
  problem({
    id: 'u4.20.for-ever', title: 'Can it run for ever?', kind: 'conceptual', ...base(...LIFE),
    vars: { m: choice(['steel', 'a tempered steel, whose life line goes level at 350 MPa after a million cycles. The amplitude is 250 MPa'], ['al', 'an aluminum alloy, whose line keeps sloping down: 150 MPa at a million cycles, 115 at ten million. The amplitude is 100 MPa'], ['rust', 'a tempered steel, whose line in clean air goes level at 350 MPa. The amplitude is 250 MPa, and the shaft is wet with salt water']) },
    text: (T) => `A pump shaft turns 1500 times a minute, all year, which is about 800 million cycles. It is made of ${T.m}. Can you count on it to run for ever?`,
    parts: [pick('w', 'the shaft', [
      ['steel', 'can run for ever: it is below the level part of the line', 'Below its fatigue limit no crack in smooth steel gets going.'],
      ['al', 'has a finite life: this line never goes level', 'Aluminum has no fatigue limit, so any amplitude breaks it in the end. Retire it at a set number of cycles.'],
      ['rust', 'cannot be counted on: the limit was measured in clean air', 'Rust pits the surface and starts cracks, and the level part of the line goes away.'],
      ['yield', 'is safe because the stress is below yield', 'Fatigue breaks parts far below yield.'],
    ], ($) => $.m)],
    level: 1,
    hints: ['Does this line go level?', 'If it does, is the shaft in the same state as the bars that were tested?'],
    steps: ($) => [{ steel: '250 MPa is under the 350 MPa limit, and the surface is clean.', al: 'At 100 MPa the line gives a life of tens of millions of cycles, and the shaft needs 800 million.', rust: 'The limit no longer holds once the surface is pitted.' }[$.m]],
    second: ($) => { if ($.m === 'rust') return { w: 'rust' }; const b = log(150 / 115) / log(10); return { w: $.m === 'al' && 1e6 * (150 / 100) ** (1 / b) < 8e8 ? 'al' : 'steel' }; },
    cases: [kase('aluminum', { m: 'al' }, { w: 'al' })],
  }),
  problem({
    id: 'u4.21.surface', title: 'Where the crack starts', kind: 'conceptual', ...base(...LIFE),
    vars: { fix: choice(['peen', 'firing small steel balls at its surface, which squeezes the skin'], ['polish', 'polishing out the marks of the lathe'], ['fillet', 'cutting a larger radius where its two widths meet'], ['thick', 'leaving the marks and the corner alone, and drilling a hole down its middle to save weight']) },
    text: (T) => `A turning shaft is bent as it turns. Its life is to be made longer by ${T.fix}. What does that do?`,
    parts: [pick('w', 'it', [
      ['peen', 'leaves the skin in compression, so a crack there is held shut', 'A crack grows only while it is pulled open. The squeeze takes away part of each pull.'],
      ['polish', 'takes away the notches where cracks begin', 'Each tool mark is a small notch at the place where the stress is largest.'],
      ['fillet', 'lowers the peak stress at the corner', 'The peak goes as 1 + 2√(a/ρ), so a larger radius means less stress there.'],
      ['thick', 'does almost nothing for its life', 'The middle of a bent shaft carries hardly any stress. The cracks start at the skin.'],
    ], ($) => $.fix)],
    level: 1,
    hints: ['Where in a bent shaft is the stress largest?', 'Ask what the change does at that place.'],
    steps: () => ['Bending stress is largest at the skin, so that is where the cracks start and where a change counts.'],
    second: ($) => { const bend = (r) => r; return { w: bend(0) < 0.01 * bend(1) ? $.fix : 'none' }; },
    cases: [kase('shot peening', { fix: 'peen' }, { w: 'peen' })],
  }),

  // 5.4 Crack growth and inspection
  problem({
    id: 'u4.22.inspect', title: 'How long until the next inspection?', ...base(...GROW),
    vars: { ds: range(80, 160, 10, 'MPa'), see: choice(['3', '3 mm deep'], ['5', '5 mm deep'], ['8', '8 mm deep']), per: range(200, 1000, 200, 'cycles') },
    text: (T) => `A steel part is pulled from 0 to ${T.ds} MPa in each cycle, for ${T.per} cycles a day. An inspector finds any edge crack at least ${T.see}. The crack grows by 10⁻¹¹(ΔK)³ metres a cycle, with ΔK = 1.12Δσ√(πa) in MPa√m, and it runs when K reaches 60. How deep is it when it runs? How many cycles are there between the first chance to find it and the break? How many days apart should inspections be, to give two chances?`,
    parts: [
      num('a', ($) => deepest($.ds), 'mm', { label: 'runs at', traps: [[($) => deepest($.ds) * 1.12 ** 2, 'Include the 1.12 of an edge crack.'], [($) => deepest($.ds) * PI, 'Divide by π.']] }),
      num('N', ($) => cyclesBetween($.ds, $.see, deepest($.ds)), 'cycles', { label: 'time to find it', tol: 0.03, traps: [[($) => cyclesBetween($.ds, $.see, 1e9), 'The crack runs at a finite depth. Take away the second term.'], [($) => cyclesBetween($.ds, $.see, deepest($.ds)) / 2, 'The integral of a to the power −3/2 brings a 2.']] }),
      num('d', ($) => cyclesBetween($.ds, $.see, deepest($.ds)) / 2 / $.per, 'days', { label: 'inspect every', tol: 0.03, traps: [[($) => cyclesBetween($.ds, $.see, deepest($.ds)) / $.per, 'That gives one chance. Halve it for two.'], [($) => (2 * cyclesBetween($.ds, $.see, deepest($.ds))) / $.per, 'Two chances means twice as often.']] }),
    ],
    level: 3,
    hints: ['It runs when 1.12Δσ√(πa) = 60.', 'N = 2(1/√a₁ − 1/√a₂)/(C(1.12Δσ√π)³), with the depths in metres.', 'Two chances in N cycles means inspections N/2 apart.'],
    steps: ($, sig) => { const [a, N] = [deepest($.ds), cyclesBetween($.ds, $.see, deepest($.ds))]; return [`a = (60/(1.12 × ${$.ds}))²/π = ${sig(a)} mm`, `From ${$.see} mm to ${sig(a)} mm takes ${sci(N)} cycles.`, `Half of that, at ${$.per} a day, is ${sig(N / 2 / $.per)} days.`]; },
    second: ($) => { const a = root((x) => dKof($.ds, x) - 60, 0.1, 1e4); const N = bySimpson($.ds, Number($.see), a); return { a, N, d: N / (2 * $.per) }; },
    cases: [kase('100 MPa, 5 mm', { ds: 100, see: '5', per: 1000 }, { a: 91.35, N: 277000, d: 138.5 })],
  }),
  problem({
    id: 'u4.23.one-cycle', title: 'One cycle’s growth', ...base(...GROW, 'paris'),
    vars: { ds: range(80, 200, 20, 'MPa'), a: choice(['2', '2 mm'], ['4', '4 mm'], ['8', '8 mm']) },
    text: (T) => `An edge crack ${T.a} deep in a steel part is pulled from 0 to ${T.ds} MPa and let go. Find ΔK, with ΔK = 1.12Δσ√(πa). The crack grows by 10⁻¹¹(ΔK)³ metres. How far is that, in nm?`,
    parts: [
      num('K', ($) => dKof($.ds, $.a), 'MPa√m', { label: 'ΔK', traps: [[($) => dKof($.ds, $.a) / 1.12, 'Include the 1.12 of an edge crack.'], [($) => dKof($.ds, $.a) * sqrt(1000), 'Put the depth in metres.']] }),
      num('g', ($) => 0.01 * dKof($.ds, $.a) ** 3, 'nm', { label: 'growth', tol: 0.03, traps: [[($) => 0.01 * dKof($.ds, $.a), 'Cube ΔK.'], [($) => 0.01 * (dKof($.ds, $.a) / 1.12) ** 3, 'Use the ΔK of an edge crack, with its 1.12.']] }),
    ],
    level: 1,
    hints: ['Put the depth in metres.', '10⁻¹¹ m is 0.01 nm.'],
    steps: ($, sig) => [`ΔK = 1.12 × ${$.ds} × √(π × ${$.a / 1000}) = ${sig(dKof($.ds, $.a))} MPa√m`, `0.01 × ${sig(dKof($.ds, $.a))}³ = ${sig(0.01 * dKof($.ds, $.a) ** 3)} nm`],
    sim: { scenario: 'fifth', setup(s, $) { Object.assign(s, { ds: $.ds, a0mm: Number($.a), u: 0 }); }, read: (c) => ({ K: c.dK, g: c.rate * 1e9 }) },
    cases: [kase('100 MPa, 4 mm', { ds: 100, a: '4' }, { K: 12.56, g: 19.8 })],
  }),
  problem({
    id: 'u4.24.derive-life', title: 'Derive the life of a small crack', guided: false, ...base(...GROW),
    vars: { a: range(0.5, 3, 0.5, 'mm'), use: choice(['80', 'a crane beam, at 80 MPa'], ['120', 'a crank, at 120 MPa'], ['150', 'a spring clip, at 150 MPa']) },
    text: (T) => String.raw`A crack grows by $da/dN = Ba^{3/2}$, where $B$ is a constant for one part and one load. It starts at depth $b$ and breaks the part when it is far deeper than that. Find the life $N$ as a formula in $B$ and $b$, taking the final depth as endless. Then find it for ${T.use}, with b = ${T.a} mm and $B = 10^{-11}(1.12\,\Delta\sigma\sqrt\pi)^3$ in metres and MPa.`,
    derive: ($) => ({ B: 1e-11 * (1.12 * Number($.use) * sqrt(PI)) ** 3, b: $.a / 1000 }),
    parts: [
      sym('f', '2/(B*sqrt(b))', { B: '', b: '' }, ($) => 2 / ($.B * sqrt($.b)), { label: 'N, as a formula' }),
      num('N', ($) => 2 / ($.B * sqrt($.b)), 'cycles', { label: 'the life', tol: 0.03, traps: [[($) => 1 / ($.B * sqrt($.b)), 'The integral of a to the power −3/2 is −2 over the root of a.'], [($) => 2 / ($.B * sqrt($.a)), 'Put b in metres.']] }),
    ],
    level: 3,
    hints: ['Put all the a on one side: a to the power −3/2, times da, is B dN.', 'Its integral is −2/√a.', 'At an endless depth 1/√a is nothing.'],
    steps: ($, sig) => [String.raw`$\displaystyle\int_b^\infty a^{-3/2}\,da = \dfrac{2}{\sqrt b} = BN$, so $N = \dfrac{2}{B\sqrt b}$`, `B = ${sig($.B)} per √m, so N = ${sci(2 / ($.B * sqrt($.b)))} cycles.`],
    second: ($) => ({ N: bySimpson(Number($.use), $.a, $.a * 1e10, 20000) }),
    cases: [kase('1 mm at 80', { a: 1, use: '80' }, { N: 1.5792e6 })],
  }),
  problem({
    id: 'u4.25.striae', title: 'Read the marks on a broken part', ...base(...GROW),
    vars: { v: choice(...Object.entries(STRIAE).map(([k, v]) => [k, `Where ΔK was ${v.k1} MPa√m the marks are ${v.r1} µm apart. Where it was ${v.k2} they are ${v.r2} µm apart`])), k: range(16, 26, 2, 'MPa√m') },
    text: (T) => `Under a microscope the face of a broken part shows fine lines, one for each cycle. ${T.v}. The growth law is da/dN = C(ΔK)^m. Find m. How far apart are the lines where ΔK was ${T.k} MPa√m?`,
    parts: [
      num('m', ($) => mOf(STRIAE[$.v]), '', { label: 'm', traps: [[($) => 1 / mOf(STRIAE[$.v]), 'Turn it over: the growths go on top.'], [($) => STRIAE[$.v].r2 / STRIAE[$.v].r1 / (STRIAE[$.v].k2 / STRIAE[$.v].k1), 'Take the logarithm of each ratio before you divide.']] }),
      num('g', ($) => STRIAE[$.v].r1 * ($.k / STRIAE[$.v].k1) ** mOf(STRIAE[$.v]), 'µm', { label: 'lines apart', tol: 0.04, traps: [[($) => STRIAE[$.v].r1 + ((STRIAE[$.v].r2 - STRIAE[$.v].r1) * ($.k - STRIAE[$.v].k1)) / (STRIAE[$.v].k2 - STRIAE[$.v].k1), 'The growth is a power of ΔK, not a straight line.'], [($) => (STRIAE[$.v].r1 * $.k) / STRIAE[$.v].k1, 'Raise the ratio of the ΔK to the power m.']] }),
    ],
    level: 2,
    hints: ['Divide the law at the two places. C goes.', 'm = log(growth ratio)/log(ΔK ratio).'],
    steps: ($, sig) => { const v = STRIAE[$.v]; return [`m = log(${v.r2}/${v.r1})/log(${v.k2}/${v.k1}) = ${sig(mOf(v))}`, `${v.r1} × (${$.k}/${v.k1}) to the power m = ${sig(v.r1 * ($.k / v.k1) ** mOf(v))} µm`]; },
    second: ($) => { const v = STRIAE[$.v]; const m = root((x) => (v.k2 / v.k1) ** x - v.r2 / v.r1, 0.1, 10); const C = v.r2 / v.k2 ** m; return { m, g: C * $.k ** m }; },
    cases: [kase('the first pair at 20', { v: 'a', k: 20 }, { m: 3, g: 0.0948 })],
  }),
  problem({
    id: 'u4.26.face', title: 'What the broken face says', kind: 'conceptual', ...base(...GROW),
    vars: { see: choice(['large', 'Smooth curved marks cover nine tenths of it. The rough torn part is small'], ['small', 'Smooth curved marks cover a small corner of it. The rough torn part is most of the face'], ['none', 'It is dull and stretched all over, and the metal beside it has necked. There are no curved marks']) },
    text: (T) => `You are handed a broken steel shaft and look at its face. ${T.see}. What happened?`,
    parts: [pick('w', 'the shaft', [
      ['large', 'cracked slowly under a light load', 'It broke only when little sound metal was left, so the load was small for its size.'],
      ['small', 'cracked slowly under a heavy load', 'A short crack was enough to break it, so the stress was high or the metal was not tough.'],
      ['none', 'was pulled too hard, once', 'Metal that necks has yielded. Fatigue leaves almost no stretch.'],
    ], ($) => $.see)],
    level: 2,
    hints: ['The marks show how far the crack had grown before the end.', 'The larger the load, the shorter the crack that breaks it.'],
    steps: () => ['The crack runs at a = (toughness over 1.12σ)²/π. A deep crack at the end means a small σ.'],
    second: ($) => ({ w: $.see === 'none' ? 'none' : deepest(100) > deepest(300) ? $.see : 'none' }),
    cases: [kase('mostly marks', { see: 'large' }, { w: 'large' })],
  }),

  // 5.5 Creep
  problem({
    id: 'u4.27.power', title: 'Find the power from two tests', ...base(...CREEP),
    vars: { v: choice(...Object.entries(TESTS).map(([k, v]) => [k, `${v.r1} × 10⁻⁸ per second at ${v.s1} MPa, and ${v.r2} × 10⁻⁸ at ${v.s2} MPa`])), s: range(110, 145, 5, 'MPa') },
    text: (T) => `Two creep tests at one temperature give steady rates of ${T.v}. The rate goes as σ to the power n. Find n. What is the steady rate at ${T.s} MPa, in 10⁻⁸ per second?`,
    parts: [
      num('n', ($) => nOf(TESTS[$.v]), '', { label: 'n', traps: [[($) => 1 / nOf(TESTS[$.v]), 'Turn it over: the rates go on top.'], [($) => TESTS[$.v].r2 / TESTS[$.v].r1 / (TESTS[$.v].s2 / TESTS[$.v].s1), 'Take the logarithm of each ratio before you divide.']] }),
      num('r', ($) => TESTS[$.v].r1 * ($.s / TESTS[$.v].s1) ** nOf(TESTS[$.v]), '× 10⁻⁸ /s', { label: 'steady rate', tol: 0.04, traps: [[($) => TESTS[$.v].r1 + ((TESTS[$.v].r2 - TESTS[$.v].r1) * ($.s - TESTS[$.v].s1)) / (TESTS[$.v].s2 - TESTS[$.v].s1), 'The rate is a power of the stress, not a straight line.'], [($) => (TESTS[$.v].r1 * $.s) / TESTS[$.v].s1, 'Raise the ratio of the stresses to the power n.']] }),
    ],
    level: 2,
    hints: ['Divide the two rates. The heat term is the same in both, so it goes.', 'n = log(rate ratio)/log(stress ratio).'],
    steps: ($, sig) => { const v = TESTS[$.v]; return [`n = log(${v.r2}/${v.r1})/log(${v.s2}/${v.s1}) = ${sig(nOf(v))}`, `${v.r1} × (${$.s}/${v.s1}) to the power n = ${sig(v.r1 * ($.s / v.s1) ** nOf(v))}`]; },
    second: ($) => { const v = TESTS[$.v]; const n = root((x) => (v.s2 / v.s1) ** x - v.r2 / v.r1, 0.1, 12); return { n, r: v.r2 * ($.s / v.s2) ** n }; },
    cases: [kase('the first pair at 130', { v: 'a', s: 130 }, { n: 5, r: 1.114 })],
  }),
  problem({
    id: 'u4.28.hottest', title: 'How hot may the blade run?', ...base('5.5', ['creep'], ['creep', 'arrhenius']),
    vars: { s: choice(['120', '120 MPa'], ['160', '160 MPa'], ['220', '220 MPa']), h: range(1000, 10000, 1000, 'hours') },
    text: (T) => `A nickel alloy blade carries ${T.s}. It may stretch by 1% in ${T.h} hours, all of it at the steady rate. What rate is that, in 10⁻¹⁰ per second? The rate is Aσ⁵exp(−Q/RT), with A = 2.82 × 10⁻⁶ per second (σ in MPa), Q = 300 kJ/mol and R = 8.314 J/(mol K). How hot may it run, in °C?`,
    parts: [
      num('r', ($) => 0.01 / ($.h * 3600) / 1e-10, '× 10⁻¹⁰ /s', { label: 'rate', traps: [[($) => 0.01 / $.h / 1e-10, 'Turn the hours into seconds.'], [($) => 1 / ($.h * 3600) / 1e-10, 'One percent is 0.01.']] }),
      num('T', ($) => 300e3 / (8.314 * log((2.82e-6 * Number($.s) ** 5 * $.h * 3600) / 0.01)) - 273.15, '°C', { label: 'hottest', tol: 0.006, traps: [[($) => 300e3 / (8.314 * log((2.82e-6 * Number($.s) ** 5 * $.h * 3600) / 0.01)), 'That is in kelvin.'], [($) => 300e3 / (8.314 * log10((2.82e-6 * Number($.s) ** 5 * $.h * 3600) / 0.01)) - 273.15, 'Use the natural logarithm.']] }),
    ],
    level: 3,
    hints: ['The rate is the strain over the time in seconds.', 'Divide by Aσ⁵ and take the natural logarithm.', 'T = Q/(R ln(Aσ⁵/rate)), in kelvin.'],
    steps: ($, sig) => { const r = 0.01 / ($.h * 3600); const top = 2.82e-6 * Number($.s) ** 5; return [`Rate = 0.01/(${$.h} × 3600) = ${sci(r)} per second`, `Aσ⁵ = ${sci(top)} per second`, `T = 300,000/(8.314 ln(${sci(top / r)})) = ${sig(300e3 / (8.314 * log(top / r)))} K`]; },
    second: ($) => { const want = 0.01 / ($.h * 3600); return { r: want * 1e10, T: root((TC) => creepClosed({ TC, sigma: Number($.s) }).rate - want, 300, 1500) }; },
    cases: [kase('160 MPa for 5000 h', { s: '160', h: 5000 }, { r: 5.556, T: 789.2 })],
  }),
  problem({
    id: 'u4.29.grains', title: 'Fine grains, cold and hot', kind: 'conceptual', ...base(...CREEP),
    vars: { job: choice(['cold', 'a bracket that works at 20 °C and must not yield'], ['hot', 'a turbine blade that works at 1000 °C and must not stretch'], ['shape', 'a sheet that will be stretched slowly over a mould at 900 °C, and should flow as easily as it can']) },
    text: (T) => `You are choosing the grain size of a metal for ${T.job}. Which grains do you want?`,
    parts: [
      pick('g', 'choose', [
        ['fine', 'fine grains', 'Cold, boundaries stop slip. Hot, they let grains slide, which helps if you want the metal to flow.'],
        ['one', 'one single grain', 'Hot, atoms move fast along grain boundaries and the grains slide. With no boundaries that way to creep is gone.'],
      ], ($) => ($.job === 'hot' ? 'one' : 'fine')),
      pick('w', 'because at that temperature a grain boundary', [
        ['wall', 'stands in the way of dislocations', 'Cold, slip cannot cross from one grain into the next.'],
        ['path', 'is an easy road for atoms, so grains slide along it', 'Atoms at a boundary are loosely packed and move far faster than inside a grain.'],
      ], ($) => ($.job === 'cold' ? 'wall' : 'path')),
    ],
    level: 1,
    hints: ['Compare the temperature with the melting point.', 'Unit 3 used boundaries to stop slip. What else can happen at a boundary once atoms move?'],
    steps: ($) => [{ cold: 'Cold, finer grains mean a higher yield strength.', hot: 'Hot, boundaries are the weak part, so the best blades are single crystals.', shape: 'Hot and slow, fine grains slide past each other, and the sheet flows.' }[$.job]],
    second: ($) => { const T = { cold: 293, hot: 1273, shape: 1173 }[$.job]; const hot = T / 1700 > 0.4; return { g: hot && $.job === 'hot' ? 'one' : 'fine', w: hot ? 'path' : 'wall' }; },
    cases: [kase('the blade', { job: 'hot' }, { g: 'one', w: 'path' })],
  }),
  problem({
    id: 'u4.30.how-hot', title: 'Is it hot for this metal?', ...base(...CREEP),
    vars: { m: choice(...Object.entries(MELT).map(([k, v]) => [k, v.text])), y: range(5, 50, 5, 'years') },
    text: (T) => `Consider ${T.m}, under its own steady load for ${T.y} years. Metals creep above about 0.4 of their melting temperature, in kelvin. Lead melts at 601 K, tungsten at 3695 K, aluminum at 933 K, this solder at 456 K and iron at 1811 K. At what share of its melting temperature does this metal work? Should you design for creep?`,
    parts: [
      num('f', ($) => (MELT[$.m].at + 273.15) / MELT[$.m].Tm, '', { label: 'share', traps: [[($) => MELT[$.m].at / MELT[$.m].Tm, 'Put the working temperature in kelvin.'], [($) => MELT[$.m].at / (MELT[$.m].Tm - 273.15), 'Both must be in kelvin. A ratio of °C means nothing.']] }),
      pick('c', 'design for creep', [
        ['yes', 'yes', 'It works above 0.4 of its melting temperature, so atoms move enough for it to creep over years.'],
        ['no', 'no', 'It works well below 0.4 of its melting temperature, so its creep is too slow to matter.'],
      ], ($) => ((MELT[$.m].at + 273.15) / MELT[$.m].Tm > 0.4 ? 'yes' : 'no')),
    ],
    level: 1,
    hints: ['Add 273 to the working temperature.', 'Divide by the melting temperature and compare with 0.4.'],
    steps: ($, sig) => [`(${MELT[$.m].at} + 273)/${MELT[$.m].Tm} = ${sig((MELT[$.m].at + 273.15) / MELT[$.m].Tm)}`],
    second: ($) => { const { Tm, at } = MELT[$.m]; const line = 0.4 * Tm - 273.15; return { f: 0.4 + (at - line) / Tm, c: at > line ? 'yes' : 'no' }; },
    cases: [kase('the lead pipe', { m: 'lead', y: 20 }, { f: 0.488, c: 'yes' })],
  }),

  // 5.6 Creep life
  problem({
    id: 'u4.31.short-test', title: 'A short hot test for a long cool life', ...base(...LAST),
    vars: { x: choice(...Object.entries(LMTEST).map(([k, v]) => [k, v.text])), T: range(780, 860, 10, '°C') },
    text: (T) => `At one stress a test bar ${T.x}. Larson and Miller’s number is P = T(20 + log t), with T in kelvin, t in hours and the logarithm to base 10. At one stress it is the same for every temperature. Find P. How many hours does the same alloy last at ${T.T} °C, at that stress?`,
    parts: [
      num('P', LMP, 'K', { label: 'P', tol: 0.005, traps: [[($) => LMTEST[$.x].T * (20 + log10(LMTEST[$.x].h)), 'Put the temperature in kelvin.'], [($) => (LMTEST[$.x].T + 273.15) * (20 + log(LMTEST[$.x].h)), 'Use the logarithm to base 10.']] }),
      num('t', ($) => 10 ** (LMP($) / ($.T + 273.15) - 20), 'hours', { label: 'life', tol: 0.05, traps: [[($) => 10 ** ((LMTEST[$.x].T * (20 + log10(LMTEST[$.x].h))) / $.T - 20), 'Put both temperatures in kelvin.'], [($) => (LMTEST[$.x].h * (LMTEST[$.x].T + 273.15)) / ($.T + 273.15), 'The life does not go in step with the temperature. Solve P = T(20 + log t) for t.']] }),
    ],
    level: 2,
    hints: ['Add 273.15 to each temperature.', 'log t = P/T − 20.'],
    steps: ($, sig) => { const q = LMTEST[$.x]; return [`P = ${sig(q.T + 273.15)} × (20 + log ${q.h}) = ${sig(LMP($))} K`, `log t = ${sig(LMP($))}/${sig($.T + 273.15)} − 20 = ${sig(LMP($) / ($.T + 273.15) - 20)}, so t = ${sig(10 ** (LMP($) / ($.T + 273.15) - 20))} hours`]; },
    second: ($) => { const q = LMTEST[$.x]; const P = (q.T + 273.15) * log10(1e20 * q.h); return { P, t: exp(root((y) => ($.T + 273.15) * (20 + y / log(10)) - P, -20, 60)) }; },
    cases: [kase('120 h at 950, used at 850', { x: 'a', T: 850 }, { P: 27006, t: 11092 })],
  }),
  problem({
    id: 'u4.32.pick-test', title: 'How hot must the test be?', ...base(...LAST),
    vars: { h: choice(['20000', '20,000 hours'], ['50000', '50,000 hours'], ['100000', '100,000 hours']), T: range(700, 800, 20, '°C'), t: range(100, 500, 100, 'hours') },
    text: (T) => `A blade must last ${T.h} at ${T.T} °C. You cannot wait that long. You have ${T.t} hours for a test at the same stress. How hot must the test be, in °C, to use up the same P = T(20 + log t)? Use kelvin, hours and the logarithm to base 10.`,
    parts: [num('T', ($) => (($.T + 273.15) * (20 + log10(Number($.h)))) / (20 + log10($.t)) - 273.15, '°C', { label: 'test at', tol: 0.006, traps: [[($) => (($.T + 273.15) * (20 + log10(Number($.h)))) / (20 + log10($.t)), 'That is in kelvin.'], [($) => ($.T * (20 + log10(Number($.h)))) / (20 + log10($.t)), 'Put the service temperature in kelvin first.']] })],
    level: 2,
    hints: ['Find P for the service.', 'Divide P by 20 + log t for the test, then go back to °C.'],
    steps: ($, sig) => { const P = ($.T + 273.15) * (20 + log10(Number($.h))); return [`P = ${sig($.T + 273.15)} × (20 + log ${$.h}) = ${sig(P)} K`, `T = ${sig(P)}/(20 + log ${$.t}) = ${sig(P / (20 + log10($.t)))} K`]; },
    second: ($) => { const P = ($.T + 273.15) * (20 + log10(Number($.h))); return { T: root((TC) => (TC + 273.15) * (20 + log10($.t)) - P, 100, 3000) }; },
    cases: [kase('100,000 h at 740', { h: '100000', T: 740, t: 100 }, { T: 878.2 })],
  }),
  problem({
    id: 'u4.33.two-speeds', title: 'Take-off and cruise', ...base(...LAST),
    vars: { hot: choice(['400', '400 hours if it always ran at take-off heat'], ['800', '800 hours if it always ran at take-off heat'], ['1500', '1,500 hours if it always ran at take-off heat']), cool: range(20000, 60000, 10000, 'hours'), p: range(2, 10, 1, '%') },
    text: (T) => `A blade would last ${T.hot}, and ${T.cool} hours if it always ran at cruise. It spends ${T.p} % of its time at take-off heat. Suppose each hour uses up its own share of the life. How many hours does the blade last? What percentage of its life is used up at take-off heat?`,
    parts: [
      num('t', ($) => 1 / ($.p / 100 / $.hot + (1 - $.p / 100) / $.cool), 'hours', { label: 'life', traps: [[($) => ($.p / 100) * $.hot + (1 - $.p / 100) * $.cool, 'Average the harm done in an hour, not the lives.'], [($) => (100 * $.hot) / $.p, 'The hours at cruise use up some life too.']] }),
      num('s', ($) => (100 * ($.p / 100 / $.hot)) / ($.p / 100 / $.hot + (1 - $.p / 100) / $.cool), '%', { label: 'used at take-off heat', traps: [[($) => Number($.p), 'That is the share of the time. An hour of take-off uses far more life.'], [($) => 100 - (100 * ($.p / 100 / $.hot)) / ($.p / 100 / $.hot + (1 - $.p / 100) / $.cool), 'That is the share used at cruise.']] }),
    ],
    level: 3,
    hints: ['An hour at a heat where the blade lasts L uses 1/L of its life.', 'In one average hour the harm is p/L₁ + (1 − p)/L₂.', 'The life is one over that.'],
    steps: ($, sig) => { const [x, y] = [$.p / 100 / $.hot, (1 - $.p / 100) / $.cool]; return [`Harm in an hour: ${sci(x)} at take-off heat and ${sci(y)} at cruise.`, `Life = 1/${sci(x + y)} = ${sig(1 / (x + y))} hours, with ${sig((100 * x) / (x + y))}% of it used at take-off heat.`]; },
    second: ($) => { const f = $.p / 100; const t = root((h) => (f * h) / Number($.hot) + ((1 - f) * h) / $.cool - 1, 1, 1e6); return { t, s: (100 * f * t) / Number($.hot) }; },
    cases: [kase('5% at 800 and 40,000', { hot: '800', cool: 40000, p: 5 }, { t: 11594, s: 72.5 })],
  }),
  problem({
    id: 'u4.34.trust', title: 'How far can you trust the test?', kind: 'conceptual', ...base(...LAST),
    vars: { t: choice(['phase', 'The test is run at 1250 °C, where some of the alloy’s hard particles dissolve. In service at 850 °C they never do'], ['stress', 'The test is run at 950 °C and at three times the service stress, and P is then used at the service stress'], ['fine', 'The test is run at 920 °C, at the service stress, where the alloy’s structure is the same as in service at 850 °C']) },
    text: (T) => `You use P = T(20 + log t) to turn a short test into a service life. ${T.t}. Can you use the result?`,
    parts: [pick('w', 'the result', [
      ['phase', 'cannot be used: the metal in the test is no longer the same metal', 'The law takes one way of creeping with one energy. If the structure changes, both change.'],
      ['stress', 'cannot be used: P belongs to one stress', 'P is the same for all temperatures at one stress. At another stress it has another value.'],
      ['fine', 'can be used, with a margin', 'The same metal creeps in the same way at both heats, only faster in the test.'],
    ], ($) => $.t)],
    level: 2,
    hints: ['What must stay the same between the test and the service?', 'Check the stress first, then the structure.'],
    steps: () => ['Heat may only speed the clock. The stress and the structure must be the same.'],
    // The rate law gives T(C + log t) = constant only for one stress and one Q.
    second: ($) => { const f = (T, s, Q) => log10(s ** 5) - Q / (8.314 * T * log(10)); const same = (s, Q) => abs(f(1123, s, Q) - f(1123, 200, 300e3)) < 1e-12; return { w: !same(200, $.t === 'phase' ? 250e3 : 300e3) ? 'phase' : !same($.t === 'stress' ? 600 : 200, 300e3) ? 'stress' : 'fine' }; },
    cases: [kase('three times the stress', { t: 'stress' }, { w: 'stress' })],
  }),
];

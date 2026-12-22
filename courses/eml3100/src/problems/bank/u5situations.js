/**
 * Unit 5 in use: add up the entropy of everything that takes part, find the ideal exit, then compare.
 * Water is IAPWS-IF97 and air is the NASA polynomials, unless a problem gives a constant specific heat.
 * Where a table serves, `alt` accepts the value read from Unit 1's steam rows or Unit 4's air rows.
 * Masses, flows, temperatures and efficiencies are chosen for the practice.
 */
import { M3_PER_GAL_US, PA_PER_PSI, W_PER_HP } from '@flux/subjects/convert.js';
import { SUPERHEAT_T_GRID, fromC, gas, isentropicT, satP, tableInterp, toC, waterP, waterTP } from '@flux/subjects/thermo';
import { AIR_ROWS, readAir } from '../../data/air-table.js';
import { celsius, choice, cite, kase, mc, num, problem, range } from '../kit.js';

const AIR = gas('air');
const [KJ, KW, KPA, MPA] = [1e3, 1e3, 1e3, 1e6];
const [C_STEEL, C_W, C_CU, C_OIL, CP, R_A, K] = [452, 4180, 387, 2100, 1005, 287, 1.4];
const [H_ICE, T_ICE] = [334e3, 273.15];
const V_LIQUID = 0.00101;
const T0 = fromC(25);
const PCT = 0.01;
const { abs, log, max, sqrt } = Math;
const apart = (list, gap = 0.02) => list.every((a, i) => list.slice(i + 1).every((b) => abs(a - b) > gap * max(abs(a), abs(b))));

/** A superheated column at one pressure, read between two rows 50 °C apart. */
const vapour = (p, T, key) => tableInterp((TT) => waterTP(TT, p)[key], SUPERHEAT_T_GRID, T);
/** The same column read backwards: `want` at the value of another column. */
function backwards(p, key, value, want) {
  const s = satP(p);
  const rows = [{ T: s.T, h: s.hg, s: s.sg }, ...SUPERHEAT_T_GRID.filter((T) => T > s.T + 1).map((T) => ({ T, ...waterTP(T, p) }))];
  const i = max(0, rows.findIndex((r) => r[key] > value) - 1);
  const [a, b] = [rows[i], rows[i + 1]];
  return a[want] + ((value - a[key]) / (b[key] - a[key])) * (b[want] - a[want]);
}
/** A sum of many thin slices: the second way to a logarithm. */
function slices(f, a, b, n = 400) {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += f(a + ((b - a) * (i + 0.5)) / n);
  return (sum * (b - a)) / n;
}
const warm = (C, T1, T2) => C * log(T2 / T1);
const lift = (rp) => rp ** ((K - 1) / K);

export default [
  problem({
    id: 'u5.6.quenched',
    title: 'The quenched part, by entropy',
    exam: 'u5', ch: '6', lab: 'equilibrium',
    src: cite('entropy-change'),
    topics: ['entropy-rest', 'entropy-liquid'],
    variety: ['unknown'],
    level: 2,
    vars: { m1: range(2, 6, 0.5, 'kg'), t1: celsius(300, 600, 10), m2: range(5, 14, 0.5, 'kg'), t2: celsius(10, 30, 5) },
    derive: ($) => {
      const [C1, C2, T1, T2] = [$.m1 * C_STEEL, $.m2 * C_W, fromC($.t1), fromC($.t2)];
      const Tf = (C1 * T1 + C2 * T2) / (C1 + C2);
      return { C1, C2, T1, T2, Tf, hot: warm(C1, T1, Tf), cold: warm(C2, T2, Tf) };
    },
    valid: ($) => $.Tf < fromC(95) && apart([-$.hot, (-$.C1 * ($.T1 - $.Tf)) / $.Tf * -1, $.C1 * log($.t1 / toC($.Tf))]) && apart([$.hot + $.cold, $.cold, $.cold - $.hot]),
    text: (T) => String.raw`A steel part of ${T.m1} kg at ${T.t1} °C is dropped into ${T.m2} kg of water at ${T.t2} °C. No heat leaves the tank. Steel has 0.452 kJ/(kg·K) and water 4.18 kJ/(kg·K). Find the entropy change of the steel, and the entropy made in all.`,
    parts: [
      num('hot', ($) => $.hot, 'J/K', { label: 'change of the steel', traps: [
        [($) => -$.C1 * log($.t1 / toC($.Tf)), 'The ratio of temperatures needs kelvin.'],
        [($) => (-$.C1 * ($.T1 - $.Tf)) / $.Tf, 'That divides all of the heat by the final temperature. Most of it left while the steel was hotter, so the logarithm is needed.'],
        [($) => -$.hot, 'The size is right. The steel cools, so its entropy falls.'],
      ] }),
      num('sgen', ($) => $.hot + $.cold, 'J/K', { label: 'entropy made', tol: 0.01, traps: [
        [($) => $.cold, 'That is what the water gains. The steel’s loss comes off it.'],
        [($) => $.cold - $.hot, 'The steel’s change is negative. Add the two changes with their signs.'],
      ] }),
    ],
    hints: ['Find the final temperature first. The first law gives it, as in Unit 2.', String.raw`$T_f = (C_1T_1 + C_2T_2)/(C_1 + C_2)$ with $C = mc$. Then $\Delta S = C\ln(T_f/T_{start})$ for each body, in kelvin.`],
    steps: ($, sig) => [
      String.raw`$T_f = (${sig($.C1)} \times ${sig($.T1)} + ${sig($.C2)} \times ${sig($.T2)})/${sig($.C1 + $.C2)} = ${sig($.Tf)}$ K.`,
      String.raw`Steel: $${sig($.C1)}\ln(${sig($.Tf)}/${sig($.T1)}) = ${sig($.hot)}$ J/K.`,
      String.raw`Water: $${sig($.C2)}\ln(${sig($.Tf)}/${sig($.T2)}) = ${sig($.cold)}$ J/K.`,
      String.raw`Together: $${sig($.hot + $.cold)}$ J/K. It is positive, as it must be.`,
    ],
    second: ($) => { const s = (C, a) => slices((T) => C / T, a, $.Tf, 4000); return { hot: s($.C1, $.T1), sgen: s($.C1, $.T1) + s($.C2, $.T2) }; },
    sim: {
      scenario: 'steel',
      setup(s, $) { Object.assign(s, { m1: $.m1, c1: C_STEEL, T1: $.T1, m2: $.m2, c2: C_W, T2: $.T2, q0: 0 }); },
      read: (c) => ({ hot: c.endHot, sgen: c.sgen }),
    },
    cases: [kase(cite('entropy-change'), { m1: 4, t1: 450, m2: 8, t2: 20 }, { hot: -1501.344, sgen: 924.49 })],
  }),

  problem({
    id: 'u5.6.coffee',
    title: 'A cup of coffee goes cold',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy-change'),
    topics: ['entropy-rest', 'entropy-liquid'],
    variety: ['configuration'],
    level: 1,
    vars: { m: range(0.2, 0.4, 0.05, 'kg'), t1: celsius(70, 95, 5), room: celsius(16, 26, 2) },
    derive: ($) => { const [C, T1, Tr] = [$.m * C_W, fromC($.t1), fromC($.room)]; const q = C * (T1 - Tr); return { C, T1, Tr, q, cup: warm(C, T1, Tr) }; },
    text: (T) => String.raw`A cup holds ${T.m} kg of coffee at ${T.t1} °C. The room is at ${T.room} °C and stays there. The coffee cools to the temperature of the room. Treat it as water with 4.18 kJ/(kg·K). Find the entropy change of the coffee, and the entropy made.`,
    parts: [
      num('cup', ($) => $.cup, 'J/K', { label: 'change of the coffee', traps: [
        [($) => -$.C * log($.t1 / $.room), 'The ratio of temperatures needs kelvin.'],
        [($) => -$.q / $.Tr, 'That is the room’s change with the sign turned round. The coffee’s own temperature moves, so it needs the logarithm.'],
        [($) => -$.cup, 'The size is right. The coffee gives heat away, so its entropy falls.'],
      ] }),
      num('sgen', ($) => $.cup + $.q / $.Tr, 'J/K', { label: 'entropy made', tol: 0.02, traps: [
        [($) => $.q / $.Tr, 'That is what the room gains. The coffee’s loss comes off it.'],
        [() => 0, 'The two changes do not cancel. The same heat counts for more in the cooler room.'],
      ] }),
    ],
    hints: ['Two things take part. One changes its temperature, and the other does not. That decides the formula for each.', String.raw`Coffee: $mc\ln(T_2/T_1)$. Room: $Q/T_{room}$, with the heat the coffee gave.`],
    steps: ($, sig) => [
      String.raw`Coffee: $${sig($.C)}\ln(${sig($.Tr)}/${sig($.T1)}) = ${sig($.cup)}$ J/K.`,
      String.raw`The heat is $${sig($.C)} \times ${$.t1 - $.room} = ${sig($.q)}$ J, so the room gains $${sig($.q)}/${sig($.Tr)} = ${sig($.q / $.Tr)}$ J/K.`,
      String.raw`Made: $${sig($.q / $.Tr)} - ${sig(-$.cup)} = ${sig($.cup + $.q / $.Tr)}$ J/K.`,
    ],
    second: ($) => ({ cup: slices((T) => $.C / T, $.T1, $.Tr, 4000), sgen: slices((T) => $.C * (1 / $.Tr - 1 / T), $.Tr, $.T1, 4000) }),
    cases: [kase(cite('entropy-change'), { m: 0.25, t1: 85, room: 22 }, { cup: -202.17, sgen: 20.88 })],
  }),

  problem({
    id: 'u5.6.ice',
    title: 'Ice melts on the counter',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy-change'),
    topics: ['entropy-rest'],
    variety: ['configuration'],
    level: 1,
    vars: { m: range(0.1, 2, 0.1, 'kg'), room: celsius(10, 32, 2) },
    derive: ($) => { const Tr = fromC($.room); const q = $.m * H_ICE; return { Tr, q, ice: q / T_ICE }; },
    text: (T) => String.raw`A bag of ${T.m} kg of ice at 0 °C melts on a counter. The room is at ${T.room} °C. Melting takes 334 kJ/kg, and the water is still at 0 °C when the last ice has gone. Find the entropy change of the ice, and the entropy made so far.`,
    parts: [
      num('ice', ($) => $.ice, 'J/K', { label: 'change of the ice', traps: [
        [($) => $.q / $.Tr, 'That uses the temperature of the room. The ice takes the heat in at 0 °C.'],
        [($) => H_ICE / T_ICE, 'That is for one kilogram. Multiply by the mass.'],
      ] }),
      num('sgen', ($) => $.ice - $.q / $.Tr, 'J/K', { label: 'entropy made', tol: 0.02, traps: [
        [($) => $.ice, 'That is the ice alone. The room gives the heat, and its entropy falls.'],
        [($) => $.ice + $.q / $.Tr, 'The room gives heat away, so its change is negative.'],
      ] }),
    ],
    hints: ['While ice melts its temperature does not move. What does that do to the sum of Q/T?', String.raw`Ice: $+mh/273.15$. Room: $-mh/T_{room}$. The same heat, at two temperatures.`],
    steps: ($, sig) => [
      String.raw`The heat is $${sig($.m)} \times 334 = ${sig($.q / KJ)}$ kJ.`,
      String.raw`Ice: $${sig($.q)}/273.15 = ${sig($.ice)}$ J/K. Room: $-${sig($.q)}/${sig($.Tr)} = -${sig($.q / $.Tr)}$ J/K.`,
      String.raw`Made: $${sig($.ice - $.q / $.Tr)}$ J/K.`,
    ],
    second: ($) => ({ ice: ($.m * H_ICE) / T_ICE, sgen: ($.m * H_ICE * ($.Tr - T_ICE)) / (T_ICE * $.Tr) }),
    cases: [kase(cite('entropy-change'), { m: 0.5, room: 26 }, { ice: 611.39, sgen: 53.14 })],
  }),

  problem({
    id: 'u5.6.two-blocks',
    title: 'The work two blocks could have given',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['entropy-rest', 'lost-work'],
    variety: ['configuration'],
    level: 3,
    vars: { m: range(1, 8, 1, 'kg'), t1: celsius(120, 320, 20), t2: celsius(0, 30, 5) },
    derive: ($) => { const [C, A, B] = [$.m * C_CU, fromC($.t1), fromC($.t2)]; const Tf = sqrt(A * B); return { C, A, B, Tf, W: C * (A + B - 2 * Tf) }; },
    valid: ($) => apart([toC($.Tf), ($.t1 + $.t2) / 2], 0.02),
    text: (T) => String.raw`Two equal copper blocks of ${T.m} kg are at ${T.t1} °C and ${T.t2} °C. Put together, they would meet half way. Instead, an ideal engine runs between them until both have the same temperature. Copper has 0.387 kJ/(kg·K). At what temperature do they end, and how much work does the engine give?`,
    parts: [
      num('Tf', ($) => toC($.Tf), '°C', { label: 'final temperature', traps: [
        [($) => ($.t1 + $.t2) / 2, 'That is where they meet when they touch. Here some of the energy leaves as work, so they end colder.'],
        [($) => sqrt($.t1 * max($.t2, 1)), 'The product of the temperatures needs kelvin.'],
      ] }),
      num('W', ($) => $.W, 'kJ', { scale: KJ, label: 'work', tol: 0.02, traps: [
        [($) => $.C * ($.A - $.Tf), 'That is the heat the hot block gives. The cold block receives part of it.'],
        [($) => ($.C * ($.A - $.B)) / 2, 'That is the heat that passes when the blocks touch. No work comes out then.'],
      ] }),
    ],
    hints: ['An ideal engine makes no entropy. So what must the two entropy changes add up to?', String.raw`$C\ln(T_f/T_1) + C\ln(T_f/T_2) = 0$, so $T_f^2 = T_1T_2$ in kelvin. The work is the energy the pair has lost.`],
    steps: ($, sig) => [
      String.raw`$T_f = \sqrt{${sig($.A)} \times ${sig($.B)}} = ${sig($.Tf)}$ K, or ${sig(toC($.Tf))} °C.`,
      String.raw`The hot block gives $${sig($.C)} \times ${sig($.A - $.Tf)} = ${sig($.C * ($.A - $.Tf))}$ J. The cold one takes $${sig($.C * ($.Tf - $.B))}$ J.`,
      String.raw`The rest is work: $${sig($.W / KJ)}$ kJ. When the blocks touch, all of this is lost.`,
    ],
    // Run the engine in small steps: each bit of heat gives work by Carnot's formula.
    second: ($) => {
      const n = 4000;
      let [A, B, W] = [$.A, $.B, 0];
      const total = log($.A / $.Tf);
      for (let i = 0; i < n; i++) { const e = Math.exp(-total / n); const [a, b] = [A * e, B / e]; W += $.C * (A - a) - $.C * (b - B); [A, B] = [a, b]; }
      return { Tf: toC((A + B) / 2), W: W / KJ };
    },
    cases: [kase(cite('entropy'), { m: 2, t1: 200, t2: 10 }, { Tf: 92.872, W: 18.773 })],
  }),

  problem({
    id: 'u5.6.boil-dry',
    title: 'At what temperature does a boiler take its heat?',
    exam: 'u5', ch: '6', lab: 'ts',
    src: cite('entropy'),
    topics: ['entropy-steam', 'tables'],
    variety: ['unknown'],
    level: 2,
    vars: { p: choice([2e6, '2 MPa'], [3e6, '3 MPa'], [4e6, '4 MPa'], [6e6, '6 MPa'], [8e6, '8 MPa'], [10e6, '10 MPa']), t2: celsius(350, 600, 10) },
    derive: ($) => { const a = satP($.p); const b = waterTP(fromC($.t2), $.p); return { a, b, T2: fromC($.t2), q: b.h - a.hf, ds: b.s - a.sf }; },
    valid: ($) => apart([$.q / $.ds, ($.a.T + $.T2) / 2, $.T2, $.a.T]),
    text: (T) => String.raw`Liquid water enters a boiler at ${T.p}, already at its boiling point. It leaves at the same pressure as steam at ${T.t2} °C. Find the heat for each kilogram, and the average temperature at which the water takes it in.`,
    parts: [
      num('q', ($) => $.q, 'kJ/kg', { scale: KJ, label: 'heat', alt: ($) => (vapour($.p, $.T2, 'h') - $.a.hf) / KJ, traps: [
        [($) => $.b.h - $.a.hg, 'That starts from dry vapour. The water comes in as liquid, so use h_f.'],
        [($) => $.a.hfg, 'That only boils the water. It is then heated on to its exit temperature.'],
      ] }),
      num('mean', ($) => $.q / $.ds, 'K', { label: 'average temperature', alt: ($) => (vapour($.p, $.T2, 'h') - $.a.hf) / (vapour($.p, $.T2, 's') - $.a.sf), traps: [
        [($) => ($.a.T + $.T2) / 2, 'That is half way between the ends. Most of the heat goes in while the water boils, so the average lies closer to that temperature.'],
        [($) => $.T2, 'That is only the last of the heat. The rest went in colder.'],
      ] }),
    ],
    hints: ['On the T–s diagram the heat is an area. What do you divide it by to get its average height?', String.raw`$q = h_2 - h_f$ and $\bar T = q/(s_2 - s_f)$. Take the liquid from the saturated table, and the steam from the superheated one.`],
    steps: ($, sig) => [
      String.raw`In: $h_f = ${sig($.a.hf / KJ)}$ kJ/kg and $s_f = ${sig($.a.sf / KJ)}$ kJ/(kg·K). Out: $h = ${sig($.b.h / KJ)}$ and $s = ${sig($.b.s / KJ)}$.`,
      String.raw`$q = ${sig($.q / KJ)}$ kJ/kg, and $\Delta s = ${sig($.ds / KJ)}$ kJ/(kg·K).`,
      String.raw`$\bar T = ${sig($.q / KJ)}/${sig($.ds / KJ)} = ${sig($.q / $.ds)}$ K. The water boils at ${sig($.a.T)} K, so the average is a little above that.`,
    ],
    second: ($) => {
      // Boil at one temperature, then heat the vapour in slices of dh/T.
      const n = 1500;
      const T = (i) => $.a.T + 1e-6 + (($.T2 - $.a.T - 1e-6) * i) / n;
      let ds = $.a.hfg / $.a.T;
      let was = $.a.hg;
      for (let i = 1; i <= n; i++) { const h = waterTP(T(i), $.p).h; ds += (h - was) / ((T(i) + T(i - 1)) / 2); was = h; }
      const q = $.a.hfg + (was - $.a.hg);
      return { q: q / KJ, mean: q / ds };
    },
    sim: {
      scenario: 'boiler',
      setup(s, $) { Object.assign(s, { p: $.p, x1: 0, h2: $.b.h }); },
      read: (c) => ({ q: c.q, mean: c.mean }),
    },
    cases: [kase(cite('entropy'), { p: 8e6, t2: 500 }, { q: 2082.27, mean: 591.776 })],
  }),

  problem({
    id: 'u5.6.condenser',
    title: 'A condenser and its river',
    exam: 'u5', ch: '6', lab: 'ts',
    src: cite('entropy'),
    topics: ['entropy-steam', 'entropy-flow', 'tables'],
    variety: ['configuration'],
    level: 2,
    vars: { p: choice([5e3, '5 kPa'], [7.5e3, '7.5 kPa'], [1e4, '10 kPa'], [1.5e4, '15 kPa'], [2e4, '20 kPa']), x: range(0.84, 0.98, 0.02, ''), river: celsius(4, 24, 2) },
    derive: ($) => { const s = satP($.p); const Tr = fromC($.river); const q = $.x * s.hfg; return { s, Tr, q, fall: q / s.T, sgen: q / Tr - q / s.T }; },
    valid: ($) => $.s.T - $.Tr > 6,
    text: (T) => String.raw`Steam reaches a condenser at ${T.p} with a quality of ${T.x}, and leaves as saturated liquid. A river at ${T.river} °C takes the heat, and its temperature hardly changes. For each kilogram of steam, find the heat given out and the entropy made.`,
    parts: [
      num('q', ($) => $.q, 'kJ/kg', { scale: KJ, label: 'heat given out', traps: [
        [($) => $.s.hfg, 'That condenses dry steam. A part of this steam is water already.'],
        [($) => $.x * $.s.hg, 'That uses h_g. The liquid still holds h_f when it leaves, so the difference is h_fg.'],
      ] }),
      num('sgen', ($) => $.sgen, 'kJ/(kg·K)', { scale: KJ, label: 'entropy made', tol: 0.015, traps: [
        [($) => $.q / $.Tr, 'That is what the river gains. The steam’s loss comes off it.'],
        [($) => $.fall, 'That is the size of the steam’s loss. The river gains more than that.'],
        [($) => $.q / $.Tr + $.fall, 'The steam’s entropy falls. Subtract it.'],
      ] }),
    ],
    hints: ['The steam condenses at one temperature, and the river takes the same heat at a lower one.', String.raw`$q = x h_{fg}$. The steam loses $x(s_g - s_f)$, and the river gains $q/T_{river}$.`],
    steps: ($, sig) => [
      String.raw`$q = ${sig($.x)} \times ${sig($.s.hfg / KJ)} = ${sig($.q / KJ)}$ kJ/kg.`,
      String.raw`The steam loses $${sig($.x)} \times ${sig(($.s.sg - $.s.sf) / KJ)} = ${sig($.fall / KJ)}$ kJ/(kg·K).`,
      String.raw`The river gains $${sig($.q / KJ)}/${sig($.Tr)} = ${sig($.q / $.Tr / KJ)}$ kJ/K, so $${sig($.sgen / KJ)}$ is made.`,
    ],
    second: ($) => ({ q: ($.x * ($.s.sg - $.s.sf) * $.s.T) / KJ, sgen: (($.x * $.s.hfg) / $.Tr - $.x * ($.s.sg - $.s.sf)) / KJ }),
    sim: {
      scenario: 'condenser',
      setup(s, $) { Object.assign(s, { p: $.p, x1: $.x, h2: $.s.hf }); },
      read: (c, s, $) => ({ q: -c.q, sgen: -c.q / $.Tr + c.ds }),
    },
    cases: [kase(cite('entropy'), { p: 1e4, x: 0.9, river: 16 }, { q: 2152.87, sgen: 0.6959 })],
  }),

  problem({
    id: 'u5.6.read-s',
    title: 'Find steam by its entropy',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['entropy-steam', 'tables'],
    variety: ['representation'],
    level: 1,
    vars: { p: choice([1e5, '100 kPa'], [2e5, '200 kPa'], [5e5, '0.5 MPa'], [1e6, '1 MPa'], [2e6, '2 MPa'], [3e6, '3 MPa']), t: celsius(260, 580, 10) },
    derive: ($) => { const r = waterTP(fromC($.t), $.p); const printed = Number((r.s / KJ).toFixed(4)); return { printed, r, low: Math.floor($.t / 50) * 50 }; },
    valid: ($) => $.t % 50 !== 0,
    text: (T, $) => String.raw`Steam at ${T.p} has an entropy of ${$.printed.toFixed(4)} kJ/(kg·K). It is superheated. Find its temperature and its enthalpy from the table.`,
    parts: [
      num('t', ($) => $.t, '°C', { label: 'temperature', alt: ($) => toC(backwards($.p, 's', $.printed * KJ, 'T')), traps: [
        [($) => $.low, 'That is the row below. The entropy lies between two rows, so go a share of the way.'],
        [($) => $.low + 50, 'That is the row above. The entropy lies between two rows, so go a share of the way.'],
      ] }),
      num('h', ($) => $.r.h, 'kJ/kg', { scale: KJ, label: 'enthalpy', alt: ($) => backwards($.p, 's', $.printed * KJ, 'h') / KJ, traps: [
        [($) => $.r.u, 'That is the internal energy, from the column beside it.'],
        [($) => satP($.p).hg, 'That is saturated vapour at this pressure. This steam is superheated.'],
      ] }),
    ],
    hints: ['Open the block of the table for this pressure. Which two rows hold the entropy between them?', String.raw`The share of the way is $(s - s_a)/(s_b - s_a)$. Use the same share for $T$ and for $h$.`],
    steps: ($, sig) => {
      const [a, b] = [$.low, $.low + 50].map((t) => waterTP(fromC(t), $.p));
      const f = ($.printed * KJ - a.s) / (b.s - a.s);
      return [
        String.raw`At ${$.low} °C, $s = ${(a.s / KJ).toFixed(4)}$. At ${$.low + 50} °C, $s = ${(b.s / KJ).toFixed(4)}$.`,
        String.raw`The share is $${sig(f)}$, so $T = ${$.low} + ${sig(f)} \times 50 = ${sig($.low + 50 * f)}$ °C.`,
        String.raw`$h = ${sig(a.h / KJ)} + ${sig(f)} \times ${sig((b.h - a.h) / KJ)} = ${sig((a.h + f * (b.h - a.h)) / KJ)}$ kJ/kg.`,
      ];
    },
    second: ($) => { const r = waterP($.p, 's', $.r.s); return { t: toC(r.T), h: r.h / KJ }; },
    cases: [kase(cite('entropy'), { p: 5e5, t: 320 }, { t: 320, h: 3105.5 }, { note: 'computed from the property library' })],
  }),

  problem({
    id: 'u5.6.ideal-exit',
    title: 'The ideal exit is wet',
    exam: 'u5', ch: '6', lab: 'efficiency',
    src: cite('entropy'),
    topics: ['isentropic', 'turbine-efficiency', 'tables'],
    variety: ['unknown'],
    level: 2,
    vars: { p1: choice([2e6, '2 MPa'], [3e6, '3 MPa'], [4e6, '4 MPa'], [6e6, '6 MPa'], [8e6, '8 MPa'], [10e6, '10 MPa']), t1: celsius(350, 600, 10), p2: choice([1e4, '10 kPa'], [1.5e4, '15 kPa'], [2e4, '20 kPa'], [5e4, '50 kPa']) },
    derive: ($) => { const T1 = fromC($.t1); const a = waterTP(T1, $.p1); const e = satP($.p2); const x = (a.s - e.sf) / (e.sg - e.sf); return { T1, a, e, x, h2: e.hf + x * e.hfg, w: a.h - e.hf - x * e.hfg }; },
    valid: ($) => $.x > 0.7 && $.x < 0.985 && apart([$.w, $.a.h - $.e.hg, $.a.h - $.x * $.e.hfg]),
    text: (T) => String.raw`Steam enters a turbine at ${T.p1} and ${T.t1} °C and leaves at ${T.p2}. The turbine is ideal: no heat and no friction. Find the quality at the exit, and the work for each kilogram.`,
    parts: [
      num('x', ($) => $.x, '', { label: 'quality at the exit', alt: ($) => (vapour($.p1, $.T1, 's') - $.e.sf) / ($.e.sg - $.e.sf), traps: [
        [($) => $.a.s / $.e.sg, 'The quality is measured from the liquid. Subtract s_f above and below.'],
        [($) => 1 - $.x, 'That is the share of liquid. The quality is the share of vapour.'],
      ] }),
      num('w', ($) => $.w, 'kJ/kg', { scale: KJ, label: 'work', alt: ($) => { const x = (vapour($.p1, $.T1, 's') - $.e.sf) / ($.e.sg - $.e.sf); return (vapour($.p1, $.T1, 'h') - $.e.hf - x * $.e.hfg) / KJ; }, traps: [
        [($) => $.a.h - $.e.hg, 'That lets dry steam out. This exit is wet, so it holds less enthalpy and the work is more.'],
        [($) => $.a.h - $.x * $.e.hfg, 'The exit’s enthalpy starts at h_f. Add x h_fg to it.'],
      ] }),
    ],
    hints: ['With no heat and no friction, one property is the same at both ends. Look it up at the inlet.', String.raw`$x = (s_1 - s_f)/(s_g - s_f)$ at the exit pressure. Then $h_2 = h_f + x h_{fg}$ and $w = h_1 - h_2$.`],
    steps: ($, sig) => [
      String.raw`Inlet: $h_1 = ${sig($.a.h / KJ)}$ kJ/kg and $s_1 = ${sig($.a.s / KJ)}$ kJ/(kg·K).`,
      String.raw`$x = (${sig($.a.s / KJ)} - ${sig($.e.sf / KJ)})/(${sig($.e.sg / KJ)} - ${sig($.e.sf / KJ)}) = ${sig($.x)}$.`,
      String.raw`$h_2 = ${sig($.e.hf / KJ)} + ${sig($.x)} \times ${sig($.e.hfg / KJ)} = ${sig($.h2 / KJ)}$ kJ/kg, so $w = ${sig($.w / KJ)}$ kJ/kg.`,
    ],
    // The work again, as v dp added up along the line of constant entropy.
    second: ($) => {
      const n = 400;
      const u = log($.p2 / $.p1) / n;
      const vp = (i) => { const p = $.p1 * Math.exp(i * u); return p * waterP(p, 's', $.a.s).v; };
      let w = 0;
      for (let i = 0, a = vp(0); i < n; i++) { const b = vp(i + 1); w -= (u * (a + b)) / 2; a = b; }
      return { x: waterP($.p2, 's', $.a.s).x, w: w / KJ };
    },
    sim: {
      scenario: 'station',
      setup(s, $) { Object.assign(s, { p1: $.p1, T1: $.T1, p2: $.p2, eta: 1 }); },
      read: (c) => ({ x: c.x2, w: c.w }),
    },
    cases: [kase(cite('entropy'), { p1: 3e6, t1: 400, p2: 1e4 }, { x: 0.8366, w: 1038.6 })],
  }),

  problem({
    id: 'u5.6.diesel',
    title: 'Hot enough to light the fuel',
    exam: 'u5', ch: '6', lab: null,
    src: cite('adiabatic'),
    topics: ['isentropic', 'entropy-gas'],
    variety: ['unknown'],
    level: 1,
    vars: { r: range(15, 23, 1, ''), t1: celsius(-20, 45, 5) },
    derive: ($) => { const T1 = fromC($.t1); return { T1, T2: T1 * $.r ** (K - 1), p2: 100 * KPA * $.r ** K }; },
    text: (T) => String.raw`A diesel engine squeezes air to 1/${T.r} of its volume. The air starts at ${T.t1} °C and 100 kPa. Treat the squeeze as ideal, with $k = 1.4$. Find the temperature and the pressure at the end.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', { label: 'temperature', traps: [
        [($) => toC($.T1 * lift($.r)), 'That exponent is for pressures. For volumes it is k − 1 = 0.4.'],
        [($) => $.t1 * $.r ** (K - 1), 'The formula gives a ratio, so the temperature must be in kelvin.'],
        [($) => $.T2, 'That is in kelvin. Subtract 273.15.'],
      ] }),
      num('p2', ($) => $.p2, 'MPa', { scale: MPA, label: 'pressure', traps: [
        [($) => 100 * KPA * $.r, 'That holds the temperature still. The air gets hot as well, which raises the pressure further.'],
        [($) => 100 * KPA * $.r ** (K - 1), 'That is the ratio of the temperatures. The pressures go with r to the power k.'],
      ] }),
    ],
    hints: ['No heat and no friction: the entropy stays. You know a ratio of volumes, so pick the form that uses it.', String.raw`$T_2/T_1 = r^{k-1}$ and $p_2/p_1 = r^k$, in kelvin.`],
    steps: ($, sig) => [
      String.raw`$T_2 = ${sig($.T1)} \times ${$.r}^{0.4} = ${sig($.T2)}$ K, or ${sig(toC($.T2))} °C.`,
      String.raw`$p_2 = 100 \times ${$.r}^{1.4} = ${sig($.p2 / KPA)}$ kPa, or ${sig($.p2 / MPA)} MPa.`,
      'Diesel fuel lights by itself at about 210 °C, so it burns as it is sprayed in.',
    ],
    // c_v ln(T₂/T₁) = R ln r, and then the ideal-gas law.
    second: ($) => { const T2 = $.T1 * Math.exp((K - 1) * log($.r)); return { T2: toC(T2), p2: (0.1 * $.r * T2) / $.T1 }; },
    cases: [kase(cite('adiabatic'), { r: 18, t1: 25 }, { T2: 674.27, p2: 5.7198 })],
  }),

  problem({
    id: 'u5.6.air-table',
    title: 'An ideal compressor from the air table',
    exam: 'u5', ch: '6', lab: 'efficiency',
    src: cite('entropy'),
    topics: ['isentropic', 'compressor-efficiency', 'tables'],
    variety: ['representation'],
    level: 2,
    vars: { T1: range(270, 330, 5, 'K'), rp: range(3, 12, 0.5, '') },
    derive: ($) => { const T2 = isentropicT(AIR, $.T1, 1e5, $.rp * 1e5); return { T2, w: AIR.h(T2) - AIR.h($.T1) }; },
    text: (T) => String.raw`An ideal compressor takes in air at ${T.T1} K and raises its pressure ${T.rp} times. Its specific heat grows as it gets hot, so use the air table at the end of Unit 4’s notes. Find the exit temperature and the work for each kilogram.`,
    parts: [
      num('T2', ($) => $.T2, 'K', { label: 'exit temperature', alt: ($) => readAir('pr', $.rp * readAir('T', $.T1, 'pr'), 'T'), traps: [
        [($) => $.T1 * $.rp, 'The temperature does not follow the pressure directly. The relative pressure does.'],
        [($) => $.T1 * $.rp ** (K - 1), 'That exponent is for a ratio of volumes. Here the ratio is of pressures.'],
      ] }),
      num('w', ($) => $.w, 'kJ/kg', { scale: KJ, label: 'work', alt: ($) => readAir('pr', $.rp * readAir('T', $.T1, 'pr'), 'h') - readAir('T', $.T1, 'h'), traps: [
        [($) => AIR.h($.T2) - AIR.h(273.15), 'That is h at the exit. Subtract h at the inlet.'],
        [($) => R_A * ($.T2 - $.T1), 'That uses R in place of the specific heat. The work is the whole rise in enthalpy.'],
      ] }),
    ],
    hints: ['Along an ideal compression the table’s relative pressure grows by the same factor as the pressure.', String.raw`Read $p_{r1}$ at $T_1$. Then find the row where $p_r = r_p\,p_{r1}$ and read $T$ and $h$ there.`],
    steps: ($, sig) => {
      const [pr, h1] = [readAir('T', $.T1, 'pr'), readAir('T', $.T1, 'h')];
      const [T2, h2] = [readAir('pr', $.rp * pr, 'T'), readAir('pr', $.rp * pr, 'h')];
      return [
        String.raw`At ${$.T1} K, $p_{r1} = ${sig(pr)}$ and $h_1 = ${sig(h1)}$ kJ/kg.`,
        String.raw`$p_{r2} = ${sig($.rp)} \times ${sig(pr)} = ${sig($.rp * pr)}$, which stands at $${sig(T2)}$ K, with $h_2 = ${sig(h2)}$ kJ/kg.`,
        String.raw`$w = ${sig(h2)} - ${sig(h1)} = ${sig(h2 - h1)}$ kJ/kg.`,
      ];
    },
    valid: ($) => $.T2 < AIR_ROWS.at(-1).T && apart([AIR.h($.T2) - AIR.h(273.15), $.w], 0.012),
    second: ($) => {
      // Climb in pressure by small steps of dh = v dp, and find T again from h.
      const n = 4000;
      const u = log($.rp) / n;
      let T = $.T1;
      for (let i = 0; i < n; i++) { const mid = T + (0.5 * u * AIR.R * T) / AIR.cp(T); T += (u * AIR.R * mid) / AIR.cp(mid); }
      return { T2: T, w: slices((x) => AIR.cp(x), $.T1, T, 2000) / KJ };
    },
    sim: {
      scenario: 'compressor',
      setup(s, $) { Object.assign(s, { T1: $.T1, p1: 1e5, p2: $.rp * 1e5, eta: 1 }); },
      read: (c) => ({ T2: c.T2, w: c.w }),
    },
    cases: [kase(cite('entropy'), { T1: 300, rp: 8 }, { T2: 539.8, w: 244.2 }, { note: 'computed from the property library' })],
  }),

  problem({
    id: 'u5.6.feed-pump',
    title: 'The pump that feeds a boiler',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['pump', 'isentropic'],
    variety: ['unknown'],
    level: 1,
    vars: { p2: range(4, 20, 1, 'MPa', MPA), m: range(5, 100, 5, 'kg/s'), eta: range(70, 88, 2, '%', PCT) },
    derive: ($) => { const w = V_LIQUID * ($.p2 - 1e4); return { w, P: ($.m * w) / $.eta }; },
    text: (T) => String.raw`A feed pump takes water from a condenser at 10 kPa and delivers ${T.m} kg/s at ${T.p2} MPa. Liquid water fills 0.00101 m³/kg. The pump’s efficiency is ${T.eta}%. Find the ideal work for each kilogram, and the power the pump draws.`,
    parts: [
      num('w', ($) => $.w, 'kJ/kg', { scale: KJ, label: 'ideal work', traps: [
        [($) => ($.p2 - 1e4) / 1e3, 'That is the change of pressure alone. Multiply it by the volume of a kilogram.'],
        [($) => $.w / $.eta, 'That is the real work. The ideal work leaves the efficiency out.'],
      ] }),
      num('P', ($) => $.P, 'kW', { scale: KW, label: 'power', traps: [
        [($) => $.m * $.w * $.eta, 'A pump with losses needs more work than an ideal one. Divide by the efficiency.'],
        [($) => $.m * $.w, 'That is the ideal pump. This one has losses.'],
      ] }),
    ],
    hints: ['Liquid hardly changes its volume. What does that make of the integral of v dp?', String.raw`$w_s = v(p_2 - p_1)$. One kPa times one m³ is one kJ. Then $\dot W = \dot m w_s/\eta$.`],
    steps: ($, sig) => [
      String.raw`$w_s = 0.00101 \times (${sig($.p2 / KPA)} - 10) = ${sig($.w / KJ)}$ kJ/kg.`,
      String.raw`$\dot W = ${sig($.m)} \times ${sig($.w / KJ)}/${sig($.eta)} = ${sig($.P / KW)}$ kW.`,
      'The turbine that this water will drive gives about a hundred times as much for each kilogram.',
    ],
    second: ($) => { const flow = $.m * V_LIQUID; return { w: slices(() => V_LIQUID, 1e4, $.p2) / KJ, P: (flow * ($.p2 - 1e4)) / $.eta / KW }; },
    cases: [kase(cite('entropy'), { p2: 8, m: 20, eta: 80 }, { w: 8.0699, P: 201.75 })],
  }),

  problem({
    id: 'u5.6.fire-pump',
    title: 'A fire pump in gallons and psi',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['pump', 'english'],
    variety: ['representation'],
    level: 1,
    vars: { flow: range(250, 1500, 50, 'gal/min', M3_PER_GAL_US / 60), dp: range(60, 200, 10, 'psi', PA_PER_PSI), eta: range(60, 82, 2, '%', PCT) },
    derive: ($) => { const W = $.flow * $.dp; return { W, P: W / $.eta }; },
    text: (T) => String.raw`A fire pump raises the pressure of ${T.flow} gal/min of water by ${T.dp} psi. Its efficiency is ${T.eta}%. One horsepower is 1714 gal/min·psi. Find the ideal power, and the power its engine must supply.`,
    parts: [
      num('W', ($) => $.W, 'hp', { scale: W_PER_HP, label: 'ideal power', traps: [
        [($) => $.W * 7.48, 'That turned gallons into cubic feet. The factor 1714 is already for gallons.'],
        [($) => $.P, 'That is the engine’s power. The ideal power leaves the losses out.'],
      ] }),
      num('P', ($) => $.P, 'hp', { scale: W_PER_HP, label: 'engine power', traps: [
        [($) => $.W * $.eta, 'The engine has to supply the losses too. Divide by the efficiency.'],
        [($) => $.W * (2 - $.eta), 'The losses are a share of what goes in, so divide by the efficiency.'],
      ] }),
    ],
    hints: ['For a liquid the ideal power is the volume flow times the rise in pressure.', String.raw`$\dot W_s = \dot V\,\Delta p$, here $(\text{gal/min} \times \text{psi})/1714$. Then divide by the efficiency.`],
    valid: ($) => $.eta < 0.8,
    steps: ($, sig) => [
      String.raw`$\dot W_s = ${sig($.flow / (M3_PER_GAL_US / 60))} \times ${sig($.dp / PA_PER_PSI)}/1714 = ${sig($.W / W_PER_HP)}$ hp.`,
      String.raw`$\dot W = ${sig($.W / W_PER_HP)}/${sig($.eta)} = ${sig($.P / W_PER_HP)}$ hp.`,
    ],
    // 1 gal is 231 in³, and 1 hp is 550 ft·lbf/s.
    second: ($) => { const hp = (($.flow / M3_PER_GAL_US) * 231 * ($.dp / PA_PER_PSI)) / 12 / 550; return { W: hp, P: hp / $.eta }; },
    cases: [kase(cite('entropy'), { flow: 500, dp: 100, eta: 70 }, { W: 29.1667, P: 41.6667 })],
  }),

  problem({
    id: 'u5.6.worn',
    title: 'A thermometer finds a worn turbine',
    exam: 'u5', ch: '6', lab: 'efficiency',
    src: cite('entropy'),
    topics: ['turbine-efficiency', 'tables'],
    variety: ['unknown'],
    level: 2,
    vars: { t2: celsius(200, 260, 5), m: range(4, 30, 2, 'kg/s') },
    derive: ($) => {
      const a = waterTP(fromC(400), 3e6);
      const ideal = waterP(5e5, 's', a.s);
      const b = waterTP(fromC($.t2), 5e5);
      return { a, ideal, b, eta: (a.h - b.h) / (a.h - ideal.h), lost: $.m * (b.h - ideal.h) };
    },
    valid: ($) => apart([$.lost, $.m * ($.a.h - $.b.h), $.m * ($.a.h - $.ideal.h)]),
    text: (T, $) => String.raw`A turbine takes ${T.m} kg/s of steam at 3 MPa and 400 °C and sends it to a factory at 0.5 MPa. An ideal turbine would let it out at 171 °C, with ${($.ideal.h / KJ).toFixed(1)} kJ/kg. A thermometer at the exit reads ${T.t2} °C. Find the efficiency, and the power that is lost inside the turbine.`,
    parts: [
      num('eta', ($) => $.eta, '', { label: 'efficiency', alt: ($) => ($.a.h - vapour(5e5, fromC($.t2), 'h')) / ($.a.h - $.ideal.h), traps: [
        [($) => (400 - $.t2) / (400 - toC($.ideal.T)), 'That is a ratio of temperatures. Steam’s specific heat changes a good deal here, so use the enthalpies.'],
        [($) => $.b.h / $.a.h, 'That compares the two enthalpies. The efficiency compares two differences.'],
        [($) => 1 - $.eta, 'That is the share that is lost.'],
      ] }),
      num('lost', ($) => $.lost, 'kW', { scale: KW, label: 'power lost', alt: ($) => ($.m * (vapour(5e5, fromC($.t2), 'h') - $.ideal.h)) / KW, tol: 0.01, traps: [
        [($) => $.m * ($.a.h - $.b.h), 'That is the power the turbine still gives.'],
        [($) => $.b.h - $.ideal.h, 'That is for one kilogram. Multiply by the flow.'],
      ] }),
    ],
    hints: ['The steam is dry at the exit, so its pressure and temperature give its enthalpy.', String.raw`$\eta = (h_1 - h_2)/(h_1 - h_{2s})$. What was lost is still in the steam: $\dot m(h_2 - h_{2s})$.`],
    steps: ($, sig) => [
      String.raw`$h_1 = ${sig($.a.h / KJ)}$ and, at ${$.t2} °C and 0.5 MPa, $h_2 = ${sig($.b.h / KJ)}$ kJ/kg.`,
      String.raw`$\eta = ${sig(($.a.h - $.b.h) / KJ)}/${sig(($.a.h - $.ideal.h) / KJ)} = ${sig($.eta)}$.`,
      String.raw`Lost: $${sig($.m)} \times (${sig($.b.h / KJ)} - ${sig($.ideal.h / KJ)}) = ${sig($.lost / KW)}$ kW.`,
    ],
    // What was lost is T ds along the exit's line of pressure.
    second: ($) => {
      const n = 800;
      let lost = 0;
      let was = $.ideal;
      for (let i = 1; i <= n; i++) { const r = waterTP($.ideal.T + (($.b.T - $.ideal.T) * i) / n, 5e5); lost += ((was.T + r.T) / 2) * (r.s - was.s); was = r; }
      return { eta: 1 - lost / ($.a.h - $.ideal.h), lost: ($.m * lost) / KW };
    },
    sim: {
      scenario: 'turbine',
      setup(s, $) { s.eta = $.eta; },
      read: (c, s, $) => ({ eta: c.w / c.ws, lost: $.m * (c.ws - c.w) }),
    },
    cases: [kase(cite('entropy'), { t2: 215, m: 10 }, { eta: 0.78334, lost: 950.8 })],
  }),

  problem({
    id: 'u5.6.wet-turbine',
    title: 'A power station’s turbine',
    exam: 'u5', ch: '6', lab: 'efficiency',
    src: cite('entropy'),
    topics: ['turbine-efficiency', 'tables'],
    variety: ['unknown'],
    level: 3,
    vars: { t1: celsius(450, 600, 10), eta: range(0.78, 0.92, 0.02, ''), m: range(10, 100, 10, 'kg/s') },
    derive: ($) => {
      const T1 = fromC($.t1);
      const a = waterTP(T1, 8e6);
      const e = satP(1e4);
      const xs = (a.s - e.sf) / (e.sg - e.sf);
      const ws = a.h - e.hf - xs * e.hfg;
      const x = (a.h - $.eta * ws - e.hf) / e.hfg;
      return { T1, a, e, xs, ws, x, P: $.m * $.eta * ws };
    },
    valid: ($) => $.x < 0.985 && $.xs / $.x < 0.97,
    text: (T) => String.raw`A power station’s turbine takes ${T.m} kg/s of steam at 8 MPa and ${T.t1} °C. It exhausts to a condenser at 10 kPa, with an isentropic efficiency of ${T.eta}. Find the power, and the quality of the steam that reaches the condenser.`,
    parts: [
      num('P', ($) => $.P, 'MW', { scale: MPA, label: 'power', alt: ($) => { const [h, s] = ['h', 's'].map((k) => vapour(8e6, $.T1, k)); const xs = (s - $.e.sf) / ($.e.sg - $.e.sf); return ($.m * $.eta * (h - $.e.hf - xs * $.e.hfg)) / MPA; }, traps: [
        [($) => $.m * $.ws, 'That is the ideal turbine. Multiply by the efficiency.'],
        [($) => ($.m * $.ws) / $.eta, 'A turbine with losses gives less than the ideal one. Multiply by the efficiency.'],
      ] }),
      num('x', ($) => $.x, '', { label: 'quality at the exit', alt: ($) => { const [h, s] = ['h', 's'].map((k) => vapour(8e6, $.T1, k)); const xs = (s - $.e.sf) / ($.e.sg - $.e.sf); return (h - $.eta * (h - $.e.hf - xs * $.e.hfg) - $.e.hf) / $.e.hfg; }, traps: [
        [($) => $.xs, 'That is the ideal exit. The energy a real turbine fails to take out makes the steam drier.'],
        [($) => $.xs * $.eta, 'The efficiency multiplies the drop in enthalpy, and not the quality.'],
      ] }),
    ],
    hints: ['Go to the ideal exit first, at the same entropy. Then take only a share of that drop.', String.raw`$x_{2s}$ from $s_1$, then $w = \eta(h_1 - h_{2s})$, then $h_2 = h_1 - w$ and $x_2 = (h_2 - h_f)/h_{fg}$.`],
    steps: ($, sig) => [
      String.raw`$h_1 = ${sig($.a.h / KJ)}$ kJ/kg and $s_1 = ${sig($.a.s / KJ)}$ kJ/(kg·K), so $x_{2s} = ${sig($.xs)}$.`,
      String.raw`The ideal work is $${sig($.ws / KJ)}$ kJ/kg. The real work is $${sig($.eta)} \times ${sig($.ws / KJ)} = ${sig(($.eta * $.ws) / KJ)}$ kJ/kg.`,
      String.raw`$\dot W = ${sig($.m)} \times ${sig(($.eta * $.ws) / KJ)}$ kW $= ${sig($.P / MPA)}$ MW.`,
      String.raw`$h_2 = ${sig(($.a.h - $.eta * $.ws) / KJ)}$ kJ/kg, so $x_2 = (${sig(($.a.h - $.eta * $.ws) / KJ)} - ${sig($.e.hf / KJ)})/${sig($.e.hfg / KJ)} = ${sig($.x)}$.`,
    ],
    second: ($) => {
      const ws = $.a.h - waterP(1e4, 's', $.a.s).h;
      // Inside the dome the lost work is T times the extra entropy, at one temperature.
      const extra = ((1 - $.eta) * ws) / $.e.T;
      return { P: ($.m * $.eta * ws) / MPA, x: ($.a.s + extra - $.e.sf) / ($.e.sg - $.e.sf) };
    },
    sim: {
      scenario: 'station',
      setup(s, $) { Object.assign(s, { T1: $.T1, eta: $.eta }); },
      read: (c, s, $) => ({ P: $.m * c.w, x: c.x2 }),
    },
    cases: [kase(cite('entropy'), { t1: 500, eta: 0.86, m: 20 }, { P: 21.8304, x: 0.88460 })],
  }),

  problem({
    id: 'u5.6.shop',
    title: 'Sizing a motor for a shop compressor',
    exam: 'u5', ch: '6', lab: null,
    src: cite('adiabatic'),
    topics: ['compressor-efficiency'],
    variety: ['unknown'],
    level: 2,
    vars: { m: range(1, 8, 0.5, 'kg/min', 1 / 60), rp: range(6, 11, 1, ''), eta: range(60, 82, 2, '%', PCT), t1: celsius(15, 35, 5) },
    derive: ($) => { const T1 = fromC($.t1); const up = T1 * (lift($.rp) - 1); return { T1, up, T2: T1 + up / $.eta, P: ($.m * CP * up) / $.eta }; },
    text: (T) => String.raw`A workshop compressor takes in ${T.m} kg/min of air at ${T.t1} °C and raises its pressure ${T.rp} times. Its isentropic efficiency is ${T.eta}%. Use $c_p = 1.005$ kJ/(kg·K) and $k = 1.4$. Find the temperature of the air as it leaves, and the power.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', { label: 'exit temperature', traps: [
        [($) => toC($.T1 + $.up), 'That is the ideal exit. The losses heat the air further.'],
        [($) => toC($.T1 + $.up * $.eta), 'That makes the real compressor run cooler than the ideal one. Divide the rise by the efficiency.'],
        [($) => $.T2, 'That is in kelvin. Subtract 273.15.'],
      ] }),
      num('P', ($) => $.P, 'kW', { scale: KW, label: 'power', traps: [
        [($) => $.m * CP * $.up, 'That is the ideal compressor. This one needs more.'],
        [($) => $.P * 60, 'The flow is per minute. Divide by 60 for kilowatts.'],
      ] }),
    ],
    hints: ['Find the rise in temperature of an ideal compressor first. The real rise is larger.', String.raw`$T_{2s} = T_1 r_p^{0.2857}$, then $T_2 = T_1 + (T_{2s} - T_1)/\eta$, and $\dot W = \dot m c_p(T_2 - T_1)$.`],
    steps: ($, sig) => [
      String.raw`$T_{2s} = ${sig($.T1)} \times ${sig($.rp)}^{0.2857} = ${sig($.T1 + $.up)}$ K, a rise of ${sig($.up)} K.`,
      String.raw`The real rise is $${sig($.up)}/${sig($.eta)} = ${sig($.up / $.eta)}$ K, so the air leaves at ${sig(toC($.T2))} °C.`,
      String.raw`$\dot W = ${sig($.m)} \times 1.005 \times ${sig($.up / $.eta)} = ${sig($.P / KW)}$ kW.`,
    ],
    // The ideal work as v dp, with p v^k held: k/(k−1) p₁v₁ (r^((k−1)/k) − 1), and c_p = kR/(k−1).
    second: ($) => { const R = (CP * (K - 1)) / K; const w = slices((u) => R * $.T1 * Math.exp((u * (K - 1)) / K), 0, log($.rp), 4000) / $.eta; return { T2: toC($.T1 + w / CP), P: ($.m * w) / KW }; },
    cases: [kase(cite('adiabatic'), { m: 2, rp: 8, eta: 70, t1: 20 }, { T2: 359.82, P: 11.384 })],
  }),

  problem({
    id: 'u5.6.two-stage',
    title: 'Is a second stage worth it?',
    exam: 'u5', ch: '6', lab: null,
    src: cite('adiabatic'),
    topics: ['compressor-efficiency', 'isentropic'],
    variety: ['configuration'],
    level: 3,
    vars: { rp: range(6, 25, 1, ''), t1: celsius(10, 35, 5) },
    derive: ($) => { const T1 = fromC($.t1); const one = CP * T1 * (lift($.rp) - 1); const step = CP * T1 * (lift(sqrt($.rp)) - 1); return { T1, one, step, two: 2 * step, Tm: T1 * lift(sqrt($.rp)) }; },
    text: (T) => String.raw`Air at ${T.t1} °C has to be compressed ${T.rp} times. One design does it in one stage. The other uses two equal stages, and cools the air back to ${T.t1} °C between them. Both are ideal. Use $c_p = 1.005$ kJ/(kg·K) and $k = 1.4$. Find the work of each design, for each kilogram.`,
    parts: [
      num('one', ($) => $.one, 'kJ/kg', { scale: KJ, label: 'one stage', traps: [
        [($) => CP * $.T1 * ($.rp ** (K - 1) - 1), 'That exponent is for volumes. For pressures it is 0.2857.'],
        [($) => CP * $.T1 * lift($.rp), 'That is the enthalpy at the exit, measured from absolute zero. The work is the rise.'],
      ] }),
      num('two', ($) => $.two, 'kJ/kg', { scale: KJ, label: 'two stages', traps: [
        [($) => 2 * CP * $.T1 * (lift($.rp / 2) - 1), 'Ratios multiply. Two equal stages each have the square root of the whole ratio.'],
        [($) => $.step, 'That is one of the two stages.'],
        [($) => $.one, 'That would be true without cooling. The second stage starts from cool air, so it needs less.'],
      ] }),
    ],
    hints: ['Two equal stages in a row multiply their pressure ratios. What must each one be?', String.raw`Each stage has the ratio $\sqrt{r_p}$ and starts from $T_1$. An ideal stage takes $c_pT_1(r^{0.2857} - 1)$.`],
    steps: ($, sig) => [
      String.raw`One stage: $1.005 \times ${sig($.T1)} \times (${$.rp}^{0.2857} - 1) = ${sig($.one / KJ)}$ kJ/kg.`,
      String.raw`Each of two stages has a ratio of ${sig(sqrt($.rp))} and takes $${sig($.step / KJ)}$ kJ/kg. Together that is $${sig($.two / KJ)}$.`,
      String.raw`The second design saves ${sig(100 * (1 - $.two / $.one))}%. Its air never passes ${sig(toC($.Tm))} °C, instead of ${sig(toC($.T1 * lift($.rp)))} °C.`,
    ],
    second: ($) => { const R = (CP * (K - 1)) / K; const w = (r) => slices((u) => R * $.T1 * Math.exp((u * (K - 1)) / K), 0, log(r), 4000) / KJ; return { one: w($.rp), two: 2 * w(sqrt($.rp)) }; },
    cases: [kase(cite('adiabatic'), { rp: 8, t1: 20 }, { one: 239.07, two: 203.815 })],
  }),

  problem({
    id: 'u5.6.shower',
    title: 'What a warm shower makes',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['entropy-flow', 'lost-work'],
    variety: ['configuration'],
    level: 2,
    vars: { mh: range(0.06, 0.16, 0.02, 'kg/s'), mc: range(0.04, 0.12, 0.02, 'kg/s'), th: celsius(50, 70, 5), tc: celsius(5, 20, 5) },
    derive: ($) => { const [A, B] = [fromC($.th), fromC($.tc)]; const T = ($.mh * A + $.mc * B) / ($.mh + $.mc); return { A, B, T, hot: warm($.mh * C_W, A, T), cold: warm($.mc * C_W, B, T) }; },
    valid: ($) => toC($.T) > 30 && apart([toC($.T), ($.th + $.tc) / 2], 0.03),
    text: (T) => String.raw`A shower mixes ${T.mh} kg/s of water at ${T.th} °C with ${T.mc} kg/s at ${T.tc} °C. Water has 4.18 kJ/(kg·K). Find the temperature of the mix, and the entropy made each second.`,
    parts: [
      num('t', ($) => toC($.T), '°C', { label: 'temperature of the mix', traps: [
        [($) => ($.th + $.tc) / 2, 'That is the middle. The two flows differ, so the larger one counts for more.'],
        [($) => ($.mh * $.tc + $.mc * $.th) / ($.mh + $.mc), 'The flows are swapped. Each flow goes with its own temperature.'],
      ] }),
      num('sgen', ($) => $.hot + $.cold, 'W/K', { label: 'entropy made', tol: 0.02, traps: [
        [($) => $.cold, 'That is what the cold stream gains. The hot stream loses some.'],
        [($) => $.cold - $.hot, 'The hot stream’s change is negative. Add the two with their signs.'],
      ] }),
    ],
    hints: ['Balance the energy first. Then ask what the entropy of each stream does on its way to the mixed temperature.', String.raw`$\dot S_{gen} = \dot m_h c\ln(T/T_h) + \dot m_c c\ln(T/T_c)$, in kelvin.`],
    steps: ($, sig) => [
      String.raw`$T = (${sig($.mh)} \times ${$.th} + ${sig($.mc)} \times ${$.tc})/${sig($.mh + $.mc)} = ${sig(toC($.T))}$ °C.`,
      String.raw`Hot: $${sig($.mh * C_W)}\ln(${sig($.T)}/${sig($.A)}) = ${sig($.hot)}$ W/K. Cold: $${sig($.mc * C_W)}\ln(${sig($.T)}/${sig($.B)}) = ${sig($.cold)}$ W/K.`,
      String.raw`Made: $${sig($.hot + $.cold)}$ W/K. In a room at 20 °C that is ${sig(293.15 * ($.hot + $.cold))} W of lost work.`,
    ],
    second: ($) => ({ t: $.th - ($.mc * ($.th - $.tc)) / ($.mh + $.mc), sgen: slices((T) => ($.mc * C_W) / T, $.B, $.T, 3000) - slices((T) => ($.mh * C_W) / T, $.T, $.A, 3000) }),
    cases: [kase(cite('entropy'), { mh: 0.12, mc: 0.08, th: 60, tc: 10 }, { t: 40, sgen: 2.6216 })],
  }),

  problem({
    id: 'u5.6.valve',
    title: 'The work a valve throws away',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['entropy-flow', 'lost-work', 'tables'],
    variety: ['configuration'],
    level: 3,
    vars: { p1: choice([2e6, '2 MPa'], [3e6, '3 MPa'], [4e6, '4 MPa'], [5e6, '5 MPa']), t1: celsius(350, 500, 50), p2: choice([1e5, '100 kPa'], [2e5, '200 kPa'], [5e5, '0.5 MPa'], [1e6, '1 MPa']) },
    derive: ($) => { const a = waterTP(fromC($.t1), $.p1); const b = waterP($.p2, 'h', a.h); return { a, b, sgen: b.s - a.s, lost: T0 * (b.s - a.s), ideal: a.h - waterP($.p2, 's', a.s).h }; },
    valid: ($) => apart([$.lost, $.ideal, $.a.T * $.sgen]),
    text: (T) => String.raw`Steam at ${T.p1} and ${T.t1} °C passes a valve and leaves at ${T.p2}. No heat escapes. The surroundings are at 25 °C. For each kilogram, find the entropy made and the work lost.`,
    parts: [
      num('sgen', ($) => $.sgen, 'kJ/(kg·K)', { scale: KJ, label: 'entropy made', tol: 0.01, alt: ($) => (backwards($.p2, 'h', $.a.h, 's') - $.a.s) / KJ, traps: [
        [() => 0, 'Nothing moves and no heat escapes, but a valve is not ideal. It keeps the enthalpy, and not the entropy.'],
        [($) => waterTP($.a.T, $.p2).s - $.a.s, 'That keeps the temperature. A valve keeps the enthalpy, and steam cools a little on the way.'],
      ] }),
      num('lost', ($) => $.lost, 'kJ/kg', { scale: KJ, label: 'work lost', tol: 0.01, alt: ($) => (T0 * (backwards($.p2, 'h', $.a.h, 's') - $.a.s)) / KJ, traps: [
        [($) => $.a.T * $.sgen, 'That multiplies by the temperature of the steam. The factor is the temperature of the surroundings.'],
        [($) => 25 * $.sgen, 'The temperature of the surroundings must be in kelvin.'],
        [($) => $.ideal, 'That is the work of an ideal turbine. Its exit would be colder, and some of that difference is still in the steam here.'],
      ] }),
    ],
    hints: ['Unit 3 found what stays the same in a valve. That and the exit pressure fix the exit.', String.raw`$h_2 = h_1$. Find $s_2$ in the table at $p_2$ and that enthalpy. Then $w_{lost} = T_0(s_2 - s_1)$.`],
    steps: ($, sig) => [
      String.raw`Inlet: $h_1 = ${sig($.a.h / KJ)}$ kJ/kg and $s_1 = ${sig($.a.s / KJ)}$ kJ/(kg·K).`,
      String.raw`At the exit pressure this enthalpy is at ${sig(toC($.b.T))} °C, with $s_2 = ${sig($.b.s / KJ)}$.`,
      String.raw`Made: $${sig($.sgen / KJ)}$ kJ/(kg·K). Lost: $298.15 \times ${sig($.sgen / KJ)} = ${sig($.lost / KJ)}$ kJ/kg.`,
    ],
    // At constant enthalpy T ds = −v dp, so add v/T dp up along the valve.
    second: ($) => {
      const n = 600;
      const u = log($.p2 / $.p1) / n;
      const f = (i) => { const p = $.p1 * Math.exp(i * u); const r = waterP(p, 'h', $.a.h); return (p * r.v) / r.T; };
      let s = 0;
      for (let i = 0, a = f(0); i < n; i++) { const b = f(i + 1); s -= (u * (a + b)) / 2; a = b; }
      return { sgen: s / KJ, lost: (T0 * s) / KJ };
    },
    cases: [kase(cite('entropy'), { p1: 3e6, t1: 400, p2: 5e5 }, { sgen: 0.81076, lost: 241.73 })],
  }),

  problem({
    id: 'u5.6.oil-cooler',
    title: 'An oil cooler',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['entropy-flow'],
    variety: ['configuration'],
    level: 2,
    vars: { mo: range(0.2, 1, 0.1, 'kg/s'), a: celsius(80, 110, 10), b: celsius(40, 60, 10), mw: range(0.4, 1.4, 0.2, 'kg/s'), w: celsius(10, 25, 5) },
    derive: ($) => { const Q = $.mo * C_OIL * ($.a - $.b); const out = $.w + Q / ($.mw * C_W); return { Q, out, oil: warm($.mo * C_OIL, fromC($.a), fromC($.b)), water: warm($.mw * C_W, fromC($.w), fromC(out)) }; },
    valid: ($) => $.out < $.a - 10 && $.out < 70 && $.out - $.w > 3 && apart([$.water, -$.oil, $.water + $.oil, $.water - $.oil], 0.05),
    text: (T) => String.raw`A gearbox oil of 2.10 kJ/(kg·K) flows through a cooler at ${T.mo} kg/s. It enters at ${T.a} °C and leaves at ${T.b} °C. Cooling water enters at ${T.w} °C, at ${T.mw} kg/s and 4.18 kJ/(kg·K). No heat escapes. At what temperature does the water leave? How much entropy is made each second?`,
    parts: [
      num('out', ($) => $.out, '°C', { label: 'water leaves at', traps: [
        [($) => $.Q / ($.mw * C_W), 'That is the rise. Add the temperature at which the water came in.'],
        [($) => $.w + $.Q / ($.mw * C_OIL), 'That warms the water with the oil’s specific heat.'],
      ] }),
      num('sgen', ($) => $.oil + $.water, 'W/K', { label: 'entropy made', tol: 0.02, traps: [
        [($) => $.water, 'That is what the water gains. The oil’s loss comes off it.'],
        [($) => $.water - $.oil, 'The oil cools, so its change is negative.'],
        [($) => $.mo * C_OIL * log($.b / $.a) + $.mw * C_W * log($.out / $.w), 'The ratios of temperatures need kelvin.'],
      ] }),
    ],
    hints: ['The heat that leaves the oil enters the water. Then follow the entropy of each stream.', String.raw`$\dot S_{gen} = \sum\dot m c\ln(T_{out}/T_{in})$, in kelvin. One term is negative.`],
    steps: ($, sig) => [
      String.raw`$\dot Q = ${sig($.mo)} \times 2100 \times ${$.a - $.b} = ${sig($.Q / KW)}$ kW, so the water leaves at $${$.w} + ${sig($.out - $.w)} = ${sig($.out)}$ °C.`,
      String.raw`Oil: $${sig($.mo * C_OIL)}\ln(${sig(fromC($.b))}/${sig(fromC($.a))}) = ${sig($.oil)}$ W/K.`,
      String.raw`Water: $${sig($.mw * C_W)}\ln(${sig(fromC($.out))}/${sig(fromC($.w))}) = ${sig($.water)}$ W/K. Together: $${sig($.oil + $.water)}$ W/K.`,
    ],
    // Walk along a counterflow cooler: each bit of heat falls from the oil to the water beside it.
    second: ($) => {
      const s = slices((q) => 1 / (fromC($.w) + q / ($.mw * C_W)) - 1 / (fromC($.b) + q / ($.mo * C_OIL)), 0, $.Q, 4000);
      return { out: ($.mw * C_W * $.w + $.Q) / ($.mw * C_W), sgen: s };
    },
    cases: [kase(cite('entropy'), { mo: 0.5, a: 90, b: 40, mw: 0.6, w: 20 }, { out: 40.933, sgen: 17.443 })],
  }),

  problem({
    id: 'u5.6.furnace',
    title: 'What a furnace door gives away',
    exam: 'u5', ch: '6', lab: 'wall',
    src: cite('entropy'),
    topics: ['lost-work'],
    variety: ['configuration'],
    level: 2,
    vars: { a: celsius(600, 1200, 50), b: celsius(50, 150, 10), area: range(1, 5, 0.5, 'm²') },
    derive: ($) => { const [A, B] = [fromC($.a), fromC($.b)]; const q = ($.area * (A - B)) / 0.5; return { A, B, q, sgen: q / B - q / A, best: q * (1 - T0 / A) }; },
    text: (T) => String.raw`The door of a furnace is ${T.a} °C on the inside and ${T.b} °C on the outside. It has ${T.area} m² and a resistance of 0.5 m²·K/W. The surroundings are at 25 °C. Find the entropy made inside the door each second. Then find the power that an ideal engine could have made from this heat, taken at the inside temperature.`,
    parts: [
      num('sgen', ($) => $.sgen, 'W/K', { label: 'entropy made', traps: [
        [($) => $.q / $.B, 'That is what leaves the door. Subtract what came in with the heat.'],
        [($) => $.q / $.b - $.q / $.a, 'The temperatures must be in kelvin.'],
      ] }),
      num('best', ($) => $.best, 'kW', { scale: KW, label: 'power of an ideal engine', traps: [
        [($) => $.q, 'That is all of the heat. Even an ideal engine must reject some.'],
        [($) => $.q * (1 - 25 / $.a), 'The ratio of temperatures needs kelvin.'],
        [($) => $.q * (1 - $.B / $.A), 'That rejects heat at the outside of the door. An engine could reject it at the surroundings, which are colder.'],
      ] }),
    ],
    valid: ($) => apart([$.best, $.q * (1 - $.B / $.A), $.q, $.q * (1 - 25 / $.a)]) && apart([$.sgen, $.q / $.B]),
    hints: ['Find the heat first. It is the same on both sides of the door, but its temperature is not.', String.raw`$\dot Q = A\Delta T/R$. Then $\dot S_{gen} = \dot Q/T_{out} - \dot Q/T_{in}$, and Carnot’s formula from the inside to the surroundings.`],
    steps: ($, sig) => [
      String.raw`$\dot Q = ${sig($.area)} \times ${$.a - $.b}/0.5 = ${sig($.q)}$ W.`,
      String.raw`$\dot S_{gen} = ${sig($.q)}/${sig($.B)} - ${sig($.q)}/${sig($.A)} = ${sig($.sgen)}$ W/K.`,
      String.raw`An ideal engine would make $${sig($.q)} \times (1 - 298.15/${sig($.A)}) = ${sig($.best / KW)}$ kW.`,
    ],
    second: ($) => {
      // Thin slices of the door, and then the engine's own entropy balance: nothing made, so W = Q − T₀(Q/T).
      const s = slices((T) => $.q / (T * T), $.B, $.A, 6000);
      return { sgen: s, best: ($.q - T0 * ($.q / $.A)) / KW };
    },
    sim: {
      scenario: 'furnace',
      setup(s, $) { Object.assign(s, { Tin: $.A, Tout: $.B, area: $.area }); },
      read: (c) => ({ sgen: c.sgen }),
    },
    cases: [kase(cite('entropy'), { a: 900, b: 60, area: 2 }, { sgen: 7.22146, best: 2.50607 })],
  }),

  problem({
    id: 'u5.6.inlet',
    title: 'Which end is the inlet?',
    exam: 'u5', ch: '6', lab: null,
    src: cite('entropy'),
    topics: ['entropy-gas', 'entropy-flow'],
    variety: ['configuration'],
    level: 3,
    vars: { pa: range(200, 800, 50, 'kPa', KPA), ta: celsius(20, 120, 10), pb: range(200, 800, 50, 'kPa', KPA), tb: celsius(20, 300, 10) },
    derive: ($) => { const [A, B] = [fromC($.ta), fromC($.tb)]; const [heat, squeeze] = [CP * log(B / A), R_A * log($.pb / $.pa)]; return { A, B, heat, squeeze, ds: heat - squeeze }; },
    // The end with the higher pressure is not a giveaway, and the entropy is clear of zero.
    valid: ($) => abs($.pa - $.pb) >= 100 * KPA && abs($.ds) > 25 && ($.pb > $.pa) === ($.tb > $.ta) && abs($.tb - $.ta) >= 20 && apart([$.ds, $.heat, $.heat + $.squeeze], 0.05),
    text: (T) => String.raw`An insulated machine has two pipes for air, and its label has worn off. At pipe A the air is at ${T.pa} kPa and ${T.ta} °C. At pipe B it is at ${T.pb} kPa and ${T.tb} °C. Use $c_p = 1.005$ and $R = 0.287$ kJ/(kg·K). Find the entropy change from A to B. Then say which way the air flows.`,
    parts: [
      num('ds', ($) => $.ds, 'J/(kg·K)', { label: 'change from A to B', tol: 0.02, traps: [
        [($) => $.heat, 'That is the temperature’s part. The pressure has a part too.'],
        [($) => $.heat + $.squeeze, 'The pressure term is subtracted. Squeezing lowers the entropy.'],
        [($) => -$.ds, 'That is the change from B to A.'],
      ] }),
      mc('way', [
        ['ab', 'From A to B', 'No heat crosses the walls, so entropy can only rise along the flow. The air goes to the end with more of it.'],
        ['ba', 'From B to A', 'No heat crosses the walls, so entropy can only rise along the flow. The air goes to the end with more of it.'],
        ['either', 'Either way is possible', 'That needs equal entropies at the two ends. Here one end has more, and an insulated machine cannot destroy the difference.'],
      ], ($) => ($.ds > 0 ? 'ab' : 'ba'), { label: 'direction of the flow' }),
    ],
    hints: ['The machine has no heat. Which property can then only go one way?', String.raw`$\Delta s = c_p\ln(T_B/T_A) - R\ln(p_B/p_A)$, in kelvin. If it is positive, A to B is allowed.`],
    steps: ($, sig) => [
      String.raw`Temperature: $1005\ln(${sig($.B)}/${sig($.A)}) = ${sig($.heat)}$ J/(kg·K).`,
      String.raw`Pressure: $287\ln(${sig($.pb / KPA)}/${sig($.pa / KPA)}) = ${sig($.squeeze)}$ J/(kg·K).`,
      String.raw`From A to B: $${sig($.ds)}$ J/(kg·K). So the air flows from ${$.ds > 0 ? 'A to B' : 'B to A'}, and the machine is ${($.ds > 0) === ($.pb > $.pa) ? 'a compressor' : 'a turbine'}.`,
    ],
    second: ($) => {
      // Through the volume instead: c_v ln T + R ln v, with c_v = c_p − R.
      const v = ($.B / $.pb) / ($.A / $.pa);
      const ds = (CP - R_A) * log($.B / $.A) + R_A * log(v);
      return { ds, way: $.B > $.A * ($.pb / $.pa) ** (R_A / CP) ? 'ab' : 'ba' };
    },
    cases: [kase(cite('entropy'), { pa: 200, ta: 20, pb: 600, tb: 180 }, { ds: 122.36, way: 'ab' })],
  }),

  problem({
    id: 'u5.6.fell',
    title: 'Its entropy fell. Is that allowed?',
    exam: 'u5', ch: '6', lab: null,
    kind: 'conceptual',
    src: cite('entropy-change'),
    topics: ['entropy-rest', 'entropy-gas'],
    variety: ['configuration'],
    level: 1,
    vars: {
      what: choice(['cool', ''], ['freeze', ''], ['squeeze', ''], ['pipe', ''], ['machine', '']),
      T: range(290, 350, 5, 'K'),
      n: range(2, 6, 1, ''),
    },
    text: (T, $) => ({
      cool: String.raw`A steel bar of ${T.n} kg cools from ${T.T} K to 280 K in a cold room.`,
      freeze: String.raw`In a freezer, ${T.n} kg of water at 0 °C turn into ice at 0 °C. The freezer lets its heat out into a kitchen at ${T.T} K.`,
      squeeze: String.raw`A piston slowly squeezes air to 1/${T.n} of its volume. A bath keeps the air at ${T.T} K.`,
      pipe: String.raw`A report says that air enters an insulated pipe at ${T.T} K and 100 kPa, and leaves at the same temperature and ${100 * $.n} kPa. The pipe has no machine in it.`,
      machine: String.raw`A brochure shows an insulated compressor that takes in air at ${T.T} K, raises its pressure ${T.n} times, and lets it out at ${T.T} K.`,
    })[$.what] + ' The entropy of the bar, the water or the air falls. Can this happen?'.replace('the bar, the water or the air', { cool: 'the bar', freeze: 'the water', squeeze: 'the air', pipe: 'the air', machine: 'the air' }[$.what]),
    parts: [
      mc('call', [
        ['yes', 'Yes. Heat leaves, and something else gains more entropy', 'Heat carries entropy out. A body’s entropy may fall as long as the body that takes the heat gains at least as much.'],
        ['no', 'No. No heat leaves, so its entropy cannot fall', 'Insulation stops the only way for entropy to leave. Inside, it can be made and never destroyed.'],
        ['never', 'No. The entropy of anything can only rise', 'That holds for everything together, and for insulated things. A body that gives heat away loses entropy every time.'],
      ], ($) => (['pipe', 'machine'].includes($.what) ? 'no' : 'yes'), { label: 'can it happen?' }),
    ],
    hints: ['Entropy can leave a body in one way. Is that way open here?', 'Look for heat that crosses the boundary. If there is none, the entropy can only stay or rise.'],
    steps: ($) => [{
      cool: 'The bar gives heat to the room. The room is colder than the bar, so it gains more entropy than the bar loses.',
      freeze: 'The water gives heat away, and the freezer uses work to pass it on. The kitchen gains more entropy than the water loses.',
      squeeze: 'The air gives its heat to the bath. If the squeeze is slow enough, the bath gains just what the air loses.',
      pipe: 'The walls are insulated, so no entropy can leave. Air at one temperature and a higher pressure has less entropy. The flow must go the other way.',
      machine: 'The compressor is insulated, so no entropy can leave. Its air must come out at least as hot as from an ideal compressor.',
    }[$.what]],
    second: ($) => {
      // Entropy made = change of the body + heat out over the coldest place it can go.
      const q = { cool: 452 * ($.T - 280), freeze: H_ICE, squeeze: R_A * $.T * log($.n), pipe: 0, machine: 0 }[$.what];
      const ds = { cool: 452 * log(280 / $.T), freeze: -H_ICE / T_ICE, squeeze: -R_A * log($.n), pipe: -R_A * log($.n), machine: -R_A * log($.n) }[$.what];
      const to = { cool: 280, freeze: T_ICE, squeeze: $.T, pipe: 1, machine: 1 }[$.what];
      return { call: ds + q / to > -1e-9 ? 'yes' : 'no' };
    },
    cases: [kase(cite('entropy-change'), { what: 'cool', T: 300, n: 2 }, { call: 'yes' }), kase(cite('entropy-change'), { what: 'pipe', T: 300, n: 2 }, { call: 'no' })],
  }),

  problem({
    id: 'u5.6.exit',
    title: 'How does the real exit differ?',
    exam: 'u5', ch: '6', lab: 'efficiency',
    kind: 'conceptual',
    src: cite('entropy'),
    topics: ['turbine-efficiency'],
    variety: ['configuration'],
    level: 2,
    vars: { p2: choice([5e5, '500 kPa'], [6e5, '600 kPa'], [1e4, '10 kPa'], [2e4, '20 kPa']), t1: celsius(380, 440, 10), eta: range(0.75, 0.9, 0.05, '') },
    derive: ($) => { const a = waterTP(fromC($.t1), 3e6); const s = waterP($.p2, 's', a.s); return { a, s, b: waterP($.p2, 'h', a.h - $.eta * (a.h - s.h)) }; },
    text: (T, $) => String.raw`Steam enters a turbine at 3 MPa and ${T.t1} °C and leaves at ${T.p2}, where water boils at ${toC(satP($.p2).T).toFixed(0)} °C. The efficiency is ${T.eta}. An ideal turbine would leave the steam ${$.p2 > 1e5 ? 'dry' : 'wet'}, and so does this one. How does the real exit differ from the ideal one?`,
    parts: [
      mc('call', [
        ['hotter', 'It is hotter, and its entropy is higher', 'Dry steam that keeps more energy is hotter. That is how a thermometer can find a worn turbine.'],
        ['drier', 'It has the same temperature, and more of it is vapour', 'Inside the dome the pressure sets the temperature. The energy that stays behind evaporates more water.'],
        ['colder', 'It is colder, because energy was lost', 'No energy left through the walls. What the turbine did not take out as work is still in the steam.'],
      ], ($) => ($.p2 > 1e5 ? 'hotter' : 'drier'), { label: 'the real exit' }),
    ],
    hints: ['The real turbine takes out less work. Where is that energy at the exit?', 'More enthalpy at the same pressure: what does it do to dry steam, and what does it do to wet steam?'],
    steps: ($) => [$.p2 > 1e5 ? 'Both exits are dry. More enthalpy at the same pressure means a higher temperature.' : 'Both exits are wet, so both are at the boiling point for this pressure. More enthalpy means a higher quality.', 'In both cases the entropy is higher, because the losses made some.'],
    second: ($) => { const n = ($.a.h - $.b.h) / ($.a.h - $.s.h); return { call: n > 1 ? 'colder' : $.b.T - $.s.T > 0.5 ? 'hotter' : 'drier' }; },
    sim: {
      scenario: 'turbine',
      setup(s, $) { Object.assign(s, { T1: fromC($.t1), p2: $.p2, eta: $.eta }); },
      read: (c) => ({ call: c.T2 - c.T2s > 0.5 ? 'hotter' : 'drier' }),
    },
    valid: ($) => ($.p2 > 1e5 ? $.s.T > satP($.p2).T + 1 : $.b.T < satP($.p2).T + 0.1),
    cases: [kase(cite('entropy'), { p2: 5e5, t1: 400, eta: 0.85 }, { call: 'hotter' }), kase(cite('entropy'), { p2: 1e4, t1: 400, eta: 0.85 }, { call: 'drier' })],
  }),

  problem({
    id: 'u5.6.sign',
    title: 'Up or down?',
    exam: 'u5', ch: '6', lab: null,
    kind: 'conceptual',
    src: cite('ideal-gas-heat-capacities'),
    topics: ['entropy-gas'],
    variety: ['configuration'],
    level: 1,
    vars: { proc: choice(['squeeze', ''], ['spread', ''], ['heat', ''], ['burst', '']), T: range(280, 340, 5, 'K'), n: range(2, 6, 1, '') },
    text: (T, $) => ({
      squeeze: String.raw`Air is squeezed to ${T.n} times its pressure. Cooling holds it at ${T.T} K.`,
      spread: String.raw`Air at ${T.T} K expands to 1/${T.n} of its pressure. Heating holds its temperature.`,
      heat: String.raw`Air at ${T.T} K is warmed by ${20 * $.n} K at constant pressure.`,
      burst: String.raw`Air at ${T.T} K rushes into an empty tank next to it and fills ${T.n} times its volume. No heat enters, and its temperature ends where it was.`,
    })[$.proc] + ' What happens to the entropy of the air?',
    parts: [
      mc('sign', [
        ['up', 'It rises', 'More temperature or more room both raise the entropy of a gas, even when no heat comes in.'],
        ['down', 'It falls', 'Less room at the same temperature lowers it. The heat that leaves carries the entropy out.'],
        ['same', 'It stays the same', 'That needs both terms to cancel, as in a squeeze without heat or friction. Here only one term is at work.'],
      ], ($) => ($.proc === 'squeeze' ? 'down' : 'up'), { label: 'the entropy of the air' }),
    ],
    hints: ['There are two terms, one for the temperature and one for the pressure. Which of them is at work here?', String.raw`$\Delta s = c_p\ln(T_2/T_1) - R\ln(p_2/p_1)$. Put in what stays the same first.`],
    steps: ($) => [{
      squeeze: String.raw`The temperature stays, so $\Delta s = -R\ln ${$.n}$. It falls.`,
      spread: String.raw`The temperature stays, so $\Delta s = +R\ln ${$.n}$. It rises.`,
      heat: String.raw`The pressure stays, so $\Delta s = c_p\ln(${$.T + 20 * $.n}/${$.T})$. It rises.`,
      burst: String.raw`The temperature stays and the pressure falls ${$.n} times, so $\Delta s = +R\ln ${$.n}$. No heat brought this entropy in. All of it was made.`,
    }[$.proc]],
    second: ($) => {
      const [T2, v] = $.proc === 'heat' ? [$.T + 20 * $.n, ($.T + 20 * $.n) / $.T] : [$.T, $.proc === 'squeeze' ? 1 / $.n : $.n];
      const ds = (AIR.cp($.T) - AIR.R) * log(T2 / $.T) + AIR.R * log(v);
      return { sign: ds > 1 ? 'up' : ds < -1 ? 'down' : 'same' };
    },
    cases: [kase(cite('ideal-gas-heat-capacities'), { proc: 'squeeze', T: 300, n: 4 }, { sign: 'down' }), kase(cite('ideal-gas-heat-capacities'), { proc: 'burst', T: 300, n: 2 }, { sign: 'up' })],
  }),

  problem({
    id: 'u5.6.cheaper',
    title: 'Which one needs more work?',
    exam: 'u5', ch: '6', lab: null,
    kind: 'conceptual',
    src: cite('entropy'),
    topics: ['pump', 'isentropic'],
    variety: ['configuration'],
    level: 1,
    vars: { pair: choice(['phase', ''], ['hot', ''], ['stage', '']), rp: range(4, 12, 1, ''), T: celsius(15, 35, 5) },
    text: (T, $) => ({
      phase: String.raw`Machine A pumps a kilogram of liquid water to ${T.rp} times its pressure. Machine B compresses a kilogram of steam from the same pressure by the same factor.`,
      hot: String.raw`Machine A compresses a kilogram of air at ${T.T} °C to ${T.rp} times its pressure. Machine B does the same to a kilogram of air at ${$.T + 60} °C.`,
      stage: String.raw`Machine A compresses air at ${T.T} °C to ${T.rp} times its pressure in two stages, and cools it back to ${T.T} °C between them. Machine B does it in one stage.`,
    })[$.pair] + ' Both are ideal. Which one needs more work?',
    parts: [
      mc('more', [
        ['B', 'B', 'The ideal work is v dp added up. Machine B pushes more volume through the same change of pressure.'],
        ['A', 'A', 'Compare the volumes that pass through the two machines while the pressure rises. The larger one costs more.'],
        ['same', 'The same: the pressure ratio is equal', 'The pressure ratio alone does not set the work. The volume of what flows matters as much.'],
      ], () => 'B', { label: 'needs more work' }),
    ],
    hints: ['The ideal work is the volume times the change of pressure, added up.', 'Which of the two fills more space for each kilogram on its way through?'],
    steps: ($) => [{
      phase: 'Steam at a low pressure fills thousands of times the volume of water. So its work is far larger, and power stations condense their steam before they pump it.',
      hot: 'Warm air fills more space, in proportion to its absolute temperature. The work grows in the same proportion.',
      stage: 'The second stage of A starts from cool air, which fills less space. So A needs less work.',
    }[$.pair]],
    second: ($) => {
      const T = fromC($.T);
      const air = (T1, r) => CP * T1 * (lift(r) - 1);
      const [a, b] = { phase: [V_LIQUID * 1e4 * ($.rp - 1), waterP(1e4 * $.rp, 's', satP(1e4).sg).h - satP(1e4).hg], hot: [air(T, $.rp), air(T + 60, $.rp)], stage: [2 * air(T, sqrt($.rp)), air(T, $.rp)] }[$.pair];
      return { more: b > 1.01 * a ? 'B' : a > 1.01 * b ? 'A' : 'same' };
    },
    cases: [kase(cite('entropy'), { pair: 'phase', rp: 10, T: 20 }, { more: 'B' })],
  }),
];

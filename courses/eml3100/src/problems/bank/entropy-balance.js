/**
 * The entropy balance of Unit 7, section 7: what heat and mass carry across, what is stored, and what is
 * left over, which was made. Water in the tank has a constant specific heat, steam is IAPWS-IF97 and air has
 * the constant values that each problem gives. The sizes, flows and temperatures are chosen for the practice.
 */
import { fromC, toC, waterTP } from '@flux/subjects/thermo';
import { region2Raw } from '@flux/subjects/thermo/if97.js';
import { celsius, choice, cite, kase, mc, num, problem, range } from '../kit.js';

const [KJ, KW, KPA, L] = [1e3, 1e3, 1e3, 1e-3];
const [C_W, CP, R_A] = [4180, 1005, 287];
const CV = CP - R_A;
const { abs, log, max } = Math;
const apart = (list, gap = 0.03) => list.every((a, i) => list.slice(i + 1).every((b) => abs(a - b) > gap * max(abs(a), abs(b))));
/** A sum of many thin slices: the second way to a logarithm. */
function slices(f, a, b, n = 2000) {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += f(a + ((b - a) * (i + 0.5)) / n);
  return (sum * (b - a)) / n;
}
/** h and s of steam from the Gibbs function alone: s = −∂g/∂T and h = g + Ts. */
function fromGibbs(T, p) {
  const g = (t) => region2Raw(t, p / 1e6).g * KJ;
  const d = T * 1e-5;
  const s = -(g(T + d) - g(T - d)) / (2 * d);
  return { s, h: g(T) + T * s };
}
const air = (T1, p1, T2, p2) => CP * log(T2 / T1) - R_A * log(p2 / p1);

export default [
  problem({
    id: 'u5.6.stirred',
    title: 'A stirred tank that loses heat',
    exam: 'u5', lab: null,
    src: cite('entropy'),
    topics: ['entropy-balance', 'entropy-liquid'],
    variety: ['configuration'],
    level: 2,
    vars: { m: range(2, 12, 1, 'kg'), W: range(300, 900, 50, 'kJ', KJ), Q: range(40, 240, 20, 'kJ', KJ), t0: celsius(15, 30, 5) },
    derive: ($) => { const T0 = fromC($.t0); const T2 = T0 + ($.W - $.Q) / ($.m * C_W); return { T0, T2, dS: $.m * C_W * log(T2 / T0), out: $.Q / T0 }; },
    valid: ($) => $.W > 2 * $.Q && toC($.T2) < 90 && $.T2 - $.T0 > 5 && $.out > 0.06 * $.dS,
    text: (T) => String.raw`A closed, rigid tank holds ${T.m} kg of water at ${T.t0} °C, the temperature of the room. A stirrer puts in ${T.W} kJ of work while ${T.Q} kJ of heat escapes to the room. Water has 4.18 kJ/(kg·K). Find the final temperature and the entropy made, with the boundary drawn in the air of the room.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', { label: 'final temperature', traps: [
        [($) => $.t0 + $.W / ($.m * C_W), 'That keeps all of the work inside. Some of the energy left as heat.'],
        [($) => $.t0 + ($.W + $.Q) / ($.m * C_W), 'The heat leaves, so it comes off the work.'],
      ] }),
      num('sgen', ($) => $.dS + $.out, 'kJ/K', { scale: KJ, label: 'entropy made', tol: 0.01, traps: [
        [($) => $.dS, 'That is the change inside the tank. The heat carried some entropy out as well.'],
        [($) => $.dS - $.out, 'Heat that leaves takes entropy out. More was made than stayed.'],
        [($) => $.W / $.T0, 'Work carries no entropy. It does not appear in the balance.'],
      ] }),
    ],
    hints: ['Balance the energy first. Then ask what the water stores, and what the heat carried away.', String.raw`$S_{gen} = mc\ln(T_2/T_1) + Q_{out}/T_0$, in kelvin.`],
    steps: ($, sig) => [
      String.raw`$\Delta T = (${sig($.W / KJ)} - ${sig($.Q / KJ)})/(${$.m} \times 4.18) = ${sig($.T2 - $.T0)}$ K, so $T_2 = ${sig(toC($.T2))}$ °C.`,
      String.raw`Stored: $${sig(($.m * C_W) / KJ)}\ln(${sig($.T2)}/${sig($.T0)}) = ${sig($.dS / KJ)}$ kJ/K.`,
      String.raw`Carried out by the heat: $${sig($.Q / KJ)}/${sig($.T0)} = ${sig($.out / KJ)}$ kJ/K.`,
      String.raw`Made: $${sig($.dS / KJ)} + ${sig($.out / KJ)} = ${sig(($.dS + $.out) / KJ)}$ kJ/K.`,
    ],
    // Warm the water in thin steps. Each kilojoule that stays adds 1/T, and the heat that leaves does so at T0.
    second: ($) => ({ T2: $.t0 + $.W / ($.m * C_W) - $.Q / ($.m * C_W), sgen: (slices((q) => 1 / ($.T0 + q / ($.m * C_W)), 0, $.W - $.Q) + $.Q / $.T0) / KJ }),
    cases: [kase(cite('entropy'), { m: 5, W: 500, Q: 100, t0: 25 }, { T2: 44.139, sgen: 1.6357 })],
  }),

  problem({
    id: 'u5.6.tube',
    title: 'Hot and cold air from one tube',
    exam: 'u5', lab: null,
    src: cite('entropy'),
    topics: ['entropy-balance', 'entropy-gas'],
    variety: ['configuration'],
    level: 3,
    vars: { p1: range(101, 104, 1, 'kPa', KPA), more: choice([0, ''], [100, ''], [200, ''], [400, '']), d: range(30, 65, 5, 'K'), y: choice([0.4, '0.4'], [0.5, '0.5'], [0.6, '0.6']) },
    derive: ($) => {
      const T1 = fromC(20);
      const p = $.more ? ($.more + 100) * KPA : $.p1;
      const [Th, Tc] = [T1 + $.d, T1 - ($.y * $.d) / (1 - $.y)];
      const heat = $.y * CP * log(Th / T1) + (1 - $.y) * CP * log(Tc / T1);
      return { T1, p, Th, Tc, heat, push: R_A * log(p / 1e5), sgen: heat + R_A * log(p / 1e5) };
    },
    valid: ($) => abs($.sgen) > 1.5 && toC($.Tc) > -75 && $.push > 0.05 * abs($.heat) && ($.more > 0 || $.sgen < 0),
    text: (T, $, sig) => String.raw`A seller offers a tube with no moving parts. Air enters at 20 °C and ${sig($.p / KPA)} kPa. A share of ${T.y} leaves at ${sig(20 + $.d)} °C and the rest at ${sig(toC($.Tc))} °C, all of it at 100 kPa. No heat or work crosses the wall. Take $c_p = 1.005$ and $R = 0.287$ kJ/(kg·K). The energy balances. Find the entropy made for each kilogram that enters, and judge the offer.`,
    parts: [
      num('sgen', ($) => $.sgen, 'kJ/(kg·K)', { scale: KJ, label: 'entropy the balance asks for', tol: 0.02, traps: [
        [($) => $.heat, 'That counts the temperatures alone. The pressure falls too, and that raises the entropy.'],
        [($) => $.heat - $.push, 'The pressure falls, so its term adds to the entropy.'],
      ] }),
      mc('call', [
        ['can', 'It can be done', 'The balance has to come out at zero or above. Then the law has no objection, though the tube may be hard to build.'],
        ['cannot', 'It cannot be done', 'A result below zero would mean that entropy was destroyed. No heat leaves here, so nothing else could have carried it away.'],
        ['first', 'It cannot be done, because the first law fails', 'The hot share gains just what the cold share loses. The energy balances.'],
      ], ($) => ($.sgen > 0 ? 'can' : 'cannot'), { label: 'the offer' }),
    ],
    hints: ['Follow each share of the air from the inlet to its own exit. No heat crosses the wall.', String.raw`$s_{gen} = y\,\Delta s_h + (1-y)\,\Delta s_c$, and $\Delta s = c_p\ln(T_2/T_1) - R\ln(p_2/p_1)$.`],
    steps: ($, sig) => [
      String.raw`The pressure gives every kilogram $0.287\ln(${sig($.p / KPA)}/100) = ${sig($.push / KJ)}$ kJ/K.`,
      String.raw`The temperatures give $${$.y} \times 1.005\ln(${sig($.Th)}/293.15) + ${sig(1 - $.y)} \times 1.005\ln(${sig($.Tc)}/293.15) = ${sig($.heat / KJ)}$ kJ/K.`,
      String.raw`Together: $${sig($.sgen / KJ)}$ kJ/(kg·K). ${$.sgen > 0 ? 'It is above zero, so the law allows it. The pressure pays for the sorting.' : 'It is below zero, so no such tube can exist. The drop in pressure is too small to pay for it.'}`,
    ],
    // Add up c dT/T along each stream, and R dp/p along the pressure.
    second: ($) => {
      const s = $.y * slices((T) => CP / T, $.T1, $.Th) + (1 - $.y) * slices((T) => CP / T, $.T1, $.Tc) + slices((p) => R_A / p, 1e5, $.p, 4000);
      return { sgen: s / KJ, call: s > 0 ? 'can' : 'cannot' };
    },
    cases: [kase(cite('entropy'), { p1: 101, more: 200, d: 40, y: 0.5 }, { sgen: 0.30586, call: 'can' })],
  }),

  problem({
    id: 'u5.6.leaky-turbine',
    title: 'A turbine that loses heat',
    exam: 'u5', lab: null,
    src: cite('entropy'),
    topics: ['entropy-balance', 'entropy-flow', 'tables'],
    variety: ['configuration'],
    level: 3,
    vars: { p1: choice([2e6, '2 MPa'], [3e6, '3 MPa'], [4e6, '4 MPa']), t1: celsius(400, 500, 50), p2: choice([2e5, '200 kPa'], [5e5, '0.5 MPa']), t2: celsius(150, 300, 50), m: range(4, 20, 2, 'kg/s'), Q: range(100, 500, 50, 'kW', KW), tb: celsius(60, 150, 10) },
    derive: ($) => { const [a, b] = [waterTP(fromC($.t1), $.p1), waterTP(fromC($.t2), $.p2)]; const Tb = fromC($.tb); return { a, b, Tb, W: $.m * (a.h - b.h) - $.Q, flow: $.m * (b.s - a.s), out: $.Q / Tb }; },
    valid: ($) => ($.p2 < 3e5 || $.t2 > 160) && $.b.s - $.a.s > 60 && $.a.h - $.b.h > 2.5e5 && $.Q > 0.03 * $.W && $.out > 0.06 * $.flow && $.tb < $.t2 - 20 && apart([$.out + $.flow, $.flow, abs($.flow - $.out), $.flow + $.Q / $.tb]),
    text: (T) => String.raw`Steam enters a turbine at ${T.p1} and ${T.t1} °C, at ${T.m} kg/s. It leaves at ${T.p2} and ${T.t2} °C. The casing loses ${T.Q} kW from its surface, which is at ${T.tb} °C. Find the power, and the entropy made each second inside the casing.`,
    parts: [
      num('W', ($) => $.W, 'kW', { scale: KW, label: 'power', tol: 0.01, traps: [
        [($) => $.W + $.Q, 'That is what the steam gave up. Some of it left through the casing and not along the shaft.'],
        [($) => $.W + 2 * $.Q, 'The heat leaves, so it comes off the power.'],
      ] }),
      num('sgen', ($) => $.flow + $.out, 'kW/K', { scale: KW, label: 'entropy made', tol: 0.015, traps: [
        [($) => $.flow, 'That is what the steam carries out beyond what it brought in. The heat carries some out too.'],
        [($) => $.flow - $.out, 'The heat leaves, so its entropy is one more thing that comes out.'],
        [($) => $.flow + $.Q / $.tb, 'The casing’s temperature must be in kelvin.'],
      ] }),
    ],
    hints: ['List everything that crosses the casing: steam in, steam out, heat, and a shaft. Which of them carry entropy?', String.raw`$\dot S_{gen} = \dot m(s_2 - s_1) + \dot Q_{out}/T_b$, with $T_b$ the casing’s surface in kelvin.`],
    steps: ($, sig) => [
      String.raw`From the table: $h_1 = ${sig($.a.h / KJ)}$, $h_2 = ${sig($.b.h / KJ)}$ kJ/kg, $s_1 = ${sig($.a.s / KJ)}$, $s_2 = ${sig($.b.s / KJ)}$ kJ/(kg·K).`,
      String.raw`Power: $${$.m} \times (${sig($.a.h / KJ)} - ${sig($.b.h / KJ)}) - ${sig($.Q / KW)} = ${sig($.W / KW)}$ kW.`,
      String.raw`The steam: $${$.m} \times (${sig($.b.s / KJ)} - ${sig($.a.s / KJ)}) = ${sig($.flow / KW)}$ kW/K. The heat: $${sig($.Q / KW)}/${sig($.Tb)} = ${sig($.out / KW)}$ kW/K.`,
      String.raw`Made: $${sig(($.flow + $.out) / KW)}$ kW/K. The shaft carries no entropy.`,
    ],
    second: ($) => { const [a, b] = [fromGibbs(fromC($.t1), $.p1), fromGibbs(fromC($.t2), $.p2)]; return { W: ($.m * (a.h - b.h) - $.Q) / KW, sgen: ($.m * (b.s - a.s) + $.Q / $.Tb) / KW }; },
    cases: [kase(cite('entropy'), { p1: 3e6, t1: 400, p2: 5e5, t2: 200, m: 10, Q: 300, tb: 120 }, { W: 3456.7, sgen: 2.1412 })],
  }),

  problem({
    id: 'u5.6.filled',
    title: 'The entropy a filling tank makes',
    exam: 'u5', lab: null,
    src: cite('entropy'),
    topics: ['entropy-balance', 'entropy-gas'],
    variety: ['configuration'],
    level: 3,
    vars: { V: range(50, 500, 50, 'L', L), p: range(300, 1200, 100, 'kPa', KPA), t: celsius(10, 35, 5) },
    derive: ($) => { const T1 = fromC($.t); const T2 = (CP * T1) / CV; const m = ($.p * $.V) / (R_A * T2); return { T1, T2, m, sgen: m * CP * log(T2 / T1) }; },
    text: (T) => String.raw`An insulated, empty tank of ${T.V} L is filled from an air line at ${T.p} kPa and ${T.t} °C. The valve shuts when the pressures match. Take $c_p = 1.005$, $c_v = 0.718$ and $R = 0.287$ kJ/(kg·K). Find the final temperature, and the entropy made by the filling.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', { label: 'final temperature', traps: [
        [($) => $.t, 'The line does work pushing the air in, and that work stays inside.'],
        [($) => ($.t * CP) / CV, 'The ratio belongs to temperatures in kelvin.'],
      ] }),
      num('sgen', ($) => $.sgen, 'J/K', { label: 'entropy made', tol: 0.01, traps: [
        [() => 0, 'No heat crosses, but the air rushes into empty space and its motion dies out. That makes entropy.'],
        [($) => $.m * CV * log($.T2 / $.T1), 'The pressure ends where it was in the line, so the specific heat to use is the one at constant pressure.'],
        [($) => (($.p * $.V) / (R_A * $.T1)) * CP * log($.T2 / $.T1), 'That mass is for air at the line’s temperature. The air in the tank is hotter, so there is less of it.'],
      ] }),
    ],
    hints: ['Unit 5 found the final temperature with one line. Then compare a kilogram in the tank with a kilogram in the line.', String.raw`$c_vT_2 = c_pT_1$. Nothing was inside at the start, so $S_{gen} = m(s_2 - s_1)$, at one pressure.`],
    steps: ($, sig) => [
      String.raw`$T_2 = ${sig($.T1)} \times 1.005/0.718 = ${sig($.T2)}$ K, or ${sig(toC($.T2))} °C.`,
      String.raw`$m = ${sig($.p / KPA)} \times ${sig($.V)}/(0.287 \times ${sig($.T2)}) = ${sig($.m)}$ kg.`,
      String.raw`The pressure is the line’s, so $s_2 - s_1 = 1.005\ln(${sig($.T2)}/${sig($.T1)}) = ${sig((CP * log($.T2 / $.T1)) / KJ)}$ kJ/(kg·K).`,
      String.raw`$S_{gen} = ${sig($.m)} \times ${sig((CP * log($.T2 / $.T1)) / KJ)} = ${sig($.sgen / KJ)}$ kJ/K, or ${sig($.sgen)} J/K.`,
    ],
    // By energy: pV = mRT makes m c_v T₂ = m c_p T₁. By entropy: the form with volumes, from the line's v to the tank's.
    second: ($) => {
      const U = ($.p * $.V * CV) / R_A;
      const m = U / (CP * $.T1);
      const T2 = U / (m * CV);
      return { T2: T2 - 273.15, sgen: m * (CV * log(T2 / $.T1) + R_A * log($.V / m / ((R_A * $.T1) / $.p))) };
    },
    cases: [kase(cite('entropy'), { V: 200, p: 500, t: 20 }, { T2: 137.18, sgen: 286.8 })],
  }),

  problem({
    id: 'u5.6.boundary',
    title: 'Where the motor’s entropy is made',
    exam: 'u5', lab: null,
    src: cite('entropy'),
    topics: ['entropy-balance', 'lost-work'],
    variety: ['configuration'],
    level: 2,
    vars: { P: range(2, 30, 1, 'kW', KW), eta: range(80, 94, 1, '%', 0.01), ts: celsius(50, 90, 5), t0: celsius(15, 30, 5) },
    derive: ($) => { const Q = $.P * (1 - $.eta); return { Q, Ts: fromC($.ts), T0: fromC($.t0) }; },
    text: (T) => String.raw`An electric motor runs steadily. It takes ${T.P} kW and turns ${T.eta}% of that into shaft work. The rest leaves as heat from its housing, which is at ${T.ts} °C, into a hall at ${T.t0} °C. How much entropy is made each second inside the housing? How much is made in all, by the time the heat is in the hall?`,
    parts: [
      num('inside', ($) => $.Q / $.Ts, 'W/K', { label: 'made inside the housing', traps: [
        [($) => $.P / $.Ts, 'Electricity carries no entropy. Only the heat takes some out.'],
        [($) => $.Q / $.ts, 'The temperature must be in kelvin.'],
      ] }),
      num('all', ($) => $.Q / $.T0, 'W/K', { label: 'made in all', traps: [
        [($) => $.Q / $.T0 - $.Q / $.Ts, 'That is what the air around the motor makes. Add what was made inside.'],
        [($) => $.Q / $.T0 + $.Q / $.Ts, 'The heat takes one amount out of the housing, and more is made after that. Do not count the first part twice.'],
      ] }),
    ],
    hints: ['Nothing in the motor changes with time. So all that is made has to leave, and only heat can carry it.', String.raw`$\dot S_{gen} = \dot Q/T_b$. Draw the boundary at the housing first, and then out in the hall.`],
    steps: ($, sig) => [
      String.raw`Heat: $${sig($.P / KW)} \times (1 - ${sig($.eta)}) = ${sig($.Q)}$ W.`,
      String.raw`Boundary at the housing: $${sig($.Q)}/${sig($.Ts)} = ${sig($.Q / $.Ts)}$ W/K.`,
      String.raw`Boundary in the hall: $${sig($.Q)}/${sig($.T0)} = ${sig($.Q / $.T0)}$ W/K. The difference is made in the air around the motor, where the heat falls to the hall’s temperature.`,
    ],
    second: ($) => {
      const Q = $.P - $.eta * $.P;
      const inside = Q / $.Ts;
      // Between the housing and the hall, each step down in temperature makes q dT/T².
      return { inside, all: inside + slices((T) => Q / (T * T), $.T0, $.Ts) };
    },
    cases: [kase(cite('entropy'), { P: 10, eta: 90, ts: 60, t0: 20 }, { inside: 3.0017, all: 3.4112 })],
  }),
];

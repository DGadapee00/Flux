/**
 * Unit 3 in use: decide which terms stay and which table holds the state, then compute.
 * Water is IAPWS-IF97, R-134a is its published equation and air is the NASA polynomials. Where a table
 * serves, the rows are the ones in Unit 1's notes, and `alt` accepts the value read from them.
 * Sizes, flows, powers and prices are chosen for the practice.
 */
import { G_STANDARD, M3_PER_GAL_US } from '@flux/subjects/convert.js';
import { fromC, gas, mixP, satP, satT, toC, waterP, waterTP } from '@flux/subjects/thermo';
import { R134A } from '@flux/subjects/thermo/fluids.js';
import { celsius, choice, cite, kase, mc, num, problem, range } from '../kit.js';

const AIR = gas('air');
const [KPA, MPA, KJ, KWH, GRAM] = [1e3, 1e6, 1e3, 3.6e6, 1e-3];
const P_ROOM = 101325;
const P_MAIN = 200e3; // the pressure of a tap or a coolant loop, chosen
const GPM = M3_PER_GAL_US / 60;
const [CP, CV, C_W, RHO] = [1005, 718, 4180, 1000];
const { PI, abs, exp, log, max, min, sqrt } = Math;

function simpson(f, a, b, n = 200) {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h);
  return (sum * h) / 3;
}
/** Where a rising f crosses zero. */
function root(f, lo, hi) {
  let [a, b] = [lo, hi];
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (f(m) < 0) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
const liquid = (tC, p = P_MAIN) => waterTP(fromC(tC), p).h;
const rows = (a, b) => ({ type: 'range', min: a, max: b, step: 4, unit: '°C', si: null }); // R-134a's rows

/** A superheated enthalpy read between two rows of the water table, 50 °C apart. */
function rowAt(p, tC) {
  const a = Math.floor(tC / 50) * 50;
  const [lo, hi] = [a, a + 50].map((t) => waterTP(fromC(t), p).h);
  return lo + ((tC - a) / 50) * (hi - lo);
}
/** The same for R-134a, whose rows are 10 °C apart. */
function rRowAt(p, tC) {
  const a = Math.floor(tC / 10) * 10;
  const [lo, hi] = [a, a + 10].map((t) => R134A.tp(fromC(t), p, 'g').h);
  return lo + ((tC - a) / 10) * (hi - lo);
}

/** Four streams, each with the changes that matter in it. */
const STREAMS = {
  steam: (k) => ({ dh: 800e3 + 10e3 * k, V1: 40, V2: 100 + 4 * k, dz: 5 + k }),
  nozzle: (k) => ({ dh: 200e3 + 10e3 * k, V1: 30 + k, V2: Math.round(sqrt((30 + k) ** 2 + 2 * (200e3 + 10e3 * k))), dz: 0.5 }),
  dam: (k) => ({ dh: 0, V1: 2, V2: 3 + 0.1 * k, dz: 60 + 10 * k }),
  fountain: (k) => ({ dh: 0, V1: 10 + k, V2: 0, dz: -Number(((10 + k) ** 2 / (2 * G_STANDARD)).toFixed(1)) }),
};

export default [
  problem({
    id: 'u3.5.hose',
    title: 'A garden hose and its nozzle',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('mass-flow'),
    topics: ['mass-flow', 'nozzle'],
    variety: ['unknown'],
    vars: {
      flow: range(2, 6, 0.25, 'gal/min', GPM),
      D: range(12, 20, 1, 'mm', 1e-3),
      d: range(3, 7, 0.5, 'mm', 1e-3),
    },
    derive: ($) => ({ V1: (4 * $.flow) / (PI * $.D ** 2), V2: (4 * $.flow) / (PI * $.d ** 2) }),
    valid: ($) => $.V2 < 30,
    text: (T) => String.raw`A garden hose of ${T.D} mm inside diameter carries ${T.flow} gal/min of water. The nozzle on its end has a hole of ${T.d} mm. One US gallon is $3.785\times10^{-3}$ m³. How fast does the water move in the hose, and how fast does it leave the nozzle?`,
    parts: [
      num('V1', ($) => $.V1, 'm/s', {
        label: 'speed in the hose',
        traps: [
          [($) => $.V1 / 4, 'The area is πD²/4. The 4 was left out.'],
          [($) => $.V1 * 60, 'The flow is per minute. Divide by 60 to get m³/s.'],
        ],
      }),
      num('V2', ($) => $.V2, 'm/s', {
        label: 'speed at the nozzle',
        traps: [
          [($) => ($.V1 * $.D) / $.d, 'The speed follows the area, and the area goes as the diameter squared.'],
          [($) => $.V2 / 4, 'The area is πd²/4. The 4 was left out.'],
        ],
      }),
    ],
    level: 1,
    hints: ['Liquid water hardly changes its volume. So what is the same in the hose and in the hole?', String.raw`$\dot V = A_1V_1 = A_2V_2$. Turn gal/min into m³/s first.`],
    steps: ($, sig) => [
      String.raw`$\dot V = ${sig($.flow / GPM)} \times 0.003785/60 = ${sig($.flow)}$ m³/s.`,
      String.raw`In the hose: $A_1 = \pi D^2/4 = ${sig((PI * $.D ** 2) / 4)}$ m², so $V_1 = ${sig($.V1)}$ m/s.`,
      String.raw`At the hole the area is $(D/d)^2 = ${sig(($.D / $.d) ** 2)}$ times smaller, so $V_2 = ${sig($.V2)}$ m/s.`,
    ],
    second: ($) => {
      const mdot = $.flow * RHO;
      const V1 = mdot / (RHO * PI * ($.D / 2) ** 2);
      return { V1, V2: V1 * ($.D / $.d) ** 2 };
    },
    cases: [kase(cite('mass-flow'), { flow: 2.5, D: 13, d: 4 }, { V1: 1.188, V2: 12.55 })],
  }),

  problem({
    id: 'u3.5.hair-dryer',
    title: 'The air from a hair dryer',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('control-volume'),
    topics: ['control-volume', 'mass-flow'],
    variety: ['unknown'],
    vars: {
      P: range(1, 2, 0.1, 'kW', 1e3),
      flow: range(1.4, 2.4, 0.1, 'm³/min', 1 / 60),
      tC1: celsius(16, 28, 1),
      A: range(12, 24, 1, 'cm²', 1e-4),
    },
    derive: ($) => {
      const m = ($.flow * P_ROOM) / (AIR.R * fromC($.tC1));
      const dT = $.P / (m * CP);
      return { m, dT, V: (m * AIR.R * (fromC($.tC1) + dT)) / (P_ROOM * $.A) };
    },
    valid: ($) => $.dT < 80,
    text: (T) => String.raw`A hair dryer draws ${T.P} kW and takes in ${T.flow} m³ of air each minute at ${T.tC1} °C and 101.3 kPa. The air leaves at the same pressure through an opening of ${T.A} cm². Neglect the energy of its speed, and heat lost through the case. Take $c_p = 1.005$ kJ/(kg·K). Find the temperature and the speed of the air that leaves.`,
    parts: [
      num('T2', ($) => $.tC1 + $.dT, '°C', {
        label: 'exit temperature',
        traps: [
          [($) => $.dT, 'That is the rise. Add it to the inlet temperature.'],
          [($) => $.tC1 + ($.dT * CP) / CV, 'Air flows through the dryer, so the balance uses h, and c_p with it.'],
          [($) => $.tC1 + $.P / ($.flow * CP), 'The volume flow was used as a mass flow. Multiply it by the density first.'],
        ],
      }),
      num('V', ($) => $.V, 'm/s', {
        label: 'exit speed',
        traps: [
          [($) => $.flow / $.A, 'The air has grown since it came in. Use its volume at the exit temperature.'],
          [($) => $.V * 60, 'The flow is per minute. Divide by 60.'],
        ],
      }),
    ],
    level: 2,
    hints: ['All the electricity ends up in the air. What does the energy balance leave when there is no height and no speed to count?', String.raw`$\dot W_{el} = \dot m c_p(T_2 - T_1)$ with $\dot m = P\dot V_1/(RT_1)$. Then $V_2 = \dot m v_2/A$ with $v_2 = RT_2/P$.`],
    steps: ($, sig) => [
      String.raw`$\dot m = 101.3 \times ${sig($.flow)}/(0.2870 \times ${sig(fromC($.tC1))}) = ${sig($.m)}$ kg/s.`,
      String.raw`$\Delta T = ${sig($.P / 1e3)}/(${sig($.m)} \times 1.005) = ${sig($.dT)}$ °C, so $T_2 = ${sig($.tC1 + $.dT)}$ °C.`,
      String.raw`$v_2 = 0.2870 \times ${sig(fromC($.tC1) + $.dT)}/101.3 = ${sig((AIR.R * (fromC($.tC1) + $.dT)) / P_ROOM)}$ m³/kg, so $V_2 = ${sig($.V)}$ m/s.`,
    ],
    second: ($) => {
      // At constant pressure the volume grows in the ratio of the absolute temperatures.
      const T1 = fromC($.tC1);
      const T2 = T1 * (1 + ($.P * AIR.R) / ($.flow * P_ROOM * CP));
      return { T2: toC(T2), V: (($.flow / $.A) * T2) / T1 };
    },
    cases: [kase(cite('control-volume'), { P: 1.5, flow: 2, tC1: 20, A: 15 }, { T2: 57.18, V: 25.04 })],
  }),

  problem({
    id: 'u3.5.leak',
    title: 'What a leak in an air line costs',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('mass-flow'),
    topics: ['mass-flow', 'compressor'],
    variety: ['unknown'],
    vars: {
      d: range(1, 4, 0.5, 'mm', 1e-3),
      p: range(300, 450, 25, 'kPa', KPA),
      tC: celsius(-34, -20, 2),
      e: range(300, 450, 25, 'kJ', KJ),
      cost: range(10, 30, 2, 'cents'),
    },
    derive: ($) => {
      const T = fromC($.tC);
      const V = Math.round(sqrt(1.4 * AIR.R * T));
      const v = (AIR.R * T) / $.p;
      const A = (PI * $.d ** 2) / 4;
      const m = (A * V) / v;
      return { V, v, A, m, year: ((m * $.e * 8760 * 3600) / KWH) * $.cost };
    },
    text: (T, $) => String.raw`A compressed-air line has a leak of ${T.d} mm diameter. In the hole the air is at ${T.p} kPa and ${T.tC} °C, and moves at ${$.V} m/s, the speed of sound there. The compressor uses ${T.e} kJ of electricity for each kilogram of air, and runs all year. At ${T.cost} cents per kWh, find the mass flow through the leak and what it costs in a year.`,
    parts: [
      num('m', ($) => $.m, 'g/s', {
        scale: GRAM,
        label: 'mass flow',
        traps: [
          [($) => 4 * $.m, 'The area is πd²/4. The 4 was left out.'],
          [($) => ($.A * $.V * $.p) / (AIR.R * abs($.tC)), 'The ideal-gas law needs kelvin, not °C.'],
          [($) => ($.A * $.V * P_ROOM) / (AIR.R * fromC($.tC)), 'The air in the hole is still under pressure. Use the pressure there.'],
        ],
      }),
      num('year', ($) => $.year, 'dollars', {
        scale: 100,
        label: 'cost per year',
        traps: [
          [($) => $.year / 24, 'A day has 24 hours. A year of running is 8760 hours.'],
          [($) => $.year / 100, 'The price is in cents. This is a hundredth of the cost.'],
        ],
      }),
    ],
    level: 3,
    hints: ['Work from the hole to the bill. What flows, then what each kilogram cost to compress?', String.raw`$\dot m = AV/v$ with $v = RT/P$ in the hole. Multiply by the energy per kilogram to get kW, and by 8760 h to get kWh.`],
    steps: ($, sig) => [
      String.raw`$v = 0.2870 \times ${sig(fromC($.tC))}/${sig($.p / KPA)} = ${sig($.v)}$ m³/kg.`,
      String.raw`$\dot m = ${sig($.A)} \times ${$.V}/${sig($.v)} = ${sig($.m)}$ kg/s, or $${sig($.m / GRAM)}$ g/s.`,
      String.raw`Power: $${sig($.m)} \times ${sig($.e / KJ)} = ${sig(($.m * $.e) / 1e3)}$ kW. In a year: $${sig((($.m * $.e) / 1e3) * 8760)}$ kWh.`,
      String.raw`At ${sig($.cost)} cents each, that is $${sig($.year / 100)}$ dollars.`,
    ],
    second: ($) => {
      const perHour = PI * ($.d / 2) ** 2 * $.V * 3600 * ($.p / (AIR.R * fromC($.tC)));
      return { m: perHour / 3.6, year: ((perHour * 8760 * $.e) / KWH) * ($.cost / 100) };
    },
    cases: [kase(cite('mass-flow'), { d: 3, p: 375, tC: -28, e: 350, cost: 16 }, { m: 11.83, year: 5802 })],
  }),

  problem({
    id: 'u3.5.feed-pump',
    title: 'The pump that feeds a boiler',
    exam: 'u3',
    ch: '5',
    lab: 'devices',
    src: cite('control-volume'),
    topics: ['pump', 'control-volume'],
    variety: ['unknown'],
    vars: {
      m: range(10, 100, 5, 'kg/s'),
      tC: choice([30, '30'], [35, '35'], [40, '40'], [45, '45'], [50, '50'], [55, '55'], [60, '60']),
      p2: range(4, 12, 1, 'MPa', MPA),
      eta: range(70, 90, 1, '%', 0.01),
    },
    derive: ($) => {
      const p1 = 20e3;
      const one = waterTP(fromC($.tC), p1);
      return { p1, one, v: satT(fromC($.tC)).vf, w: waterP($.p2, 's', one.s).h - one.h };
    },
    text: (T) => String.raw`A pump takes liquid water at ${T.tC} °C and 20 kPa to ${T.p2} MPa, at ${T.m} kg/s. Its efficiency is ${T.eta}%. Find the work per kilogram that a pump without losses would need, and the power this pump draws.`,
    parts: [
      num('w', ($) => $.w, 'kJ/kg', {
        scale: KJ,
        label: 'ideal work',
        alt: ($) => ($.v * ($.p2 - $.p1)) / KJ,
        traps: [
          [($) => 1000 * $.w, 'A factor of 1000 is loose. m³/kg times kPa is kJ/kg, and times Pa it is J/kg.'],
          [($) => satP($.p2).hf - $.one.h, 'That enthalpy is for water at its boiling point. A pump hardly warms the water.'],
        ],
      }),
      num('P', ($) => ($.m * $.w) / $.eta, 'kW', {
        scale: KJ,
        label: 'power drawn',
        alt: ($) => ($.m * $.v * ($.p2 - $.p1)) / $.eta / KJ,
        traps: [
          [($) => $.m * $.w * $.eta, 'Losses make the pump draw more, not less. Divide by the efficiency.'],
          [($) => $.m * $.w, 'That is the ideal pump. A real one needs that divided by its efficiency.'],
        ],
      }),
    ],
    level: 2,
    hints: ['A liquid hardly changes its volume. What does that do for the work of raising its pressure?', String.raw`$w \approx v(P_2 - P_1)$ with $v = v_f$ at the water's temperature. With $P$ in kPa the answer is in kJ/kg.`],
    steps: ($, sig) => [
      String.raw`At ${$.tC} °C, $v_f = ${sig($.v)}$ m³/kg.`,
      String.raw`$w \approx ${sig($.v)} \times (${sig($.p2 / KPA)} - 20) = ${sig(($.v * ($.p2 - $.p1)) / KJ)}$ kJ/kg. The full water tables give $${sig($.w / KJ)}$.`,
      String.raw`$\dot W = ${sig($.m)} \times ${sig($.w / KJ)}/${sig($.eta)} = ${sig(($.m * $.w) / $.eta / KJ)}$ kW.`,
    ],
    second: ($) => {
      const w = simpson((p) => waterP(p, 's', $.one.s).v, $.p1, $.p2, 8);
      return { w: w / KJ, P: ($.m * w) / $.eta / KJ };
    },
    sim: {
      scenario: 'pump',
      setup(s, $) { Object.assign(s, { m: $.m, p1: $.p1, T1: fromC($.tC), p2: $.p2, T2: waterP($.p2, 's', $.one.s).T, x2: null }); },
      read: (c) => ({ w: -c.w }),
    },
    cases: [kase(cite('control-volume'), { m: 50, tC: 45, p2: 8, eta: 80 }, { w: 8.05, P: 503 })],
  }),

  problem({
    id: 'u3.5.well-pump',
    title: 'Lifting water from a well',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('control-volume'),
    topics: ['pump', 'control-volume'],
    variety: ['unknown'],
    vars: {
      flow: range(0.3, 1.2, 0.05, 'L/s', 1e-3),
      z: range(15, 90, 5, 'm'),
      p: range(200, 450, 25, 'kPa', KPA),
      eta: range(40, 70, 2, '%', 0.01),
    },
    derive: ($) => ({ w: $.p / RHO + G_STANDARD * $.z }),
    text: (T) => String.raw`A pump in a well lifts ${T.flow} L/s of water by ${T.z} m into a house tank, where the pressure is ${T.p} kPa above the atmosphere's. The water starts at atmospheric pressure and hardly moves at either end. Take 1000 kg/m³. Find the energy each kilogram gains. The pump's efficiency is ${T.eta}%. What power does it draw?`,
    parts: [
      num('w', ($) => $.w, 'J/kg', {
        label: 'energy gained',
        traps: [
          [($) => $.p / RHO, 'That covers the pressure only. The water is lifted as well.'],
          [($) => G_STANDARD * $.z, 'That covers the height only. The water also enters a tank under pressure.'],
        ],
      }),
      num('P', ($) => ($.flow * RHO * $.w) / $.eta, 'W', {
        label: 'power drawn',
        traps: [
          [($) => $.flow * RHO * $.w * $.eta, 'Losses make the pump draw more. Divide by the efficiency.'],
          [($) => $.flow * RHO * $.w, 'That is what the water gains. The pump draws more, because of its losses.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Which terms of the energy balance change here? Compare the ends one term at a time.', String.raw`Each kilogram gains $\Delta P/\rho + g\,\Delta z$. The power is $\dot m$ times that, over the efficiency.`],
    steps: ($, sig) => [
      String.raw`Pressure: $${sig($.p)}/1000 = ${sig($.p / RHO)}$ J/kg. Height: $9.807 \times ${sig($.z)} = ${sig(G_STANDARD * $.z)}$ J/kg.`,
      String.raw`Together: $${sig($.w)}$ J/kg.`,
      String.raw`$\dot W = ${sig($.flow * RHO)} \times ${sig($.w)}/${sig($.eta)} = ${sig(($.flow * RHO * $.w) / $.eta)}$ W.`,
    ],
    second: ($) => {
      // The tank's pressure as extra height of water.
      const head = $.z + $.p / (RHO * G_STANDARD);
      return { w: G_STANDARD * head, P: (RHO * G_STANDARD * head * $.flow) / $.eta };
    },
    cases: [kase(cite('control-volume'), { flow: 0.6, z: 40, p: 300, eta: 60 }, { w: 692.3, P: 692.3 })],
  }),

  problem({
    id: 'u3.5.exhaust',
    title: 'How wet is the exhaust?',
    exam: 'u3',
    ch: '5',
    lab: 'devices',
    src: cite('turbine'),
    topics: ['turbine', 'tables', 'quality'],
    variety: ['unknown'],
    vars: {
      m: range(10, 80, 5, 'kg/s'),
      p1: choice([4e6, '4'], [5e6, '5'], [6e6, '6'], [8e6, '8'], [10e6, '10']),
      tC1: celsius(410, 540, 10),
      p2: choice([5e3, '5'], [7.5e3, '7.5'], [10e3, '10'], [15e3, '15'], [20e3, '20']),
      w: range(850, 1200, 10, 'kJ/kg', KJ),
    },
    derive: ($) => {
      const h1 = waterTP(fromC($.tC1), $.p1).h;
      const s = satP($.p2);
      return { h1, s, x: (h1 - $.w - s.hf) / s.hfg };
    },
    valid: ($) => $.tC1 % 50 !== 0 && $.x > 0.82 && $.x < 0.97,
    text: (T) => String.raw`A turbine takes ${T.m} kg/s of steam at ${T.p1} MPa and ${T.tC1} °C, and exhausts it at ${T.p2} kPa. Each kilogram gives ${T.w} kJ of work. No heat is lost, and speeds do not matter. Find the power in MW and the quality of the exhaust.`,
    parts: [
      num('P', ($) => $.m * $.w, 'MW', {
        scale: MPA,
        label: 'power',
        traps: [
          [($) => 1000 * $.m * $.w, 'kg/s times kJ/kg gives kW. Divide by 1000 to get MW.'],
          [($) => $.w * 1000, 'That is the work of one kilogram. Multiply by the kilograms each second.'],
        ],
      }),
      num('x', ($) => $.x, '', {
        label: 'exhaust quality',
        alt: ($) => (rowAt($.p1, $.tC1) - $.w - $.s.hf) / $.s.hfg,
        traps: [
          [($) => ($.h1 - $.w) / $.s.hfg, 'The liquid already holds h_f. Take it off before you divide by h_fg.'],
          [($) => ($.h1 - $.w) / $.s.hg, 'Quality is not h over h_g. Use the lever rule, x = (h − h_f)/h_fg.'],
        ],
      }),
    ],
    level: 2,
    hints: ['The balance gives the exhaust one property. Which one?', String.raw`$h_2 = h_1 - w$. Read $h_1$ between two rows of the superheated table, then use $x = (h_2 - h_f)/h_{fg}$ at the exhaust pressure.`],
    steps: ($, sig) => [
      String.raw`$\dot W = ${sig($.m)} \times ${sig($.w / KJ)} = ${sig(($.m * $.w) / 1e3)}$ kW, or $${sig(($.m * $.w) / MPA)}$ MW.`,
      String.raw`Superheated steam: $h_1 = ${sig($.h1 / KJ)}$ kJ/kg, so $h_2 = ${sig(($.h1 - $.w) / KJ)}$ kJ/kg.`,
      String.raw`At ${sig($.p2 / KPA)} kPa, $h_f = ${sig($.s.hf / KJ)}$ and $h_{fg} = ${sig($.s.hfg / KJ)}$ kJ/kg.`,
      String.raw`$x_2 = (${sig(($.h1 - $.w) / KJ)} - ${sig($.s.hf / KJ)})/${sig($.s.hfg / KJ)} = ${sig($.x)}$.`,
    ],
    second: ($) => {
      const x = root((q) => mixP($.p2, q).h - ($.h1 - $.w), 0, 1);
      return { P: ($.m * ($.h1 - mixP($.p2, x).h)) / MPA, x };
    },
    sim: {
      scenario: 'turbine',
      setup(s, $) { Object.assign(s, { m: $.m, p1: $.p1, T1: fromC($.tC1), p2: $.p2, x2: $.x }); },
      read: (c) => ({ P: c.W }),
    },
    cases: [kase(cite('turbine'), { m: 50, p1: 8e6, tC1: 480, p2: 10e3, w: 1000 }, { P: 50, x: 0.9023 })],
  }),

  problem({
    id: 'u3.5.keep-terms',
    title: 'Which terms do you keep?',
    kind: 'conceptual',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('control-volume'),
    topics: ['control-volume'],
    variety: ['configuration'],
    vars: {
      kind: choice(
        ['steam', 'Steam goes through a turbine'],
        ['nozzle', 'Steam goes through a nozzle'],
        ['dam', 'Water falls through a pipe to a turbine at the foot of a dam'],
        ['fountain', 'Water leaves a fountain’s nozzle and rises to the top of its jet'],
      ),
      k: range(1, 16, 1),
    },
    derive: ($) => STREAMS[$.kind]($.k),
    text: (T, $, sig) => {
      const h = $.dh ? `Its enthalpy falls by ${sig($.dh / KJ)} kJ/kg.` : 'Its enthalpy does not change.';
      return String.raw`${T.kind}. ${h} Its speed goes from ${sig($.V1)} to ${sig($.V2)} m/s, and it ${$.dz > 0 ? 'drops' : 'rises'} by ${sig(abs($.dz))} m. A change that is less than 5% of the largest one can be dropped. Which changes do you keep?`;
    },
    parts: [mc('keep', [
      ['h', 'Enthalpy only', 'Right for a turbine with a large drop in h. A hundred metres each second is worth 5 kJ/kg, and ten metres of height is worth 0.1 kJ/kg.'],
      ['hke', 'Enthalpy and speed', 'Right for a nozzle, where the drop in h becomes speed. Divide V²/2 by 1000 to compare it with h in kJ/kg.'],
      ['pe', 'Height only', 'Right where a liquid falls a long way and its temperature and speed hardly change. Height is the only thing left to give work.'],
      ['kepe', 'Speed and height', 'Right for a free jet of water. Speed turns into height, and h stays.'],
    ], ($) => ({ steam: 'h', nozzle: 'hke', dam: 'pe', fountain: 'kepe' })[$.kind], { label: 'the terms that stay' })],
    level: 2,
    hints: ['Put the three changes in the same unit, then compare their sizes.', String.raw`In J/kg the three are $\Delta h$, $\tfrac12(V_2^2 - V_1^2)$ and $g\,\Delta z$. Remember that 1 kJ is 1000 J.`],
    steps: ($, sig) => {
      const ke = ($.V2 ** 2 - $.V1 ** 2) / 2;
      return [
        String.raw`Enthalpy: $${sig($.dh / KJ)}$ kJ/kg.`,
        String.raw`Speed: $\tfrac12(${sig($.V2)}^2 - ${sig($.V1)}^2) = ${sig(ke)}$ J/kg, or $${sig(ke / KJ)}$ kJ/kg.`,
        String.raw`Height: $9.807 \times ${sig(abs($.dz))} = ${sig(G_STANDARD * abs($.dz))}$ J/kg, or $${sig((G_STANDARD * abs($.dz)) / KJ)}$ kJ/kg.`,
        'Keep each one that is at least a twentieth of the largest.',
      ];
    },
    second: ($) => {
      const size = { h: abs($.dh), ke: abs($.V2 ** 2 - $.V1 ** 2) / 2, pe: G_STANDARD * abs($.dz) };
      const top = max(...Object.values(size));
      return { keep: Object.keys(size).filter((k) => size[k] >= 0.05 * top).join('') };
    },
    cases: [kase(cite('control-volume'), { kind: 'nozzle', k: 5 }, { keep: 'hke' }), kase(cite('control-volume'), { kind: 'dam', k: 5 }, { keep: 'pe' })],
  }),

  problem({
    id: 'u3.5.expansion-valve',
    title: 'A refrigerator’s expansion valve',
    exam: 'u3',
    ch: '5',
    lab: 'devices',
    src: cite('throttle'),
    topics: ['throttle', 'tables', 'quality'],
    variety: ['unknown'],
    vars: { tC1: rows(24, 48), tC2: rows(-32, 0), Q: range(80, 300, 10, 'W') },
    derive: ($) => {
      const h1 = R134A.sat(fromC($.tC1)).f.h;
      const { f, g } = R134A.sat(fromC($.tC2));
      return { h1, hf: f.h, hg: g.h, x: (h1 - f.h) / (g.h - f.h), m: $.Q / (g.h - h1) };
    },
    text: (T) => String.raw`In a refrigerator, R-134a reaches the expansion valve as saturated liquid at ${T.tC1} °C and leaves it at ${T.tC2} °C. It then boils until it is all vapour, and takes ${T.Q} W from the food on the way. What share of it is already vapour when it leaves the valve? What mass flow is needed?`,
    parts: [
      num('x', ($) => $.x, '', {
        label: 'quality after the valve',
        traps: [
          [($) => $.h1 / ($.hg - $.hf), 'The cold liquid holds h_f. Take it off before you divide by h_fg.'],
          [($) => 1 - $.x, 'That is the share still liquid.'],
        ],
      }),
      num('m', ($) => $.m, 'g/s', {
        scale: GRAM,
        label: 'mass flow',
        traps: [
          [($) => $.Q / ($.hg - $.hf), 'Part of it boiled in the valve and cannot boil again. Only the liquid that is left cools the food.'],
          [($) => $.Q / $.hg, 'The refrigerant arrives with the enthalpy it had before the valve. Use the change, h_g − h₁.'],
        ],
      }),
    ],
    level: 2,
    hints: ['A valve has no shaft and no time to take in heat. So what stays the same across it?', String.raw`$h_2 = h_1 = h_f$ at the warm temperature. Then $x = (h_2 - h_f)/h_{fg}$ at the cold one, and each kilogram takes $h_g - h_2$ from the food.`],
    steps: ($, sig) => [
      String.raw`At ${$.tC1} °C, $h_f = ${sig($.h1 / KJ)}$ kJ/kg, and the valve keeps it.`,
      String.raw`At ${$.tC2} °C, $h_f = ${sig($.hf / KJ)}$ and $h_g = ${sig($.hg / KJ)}$ kJ/kg.`,
      String.raw`$x = (${sig($.h1 / KJ)} - ${sig($.hf / KJ)})/(${sig($.hg / KJ)} - ${sig($.hf / KJ)}) = ${sig($.x)}$.`,
      String.raw`$\dot m = ${sig($.Q / KJ)}/(${sig($.hg / KJ)} - ${sig($.h1 / KJ)}) = ${sig($.m)}$ kg/s.`,
    ],
    second: ($) => {
      const x = root((q) => q * $.hg + (1 - q) * $.hf - $.h1, 0, 1);
      return { x, m: $.Q / ((1 - x) * ($.hg - $.hf)) / GRAM };
    },
    sim: {
      scenario: 'fridge',
      setup(s, $) { Object.assign(s, { T1: fromC($.tC1), p1: R134A.psat(fromC($.tC1)), p2: R134A.psat(fromC($.tC2)) }); },
      read: (c) => ({ x: c.x2 }),
    },
    cases: [kase(cite('throttle'), { tC1: 36, tC2: -20, Q: 100 }, { x: 0.361, m: 0.735 })],
  }),

  problem({
    id: 'u3.5.fridge-compressor',
    title: 'A refrigerator’s compressor',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('compressor'),
    topics: ['compressor', 'tables', 'interpolation'],
    variety: ['unknown'],
    vars: {
      m: range(0.5, 4, 0.25, 'g/s', GRAM),
      tC1: rows(-28, -8),
      p2: choice([600e3, '600'], [800e3, '800'], [1000e3, '1000']),
      tC2: choice([52, '52'], [54, '54'], [55, '55'], [56, '56'], [58, '58'], [62, '62'], [64, '64'], [65, '65'], [66, '66'], [68, '68']),
    },
    derive: ($) => {
      const { g } = R134A.sat(fromC($.tC1));
      return { h1: g.h, v1: g.v, h2: R134A.tp(fromC($.tC2), $.p2, 'g').h };
    },
    text: (T) => String.raw`A refrigerator's compressor draws in R-134a as saturated vapour at ${T.tC1} °C, at ${T.m} g/s. It sends it out at ${T.p2} kPa and ${T.tC2} °C. Neglect heat lost from the compressor. Find the power it needs, and the volume of vapour it draws in each minute.`,
    parts: [
      num('P', ($) => $.m * ($.h2 - $.h1), 'W', {
        label: 'power',
        alt: ($) => $.m * (rRowAt($.p2, $.tC2) - $.h1),
        traps: [
          [($) => $.m * ($.h2 - R134A.sat(fromC($.tC1)).f.h), 'It draws in vapour. Read h_g, not h_f.'],
          [($) => 1000 * $.m * ($.h2 - $.h1), 'The flow is in grams each second. Turn it into kilograms.'],
        ],
      }),
      num('V', ($) => $.m * $.v1 * 60, 'L/min', {
        scale: 1e-3,
        label: 'volume drawn in',
        traps: [
          [($) => $.m * $.v1, 'That is the volume each second. There are 60 of them in a minute.'],
          [($) => $.m * R134A.tp(fromC($.tC2), $.p2, 'g').v * 60, 'That is the volume it sends out. Use the vapour as it comes in.'],
        ],
      }),
    ],
    level: 2,
    hints: ['One state is on the edge of the dome and the other is outside it. Which table holds each?', String.raw`Read $h_g$ and $v_g$ at the cold temperature, and $h_2$ between two rows of the superheated table. Then $\dot W = \dot m(h_2 - h_1)$ and $\dot V = \dot m v_1$.`],
    steps: ($, sig) => [
      String.raw`At ${$.tC1} °C, $h_g = ${sig($.h1 / KJ)}$ kJ/kg and $v_g = ${sig($.v1)}$ m³/kg.`,
      String.raw`At ${sig($.p2 / KPA)} kPa and ${$.tC2} °C, $h_2 = ${sig($.h2 / KJ)}$ kJ/kg.`,
      String.raw`$\dot W = ${sig($.m)} \times (${sig($.h2 / KJ)} - ${sig($.h1 / KJ)}) = ${sig(($.m * ($.h2 - $.h1)) / KJ)}$ kW, or $${sig($.m * ($.h2 - $.h1))}$ W.`,
      String.raw`$\dot V = ${sig($.m)} \times ${sig($.v1)} \times 60 = ${sig($.m * $.v1 * 60)}$ m³/min, or $${sig($.m * $.v1 * 6e4)}$ L/min.`,
    ],
    second: ($) => {
      // The balance with u and flow work kept apart.
      const [T1, T2] = [fromC($.tC1), fromC($.tC2)];
      const [a, b] = [R134A.sat(T1).g, R134A.tp(T2, $.p2, 'g')];
      return { P: $.m * (b.u + $.p2 * b.v - a.u - R134A.psat(T1) * a.v), V: ($.m * a.v * 60) / 1e-3 };
    },
    cases: [kase(cite('compressor'), { m: 1, tC1: -20, p2: 800e3, tC2: 55 }, { P: 53.35, V: 8.844 })],
  }),

  problem({
    id: 'u3.5.wet-steam',
    title: 'Measuring how wet the steam is',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('throttle'),
    topics: ['throttle', 'quality', 'interpolation'],
    variety: ['unknown'],
    vars: {
      p: choice([600e3, '600'], [800e3, '800'], [1000e3, '1000'], [1200e3, '1200'], [1400e3, '1400'], [1600e3, '1600'], [2000e3, '2000']),
      tC2: celsius(103, 140, 1),
    },
    derive: ($) => {
      const h = waterTP(fromC($.tC2), 100e3).h;
      const s = satP($.p);
      return { h, s, x: (h - s.hf) / s.hfg, least: (satP(100e3).hg - s.hf) / s.hfg };
    },
    valid: ($) => $.x < 0.995,
    text: (T) => String.raw`Wet steam flows in a main at ${T.p} kPa. A small sample goes through a valve to 100 kPa, where a thermometer reads ${T.tC2} °C. No heat is lost. Find the quality of the steam in the main. Below what quality would this method stop working?`,
    parts: [
      num('x', ($) => $.x, '', {
        label: 'quality in the main',
        tol: 0.003,
        alt: ($) => { const [a, b] = [100, 150].map((t) => waterTP(fromC(t), 100e3).h); return (a + (($.tC2 - 100) / 50) * (b - a) - $.s.hf) / $.s.hfg; },
        traps: [
          [($) => $.h / $.s.hfg, 'The liquid already holds h_f. Take it off before you divide by h_fg.'],
          [($) => ($.h - satP(100e3).hf) / satP(100e3).hfg, 'The sample is superheated at 100 kPa, so it has no quality there. Use h_f and h_fg of the main.'],
        ],
      }),
      num('least', ($) => $.least, '', {
        label: 'lowest quality it can read',
        tol: 0.003,
        traps: [
          [($) => satP(100e3).hg / $.s.hfg, 'Take off h_f at the pressure of the main before you divide.'],
          [($) => satP(100e3).hg / $.s.hg, 'Quality is not h over h_g. Use the lever rule at the pressure of the main.'],
        ],
      }),
    ],
    level: 3,
    hints: ['In the main, pressure and temperature go together, so they cannot fix the state. Where can they?', String.raw`Read $h$ where the sample is superheated. The valve kept it, so $x = (h - h_f)/h_{fg}$ with the values of the main. The method ends where the sample is only just dry.`],
    steps: ($, sig) => [
      String.raw`At 100 kPa and ${$.tC2} °C the steam is superheated: $h = ${sig($.h / KJ)}$ kJ/kg.`,
      String.raw`At ${sig($.p / KPA)} kPa, $h_f = ${sig($.s.hf / KJ)}$ and $h_{fg} = ${sig($.s.hfg / KJ)}$ kJ/kg.`,
      String.raw`$x = (${sig($.h / KJ)} - ${sig($.s.hf / KJ)})/${sig($.s.hfg / KJ)} = ${sig($.x)}$.`,
      String.raw`The sample must reach at least $h_g = ${sig(satP(100e3).hg / KJ)}$ kJ/kg at 100 kPa. That is $x = ${sig($.least)}$ in the main.`,
    ],
    second: ($) => {
      const at = (tC) => root((q) => mixP($.p, q).h - waterTP(fromC(tC), 100e3).h, 0, 1);
      const dry = satP(100e3).T;
      return { x: at($.tC2), least: at(toC(dry) + 1e-7) };
    },
    cases: [kase(cite('throttle'), { p: 1000e3, tC2: 110 }, { x: 0.960, least: 0.9493 })],
  }),

  problem({
    id: 'u3.5.shower-tap',
    title: 'Setting a shower tap',
    exam: 'u3',
    ch: '5',
    lab: 'heater',
    src: cite('mixing'),
    topics: ['mixing', 'mass-flow'],
    variety: ['unknown'],
    vars: {
      m: range(0.1, 0.2, 0.01, 'kg/s'),
      tCh: celsius(50, 65, 1),
      tCc: celsius(12, 22, 1),
      tC3: celsius(36, 41, 1),
      drop: range(4, 10, 1, '°C'),
    },
    derive: ($) => {
      const [hh, hc, h3, cold] = [$.tCh, $.tCc, $.tC3, $.tCc - $.drop].map((t) => liquid(t));
      const mh = ($.m * (h3 - hc)) / (hh - hc);
      return { hh, hc, h3, mh, T3: toC(waterP(P_MAIN, 'h', (mh * hh + ($.m - mh) * cold) / $.m).T) };
    },
    text: (T) => String.raw`A shower needs ${T.m} kg/s of water at ${T.tC3} °C. The tap mixes hot water at ${T.tCh} °C with cold water at ${T.tCc} °C. How much hot water does it take? In winter the cold water is ${T.drop} °C colder. If nobody moves the tap, and both flows stay the same, how warm is the shower?`,
    parts: [
      num('mh', ($) => $.mh, 'kg/s', {
        label: 'hot flow',
        traps: [
          [($) => $.m - $.mh, 'That is the cold flow. The share of hot water is (T₃ − T_c)/(T_h − T_c).'],
          [($) => ($.m * $.tC3) / $.tCh, 'The cold water is not at 0 °C. It brings energy of its own.'],
        ],
      }),
      num('T3', ($) => $.T3, '°C', {
        label: 'shower in winter',
        tol: 0.003,
        traps: [
          [($) => $.tC3 - $.drop, 'Only part of the flow is cold, so only that part of the drop reaches you.'],
          [($) => $.tC3 - ($.drop * $.mh) / $.m, 'The hot share was used. The drop comes with the cold share.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Two unknown flows need two balances. Which two?', String.raw`$\dot m_h + \dot m_c = \dot m_3$ and $\dot m_hT_h + \dot m_cT_c = \dot m_3T_3$, because water's specific heat hardly changes. In winter, put the new $T_c$ in the second one.`],
    steps: ($, sig) => [
      String.raw`$\dot m_h = \dot m\,(T_3 - T_c)/(T_h - T_c) = ${sig($.m)} \times ${sig($.tC3 - $.tCc)}/${sig($.tCh - $.tCc)} = ${sig($.mh)}$ kg/s.`,
      String.raw`The cold flow is $${sig($.m - $.mh)}$ kg/s, which is $${sig(1 - $.mh / $.m)}$ of the total.`,
      String.raw`That share of the drop reaches the shower: $${sig(1 - $.mh / $.m)} \times ${sig($.drop)} = ${sig((1 - $.mh / $.m) * $.drop)}$ °C.`,
      String.raw`So the shower is at $${sig($.T3)}$ °C.`,
    ],
    second: ($) => {
      const heat = (a, b) => simpson((T) => waterTP(T, P_MAIN).cp, fromC(a), fromC(b), 20);
      const up = heat($.tCc, $.tC3);
      const share = up / (up + heat($.tC3, $.tCh));
      const T3 = root((t) => (1 - share) * heat($.tCc - $.drop, t) - share * heat(t, $.tCh), $.tCc - $.drop, $.tCh);
      return { mh: share * $.m, T3 };
    },
    sim: {
      scenario: 'mixer',
      setup(s, $) { Object.assign(s, { mh: $.mh, Thi: fromC($.tCh), mc: $.m - $.mh, Tci: fromC($.tCc - $.drop), p: P_MAIN }); },
      read: (c) => ({ T3: toC(c.T3) }),
    },
    cases: [kase(cite('mixing'), { m: 0.16, tCh: 60, tCc: 15, tC3: 38, drop: 10 }, { mh: 0.0818, T3: 33.1 })],
  }),

  problem({
    id: 'u3.5.radiator',
    title: 'A car radiator',
    exam: 'u3',
    ch: '5',
    lab: 'heater',
    src: cite('heat-exchanger'),
    topics: ['heat-exchanger'],
    variety: ['unknown'],
    vars: {
      mh: range(0.6, 2, 0.1, 'kg/s'),
      tChi: celsius(85, 105, 1),
      dT: range(5, 12, 1, '°C'),
      mc: range(1, 3, 0.1, 'kg/s'),
      tCci: celsius(10, 40, 1),
    },
    derive: ($) => {
      const Q = $.mh * (liquid($.tChi) - liquid($.tChi - $.dT));
      const h = AIR.h(fromC($.tCci)) + Q / $.mc;
      return { Q, Tco: toC(root((T) => AIR.h(T) - h, 250, 500)) };
    },
    valid: ($) => $.Tco < $.tChi - 6,
    text: (T) => String.raw`Coolant flows through a radiator at ${T.mh} kg/s. It enters at ${T.tChi} °C and leaves ${T.dT} °C cooler. Air blows through at ${T.mc} kg/s from ${T.tCci} °C. Treat the coolant as liquid water at 200 kPa. Find the heat passed to the air and the temperature of the air that leaves.`,
    parts: [
      num('Q', ($) => $.Q, 'kW', {
        scale: KJ,
        label: 'heat passed',
        alt: ($) => $.mh * 4.2 * $.dT,
        traps: [
          [($) => $.mh * CP * $.dT, 'That is the specific heat of air. The coolant is water, at about 4.2 kJ/(kg·K).'],
          [($) => $.mc * C_W * $.dT, 'That is the air’s flow with the coolant’s drop. Keep each stream with its own flow.'],
        ],
      }),
      num('Tco', ($) => $.Tco, '°C', {
        label: 'air leaving',
        alt: ($) => $.tCci + $.Q / ($.mc * CP),
        traps: [
          [($) => $.tCci + $.dT, 'Both streams pass the same heat, not the same change in temperature.'],
          [($) => $.tCci + $.Q / ($.mc * C_W), 'That is water’s specific heat. Air holds a quarter as much, so it warms more.'],
          [($) => $.Q / ($.mc * CP), 'That is the rise. Add it to the inlet temperature.'],
        ],
      }),
    ],
    level: 2,
    hints: ['You know everything about one of the streams. Start with that one.', String.raw`$\dot Q = \dot m_h c\,\Delta T_h$ with water's $c$. The air takes the same $\dot Q$, so $\Delta T_c = \dot Q/(\dot m_c c_p)$.`],
    steps: ($, sig) => [
      String.raw`Coolant: $\dot Q = ${sig($.mh)} \times (${sig(liquid($.tChi) / KJ)} - ${sig(liquid($.tChi - $.dT) / KJ)}) = ${sig($.Q / KJ)}$ kW.`,
      String.raw`Air: $\Delta T = ${sig($.Q / KJ)}/(${sig($.mc)} \times 1.007) = ${sig($.Tco - $.tCci)}$ °C.`,
      String.raw`It leaves at $${sig($.Tco)}$ °C.`,
    ],
    second: ($) => {
      const Q = $.mh * simpson((T) => waterTP(T, P_MAIN).cp, fromC($.tChi - $.dT), fromC($.tChi), 20);
      const Tco = root((T) => $.mc * simpson(AIR.cp, fromC($.tCci), T, 20) - Q, fromC($.tCci), 500);
      return { Q: Q / KJ, Tco: toC(Tco) };
    },
    sim: {
      scenario: 'radiator',
      setup(s, $) { Object.assign(s, { mh: $.mh, Thi: fromC($.tChi), Tho: fromC($.tChi - $.dT), mc: $.mc, Tci: fromC($.tCci), p: P_MAIN, cold: 'air' }); },
      read: (c) => ({ Q: c.Q, Tco: toC(c.Tco) }),
    },
    cases: [kase(cite('heat-exchanger'), { mh: 1.2, tChi: 90, dT: 10, mc: 1.6, tCci: 25 }, { Q: 50.4, Tco: 56.3 })],
  }),

  problem({
    id: 'u3.5.condenser',
    title: 'How much river water a condenser needs',
    exam: 'u3',
    ch: '5',
    lab: 'heater',
    src: cite('heat-exchanger'),
    topics: ['heat-exchanger', 'tables', 'quality'],
    variety: ['unknown'],
    vars: {
      ms: range(20, 100, 5, 'kg/s'),
      p: choice([5e3, '5'], [7.5e3, '7.5'], [10e3, '10'], [15e3, '15'], [20e3, '20']),
      x: range(0.84, 0.94, 0.01),
      tC: celsius(8, 20, 1),
      rise: range(6, 11, 1, '°C'),
    },
    derive: ($) => {
      const s = satP($.p);
      const Q = $.ms * $.x * s.hfg;
      return { s, Q, mc: Q / (liquid($.tC + $.rise) - liquid($.tC)) };
    },
    text: (T) => String.raw`A turbine exhausts ${T.ms} kg/s of wet steam at ${T.p} kPa with a quality of ${T.x}. A condenser turns it into saturated liquid at the same pressure. River water cools it, from ${T.tC} °C, and may warm by ${T.rise} °C at most. Find the heat the steam gives up in MW, and the river water needed.`,
    parts: [
      num('Q', ($) => $.Q, 'MW', {
        scale: 1e6,
        label: 'heat given up',
        traps: [
          [($) => $.ms * $.s.hfg, 'Part of the exhaust is already liquid. Only the share x condenses.'],
          [($) => $.ms * ($.s.hf + $.x * $.s.hfg), 'The steam leaves as liquid, and still holds h_f. Take the difference.'],
        ],
      }),
      num('mc', ($) => $.mc, 'kg/s', {
        label: 'river water',
        alt: ($) => $.Q / (C_W * $.rise),
        traps: [
          [($) => $.Q / (C_W * ($.tC + $.rise)), 'Use the rise in temperature, not the temperature it ends at.'],
          [($) => $.Q / (1000 * $.rise), 'The specific heat of water is 4.18 kJ/(kg·K), and it was left out.'],
        ],
      }),
    ],
    level: 2,
    hints: ['The steam condenses and does not cool. Which column of the table is that?', String.raw`$\dot Q = \dot m_s\,x\,h_{fg}$ at the exhaust pressure. The river takes it: $\dot m_c = \dot Q/(c\,\Delta T)$.`],
    steps: ($, sig) => [
      String.raw`At ${sig($.p / KPA)} kPa, $h_{fg} = ${sig($.s.hfg / KJ)}$ kJ/kg.`,
      String.raw`$\dot Q = ${sig($.ms)} \times ${sig($.x)} \times ${sig($.s.hfg / KJ)} = ${sig($.Q / KJ)}$ kW, or $${sig($.Q / 1e6)}$ MW.`,
      String.raw`$\dot m_c = ${sig($.Q / KJ)}/(4.18 \times ${sig($.rise)}) \approx ${sig($.mc)}$ kg/s.`,
    ],
    second: ($) => {
      const Q = $.ms * (mixP($.p, $.x).h - mixP($.p, 0).h);
      const each = simpson((T) => waterTP(T, P_MAIN).cp, fromC($.tC), fromC($.tC + $.rise), 20);
      return { Q: Q / 1e6, mc: Q / each };
    },
    sim: {
      scenario: 'condenser',
      setup(s, $) { Object.assign(s, { mh: $.ms, ph: $.p, xh: $.x, mc: $.mc, Tci: fromC($.tC), p: P_MAIN }); },
      read: (c) => ({ Q: c.Q }),
    },
    cases: [kase(cite('heat-exchanger'), { ms: 50, p: 10e3, x: 0.9, tC: 15, rise: 8 }, { Q: 107.6, mc: 3215 })],
  }),

  problem({
    id: 'u3.5.steam-injection',
    title: 'Heating water by blowing steam into it',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('mixing'),
    topics: ['mixing', 'tables'],
    variety: ['unknown'],
    vars: {
      p: choice([150e3, '150'], [200e3, '200'], [250e3, '250'], [300e3, '300'], [400e3, '400'], [500e3, '500']),
      mw: range(0.5, 4, 0.25, 'kg/s'),
      tC1: celsius(8, 25, 1),
      tC2: celsius(60, 85, 5),
    },
    derive: ($) => {
      const [h1, h2, hg] = [liquid($.tC1, $.p), liquid($.tC2, $.p), satP($.p).hg];
      return { h1, h2, hg, ms: ($.mw * (h2 - h1)) / (hg - h2) };
    },
    text: (T) => String.raw`A laundry heats ${T.mw} kg/s of water from ${T.tC1} °C to ${T.tC2} °C by blowing saturated steam into the pipe, where the pressure is ${T.p} kPa. All of the steam condenses, and no heat is lost. How much steam does it take, and how much hot water comes out?`,
    parts: [
      num('ms', ($) => $.ms, 'kg/s', {
        label: 'steam',
        alt: ($) => ($.mw * 4.18 * ($.tC2 - $.tC1)) / ($.hg / KJ - 4.18 * $.tC2),
        traps: [
          [($) => ($.mw * ($.h2 - $.h1)) / satP($.p).hfg, 'The steam condenses, and then its water cools to the outlet temperature. Each kilogram gives h_g − h₂.'],
          [($) => ($.mw * ($.h2 - $.h1)) / $.hg, 'The condensed steam leaves with the hot water, and keeps h₂. It gives up h_g − h₂.'],
        ],
      }),
      num('m', ($) => $.mw + $.ms, 'kg/s', {
        label: 'hot water',
        traps: [
          [($) => $.mw, 'The steam becomes water and leaves with the rest. Add it.'],
          [($) => $.mw - $.ms, 'Mass in equals mass out. The steam adds to the water.'],
        ],
      }),
    ],
    level: 3,
    hints: ['Two streams enter and one leaves. In what state does the steam leave?', String.raw`$\dot m_s h_g + \dot m_w h_1 = (\dot m_s + \dot m_w)h_2$. Collect $\dot m_s$ on one side.`],
    steps: ($, sig) => [
      String.raw`Steam at ${sig($.p / KPA)} kPa: $h_g = ${sig($.hg / KJ)}$ kJ/kg. Water: $h_1 = ${sig($.h1 / KJ)}$ and $h_2 = ${sig($.h2 / KJ)}$ kJ/kg.`,
      String.raw`$\dot m_s = \dot m_w\dfrac{h_2 - h_1}{h_g - h_2} = ${sig($.mw)} \times \dfrac{${sig(($.h2 - $.h1) / KJ)}}{${sig(($.hg - $.h2) / KJ)}} = ${sig($.ms)}$ kg/s.`,
      String.raw`$\dot m = ${sig($.mw)} + ${sig($.ms)} = ${sig($.mw + $.ms)}$ kg/s.`,
    ],
    second: ($) => {
      // Guess the steam, mix, and compare the outlet's enthalpy with the one wanted.
      const ms = root((m) => (m * $.hg + $.mw * $.h1) / (m + $.mw) - $.h2, 0, $.mw);
      return { ms, m: ($.mw * ($.hg - $.h1)) / ($.hg - $.h2) };
    },
    cases: [kase(cite('mixing'), { p: 300e3, mw: 2, tC1: 15, tC2: 60 }, { ms: 0.1520, m: 2.152 })],
  }),

  problem({
    id: 'u3.5.which-table',
    title: 'Where do you read the enthalpy?',
    kind: 'conceptual',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('control-volume'),
    topics: ['tables', 'control-volume'],
    variety: ['configuration'],
    vars: {
      device: choice(['turbine', 'a turbine'], ['valve', 'a valve'], ['condenser', 'a condenser'], ['mixer', 'a mixing tank']),
      given: choice(['pt', 'temperature'], ['pt2', 'temperature'], ['x', 'quality'], ['dry', 'saturated vapour']),
      p: choice([100e3, '100'], [200e3, '200'], [300e3, '300'], [500e3, '500'], [800e3, '800'], [1000e3, '1000'], [2000e3, '2000'], [3000e3, '3000']),
      tC: celsius(40, 360, 20),
      x: range(0.1, 0.95, 0.05),
    },
    derive: ($) => ({ Ts: toC(satP($.p).T) }),
    valid: ($) => ($.given === 'pt' ? $.tC > $.Ts + 8 : $.given === 'pt2' ? $.tC < $.Ts - 8 : true),
    text: (T, $) => {
      const state = $.given === 'x' ? `with a quality of ${T.x}` : $.given === 'dry' ? 'as saturated vapour' : `at ${T.tC} °C`;
      return String.raw`Water enters ${T.device} at ${T.p} kPa, ${state}. Where do you read its enthalpy?`;
    },
    parts: [mc('where', [
      ['super', 'In the superheated table, at the pressure and the temperature', 'Right when the water is hotter than its boiling point at that pressure. Check the boiling point first.'],
      ['liquid', String.raw`In the saturated table, as $h_f$ at the temperature`, 'Right for a liquid below its boiling point. Its enthalpy follows the temperature, and the pressure hardly matters.'],
      ['mix', String.raw`In the saturated table, as $h_f + x\,h_{fg}$ at the pressure`, 'Right for a mixture. It needs the quality, because pressure and temperature go together there.'],
      ['dry', String.raw`In the saturated table, as $h_g$ at the pressure`, 'Right for vapour that is only just dry. Hotter vapour is superheated, and wetter vapour needs x.'],
    ], ($) => ({ pt: 'super', pt2: 'liquid', x: 'mix', dry: 'dry' })[$.given], { label: 'where to read h' })],
    level: 1,
    hints: ['The device does not matter here. The state does. Compare it with the boiling point at that pressure.', 'Hotter than the boiling point is superheated vapour. Colder is compressed liquid. A quality means a mixture.'],
    steps: ($, sig) => [
      String.raw`At ${sig($.p / KPA)} kPa water boils at $${sig($.Ts)}$ °C.`,
      {
        pt: String.raw`${$.tC} °C is above that, so it is superheated vapour. The table gives $h$ at the pressure and the temperature.`,
        pt2: String.raw`${$.tC} °C is below that, so it is compressed liquid. Use $h \approx h_f$ at ${$.tC} °C.`,
        x: String.raw`A quality means liquid and vapour together: $h = h_f + x\,h_{fg}$ at the pressure.`,
        dry: String.raw`Saturated vapour is the edge of the dome: $h = h_g$ at the pressure.`,
      }[$.given],
    ],
    second: ($) => {
      // Compute h, then see on which side of the dome it falls.
      const s = satP($.p);
      const h = $.given === 'x' ? mixP($.p, $.x).h : $.given === 'dry' ? mixP($.p, 1).h : waterTP(fromC($.tC), $.p).h;
      if (abs(h - s.hg) < 1e-6 * s.hg) return { where: 'dry' };
      return { where: h > s.hg ? 'super' : h < s.hf ? 'liquid' : 'mix' };
    },
    cases: [
      kase(cite('control-volume'), { device: 'valve', given: 'pt', p: 1000e3, tC: 300, x: 0.5 }, { where: 'super' }),
      kase(cite('control-volume'), { device: 'valve', given: 'pt2', p: 1000e3, tC: 160, x: 0.5 }, { where: 'liquid' }),
    ],
  }),

  problem({
    id: 'u3.5.crossing',
    title: 'Can the cold stream get that warm?',
    kind: 'conceptual',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('heat-exchanger'),
    topics: ['heat-exchanger'],
    variety: ['configuration'],
    vars: {
      flow: choice(['same', 'in the same direction'], ['opposite', 'in opposite directions']),
      thi: celsius(70, 95, 5),
      tho: celsius(40, 60, 5),
      tci: celsius(10, 25, 5),
      tco: celsius(28, 104, 4),
    },
    valid: ($) => abs($.tco - $.thi) >= 3 && abs($.tco - $.tho) >= 3,
    text: (T) => String.raw`In a heat exchanger, hot water cools from ${T.thi} °C to ${T.tho} °C. Cold water enters at ${T.tci} °C, and the two streams run ${T.flow}. You may choose the flow rates and make the exchanger as long as you like. A supplier says the cold water can leave at ${T.tco} °C. Can it?`,
    parts: [mc('can', [
      ['yes', 'Yes', 'Heat only has to pass from hotter to colder at every place along the way. When the streams run opposite ways, the cold one leaves beside the hot inlet, so it can pass the hot outlet’s temperature.'],
      ['cross', 'No. It would have to end hotter than the hot stream beside it', 'This is the limit when both streams run the same way. They leave side by side, so the cold one cannot pass the hot outlet.'],
      ['hot', 'No. It would have to end hotter than the hot stream ever is', 'This is the limit for any arrangement. Nothing in the exchanger is hotter than the hot inlet.'],
    ], ($) => ($.tco > $.thi ? 'hot' : $.flow === 'same' && $.tco > $.tho ? 'cross' : 'yes'), { label: 'the claim' })],
    level: 2,
    hints: ['Draw the two streams along the exchanger. Which end of the hot stream is beside the cold outlet?', 'Same direction: the two outlets are side by side. Opposite directions: the cold outlet is beside the hot inlet.'],
    steps: ($) => [
      $.flow === 'same' ? `Both streams leave at the same end. The cold outlet is beside the hot outlet, at ${$.tho} °C.` : `The cold stream leaves where the hot one enters, at ${$.thi} °C.`,
      $.tco > $.thi ? `${$.tco} °C is above the hot inlet, so no arrangement can do it.` : $.flow === 'same' && $.tco > $.tho ? `${$.tco} °C is above that, so heat would have to pass from cold to hot near the end.` : `${$.tco} °C is below that, so heat passes from hot to cold all the way.`,
    ],
    second: ($) => {
      // Step along both streams and look for the smallest gap.
      const gap = (flow) => {
        let least = Infinity;
        for (let i = 0; i <= 200; i++) {
          const q = i / 200;
          const hot = $.thi + ($.tho - $.thi) * q;
          least = min(least, hot - ($.tci + ($.tco - $.tci) * (flow === 'same' ? q : 1 - q)));
        }
        return least;
      };
      return { can: gap($.flow) > 0 ? 'yes' : gap('opposite') > 0 ? 'cross' : 'hot' };
    },
    cases: [
      kase(cite('heat-exchanger'), { flow: 'opposite', thi: 90, tho: 50, tci: 15, tco: 64 }, { can: 'yes' }),
      kase(cite('heat-exchanger'), { flow: 'same', thi: 90, tho: 50, tci: 15, tco: 64 }, { can: 'cross' }),
    ],
  }),

  problem({
    id: 'u3.5.dam',
    title: 'Power from a dam',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('turbine'),
    topics: ['turbine', 'control-volume'],
    variety: ['unknown'],
    vars: {
      flow: range(20, 300, 10, 'm³/s'),
      z: range(30, 200, 5, 'm'),
      eta: range(84, 94, 1, '%', 0.01),
    },
    derive: ($) => ({ P: RHO * $.flow * G_STANDARD * $.z * $.eta, dT: ((1 - $.eta) * G_STANDARD * $.z) / C_W }),
    text: (T) => String.raw`Water falls ${T.z} m through a dam at ${T.flow} m³/s. The turbine turns ${T.eta}% of what the fall gives into work. The rest warms the water. Take 1000 kg/m³ and $c = 4.18$ kJ/(kg·K). Find the power, and how much the water warms in thousandths of a degree.`,
    parts: [
      num('P', ($) => $.P, 'MW', {
        scale: 1e6,
        label: 'power',
        traps: [
          [($) => $.P / $.eta, 'That is all the fall gives. The turbine turns only part of it into work.'],
          [($) => $.P / G_STANDARD, 'Weight is mass times g. Each kilogram that falls gives g times the height.'],
        ],
      }),
      num('dT', ($) => $.dT, 'mK', {
        scale: 1e-3,
        label: 'warming',
        traps: [
          [($) => (G_STANDARD * $.z) / C_W, 'That is the warming with no turbine at all. Only the share it misses warms the water.'],
          [($) => $.dT * 4.18, 'The specific heat of water is 4180 J/(kg·K), not 1000.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Follow one kilogram. What does the fall give it, and where does that go?', String.raw`Each kilogram gives $g\,\Delta z$. The turbine takes the share $\eta$, and $c\,\Delta T$ takes the rest.`],
    steps: ($, sig) => [
      String.raw`Each kilogram gives $9.807 \times ${sig($.z)} = ${sig(G_STANDARD * $.z)}$ J.`,
      String.raw`$\dot m = ${sig(RHO * $.flow)}$ kg/s, so $\dot W = ${sig($.eta)} \times ${sig(RHO * $.flow)} \times ${sig(G_STANDARD * $.z)} = ${sig($.P)}$ W, or $${sig($.P / 1e6)}$ MW.`,
      String.raw`The rest: $${sig(1 - $.eta)} \times ${sig(G_STANDARD * $.z)}/4180 = ${sig($.dT)}$ °C. No thermometer in a river would show it.`,
    ],
    second: ($) => {
      const p = RHO * G_STANDARD * $.z; // the pressure at the foot of the pipe
      const lost = p * $.flow - p * $.flow * $.eta;
      return { P: (p * $.flow * $.eta) / 1e6, dT: (lost / (RHO * $.flow * C_W)) * 1e3 };
    },
    cases: [kase(cite('turbine'), { flow: 100, z: 100, eta: 90 }, { P: 88.26, dT: 23.46 })],
  }),

  problem({
    id: 'u3.5.intake',
    title: 'A jet engine’s intake',
    exam: 'u3',
    ch: '5',
    lab: 'nozzle',
    src: cite('diffuser'),
    topics: ['diffuser'],
    variety: ['unknown'],
    vars: {
      V1: range(200, 260, 5, 'm/s'),
      V2: range(100, 160, 5, 'm/s'),
      tC1: celsius(-56, -40, 2),
      p1: range(20, 32, 1, 'kPa', KPA),
    },
    derive: ($) => {
      const T1 = fromC($.tC1);
      const h2 = AIR.h(T1) + ($.V1 ** 2 - $.V2 ** 2) / 2;
      const T2 = root((T) => AIR.h(T) - h2, 200, 400);
      return { T1, T2, p2: $.p1 * exp((AIR.s0(T2) - AIR.s0(T1)) / AIR.R) };
    },
    text: (T) => String.raw`An airliner flies at ${T.V1} m/s where the air is at ${T.tC1} °C and ${T.p1} kPa. Its intake slows the air to ${T.V2} m/s, as seen from the engine, before the compressor. No heat and no losses. Find the temperature and the pressure of the air there.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', {
        label: 'temperature',
        alt: ($) => $.tC1 + ($.V1 ** 2 - $.V2 ** 2) / (2 * CP),
        traps: [
          [($) => $.tC1 - ($.V1 ** 2 - $.V2 ** 2) / (2 * CP), 'The air slows, so its lost speed becomes enthalpy. It warms.'],
          [($) => $.tC1 + ($.V1 ** 2 - $.V2 ** 2) / CP, 'Kinetic energy is V²/2. The half was left out.'],
          [($) => $.tC1 + ($.V1 - $.V2) ** 2 / (2 * CP), 'Square each speed first, then take the difference.'],
        ],
      }),
      num('p2', ($) => $.p2, 'kPa', {
        scale: KPA,
        label: 'pressure',
        alt: ($) => ($.p1 / KPA) * (1 + ($.V1 ** 2 - $.V2 ** 2) / (2 * CP * $.T1)) ** 3.5,
        traps: [
          [($) => $.p1 * ($.T2 / $.T1), 'That holds at constant volume. With no heat and no losses, P goes as T to the power k/(k − 1) = 3.5.'],
          [($) => $.p1 * ($.T1 / $.T2) ** 3.5, 'The ratio is upside down. Air that slows gains pressure.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Nothing turns and nothing burns yet. Where does the lost speed go?', String.raw`$c_p(T_2 - T_1) = \tfrac12(V_1^2 - V_2^2)$. Then $P_2 = P_1(T_2/T_1)^{3.5}$ with $T$ in kelvin.`],
    steps: ($, sig) => [
      String.raw`$\tfrac12(${sig($.V1)}^2 - ${sig($.V2)}^2) = ${sig(($.V1 ** 2 - $.V2 ** 2) / 2)}$ J/kg becomes enthalpy.`,
      String.raw`$\Delta T = ${sig(($.V1 ** 2 - $.V2 ** 2) / 2)}/1005 = ${sig($.T2 - $.T1)}$ °C, so $T_2 = ${sig(toC($.T2))}$ °C.`,
      String.raw`$P_2 = ${sig($.p1 / KPA)} \times (${sig($.T2)}/${sig($.T1)})^{3.5} = ${sig($.p2 / KPA)}$ kPa.`,
    ],
    second: ($) => {
      const T2 = root((T) => simpson(AIR.cp, $.T1, T, 40) - ($.V1 ** 2 - $.V2 ** 2) / 2, $.T1, 400);
      return { T2: toC(T2), p2: ($.p1 / KPA) * exp(simpson((u) => AIR.cp(exp(u)) / AIR.R, log($.T1), log(T2), 40)) };
    },
    sim: {
      scenario: 'intake',
      setup(s, $) { Object.assign(s, { T1: $.T1, p1: $.p1, V1: $.V1, p2: $.p2 }); },
      read: (c) => ({ T2: toC(c.T2) }),
    },
    cases: [kase(cite('diffuser'), { V1: 250, V2: 130, tC1: -50, p1: 27 }, { T2: -27.27, p2: 37.9 })],
  }),

  problem({
    id: 'u3.5.cooled-compressor',
    title: 'Heat that leaves a compressor',
    exam: 'u3',
    ch: '5',
    lab: null,
    src: cite('compressor'),
    topics: ['compressor', 'control-volume'],
    variety: ['unknown'],
    vars: {
      m: range(0.05, 0.4, 0.05, 'kg/s'),
      tC1: celsius(15, 30, 1),
      tC2: celsius(90, 170, 5),
      w: range(120, 230, 5, 'kJ/kg', KJ),
    },
    derive: ($) => ({ dh: AIR.h(fromC($.tC2)) - AIR.h(fromC($.tC1)) }),
    valid: ($) => $.w - $.dh > 0.25 * $.w && $.w - $.dh < 0.6 * $.w,
    text: (T, $, sig) => String.raw`A compressor with cooling fins takes in ${T.m} kg/s of air at ${T.tC1} °C and sends it out at ${T.tC2} °C. Its shaft takes $${sig(($.m * $.w) / KJ)}$ kW. Find the rate at which the air gains enthalpy, and the rate at which heat leaves through the fins.`,
    parts: [
      num('H', ($) => $.m * $.dh, 'kW', {
        scale: KJ,
        label: 'enthalpy gained',
        alt: ($) => ($.m * CP * ($.tC2 - $.tC1)) / KJ,
        traps: [
          [($) => $.m * CV * ($.tC2 - $.tC1), 'Air flows through the machine, so the balance uses h, and c_p with it.'],
          [($) => $.m * CP * $.tC2, 'Use the rise in temperature, not the final temperature.'],
        ],
      }),
      num('Q', ($) => $.m * ($.w - $.dh), 'kW', {
        scale: KJ,
        label: 'heat leaving',
        alt: ($) => ($.m * ($.w - CP * ($.tC2 - $.tC1))) / KJ,
        traps: [
          [($) => $.m * ($.w + $.dh), 'Work comes in and heat goes out. What the air does not keep is the difference.'],
          [($) => $.m * ($.w - CV * ($.tC2 - $.tC1)), 'c_v leaves out the flow work. A stream needs c_p.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Draw the boundary around the machine. What crosses it, and which way?', String.raw`$\dot W_{in} = \dot m(h_2 - h_1) + \dot Q_{out}$, with $h_2 - h_1 \approx c_p\,\Delta T$.`],
    steps: ($, sig) => [
      String.raw`$h_2 - h_1 = ${sig($.dh / KJ)}$ kJ/kg, so the air gains $${sig($.m)} \times ${sig($.dh / KJ)} = ${sig(($.m * $.dh) / KJ)}$ kW.`,
      String.raw`$\dot Q_{out} = ${sig(($.m * $.w) / KJ)} - ${sig(($.m * $.dh) / KJ)} = ${sig(($.m * ($.w - $.dh)) / KJ)}$ kW.`,
    ],
    second: ($) => {
      const H = $.m * simpson(AIR.cp, fromC($.tC1), fromC($.tC2));
      return { H: H / KJ, Q: ($.m * $.w - H) / KJ };
    },
    cases: [kase(cite('compressor'), { m: 0.1, tC1: 20, tC2: 120, w: 160 }, { H: 10.08, Q: 5.92 })],
  }),
];

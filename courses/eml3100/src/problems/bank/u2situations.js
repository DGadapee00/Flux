/**
 * Unit 2 in use: decide what the system is, what sets the pressure and what is stored, then compute.
 * Water is IAPWS-IF97, R-134a is its published equation and air is the NASA polynomials. Where a table
 * serves, the rows are the ones in Unit 1's notes, and `alt` accepts the value read from them.
 * Metals' specific heats are OpenStax UP2 §1.4's. Sizes, powers and leaks are chosen for the practice.
 */
import { G_STANDARD, PA_PER_PSI } from '@flux/subjects/convert.js';
import { fromC, fromF, gas, mixP, satP, toC, waterP, waterTP } from '@flux/subjects/thermo';
import { isentropicTv } from '@flux/subjects/thermo/closed.js';
import { R134A } from '@flux/subjects/thermo/fluids.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { celsius, choice, cite, fahrenheit, kase, mc, num, problem, range } from '../kit.js';

const AIR = gas('air');
const [KPA, KJ, MJ, KWH, LITRE] = [1e3, 1e3, 1e6, 3.6e6, 1e-3];
const P_ATM = 101325;
const C_W = 4180;
const CV = 718;
const CP = 1005;
/** The article before a mass: an 8 kg part, an 11 kg part. */
const an = (m) => (Math.floor(m) === 8 || Math.floor(m) === 11 ? 'An' : 'A');

function simpson(f, a, b, n = 400) {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h);
  return (sum * h) / 3;
}
/** Where a rising f crosses zero. */
function root(f, lo, hi) {
  let [a, b] = [lo, hi];
  for (let i = 0; i < 100; i++) {
    const m = (a + b) / 2;
    if (f(m) < 0) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

const METALS = {
  aluminum: { name: 'aluminum', c: 900 },
  steel: { name: 'steel', c: 452 },
  copper: { name: 'copper', c: 387 },
  lead: { name: 'lead', c: 128 },
};
const metalChoice = choice(['aluminum', 'aluminum'], ['steel', 'steel'], ['copper', 'copper'], ['lead', 'lead']);

/** A rigid vessel of R-134a warmed along its own v, from saturation rows. */
function canOf($) {
  const v = $.V / $.m;
  const at = (T) => { const { f, g } = R134A.sat(T); const x = (v - f.v) / (g.v - f.v); return { f, g, x, u: f.u + x * (g.u - f.u), h: f.h + x * (g.h - f.h) }; };
  return { v, one: at($.T1), two: at($.T2) };
}
const rows = (a, b) => ({ type: 'range', min: a, max: b, step: 4, unit: '°C', si: null });

export default [
  problem({
    id: 'u2.4.heater-time',
    title: 'How long a water heater takes',
    exam: 'u2',
    ch: '4',
    lab: 'balance',
    src: cite('calorimetry'),
    topics: ['solids-liquids', 'first-law'],
    variety: ['unknown'],
    vars: {
      L: range(100, 300, 10, 'L'),
      tC1: celsius(8, 20, 1),
      tC2: celsius(45, 65, 5),
      P: range(2, 5.5, 0.5, 'kW', 1e3),
      share: range(90, 98, 1, '%', 0.01),
    },
    derive: ($) => ({ U: $.L * C_W * ($.tC2 - $.tC1) }),
    text: (T) => String.raw`An electric water heater holds ${T.L} L of water at ${T.tC1} °C. Its element draws ${T.P} kW, and ${T.share}% of that ends up in the water. The rest leaks out during the warm-up. Take 1 kg per litre and $c = 4.18$ kJ/(kg·K). How much energy must the water store to reach ${T.tC2} °C, and how long does that take?`,
    parts: [
      num('U', ($) => $.U, 'MJ', {
        scale: MJ,
        label: 'energy stored',
        traps: [
          [($) => $.L * C_W * $.tC2, 'The water starts warm. Use the rise in temperature, not the final temperature.'],
          [($) => $.U / 4.18, 'The specific heat of water is 4.18 kJ/(kg·K), and it was left out.'],
        ],
      }),
      num('t', ($) => $.U / ($.P * $.share), 'min', {
        scale: 60,
        label: 'time',
        traps: [
          [($) => $.U / $.P, 'Part of the power leaks out. Only the share that reaches the water warms it.'],
          [($) => ($.U * $.share) / $.P, 'Losing some of the power makes the wait longer, not shorter. Divide by the share.'],
        ],
      }),
    ],
    level: 1,
    hints: ['Take the water as the system. What does it store, and at what rate does energy reach it?', String.raw`$\Delta U = mc\,\Delta T$. The time is the energy stored divided by the power that stays in the water.`],
    steps: ($, sig) => [
      String.raw`$\Delta U = ${sig($.L)} \times 4.18 \times ${sig($.tC2 - $.tC1)} = ${sig($.U / KJ)}$ kJ, or $${sig($.U / MJ)}$ MJ.`,
      String.raw`Power into the water: $${sig($.share)} \times ${sig($.P / 1e3)} = ${sig(($.P * $.share) / 1e3)}$ kW.`,
      String.raw`$t = ${sig($.U / KJ)}/${sig(($.P * $.share) / 1e3)} = ${sig($.U / ($.P * $.share))}$ s, which is $${sig($.U / ($.P * $.share) / 60)}$ min.`,
    ],
    second: ($) => {
      const perSecond = ($.P * $.share) / ($.L * C_W);
      const t = ($.tC2 - $.tC1) / perSecond;
      return { U: simpson(() => $.L * C_W, $.tC1, $.tC2) / MJ, t: t / 60 };
    },
    cases: [kase(cite('calorimetry'), { L: 180, tC1: 15, tC2: 55, P: 4.5, share: 95 }, { U: 30.10, t: 117.3 })],
  }),

  problem({
    id: 'u2.4.standby',
    title: 'What a hot tank loses in a day',
    exam: 'u2',
    ch: '4',
    lab: 'balance',
    src: cite('first-law-closed'),
    topics: ['first-law'],
    variety: ['unknown'],
    vars: {
      L: range(120, 300, 10, 'L'),
      drop: range(2, 8, 0.5, '°C'),
      h: range(6, 12, 1, 'h', 3600),
      cost: range(10, 40, 1, 'cents'),
    },
    derive: ($) => ({ Q: ($.L * C_W * $.drop) / $.h }),
    text: (T) => String.raw`A hot-water tank of ${T.L} L is switched off, and nobody draws water. In ${T.h} hours it cools by ${T.drop} °C. Take 1 kg per litre and $c = 4.18$ kJ/(kg·K). At what average rate does heat leak out? If the heater replaced that leak all day at ${T.cost} cents per kWh, what would it cost each day?`,
    parts: [
      num('Q', ($) => $.Q, 'W', {
        label: 'rate of heat loss',
        traps: [
          [($) => $.Q * 3600, 'Divide by seconds, not by hours, to get watts.'],
          [($) => ($.L * $.drop * 1e3) / $.h, 'The specific heat is missing: one kilogram gives up 4.18 kJ for each degree.'],
        ],
      }),
      num('c', ($) => (($.Q * 86400) / KWH) * $.cost, 'cents', {
        label: 'cost per day',
        traps: [
          [($) => (($.Q * $.h) / KWH) * $.cost, 'That is the cost for the hours it was off. A day has 24 hours.'],
          [($) => $.Q * 24 * $.cost, 'The price is per kilowatt-hour. Turn watts into kilowatts first.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Nothing goes in while it is off. What does the balance say about the heat that left?', String.raw`$\dot Q = mc\,\Delta T/t$. Then a rate in kW times 24 h is the day's energy in kWh.`],
    steps: ($, sig) => [
      String.raw`Heat lost: $${sig($.L)} \times 4.18 \times ${sig($.drop)} = ${sig(($.Q * $.h) / KJ)}$ kJ.`,
      String.raw`Rate: $${sig(($.Q * $.h) / KJ)}/${sig($.h)}$ s gives $${sig($.Q)}$ W.`,
      String.raw`A day: $${sig($.Q / 1e3)} \times 24 = ${sig(($.Q * 86400) / KWH)}$ kWh, at ${sig($.cost)} cents each, is $${sig((($.Q * 86400) / KWH) * $.cost)}$ cents.`,
    ],
    second: ($) => {
      const kWh = ($.L * 4.18 * $.drop) / 3600; // in the hours it was off
      const hours = $.h / 3600;
      return { Q: (kWh / hours) * 1000, c: kWh * (24 / hours) * $.cost };
    },
    cases: [kase(cite('first-law-closed'), { L: 180, drop: 5, h: 10, cost: 15 }, { Q: 104.5, c: 37.62 })],
  }),

  problem({
    id: 'u2.4.switch-off',
    title: 'Does switching off save energy?',
    kind: 'conceptual',
    exam: 'u2',
    ch: '4',
    lab: 'balance',
    src: cite('first-law-closed'),
    topics: ['first-law'],
    variety: ['configuration'],
    vars: {
      days: range(2, 9, 1, 'days'),
      set: celsius(50, 65, 5),
      ask: choice(['save', 'which choice uses less electricity?'], ['why', 'why does it matter that the tank cools while it is off?']),
      jacket: choice(['thin', 'a thin jacket'], ['good', 'a thick jacket']),
    },
    text: (T) => String.raw`You leave home for ${T.days} days. The water heater has ${T.jacket} and is set to ${T.set} °C. You can leave it on, or switch it off and reheat the tank when you come back. For the whole time, reheat included, ${T.ask}`,
    parts: [mc('a', [
      ['off', 'Switching it off uses less, because a cooler tank leaks less heat', 'The reheat puts back only what leaked. While the tank was cool the gap to the room was smaller, so less leaked.'],
      ['on', 'Leaving it on uses less, because reheating from cold is costly', 'The reheat replaces exactly the heat that left the tank, and less left it than from a tank kept hot.'],
      ['same', 'Both use the same, because the tank ends at the same temperature', 'The stored energy is the same at the end. The heat that leaked on the way is not.'],
    ], () => 'off', { label: 'choice' })],
    level: 2,
    hints: ['The tank starts and ends at the same state. So what does the electricity have to equal?', 'Over the whole time the stored energy does not change, so electricity in equals heat leaked out. Which tank leaks more?'],
    steps: () => [
      String.raw`Start and end states are the same, so $\Delta U = 0$ and the electricity used equals the heat that leaked.`,
      'The leak is in proportion to the gap between the water and the room.',
      'A tank that is off cools, so its gap shrinks and it leaks less. Switching off uses less, whatever the jacket.',
    ],
    second: ($) => {
      // Two tanks stepped hour by hour, both ending at the set temperature.
      const UA = $.jacket === 'thin' ? 5 : 1;
      const mc = 180 * C_W;
      const hot = UA * ($.set - 20) * $.days * 86400;
      const cool = mc * ($.set - integrate((_, T) => (-UA * (T - 20)) / mc, 0, $.set, $.days * 86400, 200).end);
      return { a: cool < hot * (1 - 1e-6) ? 'off' : cool > hot * (1 + 1e-6) ? 'on' : 'same' };
    },
    cases: [kase(cite('first-law-closed'), { days: 3, set: 55, ask: 'save', jacket: 'thin' }, { a: 'off' })],
  }),

  problem({
    id: 'u2.4.room-heater',
    title: 'A heater in a closed room',
    exam: 'u2',
    ch: '4',
    lab: null,
    src: cite('first-law-closed'),
    topics: ['first-law', 'specific-heats'],
    variety: ['unknown'],
    vars: {
      V: range(30, 90, 5, 'm³'),
      tC1: celsius(5, 15, 1),
      P: range(0.8, 2, 0.1, 'kW', 1e3),
      leak: range(0.2, 0.6, 0.05, 'kW', 1e3),
      min: range(4, 12, 1, 'min', 60),
    },
    derive: ($) => { const m = (P_ATM * $.V) / (AIR.R * fromC($.tC1)); const U = ($.P - $.leak) * $.min; return { m, U, dT: U / (m * CV) }; },
    valid: ($) => $.dT < 25,
    text: (T) => String.raw`A sealed room holds ${T.V} m³ of air at 101.3 kPa and ${T.tC1} °C. An electric heater of ${T.P} kW runs for ${T.min} min, while heat leaks out through the walls at ${T.leak} kW. Take $c_v = 0.718$ kJ/(kg·K). Find the mass of air and its final temperature, if only the air warms.`,
    parts: [
      num('m', ($) => $.m, 'kg', {
        label: 'mass of air',
        traps: [[($) => (P_ATM * $.V) / (AIR.R * $.tC1), 'The ideal-gas law needs kelvin, not °C.']],
      }),
      num('T2', ($) => $.tC1 + $.dT, '°C', {
        label: 'final temperature',
        traps: [
          [($) => $.tC1 + ($.P * $.min) / ($.m * CV), 'Heat leaves through the walls the whole time. Take it off the heater.'],
          [($) => $.tC1 + $.U / ($.m * CP), 'The room is sealed and its volume is fixed, so no boundary work is done. Use c_v.'],
          [($) => $.dT, 'That is the rise. Add it to the starting temperature.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Take the air as the system. List what crosses its boundary, with signs.', String.raw`$\Delta U = (\dot W_\mathrm{in} - \dot Q_\mathrm{out})\,t$, and $\Delta U = mc_v\,\Delta T$ in a sealed room.`],
    steps: ($, sig) => [
      String.raw`$m = PV/(RT) = 101.3 \times ${sig($.V)}/(0.2870 \times ${sig(fromC($.tC1))}) = ${sig($.m)}$ kg.`,
      String.raw`Stored: $(${sig($.P / 1e3)} - ${sig($.leak / 1e3)}) \times ${sig($.min)} = ${sig($.U / KJ)}$ kJ.`,
      String.raw`$\Delta T = ${sig($.U / KJ)}/(${sig($.m)} \times 0.718) = ${sig($.dT)}$ °C, so $T_2 = ${sig($.tC1 + $.dT)}$ °C.`,
      'Real walls and furniture take most of the heat, so a real room warms far more slowly.',
    ],
    second: ($) => ({ m: ($.V * P_ATM * AIR.W) / (AIR.R * AIR.W * fromC($.tC1)), T2: integrate(() => ($.P - $.leak) / ($.m * CV), 0, $.tC1, $.min, 20).end }),
    cases: [kase(cite('first-law-closed'), { V: 50, tC1: 10, P: 1.5, leak: 0.3, min: 10 }, { m: 62.33, T2: 26.09 })],
  }),

  problem({
    id: 'u2.4.spring-work',
    title: 'Pushing back a spring',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('boundary-work'),
    topics: ['boundary-work'],
    variety: ['configuration'],
    vars: {
      p1: range(100, 300, 20, 'kPa', KPA),
      V1: range(10, 40, 2, 'L', LITRE),
      dV: range(4, 16, 1, 'L', LITRE),
      A: range(0.03, 0.08, 0.01, 'm²'),
      k: range(10, 60, 5, 'kN/m', 1e3),
    },
    derive: ($) => { const x = $.dV / $.A; return { x, V2: $.V1 + $.dV, p2: $.p1 + ($.k * x) / $.A }; },
    valid: ($) => $.p2 < 900e3 && $.p2 > 1.25 * $.p1 && ($.p2 * $.V2 * 300) / ($.p1 * $.V1) < 1400,
    text: (T, $, sig) => String.raw`A gas at ${T.p1} kPa fills ${T.V1} L under a piston of area ${T.A} m². A spring of stiffness ${T.k} kN/m touches the top of the piston and is not yet squeezed. The gas is heated until it fills $${sig($.V2 / LITRE)}$ L. Find the final pressure and the work done by the gas.`,
    parts: [
      num('p2', ($) => $.p2, 'kPa', {
        scale: KPA,
        label: 'final pressure',
        traps: [
          [($) => ($.k * $.x) / $.A, 'That is what the spring adds. The gas was already at its first pressure.'],
          [($) => $.p1 + $.k * $.x, 'The spring gives a force. Divide it by the area to get a pressure.'],
        ],
      }),
      num('W', ($) => 0.5 * ($.p1 + $.p2) * $.dV, 'kJ', {
        scale: KJ,
        label: 'work by the gas',
        traps: [
          [($) => $.p2 * $.dV, 'The pressure reaches that value only at the end. The path is a sloping line, so use the average pressure.'],
          [($) => $.p1 * $.dV, 'The pressure climbs as the spring is squeezed. Use the average pressure.'],
        ],
      }),
    ],
    level: 2,
    hints: ['What sets the pressure here? Balance the forces on the piston when it has moved a distance x.', String.raw`$P = P_1 + kx/A$ with $x = \Delta V/A$. That is a straight line against $V$, so the area is a trapezium.`],
    steps: ($, sig) => [
      String.raw`$x = \Delta V/A = ${sig($.dV)}/${sig($.A)} = ${sig($.x)}$ m.`,
      String.raw`$P_2 = ${sig($.p1 / KPA)} + ${sig($.k / 1e3)} \times ${sig($.x)}/${sig($.A)} = ${sig($.p2 / KPA)}$ kPa.`,
      String.raw`$W_b = \tfrac12(${sig($.p1 / KPA)} + ${sig($.p2 / KPA)}) \times ${sig($.dV)} = ${sig((0.5 * ($.p1 + $.p2) * $.dV) / KJ)}$ kJ.`,
    ],
    // The load does P₁ΔV and the spring stores ½kx².
    second: ($) => ({ p2: ($.p1 * $.A + $.k * $.x) / $.A / KPA, W: ($.p1 * $.dV + 0.5 * $.k * $.x ** 2) / KJ }),
    sim: {
      scenario: 'spring',
      setup(s, $) { Object.assign(s, { p1: $.p1, T1: 300, m: ($.p1 * $.V1) / (AIR.R * 300), V2: $.V2, k: $.k, area: $.A }); },
      read: (c) => ({ p2: c.p2, W: c.W }),
    },
    cases: [kase(cite('boundary-work'), { p1: 200, V1: 20, dV: 10, A: 0.05, k: 25 }, { p2: 300, W: 2.5 })],
  }),

  problem({
    id: 'u2.4.spring-heat',
    title: 'The heat it takes to squeeze a spring',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('first-law-closed'),
    topics: ['first-law', 'boundary-work', 'specific-heats'],
    variety: ['unknown'],
    vars: {
      p1: range(100, 300, 20, 'kPa', KPA),
      p2: range(200, 600, 20, 'kPa', KPA),
      V1: range(10, 40, 2, 'L', LITRE),
      r: range(1.1, 1.6, 0.1),
      tC1: celsius(15, 40, 5),
    },
    derive: ($) => { const T1 = fromC($.tC1); const V2 = $.V1 * $.r; const m = ($.p1 * $.V1) / (AIR.R * T1); const T2 = (T1 * $.p2 * V2) / ($.p1 * $.V1); return { T1, T2, V2, m, W: 0.5 * ($.p1 + $.p2) * (V2 - $.V1) }; },
    valid: ($) => $.p2 > 1.2 * $.p1 && $.T2 < 1300,
    text: (T, $, sig) => String.raw`Air at ${T.p1} kPa and ${T.tC1} °C fills ${T.V1} L behind a spring-loaded piston. It is heated until it fills $${sig($.V2 / LITRE)}$ L at ${T.p2} kPa. The pressure rises in a straight line with the volume. Find the final temperature and the heat added.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', {
        label: 'final temperature',
        traps: [
          [($) => toC($.T1 * $.r), 'The pressure rose as well as the volume. Use PV/T for both states.'],
          [($) => ($.tC1 * $.p2 * $.V2) / ($.p1 * $.V1), 'Ratios of temperature need kelvin.'],
        ],
      }),
      num('Q', ($) => $.m * (AIR.u($.T2) - AIR.u($.T1)) + $.W, 'kJ', {
        scale: KJ,
        label: 'heat added',
        alt: ($) => ($.m * AIR.cv(($.T1 + $.T2) / 2) * ($.T2 - $.T1) + $.W) / KJ,
        traps: [
          [($) => $.m * (AIR.u($.T2) - AIR.u($.T1)), 'That is the energy stored. The gas also did work on the piston, and the heat paid for both.'],
          [($) => $.m * (AIR.h($.T2) - AIR.h($.T1)), 'm Δh is the heat only when the pressure is constant. Here it rises.'],
        ],
      }),
    ],
    level: 3,
    hints: ['The pressure is not constant, so there is no shortcut for the heat. Find the two terms of the balance one at a time.', String.raw`$Q = m\,\Delta u + W_b$. The work is the average pressure times $\Delta V$, and $T_2$ comes from $P_1V_1/T_1 = P_2V_2/T_2$.`],
    steps: ($, sig) => [
      String.raw`$T_2 = ${sig($.T1)} \times \dfrac{${sig($.p2 / KPA)} \times ${sig($.V2 / LITRE)}}{${sig($.p1 / KPA)} \times ${sig($.V1 / LITRE)}} = ${sig($.T2)}$ K, or $${sig(toC($.T2))}$ °C.`,
      String.raw`$m = P_1V_1/(RT_1) = ${sig($.m)}$ kg.`,
      String.raw`$W_b = \tfrac12(${sig($.p1 / KPA)} + ${sig($.p2 / KPA)}) \times ${sig($.V2 - $.V1)} = ${sig($.W / KJ)}$ kJ.`,
      String.raw`$\Delta U = m\,\Delta u = ${sig(($.m * (AIR.u($.T2) - AIR.u($.T1))) / KJ)}$ kJ.`,
      String.raw`$Q = ${sig(($.m * (AIR.u($.T2) - AIR.u($.T1))) / KJ)} + ${sig($.W / KJ)} = ${sig(($.m * (AIR.u($.T2) - AIR.u($.T1)) + $.W) / KJ)}$ kJ.`,
    ],
    second: ($) => ({
      T2: ($.p2 * $.V2) / ($.m * AIR.R) - 273.15,
      Q: ($.m * simpson(AIR.cv, $.T1, $.T2) + simpson((V) => $.p1 + (($.p2 - $.p1) * (V - $.V1)) / ($.V2 - $.V1), $.V1, $.V2)) / KJ,
    }),
    sim: {
      scenario: 'spring',
      setup(s, $) { Object.assign(s, { p1: $.p1, T1: $.T1, m: $.m, V2: $.V2, area: 0.05, k: (($.p2 - $.p1) * 0.05 ** 2) / ($.V2 - $.V1) }); },
      read: (c) => ({ T2: toC(c.T2), Q: c.Q }),
    },
    cases: [kase(cite('first-law-closed'), { p1: 200, p2: 300, V1: 20, r: 1.5, tC1: 25 }, { T2: 397.7, Q: 15.44 })],
  }),

  problem({
    id: 'u2.4.what-sets-p',
    title: 'What sets the pressure?',
    kind: 'conceptual',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('boundary-work'),
    topics: ['boundary-work'],
    variety: ['configuration'],
    vars: {
      p: range(150, 500, 10, 'kPa', KPA),
      how: choice(
        ['load', 'A fixed weight rests on the piston, and the gas is heated until the piston has risen.'],
        ['pins', 'The piston is held by pins, and the gas is heated.'],
        ['bath', 'The cylinder stands in a large water bath, and the piston is let out slowly.'],
        ['spring', 'A spring presses on the piston, and the gas is heated until the piston has risen.'],
      ),
    },
    text: (T) => String.raw`An ideal gas is at ${T.p} kPa in a cylinder. ${T.how} Which expression gives the boundary work?`,
    parts: [mc('a', [
      ['load', String.raw`$P\,(V_2 - V_1)$`, 'A rectangle needs a pressure that stays the same. A fixed load gives that, and nothing else here does.'],
      ['pins', 'zero', 'No volume change means no boundary work, however much the pressure rises.'],
      ['bath', String.raw`$P_1V_1\ln(V_2/V_1)$`, 'The logarithm belongs to an ideal gas held at one temperature. A large bath and a slow piston do that.'],
      ['spring', String.raw`$\tfrac12(P_1 + P_2)(V_2 - V_1)$`, 'A trapezium belongs to a pressure that climbs in a straight line. A spring does that.'],
    ], ($) => $.how, { label: 'boundary work' })],
    level: 1,
    hints: ['Before any formula, ask what the outside does to the piston as it moves.', 'Balance the forces on the piston at the start and part of the way. Is the pressure the same, rising in a line, or falling as 1/V?'],
    steps: ($) => [
      {
        load: 'The weight never changes, so the pressure never changes. The path is level and its area is a rectangle.',
        pins: 'The piston cannot move, so the volume is fixed. There is no area under the path.',
        bath: String.raw`The bath holds the temperature, so $P = mRT/V$ falls as $1/V$. Its integral is a logarithm.`,
        spring: String.raw`The spring's force grows in proportion to the travel, so $P$ is a straight line in $V$. Its area is a trapezium.`,
      }[$.how],
    ],
    second: ($) => {
      // The area under each path from V = 1 to 1.5, against the four expressions.
      const V2 = $.how === 'pins' ? 1 : 1.5;
      const P = { load: () => 1, pins: () => 1, bath: (V) => 1 / V, spring: (V) => 1 + (V - 1) }[$.how];
      const W = simpson(P, 1, V2);
      const ways = { pins: 0, load: 0.5, bath: Math.log(1.5), spring: 0.625 };
      return { a: Object.keys(ways).find((k) => Math.abs(ways[k] - W) < 1e-6) };
    },
    cases: [kase(cite('boundary-work'), { p: 200, how: 'spring' }, { a: 'spring' })],
  }),

  problem({
    id: 'u2.4.pump-speed',
    title: 'Pushing a pump quickly or slowly',
    kind: 'conceptual',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('adiabatic'),
    topics: ['polytropic', 'first-law'],
    variety: ['configuration'],
    vars: {
      V1: range(0.3, 0.8, 0.05, 'L'),
      r: range(2, 4, 0.5),
      ask: choice(['T', 'the temperature of the air at the end of the push'], ['p', 'the pressure at the end of the push'], ['W', 'the work the hand does'], ['later', 'the pressure a few minutes later, with the handle held still']),
    },
    text: (T, $, sig) => String.raw`A hand pump with its outlet blocked holds ${T.V1} L of air at room temperature. The handle is pushed until $${sig($.V1 / $.r)}$ L is left, once in a fraction of a second and once over a minute. Compare ${T.ask}. For the quick push it is`,
    parts: [mc('a', [
      ['more', 'larger', 'In a quick push little heat gets out, so the air is hotter as it is squeezed. That holds while the push lasts.'],
      ['same', 'the same', 'Once the air is back at room temperature, the same air in the same volume has the same pressure.'],
      ['less', 'smaller', 'Nothing about a quick push takes energy out of the air. It leaves less time for heat to go.'],
    ], ($) => ($.ask === 'later' ? 'same' : 'more'), { label: 'quick push' })],
    level: 2,
    hints: ['Where does the energy from your hand go, and how long does it have to get out?', 'A quick push is close to adiabatic. A slow one stays close to room temperature. Both end with the same mass in the same volume.'],
    steps: ($) => [
      'The quick push is nearly adiabatic, and the slow one is nearly isothermal.',
      $.ask === 'later'
        ? 'After a few minutes both are at room temperature, with the same mass and volume. The ideal-gas law gives the same pressure.'
        : 'Along the quick path the air is hotter at every volume, so its pressure is higher, and so is the area under the path.',
    ],
    second: ($) => {
      const T = isentropicTv(AIR, 293.15, $.r);
      const quick = { T, p: ($.r * T) / 293.15, W: AIR.u(T) - AIR.u(293.15), later: $.r };
      const slow = { T: 293.15, p: $.r, W: AIR.R * 293.15 * Math.log($.r), later: $.r };
      const d = quick[$.ask] / slow[$.ask] - 1;
      return { a: d > 1e-6 ? 'more' : d < -1e-6 ? 'less' : 'same' };
    },
    cases: [kase(cite('adiabatic'), { V1: 0.4, r: 3, ask: 'W' }, { a: 'more' })],
  }),

  problem({
    id: 'u2.4.fit-exponent',
    title: 'Finding the exponent from two readings',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('polytropic'),
    topics: ['polytropic', 'boundary-work'],
    variety: ['unknown'],
    vars: {
      p1: range(90, 110, 5, 'kPa', KPA),
      V1: range(0.4, 2, 0.1, 'L', LITRE),
      r: range(3, 9, 0.5),
      nn: range(1.15, 1.38, 0.01),
    },
    derive: ($) => { const p2 = Math.round(($.p1 * $.r ** $.nn) / 1e3) * 1e3; const V2 = $.V1 / $.r; const n = Math.log(p2 / $.p1) / Math.log($.r); return { p2, V2, n, W: (p2 * V2 - $.p1 * $.V1) / (1 - n) }; },
    valid: ($) => Math.abs($.n - 1.25) > 0.002,
    text: (T, $, sig) => String.raw`A compressor cylinder takes in ${T.V1} L of air at ${T.p1} kPa. When it has been squeezed to $${sig($.V2 / LITRE)}$ L, a gauge on the cylinder gives an absolute pressure of ${sig($.p2 / KPA)} kPa. Assume $PV^n = C$. Find $n$ and the work done by the air.`,
    parts: [
      num('n', ($) => $.n, '', {
        label: 'exponent n',
        traps: [
          [($) => Math.log($.r) / Math.log($.p2 / $.p1), 'That ratio is upside down. n = ln(P2/P1)/ln(V1/V2).'],
          [($) => $.p2 / $.p1 / $.r, 'Take logarithms of both ratios, and then divide.'],
        ],
      }),
      num('W', ($) => $.W, 'J', {
        label: 'work by the air',
        tol: 0.01,
        traps: [
          [($) => -$.W, 'The air is squeezed, so work is done on it. The work done by it is negative.'],
          [($) => $.p1 * $.V1 * Math.log($.V2 / $.V1), 'The logarithm is for constant temperature, where n = 1.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Write the polytropic law at both states and divide one by the other.', String.raw`$P_2/P_1 = (V_1/V_2)^n$, so take logarithms. Then use $W_b = (P_2V_2 - P_1V_1)/(1 - n)$.`],
    steps: ($, sig) => [
      String.raw`$n = \dfrac{\ln(${sig($.p2 / $.p1)})}{\ln(${sig($.V1 / $.V2)})} = ${sig($.n)}$.`,
      String.raw`$P_1V_1 = ${sig($.p1 * $.V1)}$ J and $P_2V_2 = ${sig($.p2 * $.V2)}$ J.`,
      String.raw`$W_b = \dfrac{${sig($.p2 * $.V2)} - ${sig($.p1 * $.V1)}}{1 - ${sig($.n)}} = ${sig($.W)}$ J.`,
    ],
    second: ($) => {
      const n = root((x) => $.p1 * $.r ** x - $.p2, 0.5, 2);
      return { n, W: simpson((V) => $.p1 * ($.V1 / V) ** n, $.V1, $.V2, 2000) };
    },
    cases: [kase(cite('polytropic'), { p1: 100, V1: 1, r: 8, nn: 1.3 }, { n: 1.3, W: -288.6 })],
  }),

  problem({
    id: 'u2.4.diesel',
    title: 'Squeezing air until it lights the fuel',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('adiabatic'),
    topics: ['polytropic', 'first-law', 'specific-heats'],
    variety: ['unknown'],
    vars: {
      r: range(15, 23, 0.5),
      tC1: celsius(-20, 60, 5),
      m: range(0.4, 2, 0.1, 'g', 1e-3),
    },
    derive: ($) => { const T1 = fromC($.tC1); return { T1, T2: T1 * $.r ** 0.4 }; },
    text: (T) => String.raw`A diesel engine squeezes ${T.m} g of air at ${T.tC1} °C with a compression ratio of ${T.r}. The stroke is too quick for heat to escape. Take $k = 1.4$ and $c_v = 0.718$ kJ/(kg·K). Find the temperature at the end of the stroke, and the work done on the air.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', {
        label: 'final temperature',
        traps: [
          [($) => $.tC1 * $.r ** 0.4, 'The power law multiplies an absolute temperature. Use kelvin.'],
          [($) => toC($.T1 * $.r ** (0.4 / 1.4)), 'That exponent goes with a pressure ratio. For a volume ratio it is k − 1.'],
          [($) => $.T2, 'That is in kelvin. The part asks for °C.'],
        ],
      }),
      num('W', ($) => $.m * CV * ($.T2 - $.T1), 'J', {
        label: 'work done on the air',
        traps: [
          [($) => $.m * CP * ($.T2 - $.T1), 'With no heat, the work equals the rise in U, and that uses c_v.'],
          [($) => $.m * AIR.R * $.T1 * Math.log($.r), 'That is the work at constant temperature. This air gets hot.'],
        ],
      }),
    ],
    level: 2,
    hints: ['No heat crosses, so which polytropic exponent applies? And what does the balance say with Q = 0?', String.raw`$T_2 = T_1 r^{k-1}$ in kelvin. With $Q = 0$ the work done on the air is $mc_v(T_2 - T_1)$.`],
    steps: ($, sig) => [
      String.raw`$T_2 = ${sig($.T1)} \times ${sig($.r)}^{0.4} = ${sig($.T2)}$ K, or $${sig(toC($.T2))}$ °C.`,
      String.raw`$W_\mathrm{on} = \Delta U = ${sig($.m)} \times 718 \times ${sig($.T2 - $.T1)} = ${sig($.m * CV * ($.T2 - $.T1))}$ J.`,
      String.raw`With $c_v$ rising with temperature, real air ends at $${sig(toC(isentropicTv(AIR, $.T1, $.r)))}$ °C. Open the lab's diesel case to see that value.`,
    ],
    second: ($) => {
      const T2 = integrate((x, T) => 0.4 * T, 0, $.T1, Math.log($.r), 400).end;
      return { T2: toC(T2), W: simpson(() => $.m * CV, $.T1, T2) };
    },
    cases: [kase(cite('adiabatic'), { r: 18, tC1: 40, m: 0.5 }, { T2: 721.9, W: 244.8 })],
  }),

  problem({
    id: 'u2.4.tire',
    title: 'A tire that warms up on the road',
    exam: 'u2',
    ch: '4',
    lab: null,
    src: cite('specific-heats'),
    topics: ['first-law', 'specific-heats', 'english'],
    variety: ['representation'],
    vars: {
      g: range(30, 45, 1, 'psi', PA_PER_PSI),
      tF1: fahrenheit(20, 80, 5),
      dF: range(30, 70, 5, '°F'),
      V: range(25, 45, 1, 'L', LITRE),
    },
    derive: ($) => { const T1 = fromF($.tF1); const T2 = fromF($.tF1 + $.dF); const p1 = $.g + 14.7 * PA_PER_PSI; return { T1, T2, p1, p2: (p1 * T2) / T1, m: (p1 * $.V) / (AIR.R * T1) }; },
    text: (T, $) => String.raw`A tire holds ${T.V} L of air at ${T.tF1} °F, and its gauge reads ${T.g} psi. After an hour on the road the air is at ${$.tF1 + $.dF} °F. The tire does not stretch, and the air outside is at 14.7 psia. What does the gauge read now? How much energy did the air take in, in kJ? Take $c_v = 0.718$ kJ/(kg·K).`,
    parts: [
      num('g2', ($) => $.p2 - 14.7 * PA_PER_PSI, 'psi', {
        scale: PA_PER_PSI,
        label: 'gauge reading',
        traps: [
          [($) => ($.g * $.T2) / $.T1, 'The gauge pressure does not scale with temperature. Add 14.7 psi first, scale, and then take it off.'],
          [($) => $.p2, 'That is absolute. The gauge shows the pressure above the air outside.'],
        ],
      }),
      num('Q', ($) => $.m * CV * ($.T2 - $.T1), 'kJ', {
        scale: KJ,
        label: 'heat taken in',
        traps: [
          [($) => $.m * CP * ($.T2 - $.T1), 'The volume does not change, so no boundary work is done. Use c_v.'],
          [($) => $.m * CV * $.dF, 'A Fahrenheit degree is 5/9 of a kelvin.'],
        ],
      }),
    ],
    level: 3,
    hints: ['The volume and the mass stay the same. Which property ratio follows, and what kind of pressure does it need?', String.raw`$P_2/P_1 = T_2/T_1$ with absolute pressure and absolute temperature. No boundary work, so $Q = mc_v\,\Delta T$.`],
    steps: ($, sig) => [
      String.raw`$P_1 = ${sig($.g / PA_PER_PSI)} + 14.7 = ${sig($.p1 / PA_PER_PSI)}$ psia, and $T_1 = ${sig($.T1 * 1.8)}$ °R.`,
      String.raw`$P_2 = ${sig($.p1 / PA_PER_PSI)} \times ${sig($.T2 * 1.8)}/${sig($.T1 * 1.8)} = ${sig($.p2 / PA_PER_PSI)}$ psia, which the gauge shows as $${sig($.p2 / PA_PER_PSI - 14.7)}$ psi.`,
      String.raw`$m = P_1V/(RT_1) = ${sig($.m)}$ kg.`,
      String.raw`$Q = ${sig($.m)} \times 0.718 \times ${sig($.T2 - $.T1)} = ${sig(($.m * CV * ($.T2 - $.T1)) / KJ)}$ kJ.`,
    ],
    second: ($) => ({ g2: ($.m * AIR.R * $.T2) / $.V / PA_PER_PSI - 14.7, Q: ((CV / AIR.R) * $.V * ($.p2 - $.p1)) / KJ }),
    cases: [kase(cite('specific-heats'), { g: 35, tF1: 60, dF: 50, V: 30 }, { g2: 39.78, Q: 2.474 })],
  }),

  problem({
    id: 'u2.4.air-lift',
    title: 'Hot air that lifts a load',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('first-law-closed'),
    topics: ['first-law', 'boundary-work', 'specific-heats'],
    variety: ['unknown'],
    vars: {
      M: range(200, 1500, 50, 'kg'),
      A: range(0.03, 0.08, 0.01, 'm²'),
      m: range(0.02, 0.2, 0.01, 'kg'),
      tC1: celsius(15, 35, 5),
      dT: range(60, 300, 20, '°C'),
    },
    derive: ($) => { const T1 = fromC($.tC1); const T2 = T1 + $.dT; const p = P_ATM + ($.M * G_STANDARD) / $.A; return { T1, T2, p, V1: ($.m * AIR.R * T1) / p, rise: ($.m * AIR.R * $.dT) / (p * $.A) }; },
    valid: ($) => $.p < 600e3 && $.rise > 0.05 && $.rise < 3,
    text: (T, $) => String.raw`A piston of area ${T.A} m² and its load have a mass of ${T.M} kg. They rest on ${T.m} kg of air at ${T.tC1} °C, and the air above is at 101.3 kPa. The air below is heated to ${$.tC1 + $.dT} °C. Find how far the load rises and how much heat it takes. Use $c_p$ at the average temperature, or an air table.`,
    parts: [
      num('rise', ($) => $.rise, 'cm', {
        scale: 0.01,
        label: 'rise',
        traps: [
          [($) => ($.m * AIR.R * $.dT) / (($.M * G_STANDARD) / $.A) / $.A, 'The atmosphere presses on the piston too. Add 101.3 kPa to the pressure.'],
          [($) => ($.m * AIR.R * $.dT) / $.p, 'That is the change in volume. Divide it by the area.'],
        ],
      }),
      num('Q', ($) => $.m * (AIR.h($.T2) - AIR.h($.T1)), 'kJ', {
        scale: KJ,
        label: 'heat added',
        alt: ($) => ($.m * AIR.cp(($.T1 + $.T2) / 2) * $.dT) / KJ,
        traps: [
          [($) => $.m * (AIR.u($.T2) - AIR.u($.T1)), 'The air does work while it lifts the load. At constant pressure the heat is m Δh.'],
          [($) => $.m * AIR.R * $.dT, 'That is the boundary work alone. The air also got warmer.'],
        ],
      }),
    ],
    level: 3,
    hints: ['The load does not change. What does that say about the pressure?', String.raw`The pressure is constant, so $W_b = mR\,\Delta T$ and $Q = m\,\Delta h$. The rise is $\Delta V/A$.`],
    steps: ($, sig) => [
      String.raw`$P = 101.3 + ${sig($.M)} \times 9.807/(${sig($.A)} \times 1000) = ${sig($.p / KPA)}$ kPa, and it stays there.`,
      String.raw`$\Delta V = mR\,\Delta T/P = ${sig($.m)} \times 0.2870 \times ${sig($.dT)}/${sig($.p / KPA)} = ${sig($.rise * $.A)}$ m³.`,
      String.raw`The rise is $${sig($.rise * $.A)}/${sig($.A)} = ${sig($.rise)}$ m.`,
      String.raw`$Q = m\,\Delta h = ${sig($.m)} \times ${sig((AIR.h($.T2) - AIR.h($.T1)) / KJ)} = ${sig(($.m * (AIR.h($.T2) - AIR.h($.T1))) / KJ)}$ kJ.`,
    ],
    second: ($) => ({
      rise: (($.V1 * $.T2) / $.T1 - $.V1) / $.A / 0.01,
      Q: ($.m * simpson(AIR.cv, $.T1, $.T2) + $.p * $.rise * $.A) / KJ,
    }),
    sim: {
      scenario: 'isobaric',
      setup(s, $) { Object.assign(s, { p1: $.p, T1: $.T1, m: $.m, V2: ($.m * AIR.R * $.T2) / $.p }); },
      read: (c, s, $) => ({ rise: (c.V2 - c.V1) / $.A, Q: c.Q }),
    },
    cases: [kase(cite('first-law-closed'), { M: 500, A: 0.05, m: 0.1, tC1: 25, dT: 200 }, { rise: 57.60, Q: 20.29 })],
  }),

  problem({
    id: 'u2.4.two-steps',
    title: 'Two steps, one balance',
    exam: 'u2',
    ch: '4',
    lab: null,
    src: cite('first-law-closed'),
    topics: ['first-law', 'boundary-work', 'specific-heats'],
    variety: ['configuration'],
    vars: {
      m: range(0.2, 2, 0.1, 'kg'),
      tC1: celsius(20, 40, 5),
      a: range(1.2, 1.8, 0.1),
      b: range(1.2, 1.8, 0.1),
      order: choice(['pins', 'first with the piston pinned, until the pressure has risen'], ['free', 'first with the piston free under a constant load, until it has risen']),
    },
    derive: ($) => { const T1 = fromC($.tC1); const T3 = T1 * $.a * $.b; const W = $.m * AIR.R * T1 * ($.order === 'pins' ? $.a : 1) * ($.b - 1); return { T1, T3, W }; },
    text: (T, $) => String.raw`${T.m} kg of air starts at ${T.tC1} °C. It is heated in two steps, ${T.order}. ${$.order === 'pins' ? String.raw`In the first step the pressure grows by a factor of ${T.a}. Then the pins come out, and the volume grows by a factor of ${T.b} at that pressure.` : String.raw`In the first step the volume grows by a factor of ${T.b}. Then the piston is pinned, and the pressure grows by a factor of ${T.a}.`} Take $c_v = 0.718$ kJ/(kg·K). Find the total work done by the air and the total heat added.`,
    parts: [
      num('W', ($) => $.W, 'kJ', {
        scale: KJ,
        label: 'total work',
        traps: [
          [($) => $.m * AIR.R * ($.T3 - $.T1), 'Only the step with the free piston does work. Use the temperatures at the ends of that step.'],
          [($) => $.m * AIR.R * $.T1 * ($.order === 'pins' ? 1 : $.a) * ($.b - 1), 'The piston moves at the pressure of its own step. Check which pressure that is.'],
        ],
      }),
      num('Q', ($) => $.m * CV * ($.T3 - $.T1) + $.W, 'kJ', {
        scale: KJ,
        label: 'total heat',
        traps: [
          [($) => $.m * CV * ($.T3 - $.T1), 'That is the energy stored. The heat also paid for the work.'],
          [($) => $.m * CP * ($.T3 - $.T1), 'c_p counts work for the whole change in temperature. The pinned step does none.'],
        ],
      }),
    ],
    level: 3,
    hints: ['Sketch both steps on a P–V diagram first. Which one has area under it?', String.raw`The free step does $P\,\Delta V = mR\,\Delta T$ over that step. $\Delta U$ needs only the first and last temperatures.`],
    steps: ($, sig) => {
      const Ta = $.order === 'pins' ? $.T1 * $.a : $.T1;
      return [
        String.raw`$PV$ grows by $${sig($.a)} \times ${sig($.b)}$ in all, so $T_3 = ${sig($.T1)} \times ${sig($.a * $.b)} = ${sig($.T3)}$ K.`,
        String.raw`The free step starts at $${sig(Ta)}$ K and ends at $${sig(Ta * $.b)}$ K, so $W = ${sig($.m)} \times 0.2870 \times ${sig(Ta * ($.b - 1))} = ${sig($.W / KJ)}$ kJ.`,
        String.raw`$\Delta U = ${sig($.m)} \times 0.718 \times ${sig($.T3 - $.T1)} = ${sig(($.m * CV * ($.T3 - $.T1)) / KJ)}$ kJ.`,
        String.raw`$Q = \Delta U + W = ${sig(($.m * CV * ($.T3 - $.T1) + $.W) / KJ)}$ kJ.`,
      ];
    },
    second: ($) => {
      const cp = CV + AIR.R;
      const [T1, m] = [$.T1, $.m];
      const Q = $.order === 'pins' ? m * CV * T1 * ($.a - 1) + m * cp * T1 * $.a * ($.b - 1) : m * cp * T1 * ($.b - 1) + m * CV * T1 * $.b * ($.a - 1);
      return { Q: Q / KJ, W: (Q - m * CV * (T1 * $.a * $.b - T1)) / KJ };
    },
    cases: [kase(cite('first-law-closed'), { m: 1, tC1: 27, a: 1.5, b: 2 / 1.25, order: 'pins' }, { W: 77.55, Q: 379.3 })],
  }),

  problem({
    id: 'u2.4.quench',
    title: 'A hot part dropped into water',
    exam: 'u2',
    ch: '4',
    lab: 'quench',
    src: cite('calorimetry'),
    topics: ['solids-liquids', 'first-law'],
    variety: ['unknown'],
    vars: {
      metal: metalChoice,
      m1: range(1, 10, 0.5, 'kg'),
      tC1: celsius(150, 600, 10),
      m2: range(3, 30, 1, 'kg'),
      tC2: celsius(10, 30, 1),
    },
    derive: ($) => { const c1 = METALS[$.metal].c; const [A, B] = [$.m1 * c1, $.m2 * C_W]; const Tf = (A * $.tC1 + B * $.tC2) / (A + B); return { c1, A, B, Tf, Q: A * ($.tC1 - Tf) }; },
    valid: ($) => $.Tf < 90 && $.Tf > $.tC2 + 6 && !($.metal === 'lead' && $.tC1 > 300),
    text: (T, $) => String.raw`${an($.m1)} ${T.m1} kg ${T.metal} part at ${T.tC1} °C is dropped into ${T.m2} kg of water at ${T.tC2} °C in an insulated tank. Take $c = ${$.c1 / 1e3}$ kJ/(kg·K) for ${T.metal} and 4.18 for water. Where do both settle, and how much heat crosses?`,
    parts: [
      num('Tf', ($) => $.Tf, '°C', {
        label: 'final temperature',
        traps: [
          [($) => ($.tC1 + $.tC2) / 2, 'The plain average ignores how much of each there is. Weight each temperature by mc.'],
          [($) => ($.m1 * $.tC1 + $.m2 * $.tC2) / ($.m1 + $.m2), 'That weights by mass alone. A kilogram of water holds far more heat than a kilogram of metal, so use mc.'],
        ],
      }),
      num('Q', ($) => $.Q, 'kJ', {
        scale: KJ,
        label: 'heat that crosses',
        traps: [
          [($) => $.A * ($.tC1 - $.tC2), 'The metal does not cool all the way to the water\'s first temperature. It stops at the final one.'],
          [($) => $.m1 * C_W * ($.tC1 - $.Tf), 'That uses the water\'s specific heat for the metal.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Draw the boundary round both. What crosses it, and what does that say about the total stored energy?', String.raw`$m_1c_1(T_1 - T_f) = m_2c_2(T_f - T_2)$. Solve for $T_f$, then use either side for the heat.`],
    steps: ($, sig) => [
      String.raw`$m_1c_1 = ${sig($.A / KJ)}$ and $m_2c_2 = ${sig($.B / KJ)}$ kJ/K.`,
      String.raw`$T_f = \dfrac{${sig($.A / KJ)} \times ${sig($.tC1)} + ${sig($.B / KJ)} \times ${sig($.tC2)}}{${sig(($.A + $.B) / KJ)}} = ${sig($.Tf)}$ °C.`,
      String.raw`$Q = ${sig($.A / KJ)} \times (${sig($.tC1)} - ${sig($.Tf)}) = ${sig($.Q / KJ)}$ kJ.`,
      'The answer is below 100 °C, so no part of the balance was left to boiling.',
    ],
    second: ($) => {
      const Tf = root((T) => $.B * (T - $.tC2) - $.A * ($.tC1 - T), $.tC2, $.tC1);
      return { Tf, Q: ($.B * (Tf - $.tC2)) / KJ };
    },
    sim: {
      scenario: 'steel',
      setup(s, $) { Object.assign(s, { m1: $.m1, c1: $.c1, T1: $.tC1, m2: $.m2, T2: $.tC2, c2: C_W }); },
      read: (c) => ({ Tf: c.Tf, Q: c.Qend }),
    },
    cases: [kase(cite('calorimetry'), { metal: 'steel', m1: 5, tC1: 450, m2: 4, tC2: 20 }, { Tf: 71.20, Q: 856.1 })],
  }),

  problem({
    id: 'u2.4.name-metal',
    title: 'Naming a metal from a cup of water',
    exam: 'u2',
    ch: '4',
    lab: 'quench',
    src: cite('calorimetry'),
    topics: ['solids-liquids'],
    variety: ['unknown'],
    vars: {
      metal: metalChoice,
      m1: range(0.2, 0.8, 0.05, 'kg'),
      m2: range(0.15, 0.5, 0.05, 'kg'),
      tC2: celsius(16, 25, 1),
    },
    derive: ($) => { const c0 = METALS[$.metal].c; const exact = ($.m1 * c0 * 100 + $.m2 * C_W * $.tC2) / ($.m1 * c0 + $.m2 * C_W); const Tf = Math.round(exact * 10) / 10; return { Tf, c: ($.m2 * C_W * (Tf - $.tC2)) / ($.m1 * (100 - Tf)) }; },
    valid: ($) => $.Tf - $.tC2 > 3 && Math.abs($.c / METALS[$.metal].c - 1) < 0.025,
    text: (T, $) => String.raw`A ${T.m1} kg block of metal is taken from boiling water at 100 °C and put into ${T.m2} kg of water at ${T.tC2} °C. Both settle at ${$.Tf.toFixed(1)} °C. No heat is lost, and water has $c = 4.18$ kJ/(kg·K). Find the specific heat of the metal, and name it.`,
    parts: [
      num('c', ($) => $.c, 'J/(kg·K)', {
        tol: 0.01,
        label: 'specific heat',
        traps: [
          [($) => ($.m2 * C_W * ($.Tf - $.tC2)) / ($.m1 * 100), 'The block cooled from 100 °C to the final temperature, not to zero.'],
          [($) => ($.m1 * C_W * ($.Tf - $.tC2)) / ($.m2 * (100 - $.Tf)), 'The masses are swapped. The water\'s mass goes with the water\'s rise.'],
        ],
      }),
      mc('name', Object.entries(METALS).map(([k, m]) => [k, `${m.name}, ${m.c} J/(kg·K)`, `${m.name[0].toUpperCase()}${m.name.slice(1)} needs ${m.c} J for each kilogram and degree. Compare that with the value you found.`]), ($) => $.metal, { label: 'metal' }),
    ],
    level: 2,
    hints: ['One of the two bodies is fully known. Start with the heat it took.', String.raw`$m_1c_1(100 - T_f) = m_2c_2(T_f - T_2)$, with $c_1$ the only unknown.`],
    steps: ($, sig) => [
      String.raw`The water took $${sig($.m2)} \times 4180 \times ${sig($.Tf - $.tC2)} = ${sig($.m2 * C_W * ($.Tf - $.tC2))}$ J.`,
      String.raw`The block cooled by $${sig(100 - $.Tf)}$ °C, so $c = \dfrac{${sig($.m2 * C_W * ($.Tf - $.tC2))}}{${sig($.m1)} \times ${sig(100 - $.Tf)}} = ${sig($.c)}$ J/(kg·K).`,
      `The nearest value in the list is ${METALS[$.metal].name}.`,
    ],
    second: ($) => {
      const c = root((x) => ($.m1 * x * 100 + $.m2 * C_W * $.tC2) / ($.m1 * x + $.m2 * C_W) - $.Tf, 10, 3000);
      const name = Object.keys(METALS).reduce((a, b) => (Math.abs(METALS[b].c - c) < Math.abs(METALS[a].c - c) ? b : a));
      return { c, name };
    },
    sim: {
      scenario: 'metal',
      setup(s, $) { Object.assign(s, { m1: $.m1, c1: $.c, T1: 100, m2: $.m2, T2: $.tC2, c2: C_W }); },
      read: (c, s, $) => ({ c: (c.C2 * (c.Tf - $.tC2)) / ($.m1 * (100 - c.Tf)) }),
    },
    cases: [kase(cite('calorimetry'), { metal: 'aluminum', m1: 0.4, m2: 0.25, tC2: 20 }, { c: 900.2, name: 'aluminum' })],
  }),

  problem({
    id: 'u2.4.quench-boils',
    title: 'Too little water for the job',
    exam: 'u2',
    ch: '4',
    lab: 'quench',
    src: cite('phase-change'),
    topics: ['solids-liquids', 'phase'],
    variety: ['configuration'],
    vars: {
      m1: range(4, 12, 0.5, 'kg'),
      tC1: celsius(700, 950, 10),
      m2: range(2, 5, 0.25, 'kg'),
      tC2: celsius(10, 35, 1),
    },
    derive: ($) => { const A = $.m1 * 452; const B = $.m2 * C_W; const plain = (A * $.tC1 + B * $.tC2) / (A + B); const extra = A * ($.tC1 - 100) - B * (100 - $.tC2); return { A, B, plain, extra, boiled: extra / 2257e3 }; },
    valid: ($) => $.plain > 115 && $.boiled < 0.6 * $.m2,
    text: (T, $) => String.raw`${an($.m1)} ${T.m1} kg steel part at ${T.tC1} °C, with $c = 0.452$ kJ/(kg·K), is dropped into ${T.m2} kg of water at ${T.tC2} °C in an insulated tank open to the air. Water has $c = 4.18$ kJ/(kg·K), boils at 100 °C and takes $h_{fg} = 2257$ kJ/kg. Find the final temperature of the steel, and the mass of water that boils away.`,
    parts: [
      num('Tf', () => 100, '°C', {
        label: 'final temperature',
        traps: [[($) => $.plain, 'Liquid water at one atmosphere cannot be hotter than 100 °C. The sum has left out the boiling.']],
      }),
      num('b', ($) => $.boiled, 'kg', {
        label: 'water boiled away',
        traps: [
          [($) => ($.A * ($.tC1 - 100)) / 2257e3, 'Part of the heat first warms all the water to 100 °C. Take that off.'],
          [($) => ($.A * ($.tC1 - $.plain)) / 2257e3, 'The steel cools to 100 °C, where the boiling water holds it.'],
        ],
      }),
    ],
    level: 3,
    hints: ['Work out the final temperature as usual, and then ask whether water can be at it.', 'If the formula passes 100 °C, the water stops there. The steel gives heat down to 100 °C. Some of it warms the water, and the rest makes steam.'],
    steps: ($, sig) => [
      String.raw`Without boiling, $T_f$ would be $${sig($.plain)}$ °C. That is above 100 °C, so the water boils and both end at 100 °C.`,
      String.raw`The steel gives $${sig($.A / KJ)} \times ${sig($.tC1 - 100)} = ${sig(($.A * ($.tC1 - 100)) / KJ)}$ kJ.`,
      String.raw`Warming the water takes $${sig($.B / KJ)} \times ${sig(100 - $.tC2)} = ${sig(($.B * (100 - $.tC2)) / KJ)}$ kJ.`,
      String.raw`The other $${sig($.extra / KJ)}$ kJ boils $${sig($.extra / KJ)}/2257 = ${sig($.boiled)}$ kg.`,
    ],
    second: ($) => {
      // Hand the heat over in small parcels and see where the water is.
      let [Ts, H] = [$.tC1, 0];
      const need = $.B * (100 - $.tC2);
      const n = 40000;
      const dT = ($.tC1 - 100) / n;
      for (let i = 0; i < n; i++) { Ts -= dT; H += $.A * dT; }
      return { Tf: H > need ? Ts : NaN, b: (H - need) / 2257e3 };
    },
    cases: [kase(cite('phase-change'), { m1: 5, tC1: 800, m2: 2, tC2: 20 }, { Tf: 100, b: 0.4046 })],
  }),

  problem({
    id: 'u2.4.which-way',
    title: 'Where two bodies meet',
    kind: 'conceptual',
    exam: 'u2',
    ch: '4',
    lab: 'quench',
    src: cite('calorimetry'),
    topics: ['solids-liquids'],
    variety: ['configuration'],
    vars: {
      hot: metalChoice,
      m1: range(1, 6, 1, 'kg'),
      m2: range(1, 6, 1, 'kg'),
      tC1: celsius(70, 95, 5),
      tC2: celsius(10, 30, 5),
    },
    derive: ($) => { const [A, B] = [$.m1 * METALS[$.hot].c, $.m2 * C_W]; return { A, B, mid: ($.tC1 + $.tC2) / 2 }; },
    valid: ($) => Math.abs(Math.log($.A / $.B)) > 0.15,
    text: (T, $) => String.raw`${T.m1} kg of ${T.hot}, with $c = ${METALS[$.hot].c}$ J/(kg·K), is at ${T.tC1} °C. It is put into ${T.m2} kg of water at ${T.tC2} °C, with $c = 4180$ J/(kg·K), in an insulated cup. Halfway between the two is ${$.mid} °C. The final temperature is`,
    parts: [mc('a', [
      ['below', 'below halfway', 'The larger mc holds its temperature better. Here that would have to be the water.'],
      ['at', 'exactly halfway', 'That needs equal mc on both sides. Compare the two products.'],
      ['above', 'above halfway', 'The larger mc holds its temperature better. Here that would have to be the metal.'],
    ], ($) => ($.A > $.B ? 'above' : 'below'), { label: 'final temperature' })],
    level: 1,
    hints: ['Both give or take the same heat. Which one changes temperature less for it?', 'Compare mass times specific heat for the two bodies.'],
    steps: ($, sig) => [
      String.raw`$mc$ is $${sig($.A / KJ)}$ kJ/K for the metal and $${sig($.B / KJ)}$ kJ/K for the water.`,
      `The ${$.A > $.B ? 'metal' : 'water'} has the larger one, so its temperature changes less, and the two meet nearer to where it started.`,
    ],
    second: ($) => {
      const Tf = root((T) => $.B * (T - $.tC2) - $.A * ($.tC1 - T), $.tC2, $.tC1);
      return { a: Tf > $.mid + 1e-6 ? 'above' : Tf < $.mid - 1e-6 ? 'below' : 'at' };
    },
    cases: [kase(cite('calorimetry'), { hot: 'copper', m1: 2, m2: 1, tC1: 90, tC2: 20 }, { a: 'below' })],
  }),

  problem({
    id: 'u2.4.kettle',
    title: 'Boil it, then boil it away',
    exam: 'u2',
    ch: '4',
    lab: 'balance',
    src: cite('phase-change'),
    topics: ['solids-liquids', 'phase'],
    variety: ['unknown'],
    vars: {
      m: range(0.5, 2, 0.1, 'kg'),
      tC1: celsius(8, 30, 1),
      P: range(1, 3, 0.1, 'kW', 1e3),
      part: range(10, 60, 5, '%', 0.01),
    },
    derive: ($) => ({ Q1: $.m * C_W * (100 - $.tC1), Q2: $.part * $.m * 2257e3 }),
    text: (T) => String.raw`A kettle puts ${T.P} kW into ${T.m} kg of water at ${T.tC1} °C, at one atmosphere. Take $c = 4.18$ kJ/(kg·K) and $h_{fg} = 2257$ kJ/kg. How long does the water take to reach 100 °C? If the kettle stays on, how much longer until ${T.part}% of the water has boiled away?`,
    parts: [
      num('t1', ($) => $.Q1 / $.P, 'min', {
        scale: 60,
        label: 'time to boil',
        traps: [
          [($) => ($.m * C_W * 100) / $.P, 'The water does not start at 0 °C. Use the rise to 100 °C.'],
          [($) => $.Q1 / $.P / 4.18, 'The specific heat was left out.'],
        ],
      }),
      num('t2', ($) => $.Q2 / $.P, 'min', {
        scale: 60,
        label: 'extra time',
        traps: [
          [($) => ($.m * 2257e3) / $.P, 'That boils all the water. Only a part of it goes.'],
          [($) => ($.Q1 + $.Q2) / $.P, 'The question asks for the extra time, after it has reached 100 °C.'],
        ],
      }),
    ],
    level: 2,
    hints: ['There are two stages. In the first the temperature rises, and in the second it does not.', String.raw`Stage 1 takes $mc\,\Delta T$. Stage 2 takes $h_{fg}$ for each kilogram that turns to steam.`],
    steps: ($, sig) => [
      String.raw`Stage 1: $${sig($.m)} \times 4.18 \times ${sig(100 - $.tC1)} = ${sig($.Q1 / KJ)}$ kJ, and $${sig($.Q1 / KJ)}/${sig($.P / 1e3)} = ${sig($.Q1 / $.P)}$ s.`,
      String.raw`Stage 2: $${sig($.part * $.m)} \times 2257 = ${sig($.Q2 / KJ)}$ kJ, and $${sig($.Q2 / KJ)}/${sig($.P / 1e3)} = ${sig($.Q2 / $.P)}$ s.`,
      String.raw`That is $${sig($.Q1 / $.P / 60)}$ min and then $${sig($.Q2 / $.P / 60)}$ min more.`,
    ],
    second: ($) => ({
      t1: (100 - $.tC1) / ((60 * $.P) / ($.m * C_W)),
      t2: $.part / ((60 * $.P) / ($.m * 2257e3)),
    }),
    cases: [kase(cite('phase-change'), { m: 1, tC1: 20, P: 1.5, part: 50 }, { t1: 3.716, t2: 12.54 })],
  }),

  problem({
    id: 'u2.4.steam-lift',
    title: 'Boiling water under a load',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('first-law-closed'),
    topics: ['first-law', 'boundary-work', 'tables'],
    variety: ['unknown'],
    vars: {
      p: range(200, 900, 100, 'kPa', KPA),
      D: range(20, 50, 5, 'cm', 0.01),
      m: range(0.1, 0.8, 0.05, 'kg'),
      x1: range(0.05, 0.4, 0.05),
      dx: range(0.1, 0.5, 0.05),
    },
    derive: ($) => { const s = satP($.p); const A = (Math.PI * $.D ** 2) / 4; const x2 = $.x1 + $.dx; const dV = $.m * $.dx * (s.vg - s.vf); return { s, A, x2, dV, load: (($.p - P_ATM) * A) / G_STANDARD }; },
    valid: ($) => $.x2 < 0.95 && $.dV / $.A < 3,
    text: (T, $) => String.raw`A vertical cylinder ${T.D} cm across holds ${T.m} kg of water, part liquid and part steam, at ${T.p} kPa. The quality is ${T.x1}. The air outside is at 101.3 kPa. The water is heated under the same load until the quality is ${$.x2.toFixed(2)}. Find the mass of the piston and its load, the distance it rises, and the heat added.`,
    parts: [
      num('load', ($) => $.load, 'kg', {
        label: 'mass of the load',
        traps: [
          [($) => ($.p * $.A) / G_STANDARD, 'The air outside pushes down too. Only the pressure above 101.3 kPa holds up the load.'],
          [($) => ($.p - P_ATM) * $.A, 'That is the weight in newtons. Divide by g for the mass.'],
        ],
      }),
      num('rise', ($) => $.dV / $.A, 'm', {
        label: 'rise',
        traps: [[($) => ($.m * $.x2 * $.s.vg) / $.A, 'That is the height of all the steam at the end. The rise is the change.']],
      }),
      num('Q', ($) => $.m * $.dx * $.s.hfg, 'kJ', {
        scale: KJ,
        label: 'heat added',
        traps: [
          [($) => $.m * $.dx * $.s.ufg, 'That is the energy stored. The steam also lifted the load, so use h_fg.'],
          [($) => $.m * $.x2 * $.s.hfg, 'Some of the water was steam already. Only the change in quality takes heat.'],
        ],
      }),
    ],
    level: 3,
    hints: ['The load does not change, so the pressure and the boiling temperature do not either. Read one row of the pressure table.', String.raw`$\Delta V = m\,\Delta x\,(v_g - v_f)$, and at constant pressure $Q = m\,\Delta x\,h_{fg}$.`],
    steps: ($, sig) => [
      String.raw`At ${sig($.p / KPA)} kPa: $v_f = ${sig($.s.vf)}$, $v_g = ${sig($.s.vg)}$ m³/kg and $h_{fg} = ${sig($.s.hfg / KJ)}$ kJ/kg.`,
      String.raw`$A = ${sig($.A)}$ m², so the load is $(${sig($.p / KPA)} - 101.3) \times 1000 \times ${sig($.A)}/9.807 = ${sig($.load)}$ kg.`,
      String.raw`$\Delta V = ${sig($.m)} \times ${sig($.dx)} \times ${sig($.s.vg - $.s.vf)} = ${sig($.dV)}$ m³, a rise of $${sig($.dV / $.A)}$ m.`,
      String.raw`$Q = ${sig($.m)} \times ${sig($.dx)} \times ${sig($.s.hfg / KJ)} = ${sig(($.m * $.dx * $.s.hfg) / KJ)}$ kJ.`,
    ],
    second: ($) => {
      const [a, b] = [mixP($.p, $.x1), mixP($.p, $.x2)];
      return { load: ($.p * $.A - P_ATM * $.A) / G_STANDARD, rise: ($.m * (b.v - a.v)) / $.A, Q: ($.m * (b.u - a.u) + $.p * $.m * (b.v - a.v)) / KJ };
    },
    sim: {
      scenario: 'steam',
      setup(s, $) { Object.assign(s, { p1: $.p, m: $.m, x1: $.x1, V2: $.m * mixP($.p, $.x2).v }); },
      read: (c, s, $) => ({ rise: (c.V2 - c.V1) / $.A, Q: c.Q }),
    },
    cases: [kase(cite('first-law-closed'), { p: 500, D: 30, m: 0.5, x1: 0.2, dx: 0.2 }, { load: 2874, rise: 0.5286, Q: 210.8 })],
  }),

  problem({
    id: 'u2.4.steam-cools',
    title: 'Steam that cools under a load',
    exam: 'u2',
    ch: '4',
    lab: 'piston',
    src: cite('first-law-closed'),
    topics: ['first-law', 'superheated', 'interpolation'],
    variety: ['unknown'],
    vars: {
      p: choice([200e3, '200'], [300e3, '300'], [400e3, '400'], [500e3, '500'], [600e3, '600'], [800e3, '800']),
      tC1: celsius(210, 390, 20),
      x2: range(0.2, 0.9, 0.1),
      m: range(0.5, 4, 0.5, 'kg'),
    },
    derive: ($) => ({ one: waterTP(fromC($.tC1), $.p), two: mixP($.p, $.x2) }),
    valid: ($) => Math.floor($.tC1 / 50) * 50 > toC(satP($.p).T) + 1,
    text: (T) => String.raw`${T.m} kg of steam at ${T.p} kPa and ${T.tC1} °C is under a piston with a fixed load. It is cooled until the quality is ${T.x2}. Find the heat added to the steam and the boundary work it does. Signs count.`,
    parts: [
      num('Q', ($) => $.m * ($.two.h - $.one.h), 'kJ', {
        scale: KJ,
        label: 'heat added',
        alt: ($) => ($.m * ($.two.h - rowAt($.p, $.tC1, 'h'))) / KJ,
        traps: [
          [($) => $.m * ($.one.h - $.two.h), 'The steam is cooled, so heat leaves it. With heat added as positive, the answer is negative.'],
          [($) => $.m * ($.two.u - $.one.u), 'The load presses the piston in as the steam shrinks. At constant pressure the heat is m Δh.'],
        ],
      }),
      num('W', ($) => $.p * $.m * ($.two.v - $.one.v), 'kJ', {
        scale: KJ,
        label: 'work by the steam',
        alt: ($) => ($.p * $.m * ($.two.v - rowAt($.p, $.tC1, 'v'))) / KJ,
        traps: [
          [($) => $.p * $.m * ($.one.v - $.two.v), 'The volume shrinks, so the steam does negative work.'],
          [($) => $.p * $.m * (satP($.p).vg - $.one.v), 'That stops at saturated vapour. The steam goes on to condense in part.'],
        ],
      }),
    ],
    level: 3,
    hints: ['The two states need two different tables. Which one for each?', String.raw`State 1 is superheated: read between two rows. State 2 is a mixture: use the lever rule. Then $Q = m\,\Delta h$ and $W_b = Pm\,\Delta v$.`],
    steps: ($, sig) => [
      String.raw`State 1, superheated: $h_1 = ${sig($.one.h / KJ)}$ kJ/kg and $v_1 = ${sig($.one.v)}$ m³/kg.`,
      String.raw`State 2, a mixture: $h_2 = ${sig($.two.h / KJ)}$ kJ/kg and $v_2 = ${sig($.two.v)}$ m³/kg.`,
      String.raw`$Q = ${sig($.m)} \times (${sig($.two.h / KJ)} - ${sig($.one.h / KJ)}) = ${sig(($.m * ($.two.h - $.one.h)) / KJ)}$ kJ.`,
      String.raw`$W_b = ${sig($.p / KPA)} \times ${sig($.m)} \times (${sig($.two.v)} - ${sig($.one.v)}) = ${sig(($.p * $.m * ($.two.v - $.one.v)) / KJ)}$ kJ.`,
    ],
    second: ($) => {
      const W = $.p * $.m * ($.two.v - $.one.v);
      const T = root((t) => waterTP(t, $.p).h - $.one.h, satP($.p).T + 0.5, fromC(500));
      const one = waterTP(T, $.p);
      return { W: (simpson(() => $.p, $.m * one.v, $.m * waterP($.p, 'h', $.two.h).v)) / KJ, Q: ($.m * ($.two.u - one.u) + W) / KJ };
    },
    cases: [kase(cite('first-law-closed'), { p: 500e3, tC1: 250, x2: 0.5, m: 2 }, { Q: -2534, W: -286.5 })],
  }),

  problem({
    id: 'u2.4.can-heat',
    title: 'Warming a sealed can of refrigerant',
    exam: 'u2',
    ch: '4',
    lab: 'phase',
    src: cite('first-law-closed'),
    topics: ['first-law', 'tables', 'quality'],
    variety: ['unknown'],
    vars: {
      m: range(0.2, 2, 0.1, 'kg'),
      V: range(1, 20, 0.5, 'L', LITRE),
      tC1: rows(-8, 28),
      step: range(4, 9, 1),
    },
    derive: ($) => { const T1 = fromC($.tC1); const T2 = T1 + 4 * $.step; return { T1, T2, tC2: $.tC1 + 4 * $.step }; },
    valid: ($) => { const { one, two } = canOf($); return one.x > 0.03 && one.x < 0.8 && two.x > 0.03 && two.x < 0.95; },
    text: (T, $) => String.raw`A rigid ${T.V} L vessel holds ${T.m} kg of R-134a at ${T.tC1} °C. It warms to ${$.tC2} °C. Use the R-134a table by temperature. Find the quality at the end and the heat that went in.`,
    parts: [
      num('x2', ($) => canOf($).two.x, '', {
        label: 'final quality',
        tol: 0.01,
        traps: [
          [($) => canOf($).one.x, 'That is the quality at the start. The volume stays the same, and the quality does not.'],
          [($) => canOf($).v / R134A.sat($.T2).g.v, 'The liquid takes room too. Use x = (v − v_f)/(v_g − v_f).'],
        ],
      }),
      num('Q', ($) => { const { one, two } = canOf($); return $.m * (two.u - one.u); }, 'kJ', {
        scale: KJ,
        tol: 0.01,
        label: 'heat added',
        traps: [
          [($) => { const { one, two } = canOf($); return $.m * (two.h - one.h); }, 'A rigid vessel does no boundary work, so the heat is m Δu. Use u, not h.'],
          [($) => { const { one, two } = canOf($); return $.m * (two.f.u - one.f.u); }, 'That follows the liquid only. More of the refrigerant is vapour at the end, and that takes heat.'],
        ],
      }),
    ],
    level: 3,
    hints: ['Two properties fix the second state. One is the new temperature. Which other one did not change?', String.raw`$v = V/m$ is fixed. Find $x_1$ and $x_2$ from it, then $u$ at each end, and $Q = m(u_2 - u_1)$.`],
    steps: ($, sig) => {
      const { v, one, two } = canOf($);
      return [
        String.raw`$v = ${sig($.V)}/${sig($.m)} = ${sig(v)}$ m³/kg, at both ends.`,
        String.raw`At ${sig($.tC1)} °C, $x_1 = ${sig(one.x)}$ and $u_1 = ${sig(one.u / KJ)}$ kJ/kg.`,
        String.raw`At ${sig($.tC2)} °C, $v_f = ${sig(two.f.v)}$ and $v_g = ${sig(two.g.v)}$, so $x_2 = ${sig(two.x)}$ and $u_2 = ${sig(two.u / KJ)}$ kJ/kg.`,
        String.raw`$Q = ${sig($.m)} \times (${sig(two.u / KJ)} - ${sig(one.u / KJ)}) = ${sig(($.m * (two.u - one.u)) / KJ)}$ kJ.`,
      ];
    },
    second: ($) => {
      // Volumes and energies of the two phases, added up as extensive amounts, with u = h − Pv.
      const total = (T) => {
        const { f, g } = R134A.sat(T);
        const p = R134A.psat(T);
        const vapour = ($.V - $.m * f.v) / (g.v - f.v);
        return { x: vapour / $.m, U: vapour * g.h + ($.m - vapour) * f.h - p * $.V };
      };
      const [a, b] = [total($.T1), total($.T2)];
      return { x2: b.x, Q: (b.U - a.U) / KJ };
    },
    cases: [kase(cite('first-law-closed'), { m: 1, V: 10, tC1: 0, step: 6 }, { x2: 0.2956, Q: 55.68 })],
  }),
];

/** The superheated row at this pressure, read between 50 °C steps. */
function rowAt(p, tC, key) {
  const a = Math.floor(tC / 50) * 50;
  const [lo, hi] = [a, a + 50].map((t) => waterTP(fromC(t), p)[key]);
  return lo + ((tC - a) / 50) * (hi - lo);
}

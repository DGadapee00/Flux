/**
 * Tanks that fill and empty, for the end of Unit 5. Air is the course's NASA polynomial and steam is
 * IAPWS-IF97. `alt` accepts the answer from constant specific heats, or from the printed table. The
 * sizes, pressures and temperatures are chosen for the practice.
 */
import { fromC, gas, toC, waterTP } from '@flux/subjects/thermo';
import { region2Raw } from '@flux/subjects/thermo/if97.js';
import { tankRun } from '@flux/subjects/thermo/tank.js';
import { celsius, choice, cite, kase, mc, num, problem, range } from '../kit.js';

const AIR = gas('air');
const [KPA, MPA, KJ, L] = [1e3, 1e6, 1e3, 1e-3];
const K = 1.4;

/** Where a rising f reaches zero. */
function root(f, a, b) {
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (f(m) < 0) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
/** The temperature of an insulated tank that starts empty: u = h of the line. */
const fromEmpty = (T) => root((x) => AIR.u(x) - AIR.h(T), T, 2 * T);
/** v and u from the Gibbs function alone: v = ∂g/∂p and u = g − T ∂g/∂T − p ∂g/∂p. */
function fromGibbs(T, p) {
  const g = (t, q) => region2Raw(t, q / MPA).g * KJ;
  const [dp, dT] = [p * 1e-5, T * 1e-5];
  const v = (g(T, p + dp) - g(T, p - dp)) / (2 * dp);
  return { v, u: g(T, p) - (T * (g(T + dT, p) - g(T - dT, p))) / (2 * dT) - p * v };
}
/** u of superheated steam read back to a temperature, between two printed rows 50 °C apart. */
function backFromTable(p, u) {
  const at = (t) => waterTP(fromC(t), p).u;
  let t = 200;
  while (at(t + 50) < u) t += 50;
  return t + (50 * (u - at(t))) / (at(t + 50) - at(t));
}

export default [
  problem({
    id: 'u3.5.fill-steam',
    title: 'Steam into an empty tank',
    exam: 'u3',
    lab: null,
    src: cite('control-volume'),
    topics: ['unsteady', 'control-volume'],
    variety: ['configuration'],
    vars: { V: range(100, 800, 50, 'L', L), p: { ...choice([0.5, '0.5'], [0.8, '0.8'], [1, '1'], [2, '2'], [3, '3']) }, tC: celsius(250, 400, 50) },
    derive: ($) => {
      const p = $.p * MPA;
      const { h } = waterTP(fromC($.tC), p);
      const T2 = root((T) => waterTP(T, p).u - h, fromC($.tC), fromC(790));
      return { pa: p, h, T2, v2: waterTP(T2, p).v };
    },
    text: (T) => String.raw`A rigid, insulated tank of ${T.V} L is empty. A valve opens to a steam main at ${T.p} MPa and ${T.tC} °C. When the pressure in the tank reaches the main's, the valve shuts. Find the temperature of the steam in the tank and its mass.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', {
        label: 'final temperature', tol: 0.006, alt: ($) => backFromTable($.pa, $.h),
        traps: [
          [($) => $.tC, 'The main does work pushing the steam in, and that work stays inside. The steam ends hotter than the main.'],
          [($) => $.T2, 'That is in kelvin. The part asks for °C.'],
        ],
      }),
      num('m', ($) => $.V / $.v2, 'kg', {
        label: 'mass of steam', tol: 0.01,
        traps: [[($) => $.V / waterTP(fromC($.tC), $.pa).v, 'That uses the specific volume of the steam in the main. The steam in the tank is hotter, so each kilogram takes more room.']],
      }),
    ],
    level: 3,
    hints: [
      'The tank holds no mass at the start, nothing leaves, and no heat or work crosses. What is left of the balance?',
      String.raw`$u_2 = h_\text{main}$. Read $h$ at the main's state, then look for that number in the $u$ column at the same pressure.`,
    ],
    steps: ($, sig) => [
      String.raw`The main: $h = ${sig($.h / KJ)}$ kJ/kg.`,
      String.raw`All of the steam came through the valve, so $m_2u_2 = m_2h$ and $u_2 = ${sig($.h / KJ)}$ kJ/kg.`,
      String.raw`At ${$.p} MPa, superheated steam has that $u$ at $${sig(toC($.T2))}$ °C.`,
      String.raw`There $v = ${sig($.v2)}$ m³/kg, so $m = ${sig($.V)}/${sig($.v2)} = ${sig($.V / $.v2)}$ kg.`,
    ],
    second: ($) => {
      const T = root((x) => fromGibbs(x, $.pa).u - $.h, fromC($.tC), fromC(790));
      return { T2: toC(T), m: $.V / fromGibbs(T, $.pa).v };
    },
    cases: [kase(cite('control-volume'), { V: 200, p: 1, tC: 300 }, { T2: 456.6, m: 0.5996 })],
  }),

  problem({
    id: 'u3.5.top-up',
    title: 'Topping up a tank',
    exam: 'u3',
    lab: 'fill',
    src: cite('control-volume'),
    topics: ['unsteady', 'control-volume'],
    variety: ['configuration'],
    vars: { V: range(50, 400, 10, 'L', L), p1: range(100, 300, 20, 'kPa', KPA), p2: range(500, 1000, 50, 'kPa', KPA), tC: celsius(10, 35, 5) },
    derive: ($) => {
      const T = fromC($.tC);
      const m1 = ($.p1 * $.V) / (AIR.R * T);
      // m₂ falls as T₂ rises, so one unknown is left in the energy balance.
      const T2 = root((x) => { const m = ($.p2 * $.V) / (AIR.R * x); return m * AIR.u(x) - m1 * AIR.u(T) - (m - m1) * AIR.h(T); }, T, 2 * T);
      return { T, m1, T2, m2: ($.p2 * $.V) / (AIR.R * T2) };
    },
    text: (T) => String.raw`An insulated ${T.V} L tank holds air at ${T.p1} kPa and ${T.tC} °C. It is filled from a line at ${T.p2} kPa and ${T.tC} °C until the pressures match. Find the mass of air that goes in and the temperature in the tank when the valve shuts.`,
    parts: [
      num('min', ($) => $.m2 - $.m1, 'kg', {
        label: 'mass let in', tol: 0.008, alt: ($) => (($.p2 - $.p1) * $.V) / (K * AIR.R * $.T),
        traps: [
          [($) => (($.p2 - $.p1) * $.V) / (AIR.R * $.T), 'That keeps the tank at one temperature. It warms as it fills, so less goes in.'],
          [($) => $.m2, 'That is all of the air in the tank at the end. Take away what was there at the start.'],
        ],
      }),
      num('T2', ($) => toC($.T2), '°C', {
        label: 'final temperature', tol: 0.015,
        alt: ($) => { const m2 = $.m1 + (($.p2 - $.p1) * $.V) / (K * AIR.R * $.T); return toC(($.p2 * $.V) / (AIR.R * m2)); },
        traps: [
          [($) => toC(K * $.T), 'That is the answer for a tank that starts empty. The air already inside takes a share of the energy.'],
          [($) => $.tC, 'The line pushes each kilogram in, and that work stays inside. The tank ends hotter than the line.'],
        ],
      }),
    ],
    level: 3,
    hints: [
      String.raw`Two balances: $m_\text{in} = m_2 - m_1$, and $m_2u_2 - m_1u_1 = m_\text{in}h_\text{line}$.`,
      String.raw`With constant specific heats, $m\,c_vT = c_vPV/R$. The left side then needs only the two pressures.`,
    ],
    steps: ($, sig) => [
      String.raw`At the start: $m_1 = P_1V/(RT_1) = ${sig($.m1)}$ kg.`,
      String.raw`Energy, with constant specific heats: $\dfrac{c_v}{R}V(P_2 - P_1) = m_\text{in}c_pT_\text{line}$.`,
      String.raw`$m_\text{in} = \dfrac{V(P_2 - P_1)}{kRT_\text{line}} = ${sig((($.p2 - $.p1) * $.V) / (K * AIR.R * $.T))}$ kg. With $u$ and $h$ from the air table it is $${sig($.m2 - $.m1)}$ kg.`,
      String.raw`$T_2 = P_2V/(m_2R) = ${sig($.T2)}$ K, or $${sig(toC($.T2))}$ °C.`,
    ],
    second: ($) => {
      const run = tankRun({ g: AIR, V: $.V, p0: $.p1, T0: $.T, line: { p: $.p2, T: $.T }, flow: 0.01 });
      const end = run.at(run.shut);
      return { min: end.m - run.m0, T2: toC(end.T) };
    },
    cases: [kase(cite('control-volume'), { V: 200, p1: 100, p2: 800, tC: 20 }, { min: 1.19, T2: 117.3 }, { note: 'The worked example, with specific heats that change.' })],
  }),

  problem({
    id: 'u3.5.fill-cools',
    title: 'After the valve shuts',
    exam: 'u3',
    lab: 'fill',
    src: cite('control-volume'),
    topics: ['unsteady', 'ideal-gas'],
    variety: ['unknown'],
    vars: { p: range(400, 1000, 50, 'kPa', KPA), tC: celsius(10, 40, 2) },
    derive: ($) => { const T = fromC($.tC); return { T, T2: fromEmpty(T) }; },
    text: (T) => String.raw`An empty tank is filled with air so fast that no heat gets out. The line is at ${T.p} kPa and ${T.tC} °C, and the valve shuts when the pressures match. The tank then stands until it has cooled to ${T.tC} °C. What is the pressure in it?`,
    parts: [num('p3', ($) => ($.p * $.T) / $.T2, 'kPa', {
      scale: KPA, label: 'pressure after cooling', tol: 0.008, alt: ($) => $.p / K / KPA,
      traps: [
        [($) => $.p, 'The mass is fixed once the valve shuts, and the air cools. A rigid tank loses pressure as it cools.'],
        [($) => ($.p * $.tC) / toC($.T2), 'Use absolute temperatures in the ratio.'],
      ],
    })],
    level: 2,
    hints: [String.raw`First find how hot the air is when the valve shuts: $u_2 = h_\text{line}$, or $T_2 = kT_\text{line}$ with constant specific heats.`, 'After that, nothing crosses but heat. Which two of P, V, T and m are fixed?'],
    steps: ($, sig) => [
      String.raw`Filling: $T_2 = ${sig($.T2)}$ K. With constant specific heats, $1.4 \times ${sig($.T)} = ${sig(K * $.T)}$ K.`,
      String.raw`Cooling at fixed $m$ and $V$: $P_3 = P_2\,T_3/T_2 = ${sig($.p / KPA)} \times ${sig($.T)}/${sig($.T2)} = ${sig(($.p * $.T) / $.T2 / KPA)}$ kPa.`,
      'The gauge drops by more than a quarter, and nothing leaked.',
    ],
    // Fill a tank with a thin wall in a millisecond, then let the wall cool it.
    second: ($) => {
      const run = tankRun({ g: AIR, V: 0.1, p0: 0, T0: $.T, line: { p: $.p, T: $.T }, flow: 1e3, UA: 1, after: 1e4 });
      return { p3: run.at(run.end).p / KPA };
    },
    cases: [kase(cite('control-volume'), { p: 500, tC: 20 }, { p3: 357.7 })],
  }),

  problem({
    id: 'u3.5.vent-heated',
    title: 'Holding a tank warm while it empties',
    exam: 'u3',
    lab: null,
    src: cite('control-volume'),
    topics: ['unsteady', 'control-volume'],
    variety: ['unknown'],
    vars: { V: range(100, 600, 20, 'L', L), p1: range(500, 900, 50, 'kPa', KPA), p2: range(110, 400, 10, 'kPa', KPA), tC: celsius(15, 45, 5) },
    derive: ($) => { const T = fromC($.tC); return { T, m1: ($.p1 * $.V) / (AIR.R * T), m2: ($.p2 * $.V) / (AIR.R * T) }; },
    text: (T) => String.raw`An insulated ${T.V} L tank holds air at ${T.p1} kPa and ${T.tC} °C. Air is let out slowly until the pressure is ${T.p2} kPa. An electric heater in the tank keeps the air inside at ${T.tC} °C all the time. How much electrical energy does it use?`,
    parts: [num('We', ($) => ($.p1 - $.p2) * $.V, 'kJ', {
      scale: KJ, label: 'electrical energy',
      traps: [
        [($) => ($.m1 - $.m2) * AIR.cp($.T) * $.T, 'That counts the enthalpy that leaves and forgets that the air inside gives up its own internal energy as mass goes.'],
        [($) => 0 * $.V, 'The temperature holds, so u holds. But mass leaves with h, which is more than the u it was stored with. Something has to pay for the difference.'],
      ],
    })],
    level: 3,
    hints: [String.raw`Mass leaves with $h$, and what is stored counts with $u$. The temperature is constant, so both hold still.`, String.raw`$W_e = m_2u - m_1u + (m_1 - m_2)h$. Collect the terms: what is $h - u$ for an ideal gas?`],
    steps: ($, sig) => [
      String.raw`Mass out: $m_1 - m_2 = ${sig($.m1)} - ${sig($.m2)} = ${sig($.m1 - $.m2)}$ kg.`,
      String.raw`Energy: $W_e - m_\text{out}h = m_2u - m_1u$, so $W_e = m_\text{out}(h - u) = m_\text{out}RT$.`,
      String.raw`$W_e = ${sig($.m1 - $.m2)} \times 0.2871 \times ${sig($.T)} = ${sig((($.p1 - $.p2) * $.V) / KJ)}$ kJ. The same number is $(P_1 - P_2)V$.`,
      'The heater pays for the push that sends the air out.',
    ],
    // Let it out a little at a time: each bit cools the tank, and the heater puts that back.
    second: ($) => {
      const n = 2000;
      const dm = ($.m1 - $.m2) / n;
      let [m, paid] = [$.m1, 0];
      for (let i = 0; i < n; i++) {
        const left = (m * AIR.u($.T) - dm * AIR.h($.T)) / (m - dm);
        m -= dm;
        paid += m * (AIR.u($.T) - left);
      }
      return { We: paid / KJ };
    },
    cases: [kase(cite('control-volume'), { V: 400, p1: 800, p2: 200, tC: 25 }, { We: 240 })],
  }),

  problem({
    id: 'u3.5.fill-change',
    title: 'What sets the final temperature?',
    kind: 'conceptual',
    exam: 'u3',
    lab: 'fill',
    src: cite('control-volume'),
    topics: ['unsteady', 'control-volume'],
    variety: ['configuration'],
    vars: { V: range(100, 400, 50, 'L', L), p: range(300, 600, 50, 'kPa', KPA), tC: celsius(10, 30, 5), change: choice(['size', 'the tank is twice as large'], ['line', 'the line’s pressure is twice as high'], ['hot', 'the line’s air is warmer, at the same pressure'], ['part', 'the tank already holds some air at the line’s temperature']) },
    text: (T) => String.raw`An empty, insulated ${T.V} L tank is filled from an air line at ${T.p} kPa and ${T.tC} °C until the pressures match. Then the job is done again with one change: ${T.change}. How does the second fill end?`,
    parts: [
      mc('T', [
        ['same', 'At the same temperature', String.raw`This holds when the only air inside came from the same line. Then $u_2 = h_\text{line}$, whatever the size or the pressure.`],
        ['hotter', 'Hotter', String.raw`The final temperature follows the line's: $u_2 = h_\text{line}$.`],
        ['cooler', 'Cooler', 'This happens when cooler air was already inside. It takes a share of the energy the line brings.'],
      ], ($) => ({ size: 'same', line: 'same', hot: 'hotter', part: 'cooler' })[$.change], { label: 'temperature in the tank' }),
      mc('m', [
        ['more', 'With more air in the tank', String.raw`$m = PV/(RT)$ grows with the size and the pressure, and when the air ends cooler.`],
        ['less', 'With less air in the tank', String.raw`At one pressure and one size, hotter air takes more room for each kilogram.`],
        ['same', 'With the same air in the tank', String.raw`$m = PV/(RT)$. One of the three has changed.`],
      ], ($) => ($.change === 'hot' ? 'less' : 'more'), { label: 'mass in the tank' }),
    ],
    level: 2,
    hints: ['Write the energy balance for the first fill. Which of the size, the pressure and the line’s temperature are still in it?', String.raw`For the mass, use $m = PV/(RT)$ at the end.`],
    steps: ($) => [
      $.change === 'part' ? String.raw`$m_2u_2 = m_1u_1 + (m_2 - m_1)h_\text{line}$. The air that was there brings less than $h$, so $u_2$ is below $h_\text{line}$.` : String.raw`$m_2u_2 = m_2h_\text{line}$, so $u_2 = h_\text{line}$. Size and pressure have dropped out.`,
      { size: 'The temperature is the same. Twice the volume holds twice the mass.', line: 'The temperature is the same. Twice the pressure holds twice the mass.', hot: 'A warmer line has more h, so the tank ends hotter, and it holds less.', part: 'The tank ends cooler. At the same pressure and size, cooler air is more air.' }[$.change],
    ],
    second: ($) => {
      const T = fromC($.tC);
      const fill = (o) => { const run = tankRun({ g: AIR, V: $.V, p0: 0, T0: T, line: { p: $.p, T }, flow: 0.05, ...o }); return run.at(run.shut); };
      const [a, b] = [fill({}), fill({ size: { V: 2 * $.V }, line: { line: { p: 2 * $.p, T } }, hot: { line: { p: $.p, T: T + 40 } }, part: { p0: 0.4 * $.p } }[$.change])];
      const way = (x, y, up, down) => (Math.abs(x / y - 1) < 1e-6 ? 'same' : x > y ? up : down);
      return { T: way(b.T, a.T, 'hotter', 'cooler'), m: way(b.m, a.m, 'more', 'less') };
    },
    cases: [kase(cite('control-volume'), { V: 200, p: 500, tC: 20, change: 'line' }, { T: 'same', m: 'more' })],
  }),

  problem({
    id: 'u2.4.air-table',
    title: 'Heat and work from the air table',
    exam: 'u2',
    lab: null,
    src: cite('specific-heats'),
    topics: ['specific-heats', 'boundary-work'],
    variety: ['unknown'],
    vars: { m: range(0.5, 4, 0.5, 'kg'), Ta: range(300, 500, 20, 'K'), Tb: range(700, 1200, 50, 'K') },
    text: (T) => String.raw`A cylinder with a loaded piston holds ${T.m} kg of air at ${T.Ta} K. The load does not change. The air is heated to ${T.Tb} K. Use the air table in the Unit 4 notes to find the heat added and the work done.`,
    parts: [
      num('Q', ($) => $.m * (AIR.h($.Tb) - AIR.h($.Ta)), 'kJ', {
        scale: KJ, label: 'heat added',
        traps: [
          [($) => $.m * (AIR.u($.Tb) - AIR.u($.Ta)), String.raw`That is $m\,\Delta u$, the heat for a rigid tank. This piston moves, so the heat also pays for the work.`],
          [($) => $.m * AIR.cp(300) * ($.Tb - $.Ta), String.raw`That uses $c_p$ at 300 K all the way. Air's $c_p$ rises as it warms. Subtract two rows of the table.`],
        ],
      }),
      num('W', ($) => $.m * AIR.R * ($.Tb - $.Ta), 'kJ', {
        scale: KJ, label: 'work done', tol: 0.008,
        traps: [[($) => $.m * (AIR.u($.Tb) - AIR.u($.Ta)), String.raw`That is the energy stored, $m\,\Delta u$. The work is what is left of the heat.`]],
      }),
    ],
    level: 2,
    hints: [String.raw`At constant pressure, $Q = m\,\Delta h$. Read $h$ at both temperatures from one table.`, String.raw`$W_b = Q - m\,\Delta u$. Check it with $mR\,\Delta T$.`],
    steps: ($, sig) => {
      const h0 = AIR.h(273.15);
      const h = (T) => sig((AIR.h(T) - h0) / KJ);
      const u = (T) => sig((AIR.u(T) - h0) / KJ);
      return [
        String.raw`From the table: $h_1 = ${h($.Ta)}$ and $h_2 = ${h($.Tb)}$ kJ/kg. $u_1 = ${u($.Ta)}$ and $u_2 = ${u($.Tb)}$ kJ/kg.`,
        String.raw`$Q = m(h_2 - h_1) = ${sig(($.m * (AIR.h($.Tb) - AIR.h($.Ta))) / KJ)}$ kJ.`,
        String.raw`$m\,\Delta u = ${sig(($.m * (AIR.u($.Tb) - AIR.u($.Ta))) / KJ)}$ kJ, so $W_b = ${sig(($.m * AIR.R * ($.Tb - $.Ta)) / KJ)}$ kJ.`,
        String.raw`$mR\,\Delta T = ${sig($.m)} \times 0.2871 \times ${sig($.Tb - $.Ta)}$ gives the same work.`,
      ];
    },
    second: ($) => {
      const n = 200;
      const d = ($.Tb - $.Ta) / n;
      let [q, stored] = [0, 0];
      for (let i = 0; i < n; i++) { const T = $.Ta + (i + 0.5) * d; q += AIR.cp(T) * d; stored += AIR.cv(T) * d; }
      return { Q: ($.m * q) / KJ, W: ($.m * (q - stored)) / KJ };
    },
    cases: [kase(cite('specific-heats'), { m: 1.5, Ta: 320, Tb: 900 }, { Q: 919.2, W: 249.7 })],
  }),
];

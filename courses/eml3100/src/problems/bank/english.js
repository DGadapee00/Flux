/**
 * Practice in English units, and the methods the old Drills window held. Water is IAPWS-IF97. Its
 * English table rows are Tables 7 to 9 in the Unit 3 notes, and `alt` accepts the value read from them.
 * Air is the course's NASA polynomial. Sizes, settings and readings are chosen for the practice.
 */
import { J_PER_BTU, J_PER_FT_LBF, KG_PER_LBM, M_PER_FT, PA_PER_PSI, RAD_S_PER_RPM, S_PER_H, W_PER_HP } from '@flux/subjects/convert.js';
import {
  SAT_PSIA_GRID, SUPERHEAT_F_GRID, SUPERHEAT_PSIA_GRID, bracket, covered, fromC, fromF, gas, psat, satP, tableInterp, tableInterp2, toC, toF, waterTP,
} from '@flux/subjects/thermo';
import { region2Raw } from '@flux/subjects/thermo/if97.js';
import { celsius, cite, fahrenheit, kase, num, problem, range } from '../kit.js';

const AIR = gas('air');
const FT3 = M_PER_FT ** 3;
const FT3_LBM = FT3 / KG_PER_LBM;
const BTU_LBM = J_PER_BTU / KG_PER_LBM;
const LBM_H = KG_PER_LBM / S_PER_H;
const KPA = 1e3;
const KJ = 1e3;
const MPA = 1e6;

const psia = (p) => p / PA_PER_PSI;
const satRow = (p, key) => tableInterp((q) => satP(q)[key], SAT_PSIA_GRID, p);
const steamRow = (p, T, key) => tableInterp2((pp, TT) => waterTP(TT, pp)[key], SUPERHEAT_PSIA_GRID, SUPERHEAT_F_GRID, p, T);
/** All four cells around the state are printed as superheated steam. */
const printed = (p, T) => {
  const ps = bracket(SUPERHEAT_PSIA_GRID, p);
  const Ts = bracket(SUPERHEAT_F_GRID, T);
  return ps.every((q) => Ts.every((t) => covered(t, q) && t > satP(q).T));
};
const boil = (p) => {
  let [a, b] = [273.16, 623.15];
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    if (psat(m) * MPA < p) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
/** h and v from the Gibbs function alone: v = ∂g/∂p and h = g − T ∂g/∂T. */
function fromGibbs(T, p) {
  const g = (t, q) => region2Raw(t, q / MPA).g * KJ;
  const [dp, dT] = [p * 1e-5, T * 1e-5];
  return { v: (g(T, p + dp) - g(T, p - dp)) / (2 * dp), h: g(T, p) - (T * (g(T + dT, p) - g(T - dT, p))) / (2 * dT) };
}

export default [
  problem({
    id: 'u1.2.quality-english',
    title: 'Wet steam from the English tables',
    exam: 'u1',
    lab: 'phase',
    src: cite('property-tables'),
    topics: ['quality', 'tables', 'english'],
    variety: ['unknown'],
    vars: { p: range(22, 480, 2, 'psia', PA_PER_PSI), x: range(0.1, 0.95, 0.05) },
    derive: ($) => { const s = satP($.p); return { s, h: s.hf + $.x * (s.hg - s.hf), v: s.vf + $.x * (s.vg - s.vf) }; },
    text: (T) => String.raw`Steam and water leave a boiler tube together at ${T.p} psia with a quality of ${T.x}. Find the temperature, the specific volume and the specific enthalpy. Tables 8 and 9 in the Unit 3 notes are in English units.`,
    parts: [
      num('T', ($) => toF($.s.T), '°F', {
        tol: 0.004, label: 'temperature', alt: ($) => toF(satRow($.p, 'T')),
        traps: [[($) => toC($.s.T), 'That is in °C. The part asks for °F.'], [($) => $.s.T * 1.8, 'That is the absolute temperature in rankines. Subtract 459.67.']],
      }),
      num('v', ($) => $.v, 'ft³/lbm', {
        scale: FT3_LBM, tol: 0.004, label: 'specific volume', alt: ($) => (satRow($.p, 'vf') + $.x * (satRow($.p, 'vg') - satRow($.p, 'vf'))) / FT3_LBM,
        traps: [[($) => $.s.vg, 'That is v_g, for dry steam. Part of this mass is liquid.'], [($) => $.v * FT3_LBM, 'That is in m³/kg. One m³/kg is 16.02 ft³/lbm.']],
      }),
      num('h', ($) => $.h, 'Btu/lbm', {
        scale: BTU_LBM, tol: 0.004, label: 'enthalpy', alt: ($) => (satRow($.p, 'hf') + $.x * (satRow($.p, 'hg') - satRow($.p, 'hf'))) / BTU_LBM,
        traps: [
          [($) => $.s.hg, 'That is h_g, for dry steam. Take the quality into account.'],
          [($) => $.x * ($.s.hg - $.s.hf), 'That is only the part above saturated liquid. Add h_f.'],
        ],
      }),
    ],
    level: 2,
    hints: [
      'Two phases together sit at the boiling temperature of their pressure.',
      String.raw`Read $v_f$, $v_g$, $h_f$ and $h_{fg}$ at this pressure. Then $y = y_f + x\,y_{fg}$.`,
    ],
    steps: ($, sig) => [
      String.raw`At $${sig(psia($.p))}$ psia the boiling temperature is $${sig(toF($.s.T))}$ °F.`,
      String.raw`$v = ${sig($.s.vf / FT3_LBM)} + ${sig($.x)}(${sig($.s.vg / FT3_LBM)} - ${sig($.s.vf / FT3_LBM)}) = ${sig($.v / FT3_LBM)}$ ft³/lbm.`,
      String.raw`$h = ${sig($.s.hf / BTU_LBM)} + ${sig($.x)} \times ${sig(($.s.hg - $.s.hf) / BTU_LBM)} = ${sig($.h / BTU_LBM)}$ Btu/lbm.`,
    ],
    // The weights the other way round, at the boiling point found from the saturation curve.
    second: ($) => {
      const T = boil($.p);
      const f = satP($.p);
      return { T: T * 1.8 - 459.67, v: ((1 - $.x) * f.vf + $.x * f.vg) / FT3_LBM, h: ((1 - $.x) * (f.uf + $.p * f.vf) + $.x * (f.ug + $.p * f.vg)) / BTU_LBM };
    },
    sim: { scenario: 'boil', setup(s, $) { s.p = $.p; s.h = $.h; }, read: (c) => ({ T: toF(c.T), v: c.v, h: c.h }) },
    cases: [kase(cite('property-tables'), { p: 100, x: 0.8 }, { T: 327.9, v: 3.549, h: 1010 })],
  }),

  problem({
    id: 'u1.2.superheat-english',
    title: 'Superheated steam, English units',
    exam: 'u1',
    lab: 'phase',
    src: cite('interpolation'),
    topics: ['superheated', 'interpolation', 'english'],
    variety: ['unknown'],
    vars: { p: range(85, 590, 5, 'psia', PA_PER_PSI), tF: fahrenheit(410, 980, 10) },
    derive: ($) => ({ T: fromF($.tF) }),
    valid: ($) => $.T > satP($.p).T + 25 && printed($.p, $.T),
    text: (T) => String.raw`Steam enters a turbine at ${T.p} psia and ${T.tF} °F. Find its specific volume and enthalpy from Table 9 in the Unit 3 notes.`,
    parts: [
      num('v', ($) => waterTP($.T, $.p).v, 'ft³/lbm', {
        scale: FT3_LBM, tol: 0.004, label: 'specific volume', alt: ($) => steamRow($.p, $.T, 'v') / FT3_LBM,
        traps: [
          [($) => waterTP($.T, $.p).v * FT3_LBM, 'That is in m³/kg. One m³/kg is 16.02 ft³/lbm.'],
          [($) => satP($.p).vg, 'That is saturated steam at this pressure. This steam is hotter.'],
        ],
      }),
      num('h', ($) => waterTP($.T, $.p).h, 'Btu/lbm', {
        scale: BTU_LBM, tol: 0.003, label: 'enthalpy', alt: ($) => steamRow($.p, $.T, 'h') / BTU_LBM,
        traps: [
          [($) => waterTP($.T, $.p).h * (BTU_LBM / 1e3), 'That is in kJ/kg. Divide by 2.326.'],
          [($) => waterTP($.T, $.p).u, 'That is u. Enthalpy is u + Pv.'],
        ],
      }),
    ],
    level: 2,
    hints: [
      'Check the phase first. Compare the temperature with the boiling temperature at this pressure.',
      'Interpolate in temperature inside each of the two pressure blocks. Then interpolate between the blocks.',
    ],
    steps: ($, sig) => {
      const [p0, p1] = bracket(SUPERHEAT_PSIA_GRID, $.p);
      const [T0, T1] = bracket(SUPERHEAT_F_GRID, $.T);
      const st = waterTP($.T, $.p);
      return [
        String.raw`The boiling temperature at $${sig(psia($.p))}$ psia is $${sig(toF(satP($.p).T))}$ °F. The steam is hotter, so it is superheated.`,
        p0 === p1 || $.p === p0 || $.p === p1
          ? String.raw`The pressure is a printed block. Interpolate between $${sig(toF(T0))}$ and $${sig(toF(T1))}$ °F.`
          : String.raw`At $${sig($.tF)}$ °F: $h = ${sig(steamRow(p0, $.T, 'h') / BTU_LBM)}$ in the $${sig(psia(p0))}$ psia block and $${sig(steamRow(p1, $.T, 'h') / BTU_LBM)}$ in the $${sig(psia(p1))}$ psia block.`,
        String.raw`Between them: $h = ${sig(steamRow($.p, $.T, 'h') / BTU_LBM)}$ Btu/lbm and $v = ${sig(steamRow($.p, $.T, 'v') / FT3_LBM)}$ ft³/lbm.`,
        String.raw`At the state itself: $h = ${sig(st.h / BTU_LBM)}$ and $v = ${sig(st.v / FT3_LBM)}$. Both answers are accepted.`,
      ];
    },
    second: ($) => { const g = fromGibbs($.T, $.p); return { v: g.v / FT3_LBM, h: g.h / BTU_LBM }; },
    sim: { scenario: 'boil', setup(s, $) { s.p = $.p; s.h = waterTP($.T, $.p).h; }, read: (c) => ({ v: c.v, h: c.h }) },
    cases: [kase(cite('interpolation'), { p: 100, tF: 500 }, { v: 5.587, h: 1279 })],
  }),

  problem({
    id: 'u1.3.gauge-english',
    title: 'A sealed cylinder near a furnace',
    exam: 'u1',
    lab: null,
    src: cite('ideal-gas'),
    topics: ['ideal-gas', 'english'],
    variety: ['unknown'],
    vars: { gauge: range(30, 120, 5, 'psig', PA_PER_PSI), atm: range(12.2, 14.7, 0.1, 'psia', PA_PER_PSI), t1: fahrenheit(50, 90, 5), t2: fahrenheit(160, 400, 10) },
    derive: ($) => { const p1 = $.gauge + $.atm; return { p1, p2: (p1 * fromF($.t2)) / fromF($.t1) }; },
    text: (T) => String.raw`A sealed steel cylinder of nitrogen reads ${T.gauge} psig at ${T.t1} °F. The atmosphere is at ${T.atm} psia. Heat from a furnace warms it to ${T.t2} °F. Find the absolute pressure at the end and what the gauge then reads.`,
    parts: [
      num('p2', ($) => $.p2, 'psia', {
        scale: PA_PER_PSI, label: 'final absolute pressure',
        traps: [
          [($) => ($.p1 * $.t2) / $.t1, 'P/T is constant only with an absolute temperature. Add 459.67 to each reading.'],
          [($) => ($.gauge * fromF($.t2)) / fromF($.t1), 'That scales the gauge reading. The gas law needs the absolute pressure.'],
        ],
      }),
      num('g2', ($) => $.p2 - $.atm, 'psig', {
        scale: PA_PER_PSI, label: 'final gauge reading',
        traps: [[($) => $.p2, 'That is the absolute pressure. The gauge reads from the local atmosphere.']],
      }),
    ],
    level: 2,
    hints: ['The cylinder is rigid and sealed. Ask which quantities in the gas law stay the same.', String.raw`$P_2 = P_1\,T_2/T_1$, with psia and rankines. Turn it back into a gauge reading at the end.`],
    steps: ($, sig) => [
      String.raw`$P_1 = ${sig(psia($.gauge))} + ${sig(psia($.atm))} = ${sig(psia($.p1))}$ psia.`,
      String.raw`$T_1 = ${sig($.t1 + 459.67)}$ R and $T_2 = ${sig($.t2 + 459.67)}$ R.`,
      String.raw`$P_2 = ${sig(psia($.p1))} \times ${sig($.t2 + 459.67)}/${sig($.t1 + 459.67)} = ${sig(psia($.p2))}$ psia, which is $${sig(psia($.p2 - $.atm))}$ psi on the gauge.`,
    ],
    // By density: the same moles in the same volume, in SI.
    second: ($) => { const c = $.p1 / (8.314462618 * (($.t1 - 32) / 1.8 + 273.15)); const p = c * 8.314462618 * (($.t2 - 32) / 1.8 + 273.15); return { p2: psia(p), g2: psia(p) - psia($.atm) }; },
    cases: [kase(cite('ideal-gas'), { gauge: 60, atm: 14.7, t1: 70, t2: 300 }, { p2: 107.1, g2: 92.4 })],
  }),

  problem({
    id: 'u2.4.lift-english',
    title: 'Gas that lifts a piston, in Btu',
    exam: 'u2',
    lab: null,
    src: cite('first-law-closed'),
    topics: ['first-law', 'boundary-work', 'english'],
    variety: ['unknown'],
    vars: { p: range(20, 90, 5, 'psia', PA_PER_PSI), dV: range(1, 5, 0.5, 'ft³', FT3), Q: range(60, 300, 10, 'Btu', J_PER_BTU) },
    derive: ($) => ({ W: $.p * $.dV }),
    valid: ($) => $.Q > 1.8 * $.W,
    text: (T) => String.raw`A gas under a loaded piston takes in ${T.Q} Btu of heat. It stays at ${T.p} psia while its volume grows by ${T.dV} ft³. Find the work it does and the change in its internal energy.`,
    parts: [
      num('W', ($) => $.W, 'Btu', {
        scale: J_PER_BTU, label: 'work done by the gas',
        traps: [
          [($) => psia($.p) * ($.dV / FT3) * J_PER_BTU, 'psi times ft³ is not Btu. Multiply by 144 in²/ft², then divide by 778.17 ft·lbf/Btu.'],
          [($) => ($.W / J_PER_FT_LBF) * J_PER_BTU, 'That is in ft·lbf. Divide by 778.17 for Btu.'],
        ],
      }),
      num('dU', ($) => $.Q - $.W, 'Btu', {
        scale: J_PER_BTU, label: 'change in internal energy',
        traps: [[($) => $.Q + $.W, 'The gas pushes the piston, so work leaves. Subtract it.'], [($) => $.Q, 'Some of the heat left again as work on the load.']],
      }),
    ],
    level: 2,
    hints: ['The load fixes the pressure. That makes the work a rectangle on a P–V diagram.', String.raw`$W = P\,\Delta V$ with $P$ in lbf/ft², and 1 Btu is 778.17 ft·lbf. Then $\Delta U = Q - W$.`],
    steps: ($, sig) => [
      String.raw`$P = ${sig(psia($.p))} \times 144 = ${sig(psia($.p) * 144)}$ lbf/ft².`,
      String.raw`$W = ${sig(psia($.p) * 144)} \times ${sig($.dV / FT3)}/778.17 = ${sig($.W / J_PER_BTU)}$ Btu.`,
      String.raw`$\Delta U = ${sig($.Q / J_PER_BTU)} - ${sig($.W / J_PER_BTU)} = ${sig(($.Q - $.W) / J_PER_BTU)}$ Btu.`,
    ],
    second: ($) => { const W = (psia($.p) * 144 * ($.dV / FT3)) / (J_PER_BTU / J_PER_FT_LBF); return { W, dU: $.Q / J_PER_BTU - W }; },
    cases: [kase(cite('first-law-closed'), { p: 40, dV: 2, Q: 80 }, { W: 14.80, dU: 65.20 })],
  }),

  problem({
    id: 'u3.5.turbine-english',
    title: 'Turbine power in horsepower',
    exam: 'u3',
    lab: null,
    src: cite('turbine'),
    topics: ['turbine', 'tables', 'english'],
    variety: ['unknown'],
    vars: {
      m: range(5000, 40000, 1000, 'lbm/h', LBM_H), p1: range(200, 600, 50, 'psia', PA_PER_PSI), tF: fahrenheit(600, 900, 50),
      p2: range(1, 6, 1, 'psia', PA_PER_PSI), x: range(0.86, 0.98, 0.01),
    },
    derive: ($) => { const h1 = waterTP(fromF($.tF), $.p1).h; const s = satP($.p2); const h2 = s.hf + $.x * (s.hg - s.hf); return { h1, h2, hg: s.hg, W: $.m * (h1 - h2) }; },
    valid: ($) => printed($.p1, fromF($.tF)) && $.h1 - $.h2 > 2e5,
    text: (T) => String.raw`An insulated turbine takes in ${T.m} lbm/h of steam at ${T.p1} psia and ${T.tF} °F. The steam leaves at ${T.p2} psia with a quality of ${T.x}. Ignore changes in speed and height. Find the exit enthalpy and the shaft power.`,
    parts: [
      num('h2', ($) => $.h2, 'Btu/lbm', {
        scale: BTU_LBM, label: 'exit enthalpy', alt: ($) => (satRow($.p2, 'hf') + $.x * (satRow($.p2, 'hg') - satRow($.p2, 'hf'))) / BTU_LBM,
        traps: [[($) => $.hg, 'That is dry steam. The exhaust is part liquid.'], [($) => $.x * $.hg, 'The liquid carries enthalpy too. Use h_f + x h_fg.']],
      }),
      num('W', ($) => $.W, 'hp', {
        scale: W_PER_HP, tol: 0.01, label: 'shaft power', alt: ($) => ($.m * (steamRow($.p1, fromF($.tF), 'h') - $.h2)) / W_PER_HP,
        traps: [
          [($) => (($.W / J_PER_BTU) * S_PER_H) * W_PER_HP, 'That is in Btu/h. One horsepower is 2544.4 Btu/h.'],
          [($) => $.W * (W_PER_HP / 1e3), 'That is in kW. One horsepower is 0.7457 kW.'],
          [($) => $.m * ($.h1 - $.hg), 'That takes the exhaust as dry. Use the exit enthalpy from the first part.'],
        ],
      }),
    ],
    level: 3,
    hints: ['Put the boundary round the casing. Steam crosses it twice and the shaft crosses once.', String.raw`$\dot W = \dot m(h_1 - h_2)$. Table 9 gives $h_1$ and Table 8 gives $h_f$ and $h_{fg}$ for the exhaust.`, 'One horsepower is 2544.4 Btu/h.'],
    steps: ($, sig) => [
      String.raw`$h_1 = ${sig($.h1 / BTU_LBM)}$ Btu/lbm, from the superheated table.`,
      String.raw`$h_2 = h_f + x\,h_{fg} = ${sig($.h2 / BTU_LBM)}$ Btu/lbm.`,
      String.raw`$\dot W = ${sig($.m / LBM_H)}(${sig($.h1 / BTU_LBM)} - ${sig($.h2 / BTU_LBM)}) = ${sig(($.W / J_PER_BTU) * S_PER_H)}$ Btu/h, which is $${sig($.W / W_PER_HP)}$ hp.`,
    ],
    // Energy in, less energy out, with every enthalpy rebuilt as u + pv.
    second: ($) => {
      const a = fromGibbs(fromF($.tF), $.p1).h;
      const s = satP($.p2);
      const b = (1 - $.x) * (s.uf + $.p2 * s.vf) + $.x * (s.ug + $.p2 * s.vg);
      return { h2: b / BTU_LBM, W: ($.m * a - $.m * b) / W_PER_HP };
    },
    cases: [kase(cite('turbine'), { m: 20000, p1: 400, tF: 700, p2: 2, x: 0.9 }, { h2: 1013.7, W: 2745 })],
  }),

  problem({
    id: 'u3.5.fill-tank',
    title: 'Filling an empty tank',
    exam: 'u3',
    lab: null,
    src: cite('control-volume'),
    topics: ['control-volume', 'mass-flow'],
    variety: ['configuration'],
    vars: { V: range(50, 500, 10, 'L', 1e-3), p: range(300, 1000, 50, 'kPa', KPA), tC: celsius(10, 40, 2) },
    derive: ($) => {
      const h = AIR.h(fromC($.tC));
      let T = 1.4 * fromC($.tC);
      for (let i = 0; i < 40; i++) T -= (AIR.u(T) - h) / AIR.cv(T);
      return { T1: fromC($.tC), T2: T, m: ($.p * $.V) / (AIR.R * T) };
    },
    text: (T) => String.raw`A rigid, insulated tank of ${T.V} L has been pumped empty. A valve opens to a line that carries air at ${T.p} kPa and ${T.tC} °C. Air flows in until the tank reaches the line's pressure. Then the valve shuts. Find the temperature of the air in the tank and its mass.`,
    parts: [
      num('T2', ($) => toC($.T2), '°C', {
        tol: 0.015, label: 'final temperature', alt: ($) => toC(1.4 * $.T1),
        traps: [
          [($) => $.tC, 'The line does work pushing each kilogram in, and that energy stays in the tank. The air ends hotter than the line.'],
          [($) => $.T2, 'That is in kelvin. The part asks for °C.'],
          [($) => 1.4 * $.tC, 'Use absolute temperatures in the ratio, then convert back.'],
        ],
      }),
      num('m', ($) => $.m, 'kg', {
        tol: 0.008, label: 'mass that entered', alt: ($) => ($.p * $.V) / (AIR.R * 1.4 * $.T1),
        traps: [[($) => ($.p * $.V) / (AIR.R * $.T1), 'That uses the temperature of the line. The air in the tank is hotter, so less of it fits.']],
      }),
    ],
    level: 3,
    hints: [
      'Take the inside of the tank as the control volume. Mass enters and none leaves, so this is not steady flow.',
      String.raw`Each kilogram brings in $h$, not $u$. With no heat and no shaft, $m\,u_2 = m\,h_\text{line}$.`,
      String.raw`For constant specific heats, $c_v T_2 = c_p T_\text{line}$.`,
    ],
    steps: ($, sig) => [
      String.raw`Mass: all of the air in the tank came through the valve, so $m_2 = m_\text{in}$.`,
      String.raw`Energy: $m_2 u_2 - 0 = m_\text{in} h_\text{line}$, so $u_2 = h_\text{line}$.`,
      String.raw`$T_2 = (c_p/c_v)\,T_\text{line} = 1.4 \times ${sig($.T1)} = ${sig(1.4 * $.T1)}$ K. With specific heats that change with temperature it is $${sig($.T2)}$ K, or $${sig(toC($.T2))}$ °C.`,
      String.raw`$m = PV/(RT_2) = ${sig($.p / KPA)} \times ${sig($.V)}/(0.2870 \times ${sig($.T2)}) = ${sig($.m)}$ kg.`,
      'The volume and the pressure change only the mass. The final temperature depends on the line alone.',
    ],
    // Fill it in small steps, and let the balance raise the temperature.
    second: ($) => {
      const h = AIR.h($.T1);
      const n = 400;
      let U = 0;
      let m = 0;
      let T = $.T1;
      for (let i = 0; i < n; i++) {
        const dm = $.m / n;
        U += dm * h;
        m += dm;
        for (let k = 0; k < 8; k++) T -= (m * AIR.u(T) - U) / (m * AIR.cv(T));
      }
      return { T2: T - 273.15, m: ($.p * $.V) / (AIR.R * T) };
    },
    cases: [kase(cite('control-volume'), { V: 200, p: 500, tC: 20 }, { T2: 136.6, m: 0.8502 })],
  }),

  problem({
    id: 'u4.6.stirling-test',
    title: 'Testing a model Stirling engine',
    exam: 'u4',
    lab: null,
    src: cite('second-law'),
    topics: ['heat-engine', 'stirling'],
    variety: ['unknown'],
    vars: { rpm: range(240, 1200, 30, 'rpm', RAD_S_PER_RPM), loop: range(0.4, 6, 0.1, 'J'), eta: range(0.35, 0.85, 0.05) },
    // The torque is what the bench reads, to three figures.
    derive: ($) => { const torque = Number((($.loop * $.eta) / (2 * Math.PI)).toPrecision(3)); const f = $.rpm / (2 * Math.PI); return { torque, f, Pi: $.loop * f, Ps: torque * $.rpm }; },
    text: (T, $, sig) => String.raw`A model Stirling engine runs at ${T.rpm} rpm, with one cycle in each turn. Its P–V loop encloses ${T.loop} J. A brake on the shaft reads a mean torque of $${sig($.torque)}$ N·m. Find the power from the loop, the power at the shaft, and the mechanical efficiency.`,
    parts: [
      num('Pi', ($) => $.Pi, 'W', {
        label: 'power from the loop (indicated)',
        traps: [[($) => $.loop * $.f * 60, 'That uses cycles in a minute. Divide the rpm by 60 for cycles in a second.'], [($) => $.loop * $.rpm, 'That uses radians per second. The loop is traced once each turn, so use turns per second.']],
      }),
      num('Ps', ($) => $.Ps, 'W', {
        label: 'power at the shaft',
        traps: [[($) => $.torque * $.f, 'Torque times turns per second leaves out 2π. Use radians per second.'], [($) => $.torque * $.f * 60, 'Turn the rpm into radians per second first.']],
      }),
      num('eta', ($) => (100 * $.Ps) / $.Pi, '%', {
        label: 'mechanical efficiency',
        traps: [[($) => (100 * $.Pi) / $.Ps, 'The shaft gives less than the gas does. Put the shaft power on top.']],
      }),
    ],
    level: 2,
    hints: ['The loop is the work the gas does in one cycle. The torque is what is left after friction.', String.raw`Indicated power is loop area times cycles per second. Shaft power is $2\pi$ times torque times turns per second.`],
    steps: ($, sig) => [
      String.raw`$${sig($.f * 60)}/60 = ${sig($.f)}$ turns per second.`,
      String.raw`From the loop: $${sig($.loop)} \times ${sig($.f)} = ${sig($.Pi)}$ W.`,
      String.raw`At the shaft: $2\pi \times ${sig($.torque)} \times ${sig($.f)} = ${sig($.Ps)}$ W.`,
      String.raw`$\eta_\text{mech} = ${sig($.Ps)}/${sig($.Pi)} = ${sig((100 * $.Ps) / $.Pi)}\%$. The rest went into friction and pumping air.`,
    ],
    // Work in one turn, then the time a turn takes.
    second: ($) => { const turn = (2 * Math.PI) / $.rpm; const w = 2 * Math.PI * $.torque; return { Pi: $.loop / turn, Ps: w / turn, eta: (100 * w) / $.loop }; },
    cases: [kase(cite('second-law'), { rpm: 600, loop: 2, eta: 0.6 }, { Pi: 20, Ps: 12.0, eta: 60.0 })],
  }),
];

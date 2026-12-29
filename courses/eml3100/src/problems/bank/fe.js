/**
 * Short questions with four choices, for the FE practice in session 26. Ten of them, across the units, make
 * the FE-style set: three minutes each. They are Flux's own. They imitate the form of a timed
 * multiple-choice exam and copy no question from one.
 *
 * Each wrong choice is the number that one slip gives, and says which slip. The choices stand in order of
 * size, as a printed exam lists them. `scripts/exams.test.mjs` checks that across the set the right one
 * is not found in one place too often.
 */
import { J_PER_BTU, KG_PER_LBM, M_PER_FT, N_PER_LBF } from '@flux/subjects/convert.js';
import { fromC, fromF, satT } from '@flux/subjects/thermo';
import { celsius, choice, cite, fahrenheit, kase, mc, problem, range } from '../kit.js';

const [KJ, KW, KPA] = [1e3, 1e3, 1e3];
const [G, C_W, CP, R_A, K] = [9.81, 4180, 1005, 287, 1.4];
const CV = CP - R_A;
const { abs, log, log10, max, sqrt } = Math;
const PLACES = ['a', 'b', 'c', 'd'];
/** Three figures, as an exam prints its choices. */
const show = (v) => String(Number(v.toPrecision(3))).replace('-', '−');
const slices = (f, a, b, n = 2000) => { let sum = 0; for (let i = 0; i < n; i++) sum += f(a + ((b - a) * (i + 0.5)) / n); return (sum * (b - a)) / n; };

/**
 * `right` and each `[fn, why]` of `wrong` give a value in the unit shown. There are four slips, and each version
 * leaves one out, so a question met twice does not keep its answer in one place. `check` finds the right one
 * another way. A set of numbers is used only when the four choices differ by 5% or more.
 */
function fe({ vars, right, wrong, why, unit, check, ask, valid = () => true, ...spec }) {
  const list = ($) => [[right($), why, true], ...wrong.filter((_, i) => i !== $.leave).map(([fn, w]) => [fn($), w, false])].sort((a, b) => a[0] - b[0]);
  const place = ($) => PLACES[list($).findIndex((o) => o[2])];
  return problem({
    lab: null, set: 'fe', level: 2, variety: ['numbers'],
    ...spec,
    vars: { ...vars, leave: choice([0, ''], [1, ''], [2, ''], [3, ''], [3, ''], [3, '']) },
    valid: ($) => {
      if (!valid($)) return false;
      const v = list($).map((o) => o[0]);
      return v.every((x, i) => Number.isFinite(x) && (!i || x - v[i - 1] > 0.05 * max(abs(x), abs(v[i - 1]))));
    },
    parts: [mc('ans', PLACES.map((id, i) => [id, (_, $) => `${show(list($)[i][0])} ${unit}`, ($) => list($)[i][1]]), place, { label: ask })],
    second: ($) => { const got = check($); const v = list($).map((o) => abs(o[0] - got)); return { ans: PLACES[v.indexOf(Math.min(...v))] }; },
  });
}

export default [
  // ------------------------------------------------------------------ 1 · Introduction
  fe({
    id: 'fe.1.vacuum', title: 'FE-style: a vacuum gauge', exam: 'intro',
    src: cite('gauges'), topics: ['pressure'],
    vars: { g: range(20, 60, 2, 'kPa', KPA), b: range(620, 740, 10, 'mm') },
    text: (T) => `A vacuum gauge on a condenser reads ${T.g} kPa. The barometer stands at ${T.b} mm of mercury, and mercury has a density of 13 600 kg/m³. The absolute pressure in the condenser is most nearly:`,
    ask: 'absolute pressure', unit: 'kPa',
    derive: ($) => ({ atm: (13600 * G * $.b) / 1000 }),
    right: ($) => ($.atm - $.g) / KPA,
    why: 'A vacuum gauge reads how far the pressure lies below the air outside.',
    wrong: [
      [($) => ($.atm + $.g) / KPA, 'That adds the reading. A vacuum gauge counts downward from the air outside.'],
      [($) => $.g / KPA, 'That is the reading itself. It is measured from the air outside, and not from zero.'],
      [($) => $.atm / KPA, 'That is the pressure of the air outside.'],
      [($) => (101325 - $.g) / KPA, 'That uses the standard atmosphere. The barometer here says something else.'],
    ],
    hints: ['Turn the height of mercury into a pressure first.', String.raw`$p_{atm} = \rho g h$, and $p = p_{atm} - p_{vac}$.`],
    steps: ($, sig) => [String.raw`$p_{atm} = 13\,600 \times 9.81 \times ${sig($.b / 1000)} = ${sig($.atm / KPA)}$ kPa.`, String.raw`$p = ${sig($.atm / KPA)} - ${sig($.g / KPA)} = ${sig(($.atm - $.g) / KPA)}$ kPa.`],
    check: ($) => ($.b - $.g / (13600 * G) * 1000) * 0.133416,
    cases: [kase(cite('gauges'), { g: 40, b: 700, leave: 3 }, { ans: 'b' })],
  }),
  fe({
    id: 'fe.1.weight', title: 'FE-style: pounds of two kinds', exam: 'intro',
    src: cite('dimensions'), topics: ['units', 'english'],
    vars: { m: range(50, 400, 10, 'lbm'), g: choice([5.32, '5.32'], [12.2, '12.2'], [29.1, '29.1'], [36.4, '36.4']) },
    text: (T) => `A probe of ${T.m} lbm stands where the acceleration of gravity is ${T.g} ft/s². The force on its legs is most nearly:`,
    ask: 'its weight', unit: 'lbf',
    right: ($) => ($.m * $.g) / 32.174,
    why: 'One pound-force gives one pound-mass 32.174 ft/s², so divide by 32.174.',
    wrong: [
      [($) => $.m, 'That holds only where g is 32.174 ft/s².'],
      [($) => $.m * $.g, 'That is in lbm·ft/s². Divide by 32.174 to reach pounds of force.'],
      [($) => $.m / 32.174, 'That is the mass in slugs. It still has to be multiplied by g.'],
      [($) => ($.m * $.g) / 9.81, 'The number 9.81 belongs to kilograms and newtons. Here it is 32.174.'],
    ],
    hints: ['A pound-mass and a pound-force are linked by a number that does not depend on the place.', String.raw`$W = mg/g_c$, with $g_c = 32.174$ lbm·ft/(lbf·s²).`],
    steps: ($, sig) => [String.raw`$W = ${$.m} \times ${$.g}/32.174 = ${sig(($.m * $.g) / 32.174)}$ lbf.`],
    check: ($) => ($.m * KG_PER_LBM * $.g * M_PER_FT) / N_PER_LBF,
    cases: [kase(cite('dimensions'), { m: 200, g: 5.32, leave: 3 }, { ans: 'b' })],
  }),

  // ------------------------------------------------------------------ 2 · Energy
  fe({
    id: 'fe.2.pump', title: 'FE-style: power for a pump', exam: 'energy',
    src: cite('mechanical-energy'), topics: ['device-efficiency', 'mechanical-energy'],
    vars: { q: range(5, 60, 5, 'L/s', 1e-3), z: range(10, 50, 5, 'm'), e: range(60, 80, 5, '%', 0.01) },
    text: (T) => `A pump lifts ${T.q} L/s of water through ${T.z} m between two open tanks. The motor and pump together are ${T.e}% efficient. The electric power they take is most nearly:`,
    ask: 'electric power', unit: 'kW',
    derive: ($) => ({ lift: 1000 * G * $.q * $.z }),
    right: ($) => $.lift / $.e / KW,
    why: 'The water gains ρgQz. The motor has to take more than that, so divide by the efficiency.',
    wrong: [
      [($) => $.lift / KW, 'That is what the water gains. The motor takes more.'],
      [($) => ($.lift * $.e) / KW, 'Losses raise the power taken. Divide by the efficiency.'],
      [($) => $.lift / G / $.e / KW, 'That leaves out g. A mass times a height is not yet an energy.'],
      [($) => $.lift / $.e ** 2 / KW, 'The efficiency covers the motor and the pump together. Divide by it once.'],
    ],
    hints: ['Find the power that the water gains, and then ask which way the losses act.', String.raw`$\dot W = \rho gQz/\eta$.`],
    steps: ($, sig) => [String.raw`The water gains $1000 \times 9.81 \times ${sig($.q)} \times ${$.z} = ${sig($.lift)}$ W.`, String.raw`$\dot W = ${sig($.lift / KW)}/${sig($.e)} = ${sig($.lift / $.e / KW)}$ kW.`],
    check: ($) => { const J = $.q * 1000 * G * $.z; let P = J; for (let i = 0; i < 200; i++) P = J + (1 - $.e) * P; return P / KW; },
    cases: [kase(cite('mechanical-energy'), { q: 20, z: 30, e: 70, leave: 3 }, { ans: 'd' })],
  }),
  fe({
    id: 'fe.2.conduction', title: 'FE-style: heat through a brick wall', exam: 'energy',
    src: cite('heat-modes'), topics: ['heat-modes'],
    vars: { k: choice([0.6, '0.6'], [0.7, '0.7'], [0.8, '0.8'], [1, '1.0']), A: range(8, 30, 2, 'm²'), L: range(10, 30, 5, 'cm', 0.01), a: celsius(18, 24, 1), b: celsius(-8, 6, 2) },
    text: (T) => `A brick wall is ${T.L} cm thick and has an area of ${T.A} m². Its conductivity is ${T.k} W/(m·K). One face is at ${T.a} °C and the other at ${String(T.b).replace('-', '−')} °C. The heat that passes is most nearly:`,
    ask: 'heat through the wall', unit: 'W',
    right: ($) => ($.k * $.A * ($.a - $.b)) / $.L,
    why: 'Conduction goes with the area and the difference in temperature, and falls with the thickness.',
    wrong: [
      [($) => $.k * $.A * ($.a - $.b), 'That leaves out the thickness. Divide by it, in metres.'],
      [($) => ($.A * ($.a - $.b)) / $.L / 100, 'That leaves out the conductivity, and keeps the thickness in centimetres.'],
      [($) => ($.k * $.A * fromC($.a)) / $.L, 'That uses one temperature in kelvin. The heat follows the difference between the faces.'],
      [($) => ($.A * ($.a - $.b)) / $.L, 'That leaves out the conductivity.'],
    ],
    hints: ['What drives the heat is the difference between the two faces.', String.raw`$\dot Q = kA\,\Delta T/L$, with $L$ in metres.`],
    steps: ($, sig) => [String.raw`$\dot Q = ${$.k} \times ${$.A} \times ${$.a - $.b}/${sig($.L)} = ${sig(($.k * $.A * ($.a - $.b)) / $.L)}$ W.`],
    check: ($) => ($.a - $.b) / ($.L / ($.k * $.A)),
    cases: [kase(cite('heat-modes'), { k: 0.7, A: 12, L: 20, a: 20, b: 0, leave: 3 }, { ans: 'c' })],
  }),

  // ------------------------------------------------------------------ 3 · Properties
  fe({
    id: 'fe.3.liquid-share', title: 'FE-style: how full is the tank?', exam: 'u1',
    src: cite('quality'), topics: ['quality', 'tables'],
    vars: { V: range(0.3, 1.2, 0.1, 'm³'), m: range(3, 20, 1, 'kg'), t: choice([100, '100'], [120, '120'], [150, '150']) },
    derive: ($) => { const s = satT(fromC($.t)); const x = ($.V / $.m - s.vf) / (s.vg - s.vf); return { vf: s.vf, vg: s.vg, x, share: ((1 - x) * $.m * s.vf) / $.V }; },
    valid: ($) => $.x > 0.02 && $.x < 0.6,
    text: (T, $, sig) => String.raw`A rigid tank of ${T.V} m³ holds ${T.m} kg of water, part liquid and part vapour, at ${T.t} °C. There $v_f = ${$.vf.toPrecision(4)}$ and $v_g = ${$.vg.toPrecision(4)}$ m³/kg. The liquid fills a share of the tank that is most nearly:`,
    ask: 'share of the volume that is liquid', unit: '%',
    right: ($) => 100 * $.share,
    why: 'Find the quality, then the mass of liquid, then the volume that this mass fills.',
    wrong: [
      [($) => 100 * $.x, 'That is the quality: the share of the mass that is vapour.'],
      [($) => 100 * (1 - $.x), 'That is the share of the mass that is liquid. Liquid is dense, so it fills far less of the volume.'],
      [($) => 100 * (1 - $.share), 'That is the share that the vapour fills.'],
      [($) => (100 * $.vf) / $.vg, 'That compares a kilogram of each. The tank does not hold equal masses.'],
    ],
    hints: ['The quality is a share of the mass. The question asks for a share of the volume.', String.raw`$x = (V/m - v_f)/(v_g - v_f)$. The liquid fills $(1-x)\,m\,v_f$.`],
    steps: ($, sig) => [
      String.raw`$v = ${sig($.V)}/${$.m} = ${sig($.V / $.m)}$ m³/kg, so $x = ${sig($.x)}$.`,
      String.raw`The liquid is ${sig((1 - $.x) * $.m)} kg and fills ${sig((1 - $.x) * $.m * $.vf)} m³. That is ${sig(100 * $.share)}% of the tank.`,
    ],
    // Two unknown volumes: they fill the tank, and their masses add up to m.
    check: ($) => (100 * ($.m - $.V / $.vg)) / (1 / $.vf - 1 / $.vg) / $.V,
    cases: [kase(cite('quality'), { V: 0.5, m: 5, t: 120, leave: 3 }, { ans: 'a' })],
  }),
  fe({
    id: 'fe.3.tank-mass', title: 'FE-style: air in a tank', exam: 'u1',
    src: cite('ideal-gas'), topics: ['ideal-gas'],
    vars: { V: range(0.5, 5, 0.5, 'm³'), p: range(200, 900, 50, 'kPa', KPA), t: celsius(15, 40, 5) },
    text: (T) => `A tank of ${T.V} m³ holds air at ${T.t} °C. A pressure gauge on it reads ${T.p} kPa, and the air outside is at 101 kPa. Take R = 0.287 kJ/(kg·K). The mass of air is most nearly:`,
    ask: 'mass of air', unit: 'kg',
    right: ($) => (($.p + 101e3) * $.V) / (R_A * fromC($.t)),
    why: 'The gas law takes absolute pressure and absolute temperature.',
    wrong: [
      [($) => ($.p * $.V) / (R_A * fromC($.t)), 'That uses the gauge’s reading. The gas law needs the absolute pressure.'],
      [($) => (($.p + 101e3) * $.V) / (R_A * $.t), 'The temperature must be in kelvin.'],
      [($) => (($.p - 101e3) * $.V) / (R_A * fromC($.t)), 'The pressure outside adds to the gauge’s reading.'],
      [($) => (($.p + 101e3) * $.V) / (R_A * 273.15), 'That is for air at 0 °C. Add the temperature to 273.'],
    ],
    hints: ['Two of the numbers given are not absolute.', String.raw`$m = pV/(RT)$, with $p = p_{gauge} + 101$ kPa and $T$ in kelvin.`],
    steps: ($, sig) => [String.raw`$p = ${sig($.p / KPA)} + 101 = ${sig($.p / KPA + 101)}$ kPa and $T = ${sig(fromC($.t))}$ K.`, String.raw`$m = ${sig($.p / KPA + 101)} \times ${sig($.V)}/(0.287 \times ${sig(fromC($.t))}) = ${sig((($.p + 101e3) * $.V) / (R_A * fromC($.t)))}$ kg.`],
    check: ($) => (($.p + 101e3) * $.V) / (8.314 * fromC($.t)) * 0.02897,
    cases: [kase(cite('ideal-gas'), { V: 2, p: 400, t: 25, leave: 3 }, { ans: 'c' })],
  }),

  // ------------------------------------------------------------------ 4 · Closed systems
  fe({
    id: 'fe.4.isobaric', title: 'FE-style: heating air under a piston', exam: 'u2',
    src: cite('first-law-closed'), topics: ['first-law', 'specific-heats'],
    vars: { m: range(0.5, 4, 0.5, 'kg'), a: celsius(15, 40, 5), d: range(50, 300, 25, 'K') },
    text: (T, $) => String.raw`A piston under a fixed load holds ${T.m} kg of air. It is heated slowly from ${T.a} °C to ${$.a + $.d} °C. Take $c_v = 0.718$ and $R = 0.287$ kJ/(kg·K). The heat added is most nearly:`,
    ask: 'heat added', unit: 'kJ',
    right: ($) => ($.m * CP * $.d) / KJ,
    why: 'At constant pressure the heat is the rise in enthalpy. It pays for the stored energy and for lifting the load.',
    wrong: [
      [($) => ($.m * CV * $.d) / KJ, 'That is the rise in internal energy. The air also lifts the load.'],
      [($) => ($.m * R_A * $.d) / KJ, 'That is the work alone.'],
      [($) => ($.m * (CV - R_A) * $.d) / KJ, 'The air does work on the load, so the work adds to what the heat must supply.'],
      [($) => ($.m * (CP + R_A) * $.d) / KJ, 'The specific heat at constant pressure counts the work already. Do not add R twice.'],
    ],
    hints: ['The load is fixed, so the pressure is too. Where does the heat go?', String.raw`$Q = \Delta U + W = m(c_v + R)\,\Delta T$.`],
    steps: ($, sig) => [String.raw`$c_p = 0.718 + 0.287 = 1.005$ kJ/(kg·K).`, String.raw`$Q = ${$.m} \times 1.005 \times ${$.d} = ${sig(($.m * CP * $.d) / KJ)}$ kJ.`],
    check: ($) => { const p = 2e5; const V = (T) => ($.m * R_A * T) / p; const T1 = fromC($.a); return ($.m * CV * $.d + p * (V(T1 + $.d) - V(T1))) / KJ; },
    cases: [kase(cite('first-law-closed'), { m: 2, a: 20, d: 100, leave: 3 }, { ans: 'd' })],
  }),
  fe({
    id: 'fe.4.isothermal', title: 'FE-style: a slow expansion', exam: 'u2',
    src: cite('boundary-work'), topics: ['boundary-work'],
    vars: { V: range(0.05, 0.5, 0.05, 'm³'), p: range(400, 1200, 100, 'kPa', KPA), r: range(2, 5, 0.5, '') },
    text: (T, $, sig) => `Air at ${T.p} kPa fills ${T.V} m³ of a cylinder. It expands slowly at constant temperature until the pressure is ${sig($.p / $.r / KPA)} kPa. The work it does is most nearly:`,
    ask: 'work done by the air', unit: 'kJ',
    right: ($) => ($.p * $.V * log($.r)) / KJ,
    why: 'With pV constant, the area under the path is pV times the natural logarithm of the ratio.',
    wrong: [
      [($) => ($.p * $.V * log10($.r)) / KJ, 'The logarithm is the natural one.'],
      [($) => ($.p * $.V * ($.r - 1)) / KJ, 'That keeps the pressure at its first value all the way. It falls.'],
      [($) => ($.p * $.V * (1 - 1 / $.r)) / KJ, 'That uses the last pressure all the way. The pressure starts higher.'],
      [($) => ($.p * $.V * $.r) / KJ, 'That is the first pressure times the last volume. The air was never at both.'],
    ],
    hints: ['The pressure falls as the volume grows. How are the two linked at constant temperature?', String.raw`$W = p_1V_1\ln(p_1/p_2)$.`],
    steps: ($, sig) => [String.raw`$p_1V_1 = ${sig($.p / KPA)} \times ${sig($.V)} = ${sig(($.p * $.V) / KJ)}$ kJ.`, String.raw`$W = ${sig(($.p * $.V) / KJ)}\ln ${sig($.r)} = ${sig(($.p * $.V * log($.r)) / KJ)}$ kJ.`],
    check: ($) => slices((v) => ($.p * $.V) / v, $.V, $.r * $.V) / KJ,
    cases: [kase(cite('boundary-work'), { V: 0.2, p: 600, r: 3, leave: 3 }, { ans: 'c' })],
  }),

  // ------------------------------------------------------------------ 5 · Control volumes
  fe({
    id: 'fe.5.nozzle', title: 'FE-style: speed from a nozzle', exam: 'u3',
    src: cite('nozzle'), topics: ['nozzle'],
    vars: { v: range(20, 80, 10, 'm/s'), a: celsius(80, 250, 10), d: range(20, 70, 5, 'K') },
    text: (T, $) => String.raw`Air enters an insulated nozzle at ${T.v} m/s and ${T.a} °C, and leaves at ${$.a - $.d} °C. Take $c_p = 1.005$ kJ/(kg·K). It leaves at a speed that is most nearly:`,
    ask: 'exit speed', unit: 'm/s',
    right: ($) => sqrt($.v ** 2 + 2 * CP * $.d),
    why: 'The drop in enthalpy, in J/kg, becomes kinetic energy on top of what the air had.',
    wrong: [
      [($) => sqrt($.v ** 2 + CP * $.d), 'Kinetic energy is half of the speed squared, so the drop in enthalpy counts twice under the root.'],
      [($) => $.v + sqrt(2 * CP * $.d), 'Speeds do not add here. Kinetic energies do.'],
      [($) => sqrt($.v ** 2 + 2 * 1.005 * $.d), 'The enthalpy must be in J/kg before it goes under the root with a speed squared.'],
      [($) => sqrt($.v ** 2 + 2 * CP * ($.d + 273.15)), 'A difference in temperature is the same in °C and in kelvin. Do not add 273 to it.'],
    ],
    hints: ['No heat and no shaft. What pays for the speed?', String.raw`$V_2 = \sqrt{V_1^2 + 2c_p(T_1 - T_2)}$, with $c_p$ in J/(kg·K).`],
    steps: ($, sig) => [String.raw`$V_2 = \sqrt{${$.v}^2 + 2 \times 1005 \times ${$.d}} = ${sig(sqrt($.v ** 2 + 2 * CP * $.d))}$ m/s.`],
    check: ($) => { let V = $.v; const n = 40000; for (let i = 0; i < n; i++) { const step = (CP * $.d) / n; V += step / (V + step / (2 * V)); } return V; },
    cases: [kase(cite('nozzle'), { v: 50, a: 150, d: 40, leave: 3 }, { ans: 'c' })],
  }),
  fe({
    id: 'fe.5.mixing', title: 'FE-style: two streams meet', exam: 'u3',
    src: cite('mixing'), topics: ['mixing', 'control-volume'],
    vars: { a: range(1, 6, 0.5, 'kg/s'), b: range(1, 6, 0.5, 'kg/s'), h: celsius(60, 95, 5), c: celsius(10, 25, 5) },
    text: (T) => `In an insulated mixing chamber, ${T.a} kg/s of water at ${T.h} °C meets ${T.b} kg/s at ${T.c} °C. The mixture leaves at a temperature that is most nearly:`,
    ask: 'temperature of the mixture', unit: '°C',
    right: ($) => ($.a * $.h + $.b * $.c) / ($.a + $.b),
    why: 'What the hot stream gives, the cold one takes. So each temperature counts by its own flow.',
    wrong: [
      [($) => ($.h + $.c) / 2, 'That is the middle. The two flows are not equal.'],
      [($) => ($.b * $.h + $.a * $.c) / ($.a + $.b), 'The flows are swapped.'],
      [($) => ($.a * $.h) / ($.a + $.b), 'That leaves out what the cold stream brings in.'],
      [($) => ($.b * $.c) / ($.a + $.b), 'That leaves out what the hot stream brings in.'],
    ],
    hints: ['Which stream pulls the mixture towards itself?', String.raw`$T = (\dot m_hT_h + \dot m_cT_c)/(\dot m_h + \dot m_c)$.`],
    steps: ($, sig) => [String.raw`$T = (${$.a} \times ${$.h} + ${$.b} \times ${$.c})/${$.a + $.b} = ${sig(($.a * $.h + $.b * $.c) / ($.a + $.b))}$ °C.`],
    check: ($) => { let [lo, hi] = [$.c, $.h]; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if ($.a * ($.h - m) > $.b * (m - $.c)) lo = m; else hi = m; } return lo; },
    cases: [kase(cite('mixing'), { a: 2, b: 4, h: 80, c: 20, leave: 3 }, { ans: 'b' })],
  }),

  // ------------------------------------------------------------------ 6 · Second law
  fe({
    id: 'fe.6.carnot', title: 'FE-style: the most work from a source', exam: 'u4',
    src: cite('carnot'), topics: ['carnot'],
    vars: { Q: range(200, 1200, 100, 'kJ', KJ), h: celsius(200, 700, 50), c: celsius(15, 40, 5) },
    text: (T) => `An engine takes ${T.Q} kJ from a source at ${T.h} °C and gives heat to a lake at ${T.c} °C. The most work it could do is most nearly:`,
    ask: 'most work', unit: 'kJ',
    derive: ($) => ({ eta: 1 - fromC($.c) / fromC($.h) }),
    right: ($) => ($.Q * $.eta) / KJ,
    why: 'No engine beats 1 − T_L/T_H, with both temperatures in kelvin.',
    wrong: [
      [($) => ($.Q * (1 - $.c / $.h)) / KJ, 'The ratio needs kelvin.'],
      [($) => ($.Q * (1 - $.eta)) / KJ, 'That is the least heat it must give to the lake.'],
      [($) => ($.Q * (fromC($.h) / fromC($.c) - 1)) / KJ, 'The difference must be divided by the higher temperature.'],
      [($) => $.Q / KJ, 'That turns all of the heat into work. Some of it has to go to the lake.'],
    ],
    hints: ['The limit depends on two temperatures and on nothing else.', String.raw`$W_{max} = Q_H(1 - T_L/T_H)$, in kelvin.`],
    steps: ($, sig) => [String.raw`$\eta = 1 - ${sig(fromC($.c))}/${sig(fromC($.h))} = ${sig($.eta)}$.`, String.raw`$W = ${sig($.Q / KJ)} \times ${sig($.eta)} = ${sig(($.Q * $.eta) / KJ)}$ kJ.`],
    // The entropy that enters has to leave with the heat to the lake.
    check: ($) => ($.Q - fromC($.c) * ($.Q / fromC($.h))) / KJ,
    cases: [kase(cite('carnot'), { Q: 500, h: 400, c: 25, leave: 3 }, { ans: 'b' })],
  }),
  fe({
    id: 'fe.6.heat-pump', title: 'FE-style: the least power to heat a house', exam: 'u4',
    src: cite('refrigerators'), topics: ['refrigerator', 'carnot', 'english'],
    vars: { Q: range(20, 80, 5, '', 1000), a: fahrenheit(66, 74, 2), b: fahrenheit(5, 40, 5) },
    text: (T, $) => `A house at ${T.a} °F loses ${T.Q} 000 Btu/h when it is ${T.b} °F outside. A heat pump makes up the loss. The least power it could need is most nearly:`,
    ask: 'least power', unit: 'kW',
    derive: ($) => ({ q: ($.Q * J_PER_BTU) / 3600, H: fromF($.a), C: fromF($.b) }),
    right: ($) => ($.q * (1 - $.C / $.H)) / KW,
    why: 'The best heat pump has a COP of T_H/(T_H − T_L), in absolute temperatures.',
    wrong: [
      [($) => $.q / KW, 'That is the power of an electric heater. A heat pump brings most of the heat from outside.'],
      [($) => ($.q * (1 - $.b / $.a)) / KW, 'The ratio needs an absolute scale. Add 460 to turn °F into °R.'],
      [($) => ($.Q * (1 - $.C / $.H)) / KW, 'That is in thousands of Btu/h. One kilowatt is 3412 Btu/h.'],
      [($) => $.q / ($.H / ($.H - $.C) + 1) / KW, 'That COP is the heat pump’s already. One is added only to a refrigerator’s.'],
    ],
    hints: ['Find the best COP first. Then change the units.', String.raw`$\dot W = \dot Q_H(T_H - T_L)/T_H$ in °R, and 1 kW is 3412 Btu/h.`],
    steps: ($, sig) => [String.raw`$T_H = ${sig($.a + 459.67)}$ °R and $T_L = ${sig($.b + 459.67)}$ °R, so the best COP is $${sig($.H / ($.H - $.C))}$.`, String.raw`$\dot W = ${sig($.Q)}/${sig($.H / ($.H - $.C))} = ${sig($.Q * (1 - $.C / $.H))}$ Btu/h, or ${sig(($.q * (1 - $.C / $.H)) / KW)} kW.`],
    check: ($) => { const S = $.q / $.H; return ($.q - S * $.C) / KW; },
    cases: [kase(cite('refrigerators'), { Q: 40, a: 70, b: 20, leave: 3 }, { ans: 'a' })],
  }),

  // ------------------------------------------------------------------ 7 · Entropy
  fe({
    id: 'fe.7.casting', title: 'FE-style: a casting cools in a lake', exam: 'u5',
    src: cite('entropy'), topics: ['entropy-rest'],
    vars: { m: range(10, 80, 5, 'kg'), h: celsius(200, 600, 50), c: celsius(10, 25, 5) },
    text: (T) => `An iron casting of ${T.m} kg at ${T.h} °C is dropped into a lake at ${T.c} °C. Iron has 0.45 kJ/(kg·K). The entropy made in all is most nearly:`,
    ask: 'entropy made', unit: 'kJ/K',
    derive: ($) => { const [H, C, k] = [fromC($.h), fromC($.c), $.m * 0.45]; return { k, H, C, iron: k * log(C / H), lake: (k * (H - C)) / C }; },
    right: ($) => $.iron + $.lake,
    why: 'The iron loses some, the lake gains more, and the sum was made.',
    wrong: [
      [($) => $.lake, 'That is what the lake gains. The iron loses some.'],
      [($) => $.lake - $.iron, 'The iron’s change is negative. Add the two with their signs.'],
      [($) => -$.iron, 'That is the size of the iron’s loss. The lake’s gain is missing.'],
      [($) => $.lake + $.k * log($.c / $.h), 'The ratio needs kelvin. A negative total should give it away, because no entropy can be destroyed.'],
    ],
    hints: ['Two things change. The lake stays at one temperature, and the iron does not.', String.raw`$S_{gen} = mc\ln(T_L/T_H) + mc(T_H - T_L)/T_L$, in kelvin.`],
    steps: ($, sig) => [String.raw`Iron: $${sig($.k)}\ln(${sig($.C)}/${sig($.H)}) = ${sig($.iron)}$ kJ/K.`, String.raw`Lake: $${sig($.k)} \times ${sig($.H - $.C)}/${sig($.C)} = ${sig($.lake)}$ kJ/K.`, String.raw`Made: $${sig($.iron + $.lake)}$ kJ/K.`],
    check: ($) => slices((T) => $.k * (1 / $.C - 1 / T), $.C, $.H),
    cases: [kase(cite('entropy'), { m: 40, h: 400, c: 15, leave: 3 }, { ans: 'a' })],
  }),
  fe({
    id: 'fe.7.compressor', title: 'FE-style: how hot is the air?', exam: 'u5',
    src: cite('entropy'), topics: ['compressor-efficiency', 'isentropic'],
    vars: { t: celsius(10, 35, 5), r: range(4, 10, 1, ''), e: range(70, 88, 2, '%', 0.01) },
    text: (T) => `Air enters an insulated compressor at ${T.t} °C and leaves at ${T.r} times the pressure. The isentropic efficiency is ${T.e}%, and k = 1.4. The air leaves at a temperature that is most nearly:`,
    ask: 'exit temperature', unit: '°C',
    derive: ($) => { const T1 = fromC($.t); const s = T1 * $.r ** ((K - 1) / K); return { T1, s }; },
    right: ($) => $.t + ($.s - $.T1) / $.e,
    why: 'The real compressor takes more work than the ideal one, and all of it goes into the air.',
    wrong: [
      [($) => $.s - 273.15, 'That is the ideal exit. A real compressor leaves the air hotter.'],
      [($) => $.t + ($.s - $.T1) * $.e, 'A compressor needs more than the ideal work, so divide the rise by the efficiency.'],
      [($) => $.t * $.r ** ((K - 1) / K), 'The ratio belongs to temperatures in kelvin.'],
      [($) => $.s / $.e - 273.15, 'The efficiency divides the rise in temperature, and not the temperature.'],
    ],
    hints: ['Find the ideal exit first, in kelvin. Is the real one hotter or colder?', String.raw`$T_{2s} = T_1r^{0.286}$, and $T_2 = T_1 + (T_{2s} - T_1)/\eta$.`],
    steps: ($, sig) => [String.raw`$T_{2s} = ${sig($.T1)} \times ${$.r}^{0.286} = ${sig($.s)}$ K.`, String.raw`The rise is $${sig($.s - $.T1)}/${sig($.e)} = ${sig(($.s - $.T1) / $.e)}$ degrees, so the air leaves at ${sig($.t + ($.s - $.T1) / $.e)} °C.`],
    // Climb the ideal path in small steps of pressure: dT/T = (R/c_p) dp/p.
    check: ($) => { let T = $.T1; const n = 4000; for (let i = 0; i < n; i++) { const u = log($.r) / n; T *= 1 + (2 / 7) * u + ((2 / 7) * u) ** 2 / 2; } return $.t + (T - $.T1) / $.e; },
    cases: [kase(cite('entropy'), { t: 20, r: 8, e: 80, leave: 3 }, { ans: 'd' })],
  }),
  fe({
    id: 'fe.7.turbine', title: 'FE-style: power from a real turbine', exam: 'u5',
    src: cite('entropy'), topics: ['turbine-efficiency'],
    vars: { m: range(2, 30, 2, 'kg/s'), a: range(3100, 3500, 50, 'kJ/kg', KJ), d: range(500, 1100, 50, 'kJ/kg', KJ), e: range(70, 88, 2, '%', 0.01) },
    text: (T, $) => `A turbine passes ${T.m} kg/s of steam. It enters at ${T.a} kJ/kg. An isentropic turbine would let it out at ${($.a - $.d) / KJ} kJ/kg. The isentropic efficiency is ${T.e}%. The power is most nearly:`,
    ask: 'power', unit: 'MW',
    right: ($) => ($.m * $.e * $.d) / 1e6,
    why: 'The real drop in enthalpy is the efficiency times the ideal drop.',
    wrong: [
      [($) => ($.m * $.d) / 1e6, 'That is the ideal power.'],
      [($) => ($.m * $.d) / $.e / 1e6, 'No real turbine gives more than the ideal one. Multiply by the efficiency.'],
      [($) => ($.m * $.a * $.e) / 1e6, 'The steam keeps most of its enthalpy. Only the drop becomes work.'],
      [($) => ($.m * $.d * (1 - $.e)) / 1e6, 'That is the part that the real turbine misses.'],
    ],
    hints: ['Which drop in enthalpy does the efficiency multiply?', String.raw`$\dot W = \dot m\,\eta\,(h_1 - h_{2s})$.`],
    steps: ($, sig) => [String.raw`The real drop is $${sig($.e)} \times ${sig($.d / KJ)} = ${sig(($.e * $.d) / KJ)}$ kJ/kg.`, String.raw`$\dot W = ${$.m} \times ${sig(($.e * $.d) / KJ)} = ${sig(($.m * $.e * $.d) / KW)}$ kW.`],
    check: ($) => { const h2 = $.a - $.d + (1 - $.e) * $.d; return ($.m * ($.a - h2)) / 1e6; },
    cases: [kase(cite('entropy'), { m: 10, a: 3300, d: 800, e: 80, leave: 3 }, { ans: 'a' })],
  }),
  fe({
    id: 'fe.7.air', title: 'FE-style: entropy of air between two states', exam: 'u5',
    src: cite('entropy'), topics: ['entropy-gas'],
    vars: { a: range(280, 340, 10, 'K'), b: range(440, 700, 20, 'K'), p: range(100, 200, 50, 'kPa', KPA), r: range(2, 4, 0.5, '') },
    text: (T, $) => String.raw`Air goes from ${T.a} K and ${T.p} kPa to ${T.b} K and ${($.p * $.r) / KPA} kPa. Take $c_p = 1.005$ and $R = 0.287$ kJ/(kg·K). Its entropy rises by an amount that is most nearly:`,
    ask: 'entropy change', unit: 'kJ/(kg·K)',
    right: ($) => (CP * log($.b / $.a) - R_A * log($.r)) / KJ,
    why: 'Heating raises the entropy, and the higher pressure takes some of that back.',
    valid: ($) => CP * log($.b / $.a) - R_A * log($.r) > 40,
    wrong: [
      [($) => (CP * log($.b / $.a)) / KJ, 'That leaves out the pressure.'],
      [($) => (CP * log($.b / $.a) + R_A * log($.r)) / KJ, 'A higher pressure lowers the entropy, so its term is subtracted.'],
      [($) => (CV * log($.b / $.a) - R_A * log($.r)) / KJ, 'With the ratio of pressures goes the specific heat at constant pressure.'],
      [($) => (CP * log10($.b / $.a) - R_A * log10($.r)) / KJ, 'The logarithms are natural ones.'],
    ],
    hints: ['Two things changed. Which way does each one push the entropy?', String.raw`$\Delta s = c_p\ln(T_2/T_1) - R\ln(p_2/p_1)$.`],
    steps: ($, sig) => [String.raw`$1.005\ln(${$.b}/${$.a}) = ${sig((CP * log($.b / $.a)) / KJ)}$ and $0.287\ln ${sig($.r)} = ${sig((R_A * log($.r)) / KJ)}$.`, String.raw`$\Delta s = ${sig((CP * log($.b / $.a) - R_A * log($.r)) / KJ)}$ kJ/(kg·K).`],
    check: ($) => (slices((T) => CV / T, $.a, $.b) + R_A * log($.b / $.a / $.r)) / KJ,
    cases: [kase(cite('entropy'), { a: 300, b: 500, p: 100, r: 3, leave: 3 }, { ans: 'b' })],
  }),
];

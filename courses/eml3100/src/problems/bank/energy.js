/**
 * Unit 2: where energy is stored, how it crosses, and what a device does with it. Water is IAPWS-IF97
 * at 20 °C. The Stefan–Boltzmann constant is the exact SI value. English problems use the exact foot,
 * pound and Btu. Conductivities, coefficients, prices and sizes are chosen for the practice.
 */
import { G_STANDARD, J_PER_BTU, J_PER_FT_LBF, K_PER_R, KG_PER_LBM, M3_PER_GAL_US, M_PER_FT, PA_PER_PSI, S_PER_H, W_PER_HP } from '@flux/subjects/convert.js';
import { fromC, seriesEfficiency, waterTP } from '@flux/subjects/thermo';
import { integrate } from '@flux/subjects/math/ode.js';
import { celsius, choice, cite, kase, mc, num, problem, range } from '../kit.js';

const G = G_STANDARD;
const KJ = 1e3;
const KW = 1e3;
const KPA = 1e3;
const SIGMA = 5.670374419e-8;
const RHO_W = 1 / waterTP(fromC(20), 101325).v;
const FT2 = M_PER_FT ** 2;
const BTU_H = J_PER_BTU / S_PER_H;
/** One ft²·°F·h/Btu of thermal resistance, in m²·K/W. */
const R_VALUE = (FT2 * K_PER_R) / BTU_H;
const KWH = 3.6e6;

/** Adds f over [a, b] in thin steps, at the middle of each. */
const sum = (f, a, b, n = 400) => { let s = 0; const d = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * d) * d; return s; };

export default [
  problem({
    id: 'energy.brakes',
    title: 'A truck stops at the bottom of a hill',
    exam: 'energy',
    src: cite('internal-energy'),
    topics: ['energy-forms'],
    variety: ['unknown'],
    vars: { m: range(1200, 9000, 200, 'kg'), z: range(10, 80, 5, 'm'), V: range(12, 32, 1, 'm/s'), mb: range(20, 90, 5, 'kg') },
    derive: ($) => ({ E: $.m * (G * $.z + $.V ** 2 / 2) }),
    valid: ($) => $.E / ($.mb * 450) < 280 && $.E / ($.mb * 450) > 15,
    text: (T) => String.raw`A truck of ${T.m} kg rolls down a hill ${T.z} m high at a steady ${T.V} m/s and then brakes to a stop at the bottom. The brakes take in all of the energy. Find that energy, and how much hotter ${T.mb} kg of iron brakes get. Take $c = 0.45$ kJ/(kg·K) and no loss to the air.`,
    parts: [
      num('E', ($) => $.E, 'kJ', { scale: KJ, label: 'energy into the brakes', traps: [[($) => ($.m * $.V ** 2) / 2, 'That is only the kinetic energy. The height went into the brakes as well.'], [($) => $.m * G * $.z, 'That is only the potential energy. The truck was also moving.']] }),
      num('dT', ($) => $.E / ($.mb * 450), '°C', { label: 'rise in temperature', traps: [[($) => $.E / ($.m * 450), 'Only the brakes warm up, not the whole truck.']] }),
    ],
    level: 2,
    hints: ['List what the truck has at the top that it does not have at the end.', String.raw`$\Delta U = mgz + \tfrac12 mV^2$, and $\Delta U = m_b c\,\Delta T$ for the brakes.`],
    steps: ($, sig) => [String.raw`$mgz = ${sig(($.m * G * $.z) / KJ)}$ kJ and $\tfrac12 mV^2 = ${sig(($.m * $.V ** 2) / 2 / KJ)}$ kJ.`, String.raw`Together: $${sig($.E / KJ)}$ kJ.`, String.raw`$\Delta T = ${sig($.E / KJ)}/(${sig($.mb)} \times 0.45) = ${sig($.E / ($.mb * 450))}$ °C.`],
    // The braking force times the distance: on the hill it matches the slope, then it stops the truck.
    second: ($) => { const s = 10 * $.z; const hill = sum(() => ($.m * G * $.z) / s, 0, s); const stop = sum((v) => $.m * v, 0, $.V); return { E: (hill + stop) / KJ, dT: (hill + stop) / ($.mb * 450) }; },
    cases: [kase(cite('internal-energy'), { m: 2000, z: 40, V: 25, mb: 40 }, { E: 1409.5, dT: 78.31 })],
  }),

  problem({
    id: 'energy.which-store',
    title: 'Where does the energy go?',
    kind: 'conceptual',
    exam: 'energy',
    src: cite('internal-energy'),
    topics: ['energy-forms'],
    variety: ['configuration'],
    vars: {
      kJ: range(5, 95, 1, 'kJ'),
      what: choice(
        ['crane', 'A crane lifts a steel beam slowly to a higher floor. The beam gains'],
        ['cart', 'A motor speeds up a cart on a level track. The cart gains'],
        ['kettle', 'A coil warms water in a kettle that stands still. The water gains'],
        ['brake', 'A sliding crate is stopped by friction with the floor. The crate and the floor together gain, in place of its motion,'],
        ['boil', 'Water at 100 °C boils in an open pot. As it turns to steam at 100 °C, its molecules gain'],
        ['pool', 'A pump fills a pool on a roof, slowly and with no change in temperature. The water gains'],
      ),
    },
    text: (T) => `${T.what} ${T.kJ} kJ. That energy is stored as`,
    parts: [mc('as', [
      ['u', 'internal energy', 'It is in the molecules: their motion, or how far apart they are.'],
      ['ke', 'kinetic energy', 'The body moves faster as a whole.'],
      ['pe', 'potential energy', 'The body ends higher up.'],
    ], ($) => ({ crane: 'pe', pool: 'pe', cart: 'ke', kettle: 'u', brake: 'u', boil: 'u' })[$.what], { label: 'stored as' })],
    hints: ['Compare the end with the start. Is the body higher, faster, or neither?', 'What is left over is in the molecules. It can show as temperature or as a change of phase.'],
    steps: ($) => [{ crane: 'The beam ends higher and at rest. That is mgz.', pool: 'The water ends higher and at rest. That is mgz.', cart: 'The cart ends faster at the same height. That is ½mV².', kettle: 'It stays where it is and gets hotter. That is internal energy.', brake: 'The motion is gone, and the surfaces are warmer. That is internal energy.', boil: 'The temperature does not change, but the molecules are pulled apart. That is latent energy, which is part of U.' }[$.what]],
    second: ($) => { const [dz, dV] = { crane: [1, 0], pool: [1, 0], cart: [0, 1], kettle: [0, 0], brake: [0, -1], boil: [0, 0] }[$.what]; return { as: dz > 0 ? 'pe' : dV > 0 ? 'ke' : 'u' }; },
    cases: [kase(cite('internal-energy'), { kJ: 20, what: 'brake' }, { as: 'u' }), kase(cite('internal-energy'), { kJ: 20, what: 'crane' }, { as: 'pe' })],
  }),

  problem({
    id: 'energy.wind',
    title: 'The power in the wind',
    exam: 'energy',
    src: cite('mechanical-energy'),
    topics: ['mechanical-energy', 'device-efficiency'],
    variety: ['unknown'],
    vars: { V: range(5, 14, 0.5, 'm/s'), d: range(20, 120, 5, 'm'), eta: range(0.28, 0.46, 0.02) },
    derive: ($) => { const A = (Math.PI * $.d ** 2) / 4; const mdot = 1.2 * A * $.V; return { A, mdot, P: (mdot * $.V ** 2) / 2 }; },
    text: (T) => String.raw`Wind blows at ${T.V} m/s through a rotor ${T.d} m across. The air's density is 1.2 kg/m³. The machine turns a fraction ${T.eta} of the wind's kinetic energy into electricity. Find the power that arrives in the wind and the power the machine delivers.`,
    parts: [
      num('P', ($) => $.P, 'kW', { scale: KW, label: 'power in the wind', traps: [[($) => 1.2 * $.A * $.V, 'That is the mass flow. Multiply it by V²/2.'], [($) => $.mdot * $.V ** 2, 'The kinetic energy of each kilogram is half of V².'], [($) => 4 * $.P, 'The area is πd²/4. That used the diameter as a radius.']] }),
      num('W', ($) => $.P * $.eta, 'kW', { scale: KW, label: 'electric power', traps: [[($) => $.P / $.eta, 'The machine delivers less than it receives. Multiply by the fraction.']] }),
    ],
    level: 2,
    hints: ['Find how many kilograms pass through the circle each second. Then find what each one carries.', String.raw`$\dot m = \rho A V$, and each kilogram has $V^2/2$ joules.`],
    steps: ($, sig) => [String.raw`$A = ${sig($.A)}$ m² and $\dot m = 1.2 \times ${sig($.A)} \times ${sig($.V)} = ${sig($.mdot)}$ kg/s.`, String.raw`$\dot m V^2/2 = ${sig($.mdot)} \times ${sig($.V ** 2 / 2)} = ${sig($.P / KW)}$ kW.`, String.raw`$${sig($.eta)} \times ${sig($.P / KW)} = ${sig(($.P * $.eta) / KW)}$ kW.`],
    // Ring by ring over the rotor.
    second: ($) => { const P = sum((r) => 0.6 * $.V ** 3 * 2 * Math.PI * r, 0, $.d / 2); return { P: P / KW, W: (P * $.eta) / KW }; },
    cases: [kase(cite('mechanical-energy'), { V: 10, d: 60, eta: 0.4 }, { P: 1696, W: 678.6 })],
  }),

  problem({
    id: 'energy.wind-cube',
    title: 'What a stronger wind is worth',
    kind: 'conceptual',
    exam: 'energy',
    src: cite('mechanical-energy'),
    topics: ['mechanical-energy'],
    variety: ['configuration'],
    vars: { V: range(4, 9, 0.5, 'm/s'), d: range(20, 90, 10, 'm'), what: choice(['V', 'the wind doubles its speed'], ['d', 'the rotor is made twice as wide'], ['rho', 'the air is twice as dense']) },
    text: (T) => `Wind at ${T.V} m/s passes through a rotor ${T.d} m across. If ${T.what} and nothing else changes, the power in the wind becomes`,
    parts: [mc('f', [
      ['2', '2 times as large', 'Density enters once, through the mass flow.'],
      ['4', '4 times as large', 'The area goes as the square of the diameter.'],
      ['8', '8 times as large', 'Speed enters three times: twice in V²/2 and once in the mass flow.'],
    ], ($) => ({ V: '8', d: '4', rho: '2' })[$.what], { label: 'the power becomes' })],
    level: 2,
    hints: ['Write the power as a product, with every factor in it.', String.raw`$\dot W = \rho \cdot \tfrac{\pi d^2}{4} \cdot V \cdot \tfrac{V^2}{2}$.`],
    steps: ($) => [{ V: 'Twice the air arrives, and each kilogram has four times the energy: 2 × 4 = 8.', d: 'The circle has 2² = 4 times the area, so four times the air arrives.', rho: 'Twice the mass arrives at the same speed.' }[$.what]],
    second: ($) => { const P = (r, d, V) => (r * Math.PI * d * d * V ** 3) / 8; const k = $.what; return { f: String(Math.round(P(k === 'rho' ? 2 : 1, k === 'd' ? 2 * $.d : $.d, k === 'V' ? 2 * $.V : $.V) / P(1, $.d, $.V))) }; },
    cases: [kase(cite('mechanical-energy'), { V: 6, d: 40, what: 'V' }, { f: '8' })],
  }),

  problem({
    id: 'energy.pump-check',
    title: 'Is the pump worn out?',
    exam: 'energy',
    src: cite('mechanical-energy'),
    topics: ['mechanical-energy', 'device-efficiency'],
    variety: ['unknown'],
    vars: { Q: range(10, 80, 2, 'L/s', 1e-3), p1: range(90, 160, 10, 'kPa', KPA), p2: range(300, 800, 20, 'kPa', KPA), eta: range(0.52, 0.86, 0.01) },
    // The power meter reads to 0.1 kW.
    derive: ($) => { const W = $.Q * ($.p2 - $.p1); const E = Math.round(W / $.eta / 100) * 100; return { W, E }; },
    text: (T, $, sig) => String.raw`A pump moves ${T.Q} L/s of water at 20 °C and raises its pressure from ${T.p1} kPa to ${T.p2} kPa. The inlet and outlet pipes are the same size and at the same level. The motor draws $${sig($.E / KW)}$ kW. Find the mechanical power the water gains, the efficiency of the motor and pump together, and how much the lost power warms the water. Take $c = 4.18$ kJ/(kg·K) and 998 kg/m³.`,
    parts: [
      num('W', ($) => $.W, 'kW', { scale: KW, label: 'power gained by the water', traps: [[($) => $.Q * $.p2, 'The water arrived with some pressure. Use the rise.'], [($) => $.W * 1e3, 'Turn the litres into cubic metres. Then m³/s times kPa is kW.']] }),
      num('eta', ($) => (100 * $.W) / $.E, '%', { label: 'overall efficiency', traps: [[($) => (100 * $.E) / $.W, 'What you wanted goes on top: the power the water gains.']] }),
      num('dT', ($) => ($.E - $.W) / (998 * $.Q * 4180), '°C', { tol: 0.03, label: 'rise in temperature', traps: [[($) => $.E / (998 * $.Q * 4180), 'Only the lost part warms the water.']] }),
    ],
    level: 2,
    hints: ['Same pipe, same level. Ask which parts of the water’s mechanical energy have changed.', String.raw`$\Delta\dot E_\text{mech} = \dot V\,\Delta P$. The rest of what the motor draws ends up as internal energy.`],
    steps: ($, sig) => [String.raw`$\dot V\,\Delta P = ${sig($.Q)} \times ${sig(($.p2 - $.p1) / KPA)} = ${sig($.W / KW)}$ kW.`, String.raw`$\eta = ${sig($.W / KW)}/${sig($.E / KW)} = ${sig((100 * $.W) / $.E)}\%$.`, String.raw`$\Delta T = ${sig(($.E - $.W) / KW)}/(${sig(998 * $.Q)} \times 4.18) = ${sig(($.E - $.W) / (998 * $.Q * 4180))}$ °C. A thermometer would never show it.`],
    second: ($) => { const mdot = 998 * $.Q; const W = mdot * ($.p2 / 998 - $.p1 / 998); return { W: W / KW, eta: 100 * (1 - ($.E - W) / $.E), dT: ($.E / mdot - W / mdot) / 4180 }; },
    cases: [kase(cite('mechanical-energy'), { Q: 30, p1: 100, p2: 400, eta: 0.72 }, { W: 9, eta: 72, dT: 0.02797 })],
  }),

  problem({
    id: 'energy.pump-english',
    title: 'Gallons, psi and horsepower',
    exam: 'energy',
    src: cite('mechanical-energy'),
    topics: ['mechanical-energy', 'device-efficiency', 'english'],
    variety: ['unknown'],
    vars: { gpm: range(50, 900, 10, 'gal/min', M3_PER_GAL_US / 60), dp: range(20, 120, 5, 'psi', PA_PER_PSI), eta: range(0.55, 0.85, 0.01) },
    derive: ($) => ({ W: $.gpm * $.dp }),
    text: (T) => String.raw`A pump delivers ${T.gpm} gal/min and raises the pressure by ${T.dp} psi, with no change in speed or height. Its efficiency is ${T.eta}. One cubic foot is 7.4805 gal. Find the power the water gains and the shaft power the pump needs.`,
    parts: [
      num('W', ($) => $.W, 'hp', { scale: W_PER_HP, label: 'power gained by the water', traps: [[($) => $.W * 60, 'Turn minutes into seconds before dividing by 550.'], [($) => $.W / 144, 'psi is lbf/in². Multiply by 144 for lbf/ft².']] }),
      num('S', ($) => $.W / $.eta, 'hp', { scale: W_PER_HP, label: 'shaft power', traps: [[($) => $.W * $.eta, 'The pump needs more than it delivers. Divide by the efficiency.']] }),
    ],
    level: 2,
    hints: ['Flow times rise in pressure is power. Get it into ft·lbf/s first.', String.raw`Use ft³/s and lbf/ft². Then divide by 550 for horsepower.`],
    steps: ($, sig) => [String.raw`$${sig(($.gpm * 60) / M3_PER_GAL_US)}/(7.4805 \times 60) = ${sig($.gpm / M_PER_FT ** 3)}$ ft³/s, and $${sig($.dp / PA_PER_PSI)} \times 144 = ${sig(($.dp / PA_PER_PSI) * 144)}$ lbf/ft².`, String.raw`Multiply and divide by 550: $${sig($.W / W_PER_HP)}$ hp.`, String.raw`Shaft: $${sig($.W / W_PER_HP)}/${sig($.eta)} = ${sig($.W / $.eta / W_PER_HP)}$ hp.`],
    second: ($) => { const W = (($.gpm * 60) / M3_PER_GAL_US) * ($.dp / PA_PER_PSI) / ((1728 / 231) * 60 * 550 / 144); return { W, S: W / $.eta }; },
    cases: [kase(cite('mechanical-energy'), { gpm: 300, dp: 50, eta: 0.75 }, { W: 8.752, S: 11.67 })],
  }),

  problem({
    id: 'energy.wall',
    title: 'What insulation is worth',
    exam: 'energy',
    src: cite('heat-modes'),
    topics: ['heat-modes'],
    variety: ['configuration'],
    vars: { A: range(8, 40, 2, 'm²'), Lb: range(10, 30, 5, 'cm', 0.01), Lf: range(4, 15, 1, 'cm', 0.01), t1: celsius(16, 24, 1), t2: celsius(-12, 8, 2) },
    derive: ($) => { const dT = $.t1 - $.t2; return { dT, bare: (0.7 * $.A * dT) / $.Lb, both: ($.A * dT) / ($.Lb / 0.7 + $.Lf / 0.04) }; },
    text: (T) => String.raw`A brick wall has an area of ${T.A} m² and is ${T.Lb} cm thick, with $k = 0.70$ W/(m·K). Its faces are at ${T.t1} °C and ${T.t2} °C. Find the heat that passes through it. Then ${T.Lf} cm of foam with $k = 0.040$ W/(m·K) is added, and the outer faces stay at the same two temperatures. Find the new rate.`,
    parts: [
      num('bare', ($) => $.bare, 'W', { label: 'brick alone', traps: [[($) => 0.7 * $.A * $.dT, 'Divide by the thickness, in metres.'], [($) => $.bare / 100, 'The thickness is in centimetres. Turn it into metres.']] }),
      num('both', ($) => $.both, 'W', { label: 'brick and foam', traps: [[($) => (0.04 * $.A * $.dT) / $.Lf, 'That is the foam alone. The brick resists too.'], [($) => $.bare + (0.04 * $.A * $.dT) / $.Lf, 'The same heat passes through both layers in turn. Add the resistances, not the heats.']] }),
    ],
    level: 2,
    hints: ['Heat crosses the layers one after the other. The same rate passes through each.', String.raw`$\dot Q = A\,\Delta T/\sum (L/k)$.`],
    steps: ($, sig) => [String.raw`Brick: $0.70 \times ${sig($.A)} \times ${sig($.dT)}/${sig($.Lb)} = ${sig($.bare)}$ W.`, String.raw`Resistances: $${sig($.Lb / 0.7)} + ${sig($.Lf / 0.04)} = ${sig($.Lb / 0.7 + $.Lf / 0.04)}$ m²·K/W.`, String.raw`$\dot Q = ${sig($.A)} \times ${sig($.dT)}/${sig($.Lb / 0.7 + $.Lf / 0.04)} = ${sig($.both)}$ W.`],
    // Find the temperature where brick meets foam, so that both pass the same heat.
    second: ($) => { let [a, b] = [$.t2, $.t1]; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if ((0.7 * ($.t1 - m)) / $.Lb > (0.04 * (m - $.t2)) / $.Lf) a = m; else b = m; } return { bare: sum(() => (0.7 * $.dT) / $.Lb, 0, $.A), both: (0.04 * $.A * ((a + b) / 2 - $.t2)) / $.Lf }; },
    cases: [kase(cite('heat-modes'), { A: 20, Lb: 20, Lf: 10, t1: 18, t2: 4 }, { bare: 980, both: 100.51 })],
  }),

  problem({
    id: 'energy.r-value',
    title: 'Attic insulation, in R-values',
    exam: 'energy',
    src: cite('heat-modes'),
    topics: ['heat-modes', 'english'],
    variety: ['unknown'],
    vars: { A: range(600, 2400, 100, 'ft²', FT2), R1: choice([11, 'R-11'], [13, 'R-13'], [19, 'R-19']), R2: choice([30, 'R-30'], [38, 'R-38'], [49, 'R-49']), dT: range(20, 60, 5, '°F', K_PER_R) },
    derive: ($) => ({ q1: ($.A * $.dT) / ($.R1 * R_VALUE), q2: ($.A * $.dT) / ($.R2 * R_VALUE) }),
    text: (T) => String.raw`An attic floor of ${T.A} ft² has ${T.R1} insulation. The R-value is in ft²·°F·h/Btu. The house is ${T.dT} °F warmer than the attic. Find the heat lost through the floor in Btu/h. Then find what is saved each day by going up to ${T.R2}.`,
    parts: [
      num('q', ($) => $.q1, 'Btu/h', { scale: BTU_H, label: 'heat lost now', traps: [[($) => ($.A * $.dT * $.R1) / R_VALUE, 'R is a resistance. Divide by it.'], [($) => $.q1 * 1.8, 'A difference in °F stays as it is here. No conversion is needed.']] }),
      num('save', ($) => ($.q1 - $.q2) * 86400, 'Btu', { scale: J_PER_BTU, label: 'saved in a day', traps: [[($) => $.q1 * 86400, 'The better insulation still loses some. Take the difference.'], [($) => ($.q1 - $.q2) * 3600, 'That is for one hour. A day has 24.']] }),
    ],
    hints: ['The unit of the R-value tells you how to use it. Cancel it against the area and the temperature.', String.raw`$\dot Q = A\,\Delta T/R$.`],
    steps: ($, sig) => [String.raw`Now: $${sig($.A / FT2)} \times ${sig($.dT / K_PER_R)}/${$.R1} = ${sig($.q1 / BTU_H)}$ Btu/h.`, String.raw`Better: $${sig($.A / FT2)} \times ${sig($.dT / K_PER_R)}/${$.R2} = ${sig($.q2 / BTU_H)}$ Btu/h.`, String.raw`Saved: $24 \times (${sig($.q1 / BTU_H)} - ${sig($.q2 / BTU_H)}) = ${sig((($.q1 - $.q2) * 86400) / J_PER_BTU)}$ Btu a day.`],
    second: ($) => { const [A, d] = [$.A / FT2, $.dT / K_PER_R]; return { q: (A * d) / $.R1, save: (24 * A * d * ($.R2 - $.R1)) / ($.R1 * $.R2) }; },
    cases: [kase(cite('heat-modes'), { A: 1200, R1: 19, R2: 38, dT: 40 }, { q: 2526.3, save: 30316 })],
  }),

  problem({
    id: 'energy.fan-cooled',
    title: 'How hot does the surface get?',
    exam: 'energy',
    src: cite('heat-modes'),
    topics: ['heat-modes'],
    variety: ['unknown'],
    vars: { P: range(20, 200, 10, 'W'), A: range(0.05, 0.3, 0.01, 'm²'), ta: celsius(18, 35, 1), h1: range(8, 14, 1, 'W/(m²·K)'), h2: range(30, 80, 5, 'W/(m²·K)') },
    derive: ($) => ({ t1: $.ta + $.P / ($.h1 * $.A), t2: $.ta + $.P / ($.h2 * $.A) }),
    valid: ($) => $.t1 < 160 && $.t1 - $.ta > 12,
    text: (T) => String.raw`A power supply gives off ${T.P} W through a finned surface of ${T.A} m². The air is at ${T.ta} °C. In still air $h = ${T.h1}$. With a fan $h = ${T.h2}$. Leave out radiation. Find the surface temperature once it is steady, first in still air and then with the fan.`,
    parts: [
      num('t1', ($) => $.t1, '°C', { label: 'still air', traps: [[($) => $.t1 - $.ta, 'That is the rise above the air. Add the air temperature.'], [($) => $.ta + ($.P * $.A) / $.h1, 'Solve the convection formula for the temperature difference: divide by the area.']] }),
      num('t2', ($) => $.t2, '°C', { label: 'with the fan', traps: [[($) => $.t1 * ($.h1 / $.h2), 'The rise above the air scales with 1/h. The temperature itself does not.'], [($) => $.t2 - $.ta, 'That is the rise. Add the air temperature.']] }),
    ],
    hints: ['Once it is steady, what the supply makes is what the air carries off.', String.raw`$\dot Q = hA(T_s - T_f)$, so $T_s = T_f + \dot Q/(hA)$.`],
    steps: ($, sig) => [String.raw`Still air: $T_s = ${sig($.ta)} + ${sig($.P)}/(${sig($.h1)} \times ${sig($.A)}) = ${sig($.t1)}$ °C.`, String.raw`Fan: $T_s = ${sig($.ta)} + ${sig($.P)}/(${sig($.h2)} \times ${sig($.A)}) = ${sig($.t2)}$ °C.`, 'The heat is the same in both. A larger h needs a smaller gap to carry it.'],
    // Switch it on cold and wait.
    second: ($) => { const wait = (h) => integrate((_, T) => ($.P - h * $.A * (T - $.ta)) / 500, 0, $.ta, (12 * 500) / (h * $.A), 600).end; return { t1: wait($.h1), t2: wait($.h2) }; },
    cases: [kase(cite('heat-modes'), { P: 60, A: 0.1, ta: 25, h1: 10, h2: 50 }, { t1: 85, t2: 37 })],
  }),

  problem({
    id: 'energy.cold-walls',
    title: 'Cold walls, warm air',
    exam: 'energy',
    src: cite('heat-modes'),
    topics: ['heat-modes'],
    variety: ['unknown'],
    vars: { ts: celsius(28, 34, 1), ta: celsius(18, 24, 1), tw: celsius(4, 24, 1), A: range(1.4, 2, 0.1, 'm²'), h: range(2.5, 5, 0.5, 'W/(m²·K)') },
    derive: ($) => ({ conv: $.h * $.A * ($.ts - $.ta), rad: 0.95 * SIGMA * $.A * (fromC($.ts) ** 4 - fromC($.tw) ** 4) }),
    text: (T) => String.raw`A person has ${T.A} m² of surface at ${T.ts} °C, with $\varepsilon = 0.95$. The air in the room is at ${T.ta} °C and its walls are at ${T.tw} °C. Take $h = ${T.h}$ W/(m²·K) and $\sigma = 5.670\times10^{-8}$ W/(m²·K⁴). Find the heat lost by convection and by radiation.`,
    parts: [
      num('conv', ($) => $.conv, 'W', { label: 'by convection', traps: [[($) => $.h * $.A * ($.ts - $.tw), 'Convection goes to the air, not to the walls.'], [($) => $.h * ($.ts - $.ta), 'Multiply by the area.']] }),
      num('rad', ($) => $.rad, 'W', { label: 'by radiation', traps: [[($) => 0.95 * SIGMA * $.A * (fromC($.ts) ** 4 - fromC($.ta) ** 4), 'Radiation goes to the walls. The air barely takes part.'], [($) => 0.95 * SIGMA * $.A * ($.ts ** 4 - $.tw ** 4), 'The fourth powers need kelvins.'], [($) => 0.95 * SIGMA * $.A * fromC($.ts) ** 4, 'The walls send radiation back. Subtract their part.']] }),
    ],
    level: 2,
    hints: ['Two temperatures are given for the room. Decide which one each kind of heat responds to.', String.raw`$\dot Q_\text{rad} = \varepsilon\sigma A(T_s^4 - T_\text{walls}^4)$, with kelvins.`],
    valid: ($) => Math.abs($.ta - $.tw) >= 3,
    steps: ($, sig) => [String.raw`Convection: $${sig($.h)} \times ${sig($.A)} \times (${sig($.ts)} - ${sig($.ta)}) = ${sig($.conv)}$ W.`, String.raw`Radiation: $0.95 \times 5.670\times10^{-8} \times ${sig($.A)} \times (${sig(fromC($.ts), 5)}^4 - ${sig(fromC($.tw), 5)}^4) = ${sig($.rad)}$ W.`, 'The two add. Colder walls raise the second without changing the air.'],
    // a⁴ − b⁴ as (a − b)(a + b)(a² + b²).
    second: ($) => { const [a, b] = [fromC($.ts), fromC($.tw)]; return { conv: sum(() => $.h * ($.ts - $.ta), 0, $.A), rad: 0.95 * SIGMA * $.A * (a - b) * (a + b) * (a * a + b * b) }; },
    cases: [kase(cite('heat-modes'), { ts: 30, ta: 22, tw: 10, A: 1.7, h: 3 }, { conv: 40.8, rad: 184.8 })],
  }),

  problem({
    id: 'energy.which-mode',
    title: 'How does the heat travel?',
    kind: 'conceptual',
    exam: 'energy',
    src: cite('heat-modes'),
    topics: ['heat-modes'],
    variety: ['configuration'],
    vars: {
      W: range(5, 95, 1, 'W'),
      what: choice(
        ['spoon', 'The handle of a metal spoon in hot soup grows warm. The heat that climbs the handle,'],
        ['sun', 'Sunlight crosses empty space and warms a roof. The heat for a small patch of it,'],
        ['fan', 'A fan blows room air over a hot radiator. Most of the heat that leaves its fins,'],
        ['fire', 'You face a campfire with the wind at your back, and your face is warm. The heat that reaches it,'],
        ['glass', 'It is warm inside and cold outside. The heat that passes through a pane of glass,'],
        ['bath', 'Hot water circulates past the wall of a cold tub. The heat it hands to the wall,'],
      ),
    },
    text: (T) => `${T.what} ${T.W} W, travels by`,
    parts: [mc('by', [
      ['cond', 'conduction', 'Through matter that stays where it is.'],
      ['conv', 'convection', 'Carried by a moving fluid at a surface.'],
      ['rad', 'radiation', 'By line of sight. It needs no matter between.'],
    ], ($) => ({ spoon: 'cond', glass: 'cond', fan: 'conv', bath: 'conv', sun: 'rad', fire: 'rad' })[$.what], { label: 'travels by' })],
    hints: ['Look at what lies between the hot place and the cold one.', 'Still solid, moving fluid, or a clear line of sight?'],
    steps: ($) => [{ spoon: 'The metal stays put, and the heat passes from atom to atom: conduction.', glass: 'The glass stays put: conduction.', fan: 'Moving air carries it off: convection.', bath: 'Moving water brings it to the wall: convection.', sun: 'There is nothing between but empty space: radiation.', fire: 'The hot air blows away from you, so it cannot be convection. You are in sight of the fire: radiation.' }[$.what]],
    second: ($) => { const { between, reach } = { spoon: { between: 'solid' }, glass: { between: 'solid' }, fan: { between: 'fluid', reach: true }, bath: { between: 'fluid', reach: true }, sun: { between: 'none' }, fire: { between: 'fluid', reach: false } }[$.what]; return { by: between === 'solid' ? 'cond' : between === 'fluid' && reach ? 'conv' : 'rad' }; },
    cases: [kase(cite('heat-modes'), { W: 10, what: 'fire' }, { by: 'rad' }), kase(cite('heat-modes'), { W: 10, what: 'fan' }, { by: 'conv' })],
  }),

  problem({
    id: 'energy.shaft-power',
    title: 'Torque, speed and power',
    exam: 'energy',
    src: cite('power'),
    topics: ['power', 'english'],
    variety: ['unknown'],
    vars: { T: range(50, 600, 10, 'ft·lbf', J_PER_FT_LBF), rpm: range(600, 6000, 100, 'rpm', 1 / 60) },
    text: (T) => String.raw`A dynamometer holds an engine at ${T.rpm} rpm and reads a torque of ${T.T} ft·lbf. Find the power at the shaft in horsepower and in kilowatts.`,
    parts: [
      num('hp', ($) => 2 * Math.PI * $.rpm * $.T, 'hp', { scale: W_PER_HP, label: 'shaft power', traps: [[($) => $.rpm * $.T, 'Each turn is 2π radians. The 2π is missing.'], [($) => 2 * Math.PI * $.rpm * 60 * $.T, 'Turn rpm into turns per second first.']] }),
      num('kW', ($) => 2 * Math.PI * $.rpm * $.T, 'kW', { scale: KW, label: 'the same, in kilowatts', traps: [[($) => ((2 * Math.PI * $.rpm * $.T) / W_PER_HP / 0.7457) * KW, 'One horsepower is 0.7457 kW, so multiply by it.']] }),
    ],
    hints: ['Find the work in one turn, then the turns in one second.', String.raw`$\dot W = 2\pi\dot n\,\mathrm{T}$. Divide ft·lbf/s by 550 for horsepower.`],
    steps: ($, sig) => [String.raw`$\dot n = ${sig($.rpm * 60)}/60 = ${sig($.rpm)}$ turns per second.`, String.raw`$2\pi \times ${sig($.rpm)} \times ${sig($.T / J_PER_FT_LBF)} = ${sig((2 * Math.PI * $.rpm * $.T) / J_PER_FT_LBF)}$ ft·lbf/s.`, String.raw`Divide by 550: $${sig((2 * Math.PI * $.rpm * $.T) / W_PER_HP)}$ hp, or $${sig((2 * Math.PI * $.rpm * $.T) / KW)}$ kW.`],
    second: ($) => { const hp = (($.T / J_PER_FT_LBF) * $.rpm * 60) / (33000 / (2 * Math.PI)); return { hp, kW: (hp * W_PER_HP) / KW }; },
    cases: [kase(cite('power'), { T: 200, rpm: 3000 }, { hp: 114.24, kW: 85.19 })],
  }),

  problem({
    id: 'energy.hoist',
    title: 'Choosing a hoist motor',
    exam: 'energy',
    src: cite('power'),
    topics: ['power', 'device-efficiency', 'english'],
    variety: ['unknown'],
    vars: { m: range(400, 4000, 100, 'lbm', KG_PER_LBM), V: range(2, 12, 0.5, 'ft/s', M_PER_FT), eta: range(0.6, 0.92, 0.02) },
    derive: ($) => ({ W: $.m * G * $.V }),
    text: (T) => String.raw`A hoist raises ${T.m} lbm at a steady ${T.V} ft/s in standard gravity. Its gears and motor have an overall efficiency of ${T.eta}. Find the power that goes into lifting the load, and the electric power the hoist draws.`,
    parts: [
      num('W', ($) => $.W, 'hp', { scale: W_PER_HP, label: 'power into the load', traps: [[($) => $.W * 550, 'That is in ft·lbf/s. One horsepower is 550 of them.'], [($) => $.W * 32.174, 'In standard gravity a pound-mass weighs one pound-force. The 32.174 has already cancelled.'], [($) => ($.m * $.V ** 2) / 2, 'The speed is steady, so the kinetic energy does not change. The height does.']] }),
      num('E', ($) => $.W / $.eta, 'kW', { scale: KW, label: 'electric power drawn', traps: [[($) => $.W * $.eta, 'The hoist draws more than the load gets. Divide by the efficiency.'], [($) => ($.W / $.eta / W_PER_HP) * KW, 'That is in horsepower. Multiply by 0.7457 for kilowatts.']] }),
    ],
    level: 2,
    hints: ['At a steady speed the cable pulls with the weight of the load. Force times speed is power.', String.raw`$\dot W = mgV_z$. Divide by the efficiency for what the hoist draws.`],
    steps: ($, sig) => [String.raw`The load weighs $${sig($.m / KG_PER_LBM)}$ lbf, so $${sig($.m / KG_PER_LBM)} \times ${sig($.V / M_PER_FT)} = ${sig($.W / J_PER_FT_LBF)}$ ft·lbf/s.`, String.raw`Divide by 550: $${sig($.W / W_PER_HP)}$ hp.`, String.raw`Drawn: $${sig($.W / W_PER_HP)}/${sig($.eta)} = ${sig($.W / $.eta / W_PER_HP)}$ hp, or $${sig($.W / $.eta / KW)}$ kW.`],
    // Potential energy gained in a minute, over the minute.
    second: ($) => { const up = ($.m * G * ($.V * 60)) / 60; return { W: up / W_PER_HP, E: up / $.eta / KW }; },
    cases: [kase(cite('power'), { m: 1200, V: 5, eta: 0.8 }, { W: 10.909, E: 10.169 })],
  }),

  problem({
    id: 'energy.fridge-bill',
    title: 'What a refrigerator costs to run',
    exam: 'energy',
    src: cite('power'),
    topics: ['power'],
    variety: ['unknown'],
    vars: { P: range(90, 400, 10, 'W'), f: range(20, 50, 5, '%', 0.01), c: range(10, 30, 1, 'cents/kWh') },
    derive: ($) => ({ E: $.P * $.f * 365 * 86400 }),
    text: (T) => `A refrigerator draws ${T.P} W while its compressor runs, which is ${T.f}% of the time. Electricity costs ${T.c} cents/kWh. Find the energy it uses in a year of 365 days, and what that costs.`,
    parts: [
      num('E', ($) => $.E, 'kWh', { scale: KWH, label: 'energy in a year', traps: [[($) => $.E / $.f, 'It does not run all the time. Multiply by the fraction it does.'], [($) => $.E * 1e3, 'That is in watt-hours. Divide by 1000.']] }),
      num('cost', ($) => (($.E / KWH) * $.c) / 100, 'dollars', { label: 'cost in a year', traps: [[($) => ($.E / KWH) * $.c, 'That is in cents. Divide by 100.']] }),
    ],
    hints: ['A power has to be multiplied by a time before it can be paid for.', 'Average power in kW, times hours in a year. A year has 8760.'],
    steps: ($, sig) => [String.raw`Average power: $${sig($.f)} \times ${sig($.P)} = ${sig($.f * $.P)}$ W.`, String.raw`$${sig(($.f * $.P) / 1e3)} \times 8760 = ${sig($.E / KWH)}$ kWh.`, String.raw`$${sig($.E / KWH)} \times ${sig($.c)}/100 = ${sig((($.E / KWH) * $.c) / 100)}$ dollars.`],
    second: ($) => { let J = 0; for (let day = 0; day < 365; day++) J += $.P * ($.f * 24) * 3600; return { E: J / KWH, cost: ((J / KWH) * $.c) / 100 }; },
    cases: [kase(cite('power'), { P: 150, f: 40, c: 15 }, { E: 525.6, cost: 78.84 })],
  }),

  problem({
    id: 'energy.fan-room',
    title: 'What an appliance does to a sealed room',
    kind: 'conceptual',
    exam: 'energy',
    src: cite('first-law'),
    topics: ['first-law'],
    variety: ['configuration'],
    vars: {
      P: range(60, 300, 10, 'W'),
      what: choice(
        ['fan', 'a running fan'],
        ['fridge', 'a refrigerator with its door left open'],
        ['heater', 'an electric heater'],
        ['tv', 'a television'],
        ['off', 'a fan that has been switched off'],
      ),
    },
    text: (T) => `A sealed, perfectly insulated room holds ${T.what}. While it is on, it draws ${T.P} W through a wire in the wall. An hour later, the room as a whole is`,
    parts: [mc('is', [
      ['warmer', 'warmer', 'Electric work enters and nothing leaves, so the energy in the room grows. Its shape on the way makes no difference.'],
      ['same', 'at the same temperature', 'That needs nothing to cross the boundary.'],
      ['cooler', 'cooler', 'That needs energy to leave the room, and none can.'],
    ], ($) => ($.what === 'off' ? 'same' : 'warmer'), { label: 'the room is' })],
    level: 2,
    hints: ['Draw the boundary round the room, not round the appliance. List what crosses.', String.raw`$Q - W = \Delta U$, with $Q = 0$.`],
    steps: ($) => [$.what === 'off' ? 'Nothing crosses the boundary, so the energy inside does not change.' : 'Electric work crosses the wall and stays. The energy inside rises by the power times the time.', $.what === 'fan' ? 'A fan feels cool because moving air takes heat from skin. It does not cool a room.' : $.what === 'fridge' ? 'The open refrigerator cools the air at its front and gives off more heat at its back.' : 'What the appliance is for does not enter the balance.'],
    second: ($) => { const inE = $.what === 'off' ? 0 : $.P * 3600; return { is: inE > 0 ? 'warmer' : 'same' }; },
    cases: [kase(cite('first-law'), { P: 100, what: 'fridge' }, { is: 'warmer' }), kase(cite('first-law'), { P: 100, what: 'off' }, { is: 'same' })],
  }),

  problem({
    id: 'energy.cycle',
    title: 'Filling in a cycle',
    exam: 'energy',
    src: cite('first-law'),
    topics: ['first-law'],
    variety: ['unknown'],
    vars: { Q1: range(40, 120, 5, 'kJ', KJ), W1: range(10, 40, 5, 'kJ', KJ), Q2: range(5, 30, 5, 'kJ', KJ), Q3: range(10, 60, 5, 'kJ', KJ) },
    derive: ($) => { const W3 = -$.Q3 + ($.Q1 - $.W1 - $.Q2); return { W3, net: $.W1 + W3, U1: $.Q1 - $.W1 }; },
    valid: ($) => $.net > 4e3 && Math.abs($.W3) > 4e3 && Math.abs($.W3 + $.Q3) > 4e3 && $.W3 < 0,
    text: (T) => String.raw`A gas goes through a cycle of three processes. From 1 to 2 it takes in ${T.Q1} kJ of heat and does ${T.W1} kJ of work. From 2 to 3 it gives off ${T.Q2} kJ of heat in a rigid container. From 3 back to 1 it gives off ${T.Q3} kJ of heat. Work done by the gas is positive. Find the work in the last process and the net work of the cycle.`,
    parts: [
      num('W3', ($) => $.W3, 'kJ', { scale: KJ, label: 'work from 3 to 1', traps: [[($) => -$.W3, 'Check the sign. Work done by the gas is positive, and here the surroundings do work on it.'], [($) => -$.Q3 - ($.U1 - $.Q2), 'Over the cycle the changes in U add to zero. The last one is minus the sum of the others.']] }),
      num('net', ($) => $.net, 'kJ', { scale: KJ, label: 'net work', traps: [[($) => $.W1, 'That is only the first process. Add the last one, with its sign.'], [($) => $.W1 - $.W3, 'The last work is already negative. Add it.']] }),
    ],
    level: 2,
    hints: ['Make a table: a row for each process, with Q, W and ΔU. One column must add to zero.', String.raw`$\Delta U_{12} + \Delta U_{23} + \Delta U_{31} = 0$, and $Q - W = \Delta U$ in each row.`],
    steps: ($, sig) => [String.raw`$\Delta U_{12} = ${sig($.Q1 / KJ)} - ${sig($.W1 / KJ)} = ${sig($.U1 / KJ)}$ kJ. $\Delta U_{23} = -${sig($.Q2 / KJ)}$ kJ, with no work.`, String.raw`$\Delta U_{31} = ${sig(-($.U1 - $.Q2) / KJ)}$ kJ, so the loop closes.`, String.raw`$W_{31} = Q - \Delta U = -${sig($.Q3 / KJ)} - (${sig(-($.U1 - $.Q2) / KJ)}) = ${sig($.W3 / KJ)}$ kJ.`, String.raw`Net work $= ${sig($.W1 / KJ)} + (${sig($.W3 / KJ)}) = ${sig($.net / KJ)}$ kJ. Net heat is the same.`],
    second: ($) => { const net = $.Q1 - $.Q2 - $.Q3; return { W3: (net - $.W1) / KJ, net: net / KJ }; },
    cases: [kase(cite('first-law'), { Q1: 50, W1: 20, Q2: 10, Q3: 35 }, { W3: -15, net: 5 })],
  }),

  problem({
    id: 'energy.stove',
    title: 'Gas or electric for the stove?',
    exam: 'energy',
    src: cite('power'),
    topics: ['device-efficiency', 'english'],
    variety: ['configuration'],
    vars: { ce: range(10, 32, 1, 'cents/kWh'), cg: range(0.8, 2.4, 0.1, 'dollars/therm'), ee: range(0.7, 0.85, 0.01), eg: range(0.32, 0.45, 0.01), Q: range(2000, 20000, 1000, 'Btu', J_PER_BTU) },
    derive: ($) => ({ e: (($.Q / KWH) * $.ce) / $.ee, g: ($.Q / (1e5 * J_PER_BTU)) * ($.cg * 100) / $.eg }),
    valid: ($) => Math.abs($.e - $.g) > 0.12 * Math.max($.e, $.g),
    text: (T) => String.raw`A meal needs ${T.Q} Btu in the pan. An electric cooktop puts ${T.ee} of its electricity into the pan, at ${T.ce} cents/kWh. A gas one puts ${T.eg} of the gas's heating value there, at ${T.cg} dollars/therm. A therm is 100,000 Btu, and a kWh is 3412 Btu. Find the cost of the meal on each.`,
    parts: [
      num('e', ($) => $.e, 'cents', { label: 'on electricity', traps: [[($) => $.e * $.ee ** 2, 'You buy more than the pan gets. Divide by the efficiency.'], [($) => $.e * $.ee, 'That buys only what lands in the pan. Allow for the efficiency.']] }),
      num('g', ($) => $.g, 'cents', { label: 'on gas', traps: [[($) => $.g / 100, 'That is in dollars. The part asks for cents.'], [($) => $.g * $.eg, 'That buys only what lands in the pan. Allow for the efficiency.']] }),
    ],
    level: 2,
    hints: ['For each stove, find how much energy you must buy to get the wanted amount into the pan.', 'Bought = wanted ÷ efficiency. Then turn Btu into the unit the bill uses.'],
    steps: ($, sig) => [String.raw`Electric: buy $${sig($.Q / J_PER_BTU)}/${sig($.ee)} = ${sig($.Q / J_PER_BTU / $.ee)}$ Btu $= ${sig($.Q / KWH / $.ee)}$ kWh, for $${sig($.e)}$ cents.`, String.raw`Gas: buy $${sig($.Q / J_PER_BTU)}/${sig($.eg)} = ${sig($.Q / J_PER_BTU / $.eg)}$ Btu $= ${sig($.Q / J_PER_BTU / 1e5 / $.eg)}$ therm, for $${sig($.g)}$ cents.`, $.g < $.e ? 'Gas is cheaper here, though more of it is wasted.' : 'Electricity is cheaper here.'],
    // Price per useful kWh, then the number of kWh.
    second: ($) => { const kWh = $.Q / KWH; return { e: ($.ce / $.ee) * kWh, g: (($.cg * 100) / ((1e5 * J_PER_BTU) / KWH) / $.eg) * kWh }; },
    cases: [kase(cite('power'), { ce: 15, cg: 1.2, ee: 0.75, eg: 0.4, Q: 10000 }, { e: 58.61, g: 30 })],
  }),

  problem({
    id: 'energy.useful',
    title: 'What goes on top?',
    kind: 'conceptual',
    exam: 'energy',
    src: cite('power'),
    topics: ['device-efficiency'],
    variety: ['configuration'],
    vars: {
      a: range(20, 95, 1, 'kW'),
      what: choice(['motor', 'an electric motor'], ['gen', 'a generator'], ['pump', 'a pump, with its shaft as the input'], ['turbine', 'a water turbine, with its shaft as the output'], ['chain', 'a pump and its electric motor, taken together']),
    },
    text: (T) => `You want the efficiency of ${T.what}. It handles about ${T.a} kW. The two powers to divide are`,
    parts: [mc('eta', [
      ['se', 'shaft power over electric power', 'A motor is paid in electricity and gives a turning shaft.'],
      ['es', 'electric power over shaft power', 'A generator is paid in shaft work and gives electricity.'],
      ['fs', 'rise in the fluid’s mechanical power over shaft power', 'A pump is paid in shaft work and gives pressure to a fluid.'],
      ['sf', 'shaft power over the drop in the fluid’s mechanical power', 'A turbine is paid by the fluid and gives a turning shaft.'],
      ['fe', 'rise in the fluid’s mechanical power over electric power', 'Taken together, the pair is paid in electricity and gives pressure to a fluid.'],
    ], ($) => ({ motor: 'se', gen: 'es', pump: 'fs', turbine: 'sf', chain: 'fe' })[$.what], { label: 'efficiency' })],
    hints: ['Say what the device is for. Then say what has to be paid.', 'What you want goes on top. What you pay for goes below.'],
    steps: ($) => [{ motor: 'You pay for electricity and want a turning shaft.', gen: 'You supply a turning shaft and want electricity.', pump: 'You supply a turning shaft and want the fluid at a higher pressure.', turbine: 'The fluid supplies its mechanical energy and you want a turning shaft.', chain: 'You pay for electricity and want the fluid at a higher pressure. This is the product of the two efficiencies.' }[$.what]],
    second: ($) => { const io = { motor: 'es', gen: 'se', pump: 'sf', turbine: 'fs', chain: 'ef' }[$.what]; return { eta: io[1] + io[0] }; },
    cases: [kase(cite('power'), { a: 40, what: 'pump' }, { eta: 'fs' }), kase(cite('power'), { a: 40, what: 'motor' }, { eta: 'se' })],
  }),

  problem({
    id: 'energy.hydro',
    title: 'From the lake to the socket',
    exam: 'energy',
    src: cite('mechanical-energy'),
    topics: ['mechanical-energy', 'device-efficiency'],
    variety: ['unknown'],
    vars: { H: range(10, 120, 5, 'm'), Q: range(5, 150, 5, 'm³/s'), et: range(0.8, 0.94, 0.01), eg: range(0.92, 0.98, 0.01) },
    derive: ($) => { const W = RHO_W * $.Q * G * $.H; return { W, E: seriesEfficiency([$.et, $.eg]) * W }; },
    text: (T) => String.raw`A lake stands ${T.H} m above the river below a dam. ${T.Q} m³/s of water, at 998 kg/m³, runs down through a turbine of efficiency ${T.et}. The turbine drives a generator of efficiency ${T.eg}. Find the mechanical power the water gives up and the electric power the plant delivers. Leave out friction in the pipe.`,
    parts: [
      num('W', ($) => $.W, 'MW', { scale: 1e6, label: 'given up by the water', traps: [[($) => $.Q * G * $.H, 'The density is missing. Turn m³/s into kg/s.'], [($) => $.W / G, 'Multiply by g. The energy of each kilogram is gz.']] }),
      num('E', ($) => $.E, 'MW', { scale: 1e6, label: 'electric power', traps: [[($) => (($.et + $.eg) / 2) * $.W, 'In a chain the efficiencies multiply. They do not average.'], [($) => $.et * $.W, 'That is the shaft power. The generator takes its share too.']] }),
    ],
    level: 2,
    hints: ['Take one point on the lake and one on the river. Both are open to the air and nearly still.', String.raw`$\dot W = \dot m g H$, then multiply by both efficiencies.`],
    steps: ($, sig) => [String.raw`At both surfaces the pressure and the speed are the same, so only $gz$ changes.`, String.raw`$\dot m g H = ${sig(RHO_W * $.Q)} \times 9.807 \times ${sig($.H)} = ${sig($.W / 1e6)}$ MW.`, String.raw`$${sig($.et)} \times ${sig($.eg)} \times ${sig($.W / 1e6)} = ${sig($.E / 1e6)}$ MW.`],
    // The pressure at the foot of the column, times the volume flow.
    second: ($) => { const p = sum(() => RHO_W * G, 0, $.H); return { W: (p * $.Q) / 1e6, E: Math.exp(Math.log($.et) + Math.log($.eg)) * ((p * $.Q) / 1e6) }; },
    cases: [kase(cite('mechanical-energy'), { H: 50, Q: 40, et: 0.9, eg: 0.95 }, { W: 19.58, E: 16.74 })],
  }),
];

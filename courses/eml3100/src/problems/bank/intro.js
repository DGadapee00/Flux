/**
 * Unit 1: boundaries, properties, units, temperature and pressure. Water is IAPWS-IF97 at 20 °C.
 * Mercury is Cook's 13545.854 kg/m³. English problems use the exact foot, pound and pound-force.
 * Sizes, readings and settings are chosen for the practice.
 */
import { G_STANDARD, J_PER_BTU, KG_PER_LBM, M3_PER_GAL_US, M_PER_FT, M_PER_IN, N_PER_LBF, PA_PER_PSI } from '@flux/subjects/convert.js';
import { fromC, fromF, manometerGauge, toC, toF, waterTP } from '@flux/subjects/thermo';
import { isaPressure } from '@flux/subjects/thermo/atmosphere.js';
import { celsius, choice, cite, fahrenheit, kase, mc, num, problem, range } from '../kit.js';

const G = G_STANDARD;
const KPA = 1e3;
const LITRE = 1e-3;
const FT3 = M_PER_FT ** 3;
const LBM_FT3 = KG_PER_LBM / FT3;
const BTU_LBM = J_PER_BTU / KG_PER_LBM;
const RHO_W = 1 / waterTP(fromC(20), 101325).v;
const RHO_HG = 13545.854;
const psi = (p) => p / PA_PER_PSI;

/** Pressure down a column, added up in thin slices. */
const slices = (rho, h, n = 400) => { let p = 0; for (let i = 0; i < n; i++) p += rho * G * (h / n); return p; };

const SYSTEM = [
  ['closed', 'a closed system', 'Mass does not cross. Heat or work still can.'],
  ['open', 'a control volume', 'Mass crosses its boundary.'],
  ['isolated', 'an isolated system', 'Neither mass nor energy crosses.'],
];

export default [
  problem({
    id: 'intro.boundary',
    title: 'What kind of system is it?',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('system'),
    topics: ['systems'],
    variety: ['configuration'],
    vars: {
      m: range(1, 30, 1, 'kg'),
      what: choice(
        ['piston', 'the gas sealed under a piston that is rising as the gas is heated'],
        ['tank', 'the space inside a rigid tank while air is pumped into it'],
        ['pump', 'the space inside a running water pump'],
        ['room', 'a sealed, perfectly insulated steel box with a hot block and cold water in it, and no wires'],
        ['cooker', 'the food and steam in a sealed pressure cooker on a hot stove'],
        ['radiator', 'the space inside a radiator that hot water flows through'],
      ),
    },
    text: (T) => `You draw a boundary round ${T.what}. It holds ${T.m} kg at this moment. The system is`,
    parts: [mc('kind', SYSTEM, ($) => ({ piston: 'closed', cooker: 'closed', tank: 'open', pump: 'open', radiator: 'open', room: 'isolated' })[$.what], { label: 'system' })],
    hints: ['Ask about mass first. Does any cross the line you drew?', 'If no mass crosses, ask whether heat or work does.'],
    steps: ($) => [{
      piston: 'The gas is sealed in, so no mass crosses. The boundary moves and heat enters, and the system is still closed.',
      cooker: 'The lid is sealed, so the mass is fixed. Heat enters from the stove. It is closed.',
      tank: 'Air crosses at the inlet. The space inside is a control volume, though its walls never move.',
      pump: 'Water enters and leaves. It is a control volume.',
      radiator: 'Water enters and leaves. It is a control volume.',
      room: 'No mass, no heat and no work cross. It is isolated, whatever the block and the water do to each other.',
    }[$.what]],
    second: ($) => { const mass = ['tank', 'pump', 'radiator'].includes($.what); const energy = $.what !== 'room'; return { kind: mass ? 'open' : energy ? 'closed' : 'isolated' }; },
    cases: [kase(cite('system'), { m: 2, what: 'piston' }, { kind: 'closed' }), kase(cite('system'), { m: 5, what: 'tank' }, { kind: 'open' })],
  }),

  problem({
    id: 'intro.crossing',
    title: 'Heat, work or mass?',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('system'),
    topics: ['systems'],
    variety: ['configuration'],
    vars: {
      kJ: range(5, 90, 1, 'kJ'),
      what: choice(
        ['coil', 'the water alone. An electric coil in the water gives it'],
        ['wire', 'the water and its electric coil together. The current brings in'],
        ['flame', 'a pan of soup with the lid sealed. The burner under it gives it'],
        ['stir', 'the air in a sealed box. A fan blade, driven by a shaft through the wall, gives it'],
        ['pour', 'an open tub. Hot water poured into it brings'],
        ['press', 'the gas under a piston. The piston moves in and gives it'],
      ),
    },
    text: (T) => `The system is ${T.what} ${T.kJ} kJ. This energy crosses the boundary as`,
    parts: [mc('as', [
      ['heat', 'heat', 'Heat crosses because one side is hotter than the other.'],
      ['work', 'work', 'Work is energy that crosses with no mass and without needing a temperature difference: a shaft, a wire, a moving wall.'],
      ['mass', 'energy carried by mass', 'When matter itself crosses, it brings its energy with it.'],
    ], ($) => ({ coil: 'heat', flame: 'heat', wire: 'work', stir: 'work', press: 'work', pour: 'mass' })[$.what], { label: 'crossing' })],
    level: 2,
    hints: ['Find the boundary. Then look at what stands on each side of it.', 'A temperature difference drives heat. A shaft, a wire or a moving wall does work.'],
    steps: ($) => [{
      coil: 'The coil is outside the system and hotter than the water, so the energy crosses as heat.',
      flame: 'The burner is hotter than the pan, so the energy crosses as heat.',
      wire: 'The coil is inside. What crosses the line is a wire with a current in it, so this is electric work.',
      stir: 'A turning shaft crosses the boundary. That is shaft work.',
      press: 'The boundary itself moves against the gas. That is work.',
      pour: 'The water crosses the boundary and carries its energy in. The tub is a control volume.',
    }[$.what]],
    second: ($) => { const [mass, hotter] = [$.what === 'pour', ['coil', 'flame'].includes($.what)]; return { as: mass ? 'mass' : hotter ? 'heat' : 'work' }; },
    cases: [kase(cite('system'), { kJ: 20, what: 'coil' }, { as: 'heat' }), kase(cite('system'), { kJ: 20, what: 'wire' }, { as: 'work' })],
  }),

  problem({
    id: 'intro.density',
    title: 'Density and specific volume',
    exam: 'intro',
    src: cite('density'),
    topics: ['state'],
    variety: ['unknown'],
    vars: { V: range(80, 900, 10, 'L', LITRE), sg: range(0.68, 1.26, 0.01) },
    // The scale reads to the nearest kilogram.
    derive: ($) => ({ m: Math.round($.sg * 1000 * $.V) }),
    text: (T, $, sig) => String.raw`A tank of ${T.V} L is full of a liquid that weighs in at $${sig($.m, 4)}$ kg. Find its density, its specific volume and its specific gravity. Take water as 1000 kg/m³.`,
    parts: [
      num('rho', ($) => $.m / $.V, 'kg/m³', { label: 'density', traps: [[($) => $.m / ($.V * 1000), 'That is in kg/L. A cubic metre is 1000 L.'], [($) => $.V / $.m, 'That is volume over mass. Density is mass over volume.']] }),
      num('v', ($) => $.V / $.m, 'm³/kg', { label: 'specific volume', traps: [[($) => ($.V * 1000) / $.m, 'That is in L/kg. Divide by 1000 for m³/kg.'], [($) => $.m / $.V, 'That is the density. Specific volume is its inverse.']] }),
      num('sg', ($) => $.m / $.V / 1000, '', { label: 'specific gravity' }),
    ],
    hints: ['Turn the litres into cubic metres first.', String.raw`$\rho = m/V$, $v = 1/\rho$, and specific gravity is $\rho$ over 1000 kg/m³.`],
    steps: ($, sig) => [String.raw`$V = ${sig($.V)}$ m³.`, String.raw`$\rho = ${sig($.m)}/${sig($.V)} = ${sig($.m / $.V)}$ kg/m³, and $v = ${sig($.V / $.m)}$ m³/kg.`, String.raw`Specific gravity $= ${sig($.m / $.V / 1000)}$, with no unit.`],
    second: ($) => { const v = $.V / $.m; return { rho: 1 / v, v: 1 / ($.m / $.V), sg: 1 / (1000 * v) }; },
    cases: [kase(cite('density'), { V: 600, sg: 0.85 }, { rho: 850, v: 0.0011765, sg: 0.85 })],
  }),

  problem({
    id: 'intro.density-english',
    title: 'A drum of oil, in pounds',
    exam: 'intro',
    src: cite('density'),
    topics: ['state', 'units', 'english'],
    variety: ['unknown'],
    vars: { gal: range(20, 60, 5, 'gal', M3_PER_GAL_US), sg: range(0.7, 0.98, 0.01) },
    derive: ($) => { const rho = $.sg * 62.4 * LBM_FT3; return { rho, m: rho * $.gal }; },
    text: (T) => String.raw`A drum holds ${T.gal} US gallons of oil of specific gravity ${T.sg}. Take water as 62.4 lbm/ft³ and 1 ft³ as 7.4805 gal. Find the density of the oil, the mass in the drum and the weight of the oil in standard gravity.`,
    parts: [
      num('rho', ($) => $.rho, 'lbm/ft³', { scale: LBM_FT3, label: 'density', traps: [[($) => $.rho * LBM_FT3, 'That is in kg/m³. Multiply the specific gravity by 62.4 instead.'], [($) => (62.4 * LBM_FT3) / $.sg, 'Multiply by the specific gravity. Oil is lighter than water.']] }),
      num('m', ($) => $.m, 'lbm', { scale: KG_PER_LBM, label: 'mass', traps: [[($) => ($.rho / LBM_FT3) * ($.gal / M3_PER_GAL_US) * KG_PER_LBM, 'That multiplies lbm/ft³ by gallons. Turn the gallons into cubic feet.'], [($) => ($.m / KG_PER_LBM / 32.174) * KG_PER_LBM, 'No force is asked for here, so 32.174 has no place in the mass.']] }),
      num('W', ($) => $.m * G, 'lbf', { scale: N_PER_LBF, label: 'weight', traps: [[($) => (($.m * G) / N_PER_LBF) * 32.174 * N_PER_LBF, 'That is in lbm·ft/s². Divide by 32.174 for lbf.']] }),
    ],
    level: 2,
    hints: ['Specific gravity turns into a density when you multiply by water’s density in the unit you want.', 'In standard gravity, one lbm weighs one lbf.'],
    steps: ($, sig) => [
      String.raw`$\rho = ${sig($.sg)} \times 62.4 = ${sig($.rho / LBM_FT3)}$ lbm/ft³.`,
      String.raw`$V = ${sig($.gal / M3_PER_GAL_US)}/7.4805 = ${sig($.gal / FT3)}$ ft³, so $m = ${sig($.m / KG_PER_LBM)}$ lbm.`,
      String.raw`$W = mg/32.174 = ${sig(($.m * G) / N_PER_LBF)}$ lbf. The numbers match because $g = 32.174$ ft/s².`,
    ],
    second: ($) => { const cubicInches = ($.gal / M3_PER_GAL_US) * 231; const m = ($.sg * 62.4 * cubicInches) / 1728; return { rho: (m * 1728) / cubicInches, m, W: (m * (G / M_PER_FT)) / (N_PER_LBF / (KG_PER_LBM * M_PER_FT)) }; },
    cases: [kase(cite('density'), { gal: 55, sg: 0.88 }, { rho: 54.91, m: 403.7, W: 403.7 })],
  }),

  problem({
    id: 'intro.halves',
    title: 'Cut the tank in two',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('intensive-extensive'),
    topics: ['state'],
    variety: ['configuration'],
    vars: {
      m: range(2, 40, 1, 'kg'),
      prop: choice(['m', 'mass'], ['V', 'volume'], ['U', 'internal energy'], ['T', 'temperature'], ['P', 'pressure'], ['rho', 'density'], ['v', 'specific volume'], ['u', 'specific internal energy']),
    },
    text: (T) => `A tank holds ${T.m} kg of nitrogen in equilibrium. A thin wall is slid across the middle. Compared with the whole tank, the ${T.prop} of one half is`,
    parts: [mc('ratio', [
      ['half', 'half as large', 'An extensive property is shared out with the mass.'],
      ['same', 'the same', 'An intensive property does not depend on how much there is.'],
      ['double', 'twice as large', 'Nothing doubles when a system is divided.'],
    ], ($) => (['m', 'V', 'U'].includes($.prop) ? 'half' : 'same'), { label: 'one half' })],
    hints: ['Picture a thermometer and a gauge on each half. Would either notice the wall?', 'A property divided by mass, or by volume, does not know how big the system is.'],
    steps: ($) => [['m', 'V', 'U'].includes($.prop) ? 'It is extensive. Each half holds half of it.' : ['rho', 'v', 'u'].includes($.prop) ? 'It is a ratio of two extensive properties. Both halve, so the ratio stays.' : 'It is intensive. Each half has the value the whole tank had.'],
    second: ($) => {
      const [m, V, U] = [$.m, 0.1 * $.m, 200 * $.m];
      const f = { m: (a) => a.m, V: (a) => a.V, U: (a) => a.U, rho: (a) => a.m / a.V, v: (a) => a.V / a.m, u: (a) => a.U / a.m, T: (a) => a.U / a.m / 0.743, P: (a) => ((a.m / a.V) * 0.2968 * a.U) / a.m / 0.743 }[$.prop];
      const r = f({ m: m / 2, V: V / 2, U: U / 2 }) / f({ m, V, U });
      return { ratio: Math.abs(r - 1) < 1e-9 ? 'same' : r < 1 ? 'half' : 'double' };
    },
    cases: [kase(cite('intensive-extensive'), { m: 10, prop: 'U' }, { ratio: 'half' }), kase(cite('intensive-extensive'), { m: 10, prop: 'v' }, { ratio: 'same' })],
  }),

  problem({
    id: 'intro.steady',
    title: 'Steady, or in equilibrium?',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('state-process-cycle'),
    topics: ['state'],
    variety: ['configuration'],
    vars: {
      min: range(20, 90, 5, 'min'),
      what: choice(
        ['rod', 'a steel rod with one end in a furnace and the other in ice water, whose sensors have stopped changing'],
        ['wall', 'a house wall on a cold night. It is warm inside and cold outside, and no reading in it changes'],
        ['flask', 'a sealed, insulated flask of water and melting ice that has been left alone, all of it at 0 °C'],
        ['tank', 'a sealed tank of air that has stood in the shade all day, at the same temperature as the air around it'],
        ['coffee', 'a mug of hot coffee on a desk'],
        ['room', 'a cold room since its heater came on. The thermometer is still climbing'],
      ),
    },
    text: (T) => `For ${T.min} minutes you have watched ${T.what}. The system is`,
    parts: [mc('is', [
      ['eq', 'in equilibrium', 'Left alone, nothing in it would change, and it is even throughout.'],
      ['steady', 'steady, but not in equilibrium', 'Its readings hold still in time, but they differ from place to place, and heat is passing through.'],
      ['neither', 'neither', 'Its readings are still changing.'],
    ], ($) => ({ rod: 'steady', wall: 'steady', flask: 'eq', tank: 'eq', coffee: 'neither', room: 'neither' })[$.what], { label: 'the system' })],
    level: 2,
    hints: ['Ask first whether any reading changes with time.', 'Then imagine wrapping the system in perfect insulation. Would anything start to change?'],
    steps: ($) => [{
      rod: 'Nothing changes in time, so it is steady. It is hot at one end and cold at the other, so it is not in equilibrium.',
      wall: 'It is steady: heat passes through at a constant rate. Its two faces differ in temperature, so it is not in equilibrium.',
      flask: 'It has one temperature, and nothing changes. Two phases can be in equilibrium with each other.',
      tank: 'One temperature, one pressure, and nothing changes. It is in equilibrium.',
      coffee: 'It is cooling, so its state changes with time. It is neither.',
      room: 'Its temperature changes with time, so it is neither.',
    }[$.what]],
    second: ($) => { const changing = ['coffee', 'room'].includes($.what); const uneven = ['rod', 'wall'].includes($.what); return { is: changing ? 'neither' : uneven ? 'steady' : 'eq' }; },
    cases: [kase(cite('state-process-cycle'), { min: 60, what: 'rod' }, { is: 'steady' }), kase(cite('state-process-cycle'), { min: 60, what: 'flask' }, { is: 'eq' })],
  }),

  problem({
    id: 'intro.weight-english',
    title: 'Pounds of mass, pounds of force',
    exam: 'intro',
    src: cite('dimensions'),
    topics: ['units', 'english'],
    variety: ['unknown'],
    vars: { m: range(80, 900, 10, 'lbm', KG_PER_LBM), a: range(3, 14, 0.5, 'ft/s²', M_PER_FT) },
    text: (T) => String.raw`A crate of ${T.m} lbm stands on the floor of an elevator in standard gravity, 32.174 ft/s². The elevator speeds up at ${T.a} ft/s², going up. Find the weight of the crate and the force the floor pushes with.`,
    parts: [
      num('W', ($) => $.m * G, 'lbf', { scale: N_PER_LBF, label: 'weight', traps: [[($) => (($.m * G) / N_PER_LBF) * 32.174 * N_PER_LBF, 'That is in lbm·ft/s². Divide by 32.174 for lbf.'], [($) => ($.m * G) / 32.174, 'That divides by 32.174 with no 32.174 on top. The weight in lbf equals the mass in lbm here.']] }),
      num('N', ($) => $.m * (G + $.a), 'lbf', {
        scale: N_PER_LBF, label: 'force from the floor',
        traps: [
          [($) => $.m * G + ($.m / KG_PER_LBM) * ($.a / M_PER_FT) * N_PER_LBF, 'ma is in lbm·ft/s². Divide it by 32.174 before adding it to a weight in lbf.'],
          [($) => $.m * (G - $.a), 'It speeds up upwards, so the floor pushes harder than the weight.'],
          [($) => $.m * $.a, 'That is only the extra force. The floor also holds the weight.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Draw the crate with two forces on it. Their difference gives the acceleration.', String.raw`$N - W = ma$. With $m$ in lbm and $a$ in ft/s², divide by 32.174 to get lbf.`],
    steps: ($, sig) => [String.raw`$W = ${sig($.m / KG_PER_LBM)} \times 32.174/32.174 = ${sig(($.m * G) / N_PER_LBF)}$ lbf.`, String.raw`$ma = ${sig($.m / KG_PER_LBM)} \times ${sig($.a / M_PER_FT)}/32.174 = ${sig(($.m * $.a) / N_PER_LBF)}$ lbf.`, String.raw`$N = ${sig(($.m * (G + $.a)) / N_PER_LBF)}$ lbf.`],
    // In slugs, where F = ma needs no factor.
    second: ($) => { const slug = $.m / KG_PER_LBM / 32.1740485564304; return { W: slug * 32.1740485564304, N: slug * (32.1740485564304 + $.a / M_PER_FT) }; },
    cases: [kase(cite('dimensions'), { m: 200, a: 8 }, { W: 200, N: 249.7 })],
  }),

  problem({
    id: 'intro.speed-units',
    title: 'Is the kinetic energy worth keeping?',
    exam: 'intro',
    src: cite('dimensions'),
    topics: ['units'],
    variety: ['unknown'],
    vars: { V: range(20, 400, 10, 'm/s'), h: range(300, 3400, 100, 'kJ/kg', 1e3) },
    text: (T) => String.raw`A stream moves at ${T.V} m/s and has an enthalpy of ${T.h} kJ/kg. Find its kinetic energy per kilogram in the same unit as the enthalpy, and say what percentage of the enthalpy it is.`,
    parts: [
      num('ke', ($) => $.V ** 2 / 2, 'kJ/kg', { scale: 1e3, label: 'kinetic energy per kilogram', traps: [[($) => ($.V ** 2 / 2) * 1e3, 'm²/s² is J/kg. Divide by 1000 for kJ/kg.'], [($) => $.V ** 2, 'The kinetic energy is half of V².']] }),
      num('pc', ($) => (50 * $.V ** 2) / $.h, '%', { label: 'share of the enthalpy', traps: [[($) => $.V ** 2 / 2 / $.h, 'That is a fraction. Multiply by 100 for a percentage.']] }),
    ],
    hints: ['Work out what one m²/s² is in joules per kilogram.', String.raw`$V^2/2$ in m²/s² is J/kg. A thousand of them make one kJ/kg.`],
    steps: ($, sig) => [String.raw`$V^2/2 = ${sig($.V ** 2 / 2)}$ J/kg $= ${sig($.V ** 2 / 2e3)}$ kJ/kg.`, String.raw`$${sig($.V ** 2 / 2e3)}/${sig($.h / 1e3)} = ${sig((50 * $.V ** 2) / $.h)}\%$.`],
    // The work that brings one kilogram up to speed, added in small steps of speed.
    second: ($) => { let w = 0; const n = 200; for (let i = 0; i < n; i++) w += ((i + 0.5) * $.V * $.V) / n / n; return { ke: w / 1e3, pc: (100 * w) / $.h }; },
    cases: [kase(cite('dimensions'), { V: 250, h: 3000 }, { ke: 31.25, pc: 1.0417 })],
  }),

  problem({
    id: 'intro.speed-units-english',
    title: 'Speed into Btu per pound',
    exam: 'intro',
    src: cite('dimensions'),
    topics: ['units', 'english'],
    variety: ['unknown'],
    vars: { V1: range(100, 400, 20, 'ft/s', M_PER_FT), V2: range(600, 1800, 50, 'ft/s', M_PER_FT) },
    text: (T) => String.raw`Air speeds up from ${T.V1} ft/s to ${T.V2} ft/s. Find the increase in its kinetic energy, for each pound-mass, in Btu/lbm.`,
    parts: [num('ke', ($) => ($.V2 ** 2 - $.V1 ** 2) / 2, 'Btu/lbm', {
      scale: BTU_LBM, label: 'increase in kinetic energy',
      traps: [
        [($) => ($.V2 - $.V1) ** 2 / 2, 'Square each speed first, then subtract. The square of the difference is something else.'],
        [($) => ((($.V2 ** 2 - $.V1 ** 2) / 2 / M_PER_FT ** 2) / 32.174) * BTU_LBM, 'That is in ft·lbf/lbm. Divide by 778.17 as well.'],
        [($) => ((($.V2 ** 2 - $.V1 ** 2) / 2 / M_PER_FT ** 2) / 778.17) * BTU_LBM, 'The 32.174 is missing. lbm·ft/s² must become lbf.'],
      ],
    })],
    level: 2,
    hints: ['The speeds give ft²/s². Work out what turns that into Btu for each pound-mass.', String.raw`One Btu/lbm is $32.174 \times 778.17 = 25\,037$ ft²/s².`],
    steps: ($, sig) => [String.raw`$(V_2^2 - V_1^2)/2 = ${sig(($.V2 ** 2 - $.V1 ** 2) / 2 / M_PER_FT ** 2)}$ ft²/s².`, String.raw`Divide by 25,037: $${sig(($.V2 ** 2 - $.V1 ** 2) / 2 / BTU_LBM)}$ Btu/lbm.`],
    second: ($) => ({ ke: ((($.V2 - $.V1) * ($.V2 + $.V1)) / 2 / M_PER_FT ** 2) / (32.1740485564304 * 778.1692623) }),
    cases: [kase(cite('dimensions'), { V1: 200, V2: 1200 }, { ke: 27.96 })],
  }),

  problem({
    id: 'intro.unit-check',
    title: 'What does the expression give?',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('dimensions'),
    topics: ['units'],
    variety: ['configuration'],
    vars: {
      n: range(1.1, 9.9, 0.1),
      ex: choice(
        ['pv', String.raw`$PV$, with $P$ in kPa and $V$ in m³`],
        ['rgz', String.raw`$\rho g z$, with $\rho$ in kg/m³, $g$ in m/s² and $z$ in m`],
        ['v2', String.raw`$V^2/2$, with $V$ a speed in m/s`],
        ['pvdot', String.raw`$P\,\dot V$, with $P$ in kPa and $\dot V$ in m³/s`],
        ['mg', String.raw`$mg/A$, with $m$ in kg, $g$ in m/s² and $A$ in m²`],
        ['torque', String.raw`$2\pi \dot n\,T$, with $\dot n$ in turns per second and $T$ a torque in N·m`],
      ),
    },
    text: (T) => String.raw`You work out ${T.ex}. The number that comes out is ${T.n}. Its unit is`,
    parts: [mc('unit', [
      ['Pa', 'Pa', 'A force over an area: N/m².'],
      ['kJ', 'kJ', 'kPa times m³ is kN·m, which is kJ.'],
      ['J/kg', 'J/kg', 'm²/s² is N·m for each kilogram.'],
      ['kW', 'kW', 'kPa times m³/s is kJ/s.'],
      ['W', 'W', 'N·m each second is J/s.'],
    ], ($) => ({ pv: 'kJ', rgz: 'Pa', v2: 'J/kg', pvdot: 'kW', mg: 'Pa', torque: 'W' })[$.ex], { label: 'unit' })],
    level: 2,
    hints: ['Write each unit in kg, m and s, and cancel.', '1 N is 1 kg·m/s². 1 Pa is 1 N/m². 1 J is 1 N·m. 1 W is 1 J/s.'],
    steps: ($) => [{
      pv: '(kN/m²)(m³) = kN·m = kJ.', rgz: '(kg/m³)(m/s²)(m) = kg/(m·s²) = N/m² = Pa.', v2: 'm²/s² = (kg·m/s²)(m)/kg = J/kg.',
      pvdot: '(kN/m²)(m³/s) = kN·m/s = kW.', mg: '(kg)(m/s²)/m² = N/m² = Pa.', torque: '(1/s)(N·m) = J/s = W. A turn is a pure number.',
    }[$.ex]],
    // Exponents of [kg, m, s] and the power of ten in front.
    second: ($) => {
      const dims = { pv: [1, 2, -2, 3], rgz: [1, -1, -2, 0], v2: [0, 2, -2, 0], pvdot: [1, 2, -3, 3], mg: [1, -1, -2, 0], torque: [1, 2, -3, 0] }[$.ex].join();
      return { unit: { '1,-1,-2,0': 'Pa', '1,2,-2,3': 'kJ', '0,2,-2,0': 'J/kg', '1,2,-3,3': 'kW', '1,2,-3,0': 'W' }[dims] };
    },
    cases: [kase(cite('dimensions'), { n: 2, ex: 'pv' }, { unit: 'kJ' }), kase(cite('dimensions'), { n: 2, ex: 'v2' }, { unit: 'J/kg' })],
  }),

  problem({
    id: 'intro.scales',
    title: 'One temperature on four scales',
    exam: 'intro',
    src: cite('temperature'),
    topics: ['temperature', 'english'],
    variety: ['representation'],
    vars: { tF: fahrenheit(-60, 900, 5) },
    derive: ($) => ({ T: fromF($.tF) }),
    valid: ($) => Math.abs($.tF - 32) > 6 && Math.abs($.tF + 40) > 6,
    text: (T) => `A data logger works in °F. One sensor reads ${T.tF} °F. Give the same temperature in °C, in kelvins and in rankines.`,
    parts: [
      num('C', ($) => toC($.T), '°C', { abs: 0.1, label: 'in °C', traps: [[($) => $.tF / 1.8, 'Take away 32 before dividing by 1.8.'], [($) => $.tF * 1.8 + 32, 'That goes from °C to °F. You need the way back.']] }),
      num('K', ($) => $.T, 'K', { label: 'in kelvins', traps: [[($) => $.tF + 273.15, '273.15 is added to °C, not to °F.'], [($) => $.tF + 459.67, 'That is in rankines. Divide by 1.8 for kelvins.']] }),
      num('R', ($) => $.T * 1.8, 'R', { label: 'in rankines', traps: [[($) => $.tF + 273.15, 'For rankines, add 459.67 to the °F reading.']] }),
    ],
    hints: ['Fahrenheit and rankine have degrees of one size. So do Celsius and kelvin.', String.raw`$T(\text{°C}) = (T(\text{°F}) - 32)/1.8$. Add 273.15 to °C, or 459.67 to °F, for an absolute temperature.`],
    steps: ($, sig) => [String.raw`$(${sig($.tF)} - 32)/1.8 = ${sig(toC($.T))}$ °C.`, String.raw`$${sig(toC($.T))} + 273.15 = ${sig($.T)}$ K.`, String.raw`$${sig($.tF)} + 459.67 = ${sig($.T * 1.8)}$ R. Check: $1.8 \times ${sig($.T)}$ gives the same.`],
    second: ($) => { const R = $.tF + 459.67; return { C: R / 1.8 - 273.15, K: R / 1.8, R: ((($.tF - 32) / 1.8) + 273.15) * 1.8 }; },
    cases: [kase(cite('temperature'), { tF: 80 }, { C: 26.67, K: 299.8, R: 539.7 })],
  }),

  problem({
    id: 'intro.rise',
    title: 'A rise is not a reading',
    exam: 'intro',
    src: cite('temperature'),
    topics: ['temperature', 'english'],
    variety: ['unknown'],
    vars: { t1: fahrenheit(40, 120, 1), d: fahrenheit(9, 180, 3) },
    text: (T) => `Water enters a heater at ${T.t1} °F and leaves ${T.d} °F hotter. Find the rise in kelvins and the outlet temperature in °C.`,
    parts: [
      num('dK', ($) => $.d / 1.8, 'K', { label: 'rise', traps: [[($) => ($.d - 32) / 1.8, 'That converts a reading. A rise has no 32 in it.'], [($) => $.d / 1.8 + 273.15, 'A rise needs no 273.15. One kelvin is the size of one °C.'], [($) => $.d, 'A °F is smaller than a kelvin. Divide by 1.8.']] }),
      num('t2', ($) => toC(fromF($.t1 + $.d)), '°C', { abs: 0.1, label: 'outlet temperature', traps: [[($) => ($.t1 + $.d) / 1.8, 'This one is a reading, so take away the 32 first.'], [($) => $.t1 + $.d, 'That is in °F. Convert it.']] }),
    ],
    hints: ['One of these is a distance along the scale. The other is a place on it.', 'Divide a rise in °F by 1.8. For a reading, take away 32 first.'],
    steps: ($, sig) => [String.raw`Rise: $${sig($.d)}/1.8 = ${sig($.d / 1.8)}$ K.`, String.raw`Outlet: $${sig($.t1)} + ${sig($.d)} = ${sig($.t1 + $.d)}$ °F, and $(${sig($.t1 + $.d)} - 32)/1.8 = ${sig(toC(fromF($.t1 + $.d)))}$ °C.`],
    second: ($) => ({ dK: fromF($.t1 + $.d) - fromF($.t1), t2: ($.t1 - 32) / 1.8 + $.d / 1.8 }),
    cases: [kase(cite('temperature'), { t1: 77, d: 45 }, { dK: 25, t2: 50 })],
  }),

  problem({
    id: 'intro.zeroth',
    title: 'Which way will the heat go?',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('thermal-equilibrium'),
    topics: ['temperature'],
    variety: ['representation'],
    vars: { a: celsius(10, 90, 1), off: choice([-15, 'a'], [0, 'b'], [15, 'c']), unit: choice(['F', '°F'], ['K', 'K']) },
    derive: ($) => { const T = fromC($.a) + $.off; return { T, shown: $.unit === 'F' ? toF(T) : T }; },
    text: (T, $, sig) => String.raw`A thermometer left in block A settles at ${T.a} °C. Another, left in block B, settles at $${sig($.shown, 5)}$ ${T.unit}. The blocks have never touched. When they are put together, heat flows`,
    parts: [mc('way', [
      ['ab', 'from A to B', 'Heat goes from the hotter body to the colder one. Compare them on one scale.'],
      ['ba', 'from B to A', 'Heat goes from the hotter body to the colder one. Compare them on one scale.'],
      ['none', 'neither way', 'Equal temperatures mean equilibrium. By the zeroth law that holds before the blocks touch.'],
    ], ($) => ($.off < 0 ? 'ab' : $.off > 0 ? 'ba' : 'none'), { label: 'heat flows' })],
    level: 2,
    hints: ['Two readings can only be compared on one scale.', 'Turn both into °C, or both into kelvins.'],
    steps: ($, sig) => [String.raw`Block B is at $${sig(toC($.T), 4)}$ °C and block A is at $${sig($.a)}$ °C.`, $.off === 0 ? 'The temperatures match, so the blocks are already in equilibrium with each other. That is the zeroth law.' : $.off < 0 ? 'A is hotter, so heat flows from A to B.' : 'B is hotter, so heat flows from B to A.'],
    second: ($) => { const [A, B] = [$.a * 1.8 + 32 + 459.67, $.T * 1.8]; return { way: Math.abs(A - B) < 1e-6 ? 'none' : A > B ? 'ab' : 'ba' }; },
    cases: [kase(cite('thermal-equilibrium'), { a: 25, off: 0, unit: 'F' }, { way: 'none' }), kase(cite('thermal-equilibrium'), { a: 25, off: 15, unit: 'K' }, { way: 'ba' })],
  }),

  problem({
    id: 'intro.vacuum',
    title: 'Below the atmosphere',
    exam: 'intro',
    src: cite('gauges'),
    topics: ['pressure'],
    variety: ['unknown'],
    vars: { vac: range(12, 85, 1, 'kPa', KPA), atm: range(92, 103, 0.5, 'kPa', KPA) },
    text: (T) => `A vacuum gauge on a condenser reads ${T.vac} kPa. The barometer in the room reads ${T.atm} kPa. Find the absolute pressure in the condenser, in kPa and in psia.`,
    parts: [
      num('p', ($) => $.atm - $.vac, 'kPa', { scale: KPA, label: 'absolute pressure', traps: [[($) => $.atm + $.vac, 'A vacuum reading is how far the pressure is below the atmosphere. Subtract it.'], [($) => $.vac, 'That is the reading. It is measured down from the atmosphere, not up from zero.']] }),
      num('psi', ($) => $.atm - $.vac, 'psia', { scale: PA_PER_PSI, label: 'the same, in psia', traps: [[($) => (($.atm - $.vac) / KPA) * 6.894757 * PA_PER_PSI, 'One psi is 6.895 kPa, so divide.']] }),
    ],
    hints: ['Mark zero, the atmosphere and the condenser on one vertical axis.', 'The gauge measures downwards from the atmosphere.'],
    steps: ($, sig) => [String.raw`$P = ${sig($.atm / KPA)} - ${sig($.vac / KPA)} = ${sig(($.atm - $.vac) / KPA)}$ kPa.`, String.raw`$${sig(($.atm - $.vac) / KPA)}/6.895 = ${sig(psi($.atm - $.vac))}$ psia.`],
    second: ($) => ({ p: (1 - $.vac / $.atm) * ($.atm / KPA), psi: psi($.atm) - psi($.vac) }),
    cases: [kase(cite('gauges'), { vac: 60, atm: 100 }, { p: 40, psi: 5.802 })],
  }),

  problem({
    id: 'intro.piston-weight',
    title: 'The pressure under a piston',
    exam: 'intro',
    src: cite('density'),
    topics: ['pressure'],
    variety: ['unknown'],
    vars: { m: range(10, 150, 5, 'kg'), d: range(10, 30, 1, 'cm', 0.01), atm: range(95, 103, 1, 'kPa', KPA) },
    derive: ($) => { const A = (Math.PI * $.d ** 2) / 4; return { A, w: ($.m * G) / A, p: $.atm + ($.m * G) / A }; },
    valid: ($) => $.w > 0.06 * $.atm && $.w < 1.5e5,
    text: (T) => String.raw`A piston of ${T.m} kg and ${T.d} cm across floats at rest on the gas in a cylinder. It moves without friction. The atmosphere above is at ${T.atm} kPa. Find the absolute pressure of the gas.`,
    parts: [num('p', ($) => $.p, 'kPa', {
      scale: KPA, label: 'gas pressure',
      traps: [
        [($) => $.w, 'That is only what the weight adds. The atmosphere pushes on the piston too.'],
        [($) => $.atm + $.m / $.A, 'The mass is not a force. Multiply it by g.'],
        [($) => $.atm + ($.m * G) / (Math.PI * $.d ** 2), 'The area is πd²/4. That used the diameter as a radius.'],
      ],
    })],
    level: 2,
    hints: ['Draw the piston alone. Three forces act on it and they balance.', String.raw`$PA = P_\mathrm{atm}A + mg$. Divide by the area of the piston.`],
    steps: ($, sig) => [String.raw`$A = \pi d^2/4 = ${sig($.A)}$ m².`, String.raw`$mg/A = ${sig($.m)} \times 9.807/${sig($.A)} = ${sig($.w)}$ Pa $= ${sig($.w / KPA)}$ kPa.`, String.raw`$P = ${sig($.atm / KPA)} + ${sig($.w / KPA)} = ${sig($.p / KPA)}$ kPa.`],
    second: ($) => ({ p: ($.atm * Math.PI * ($.d / 2) ** 2 + $.m * G) / (Math.PI * ($.d / 2) ** 2) / KPA }),
    cases: [kase(cite('density'), { m: 60, d: 16, atm: 101 }, { p: 130.3 })],
  }),

  problem({
    id: 'intro.building',
    title: 'Measuring a tower with a barometer',
    exam: 'intro',
    src: cite('gauges'),
    topics: ['manometer', 'pressure'],
    variety: ['unknown'],
    vars: { low: range(748, 768, 1, 'mm', 1e-3), d: range(6, 32, 1, 'mm', 1e-3), rho: range(1.14, 1.24, 0.01, 'kg/m³') },
    derive: ($) => ({ high: $.low - $.d, H: (RHO_HG * $.d) / $.rho }),
    text: (T, $, sig) => String.raw`A mercury barometer reads ${T.low} mm at the foot of a tower and $${sig($.high * 1000, 3)}$ mm at the top. Take the air's density as ${T.rho} kg/m³ all the way up, and mercury's as 13,546 kg/m³. How high is the tower?`,
    parts: [num('H', ($) => $.H, 'm', {
      label: 'height',
      traps: [[($) => (RHO_HG * $.low) / $.rho, 'That uses the whole reading at the foot. The tower’s air accounts for the difference between the two.'], [($) => (1000 * $.d) / $.rho, 'That uses the density of water. The barometer holds mercury.']],
    })],
    level: 2,
    hints: ['The two readings differ because of the air between them. That air is a column too.', String.raw`$\rho_\text{Hg}\,g\,\Delta h = \rho_\text{air}\,g\,H$.`],
    steps: ($, sig) => [String.raw`The difference is $${sig($.d * 1000)}$ mm of mercury: $13\,546 \times 9.807 \times ${sig($.d)} = ${sig(RHO_HG * G * $.d)}$ Pa.`, String.raw`The air column gives the same: $H = ${sig(RHO_HG * G * $.d)}/(${sig($.rho)} \times 9.807) = ${sig($.H)}$ m.`, 'Gravity cancels. The height is the drop in mercury times the ratio of the densities.'],
    second: ($) => ({ H: manometerGauge([{ rho: RHO_HG, drop: $.low }, { rho: RHO_HG, drop: -$.high }], G) / ($.rho * G) }),
    cases: [kase(cite('gauges'), { low: 760, d: 12, rho: 1.18 }, { H: 137.8 })],
  }),

  problem({
    id: 'intro.depth-english',
    title: 'Pressure at depth, English units',
    exam: 'intro',
    src: cite('gauges'),
    topics: ['pressure', 'manometer', 'english'],
    variety: ['unknown'],
    vars: { z: range(8, 200, 2, 'ft', M_PER_FT), rho: choice([62.4, 'fresh water, 62.4 lbm/ft³'], [64, 'sea water, 64.0 lbm/ft³']), atm: range(13.8, 14.8, 0.1, 'psia', PA_PER_PSI) },
    derive: ($) => { const g = $.rho * LBM_FT3 * G * $.z; return { g, p: $.atm + g }; },
    text: (T) => String.raw`A sensor sits ${T.z} ft below the surface in ${T.rho}. The air above is at ${T.atm} psia. Find the gauge pressure and the absolute pressure at the sensor.`,
    parts: [
      num('g', ($) => $.g, 'psig', { scale: PA_PER_PSI, label: 'gauge pressure', traps: [[($) => psi($.g) * 144 * PA_PER_PSI, 'That is in lbf/ft². Divide by 144 for psi.'], [($) => psi($.g) * 32.174 * PA_PER_PSI, 'lbm·ft/s² must become lbf. Divide by 32.174.']] }),
      num('p', ($) => $.p, 'psia', { scale: PA_PER_PSI, label: 'absolute pressure', traps: [[($) => $.g, 'That is the gauge pressure. Add the atmosphere.']] }),
    ],
    level: 2,
    hints: ['Find the weight of a column of water one foot square and as deep as the sensor.', String.raw`$\rho g z/32.174$ is in lbf/ft². There are 144 in² in a ft².`],
    steps: ($, sig) => [String.raw`$\rho g z = ${sig($.rho)} \times ${sig($.z / M_PER_FT)} = ${sig(psi($.g) * 144)}$ lbf/ft², since a pound-mass weighs a pound-force.`, String.raw`$${sig(psi($.g) * 144)}/144 = ${sig(psi($.g))}$ psi on the gauge.`, String.raw`$P = ${sig(psi($.atm))} + ${sig(psi($.g))} = ${sig(psi($.p))}$ psia.`],
    second: ($) => { const g = ($.rho * ($.z / M_PER_FT)) / 144; return { g, p: psi($.atm) + g }; },
    cases: [kase(cite('gauges'), { z: 60, rho: 62.4, atm: 14.7 }, { g: 26, p: 40.7 })],
  }),

  problem({
    id: 'intro.hatch',
    title: 'What holds a cabin door shut',
    exam: 'intro',
    src: cite('density'),
    topics: ['pressure'],
    variety: ['unknown'],
    vars: { ft: range(20000, 42000, 1000, 'ft'), w: range(0.4, 1.0, 0.05, 'm'), h: range(0.8, 1.9, 0.1, 'm'), cabin: range(75, 82, 1, 'kPa', KPA) },
    // The outside pressure is given to 0.1 kPa.
    derive: ($) => { const out = Math.round(isaPressure($.ft) / 100) * 100; return { out, F: ($.cabin - out) * $.w * $.h }; },
    text: (T, $, sig) => String.raw`At ${T.ft} ft the air outside an aircraft is at $${sig($.out / KPA)}$ kPa. The cabin is kept at ${T.cabin} kPa. A door ${T.w} m wide and ${T.h} m high seals from the inside. What net force presses it against its frame?`,
    parts: [num('F', ($) => $.F, 'kN', {
      scale: 1e3, label: 'net force',
      traps: [[($) => $.cabin * $.w * $.h, 'The air outside pushes back. Use the difference in pressure.'], [($) => ($.cabin + $.out) * $.w * $.h, 'The two pressures push opposite ways. Take the difference.'], [($) => $.F * 1e3, 'kPa times m² is kN already.']],
    })],
    hints: ['Air pushes on both faces of the door.', String.raw`Force is the difference in pressure times the area. kPa times m² is kN.`],
    steps: ($, sig) => [String.raw`$\Delta P = ${sig($.cabin / KPA)} - ${sig($.out / KPA)} = ${sig(($.cabin - $.out) / KPA)}$ kPa.`, String.raw`$F = ${sig(($.cabin - $.out) / KPA)} \times ${sig($.w)} \times ${sig($.h)} = ${sig($.F / 1e3)}$ kN, the weight of about $${sig($.F / G / 1e3)}$ tonnes.`],
    second: ($) => { const A = $.w * $.h; return { F: ($.cabin * A - $.out * A) / 1e3 }; },
    cases: [kase(cite('density'), { ft: 35000, w: 0.5, h: 0.9, cabin: 75 }, { F: 23.04 })],
  }),

  problem({
    id: 'intro.inches-water',
    title: 'Inches of water on a duct',
    exam: 'intro',
    lab: 'manometer',
    src: cite('gauges'),
    topics: ['manometer', 'english'],
    variety: ['unknown'],
    vars: { h: range(1, 20, 0.25, 'in', M_PER_IN) },
    derive: ($) => ({ g: RHO_W * G * $.h }),
    text: (T) => String.raw`Ductwork is often rated in inches of water. A U-tube on an air duct stands ${T.h} in higher on its open side. The water is at 20 °C, 62.32 lbm/ft³. Find the gauge pressure in the duct, in psi and in kPa.`,
    parts: [
      num('psi', ($) => $.g, 'psi', { scale: PA_PER_PSI, label: 'gauge pressure', traps: [[($) => $.g * 12, 'The height is in inches. Divide by 12 for feet.'], [($) => $.g * 144, 'That is in lbf/ft². Divide by 144.']] }),
      num('kPa', ($) => $.g, 'kPa', { scale: KPA, label: 'the same, in kPa', traps: [[($) => $.g * 1e3, 'That is in Pa. Divide by 1000.'], [($) => $.g + 101325, 'That is the absolute pressure. The question asks for gauge.']] }),
    ],
    hints: ['Gauge pressure is density times gravity times the height of the column.', String.raw`$62.32 \times h(\text{ft})$ is in lbf/ft². Divide by 144.`],
    steps: ($, sig) => [String.raw`$h = ${sig($.h / M_PER_IN)}/12 = ${sig($.h / M_PER_FT)}$ ft, so $62.32 \times ${sig($.h / M_PER_FT)} = ${sig(psi($.g) * 144)}$ lbf/ft².`, String.raw`$${sig(psi($.g) * 144)}/144 = ${sig(psi($.g))}$ psi, or $${sig($.g / KPA)}$ kPa.`, 'One inch of water is 0.0361 psi, or 249 Pa.'],
    second: ($) => ({ psi: psi(slices(RHO_W, $.h)), kPa: slices(RHO_W, $.h) / KPA }),
    sim: { scenario: 'utube', setup(s, $) { s.hCm = $.h * 100; }, read: (c) => ({ psi: c.gauge, kPa: c.gauge }) },
    cases: [kase(cite('gauges'), { h: 8 }, { psi: 0.2885, kPa: 1.989 })],
  }),

  problem({
    id: 'intro.oil-density',
    title: 'Naming an oil with a U-tube',
    exam: 'intro',
    src: cite('gauges'),
    topics: ['manometer', 'state'],
    variety: ['unknown'],
    vars: { ho: range(12, 40, 1, 'cm', 0.01), sg: range(0.7, 0.95, 0.01) },
    // The water side is read to the millimetre.
    derive: ($) => { const hw = Math.round((($.sg * 1000 * $.ho) / RHO_W) * 1000) / 1000; return { hw, rho: (RHO_W * hw) / $.ho }; },
    valid: ($) => $.ho - $.hw > 0.005,
    text: (T, $, sig) => String.raw`A U-tube open at both ends holds water at 20 °C, 998.2 kg/m³. Oil is poured into one side until it stands ${T.ho} cm deep on top of the water. Measured from the level where oil meets water, the water in the other side stands $${sig($.hw * 100, 3)}$ cm high. Find the density of the oil.`,
    parts: [num('rho', ($) => $.rho, 'kg/m³', {
      label: 'density of the oil',
      traps: [[($) => (RHO_W * $.ho) / $.hw, 'That makes the oil denser than water. The taller column is the lighter liquid.'], [($) => (RHO_W * ($.ho - $.hw)) / $.ho, 'Balance the two whole columns above the meeting level, not their difference.']],
    })],
    level: 2,
    hints: ['Pick the level where the oil meets the water. Below it there is water in both sides, so the pressures there match.', String.raw`$\rho_\text{oil}\,h_\text{oil} = \rho_\text{water}\,h_\text{water}$.`],
    steps: ($, sig) => [String.raw`At the meeting level both sides have the same pressure: $\rho_o g \times ${sig($.ho * 100)} = 998.2\,g \times ${sig($.hw * 100)}$.`, String.raw`$\rho_o = 998.2 \times ${sig($.hw * 100)}/${sig($.ho * 100)} = ${sig($.rho)}$ kg/m³.`],
    // The density that makes the walk from one open end to the other come back to zero.
    second: ($) => { let [a, b] = [100, 2000]; for (let i = 0; i < 60; i++) { const r = (a + b) / 2; if (manometerGauge([{ rho: r, drop: $.ho }, { rho: RHO_W, drop: -$.hw }], G) < 0) a = r; else b = r; } return { rho: (a + b) / 2 }; },
    cases: [kase(cite('gauges'), { ho: 20, sg: 0.85 }, { rho: 848.5 })],
  }),

  problem({
    id: 'intro.same-level',
    title: 'Where is the pressure the same?',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('gauges'),
    topics: ['manometer'],
    variety: ['configuration'],
    vars: {
      z: range(20, 90, 1, 'cm'),
      what: choice(
        ['side', 'Two points in one connected tank of still water, both at that depth. One is under a wide open part and the other is in a narrow side tube.'],
        ['shape', 'The floors of two open tanks of water, both filled to that depth. One tank is ten times wider.'],
        ['oil', 'The floors of two open tanks filled to that depth. The first holds water and the second holds oil that floats on water.'],
        ['deep', 'Two points in one tank of still water. The first is at that depth and the second is at half of it.'],
        ['air', 'Two points in the air of one small sealed tank, one that far above the other.'],
      ),
    },
    text: (T) => `Take a depth of ${T.z} cm. ${T.what} Compared with the second point, the pressure at the first is`,
    parts: [mc('p', [
      ['same', 'the same, for any practical purpose', 'Only depth and density count. Width, shape and the length of the path do not.'],
      ['more', 'higher', 'A deeper point, or a denser liquid above, gives more ρgz.'],
      ['less', 'lower', 'That would need a shallower point or a lighter liquid.'],
    ], ($) => (['oil', 'deep'].includes($.what) ? 'more' : 'same'), { label: 'pressure' })],
    level: 2,
    hints: ['Write ρgz for each point.', 'Neither the width of a tank nor its shape is in ρgz. For air, ρ is about 1.2 kg/m³.'],
    steps: ($) => [{
      side: 'Same liquid, same depth, connected: the same pressure.',
      shape: 'The wider tank holds more water, and spreads its weight over more floor. The pressure is the same.',
      oil: 'The oil is lighter, so ρgz is smaller under it. The water’s floor has the higher pressure.',
      deep: 'Twice the depth gives twice the gauge pressure.',
      air: 'Air adds about 12 Pa for each metre. That is a ten-thousandth of an atmosphere, so a gas in a tank has one pressure.',
    }[$.what]],
    second: ($) => {
      const z = $.z / 100;
      const [a, b] = { side: [slices(RHO_W, z), slices(RHO_W, z)], shape: [slices(RHO_W, z), slices(RHO_W, z)], oil: [slices(RHO_W, z), slices(850, z)], deep: [slices(RHO_W, z), slices(RHO_W, z / 2)], air: [101325, 101325 + slices(1.2, z)] }[$.what];
      return { p: Math.abs(a - b) < 1e-3 * Math.max(a, b) ? 'same' : a > b ? 'more' : 'less' };
    },
    cases: [kase(cite('gauges'), { z: 50, what: 'shape' }, { p: 'same' }), kase(cite('gauges'), { z: 50, what: 'oil' }, { p: 'more' })],
  }),

  problem({
    id: 'intro.mountain-gauge',
    title: 'A sealed tank goes up a mountain',
    kind: 'conceptual',
    exam: 'intro',
    src: cite('gauges'),
    topics: ['pressure'],
    variety: ['configuration'],
    vars: {
      g: range(20, 120, 5, 'psig'),
      move: choice(['up', 'driven from sea level up to a mountain pass'], ['down', 'driven from a mountain pass down to sea level']),
      ask: choice(['gauge', 'the reading of its gauge'], ['abs', 'the absolute pressure of the air inside']),
    },
    text: (T) => `A rigid sealed tank of air reads ${T.g} psig. It is ${T.move}, and its temperature is kept the same. By the end, ${T.ask}`,
    parts: [mc('way', [
      ['rises', 'has risen', 'A gauge reads from the local air. Thinner air outside makes the same tank read higher.'],
      ['falls', 'has fallen', 'Thicker air outside makes the same tank read lower.'],
      ['same', 'has not changed', 'The air inside has the same mass, volume and temperature, so its absolute pressure cannot change.'],
    ], ($) => ($.ask === 'abs' ? 'same' : $.move === 'up' ? 'rises' : 'falls'), { label: 'by the end' })],
    level: 2,
    hints: ['Ask what has changed for the air inside the tank. Then ask what has changed outside.', String.raw`$P_\mathrm{gauge} = P - P_\mathrm{atm}$.`],
    steps: ($) => [$.ask === 'abs' ? 'Nothing about the air inside has changed: same mass, volume and temperature. Its absolute pressure is the same.' : $.move === 'up' ? 'The absolute pressure stays, and the atmosphere outside falls. The gauge reads the difference, so it rises.' : 'The absolute pressure stays, and the atmosphere outside rises. The gauge reads the difference, so it falls.'],
    second: ($) => { const [a, b] = $.move === 'up' ? [isaPressure(0), isaPressure(9000)] : [isaPressure(9000), isaPressure(0)]; const P = $.g * PA_PER_PSI + a; const d = $.ask === 'abs' ? 0 : P - b - (P - a); return { way: d > 1 ? 'rises' : d < -1 ? 'falls' : 'same' }; },
    cases: [kase(cite('gauges'), { g: 60, move: 'up', ask: 'gauge' }, { way: 'rises' }), kase(cite('gauges'), { g: 60, move: 'up', ask: 'abs' }, { way: 'same' })],
  }),
];

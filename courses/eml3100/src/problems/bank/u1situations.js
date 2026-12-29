/**
 * Unit 3 in use: something real is in front of you, and the first job is to see which property it asks for.
 * Water is IAPWS-IF97, R-134a and air at high pressure are their published equations in fluids.js. R-134a
 * answers can be read from Table 5 or 6 in the notes, and `alt` accepts the interpolated value.
 * The sizes, settings and limits in these problems are chosen for the practice.
 */
import { G_STANDARD, K_PER_R, PA_PER_PSI } from '@flux/subjects/convert.js';
import {
  R_UNIVERSAL, SAT_P_GRID, SAT_T_GRID, fromC, fromF, gas, manometerGauge, molarMass, psat, satP, satT, tableInterp, toC, toF, waterTP,
} from '@flux/subjects/thermo';
import { isaPressure } from '@flux/subjects/thermo/atmosphere.js';
import { AIR_REAL, R134A, WATER, isotherm } from '@flux/subjects/thermo/fluids.js';
import { chartZ } from '@flux/subjects/thermo/lee-kesler.js';
import { celsius, choice, cite, fahrenheit, kase, mc, num, problem, range } from '../kit.js';

const AIR = gas('air');
const KPA = 1e3;
const MPA = 1e6;
const P_ATM = 101325;
const LITRE = 1e-3;
const rhoWater = 1 / waterTP(fromC(20), P_ATM).v;
const deg = Math.PI / 180;

/** Where a rising f crosses the wanted value. */
function solve(f, want, lo, hi) {
  let [a, b] = [lo, hi];
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    if (f(m) < want) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
const boilAt = (p) => solve((T) => psat(T) * MPA, p, 273.16, 623.15);
const boilTable = (p) => tableInterp((q) => satP(q).T, SAT_P_GRID, p);

/** R-134a's printed rows, every 4 °C, and the temperature a student reads from them at a pressure. */
const R_ROWS = Array.from({ length: 36 }, (_, i) => fromC(-40 + 4 * i));
function rBoilTable(p) {
  const i = R_ROWS.findIndex((T) => R134A.psat(T) >= p);
  const [T0, T1] = [R_ROWS[i - 1], R_ROWS[i]];
  const [p0, p1] = [R134A.psat(T0), R134A.psat(T1)];
  return T0 + ((T1 - T0) * (p - p0)) / (p1 - p0);
}

/** The temperature where saturated steam takes up v, read between the rows of the water table. */
function dryTable(v) {
  const i = SAT_T_GRID.findIndex((T) => satT(T).vg <= v);
  const [T0, T1] = [SAT_T_GRID[i - 1], SAT_T_GRID[i]];
  const [v0, v1] = [satT(T0).vg, satT(T1).vg];
  return T0 + ((T1 - T0) * (v - v0)) / (v1 - v0);
}

/** Critical constants as OpenStax UP2 §2.1 lists them. */
const GASES = {
  nitrogen: { name: 'nitrogen', Tc: 126.2, pc: 3.39 * MPA, M: 28.013 },
  oxygen: { name: 'oxygen', Tc: 154.8, pc: 5.08 * MPA, M: 31.999 },
  co2: { name: 'carbon dioxide', Tc: 304.2, pc: 7.39 * MPA, M: 44.010 },
  ammonia: { name: 'ammonia', Tc: 405.5, pc: 11.28 * MPA, M: 17.031 },
  so2: { name: 'sulfur dioxide', Tc: 430.7, pc: 7.88 * MPA, M: 64.064 },
};
const label = ($) => ($.slot === 'first' ? [GASES[$.light], GASES[$.heavy]] : [GASES[$.heavy], GASES[$.light]]);

export default [
  problem({
    id: 'u1.2.filter',
    title: 'A tilted manometer across an air filter',
    exam: 'u1',
    ch: '2',
    lab: 'manometer',
    src: cite('gauges'),
    topics: ['manometer'],
    variety: ['unknown'],
    vars: {
      L: range(6, 24, 0.5, 'cm', 0.01),
      a: range(6, 25, 1, '°'),
      limit: range(250, 600, 25, 'Pa'),
    },
    derive: ($) => ({ dp: rhoWater * G_STANDARD * $.L * Math.sin($.a * deg) }),
    valid: ($) => $.dp < 0.9 * $.limit,
    text: (T) => String.raw`A tilted water manometer is connected across an air filter. The tube slopes ${T.a}° above the horizontal, and the water has moved ${T.L} cm along it. The water is at 20 °C. Find the pressure drop across the filter. The filter is to be changed when the drop reaches ${T.limit} Pa. How far along the tube will the water be then?`,
    parts: [
      num('dp', ($) => $.dp, 'Pa', {
        label: 'pressure drop',
        traps: [
          [($) => rhoWater * G_STANDARD * $.L, 'That uses the length along the tube. The pressure depends on the vertical height, L sin θ.'],
          [($) => rhoWater * G_STANDARD * $.L * Math.cos($.a * deg), 'The cosine gives the horizontal run. The height is L sin θ.'],
        ],
      }),
      num('L2', ($) => $.limit / (rhoWater * G_STANDARD * Math.sin($.a * deg)), 'cm', {
        scale: 0.01,
        label: 'reading at the limit',
        traps: [[($) => $.limit / (rhoWater * G_STANDARD), 'That is the vertical height at the limit. The water travels further along the sloping tube.']],
      }),
    ],
    level: 2,
    hints: ['A still liquid reads a vertical height. Find how much height the water gained along the slope.', String.raw`The height is $L\sin\theta$. The second reading is in proportion to the first.`],
    steps: ($, sig) => [
      String.raw`$h = L\sin\theta = ${sig($.L * 100)}\sin ${sig($.a)}^\circ = ${sig($.L * 100 * Math.sin($.a * deg))}$ cm.`,
      String.raw`$\Delta P = \rho g h = ${sig(rhoWater)} \times 9.807 \times ${sig($.L * Math.sin($.a * deg))} = ${sig($.dp)}$ Pa.`,
      String.raw`The length is in proportion to the pressure: $L_2 = ${sig($.L * 100)} \times ${sig($.limit)}/${sig($.dp)} = ${sig(($.L * 100 * $.limit) / $.dp)}$ cm.`,
    ],
    second: ($) => ({ dp: manometerGauge([{ rho: rhoWater, drop: $.L * Math.sin($.a * deg) }], G_STANDARD), L2: ($.L * 100 * $.limit) / $.dp }),
    sim: {
      scenario: 'filter',
      setup(s, $) { Object.assign(s, { lengthCm: $.L * 100, angleDeg: $.a }); },
      read: (c) => ({ dp: c.gauge }),
    },
    cases: [kase(cite('gauges'), { L: 12, a: 10, limit: 250 }, { dp: 204.0, L2: 14.71 })],
  }),

  problem({
    id: 'u1.2.piston-load',
    title: 'Boiling under a loaded piston',
    exam: 'u1',
    ch: '2',
    lab: 'phase',
    src: cite('phase-diagrams'),
    topics: ['phase', 'tables'],
    variety: ['unknown'],
    vars: {
      m: range(40, 600, 20, 'kg'),
      D: range(100, 250, 10, 'mm', 1e-3),
    },
    derive: ($) => { const load = ($.m * G_STANDARD) / ((Math.PI * $.D ** 2) / 4); return { load, p: 100 * KPA + load }; },
    valid: ($) => $.load > 40e3 && $.p < 900e3,
    text: (T) => String.raw`Water sits in a vertical cylinder under a piston ${T.D} mm across. The piston and the weights on it have a mass of ${T.m} kg. It slides without friction, and the air above is at 100 kPa. Find the pressure of the water and the temperature at which it boils.`,
    parts: [
      num('p', ($) => $.p, 'kPa', {
        scale: KPA,
        label: 'pressure',
        traps: [
          [($) => $.load, 'The air above also pushes on the piston. Add its 100 kPa.'],
          [($) => 100 * KPA + $.load / 4, 'The diameter was used as the radius. The area is πD²/4.'],
        ],
      }),
      num('T', ($) => toC(satP($.p).T), '°C', {
        label: 'boiling temperature',
        alt: ($) => toC(boilTable($.p)),
        traps: [
          [($) => 100, 'Water boils at 100 °C near 101 kPa. The weights raise the pressure, and that raises the boiling point.'],
          [($) => toC(satP($.load).T), 'The table needs absolute pressure. Include the air on top of the piston.'],
        ],
      }),
    ],
    level: 2,
    hints: ['The piston is still, so the forces on it balance. List every push down on it.', String.raw`$P = P_\mathrm{air} + mg/A$. Then read the saturation temperature at that pressure.`],
    steps: ($, sig) => [
      String.raw`$A = \pi D^2/4 = ${sig((Math.PI * $.D ** 2) / 4)}$ m².`,
      String.raw`$P = 100 + \dfrac{${sig($.m)} \times 9.807}{${sig((Math.PI * $.D ** 2) / 4)} \times 1000} = ${sig($.p / KPA)}$ kPa.`,
      String.raw`At this pressure $T_{sat} = ${sig(toC(satP($.p).T))}$ °C. It stays there until the last liquid has gone.`,
    ],
    second: ($) => {
      const A = Math.PI * ($.D / 2) ** 2;
      const p = (100 * KPA * A + $.m * G_STANDARD) / A;
      return { p: p / KPA, T: toC(boilAt(p)) };
    },
    sim: {
      scenario: 'boil',
      setup(s, $) { s.p = $.p; s.h = satP($.p).hf + 0.5 * satP($.p).hfg; },
      read: (c) => ({ p: c.p, T: toC(c.T) }),
    },
    cases: [kase(cite('phase-diagrams'), { m: 200, D: 100 }, { p: 349.7, T: 138.8 })],
  }),

  problem({
    id: 'u1.2.canner-set',
    title: 'How hot a canner gets in the mountains',
    exam: 'u1',
    ch: '2',
    lab: 'phase',
    src: cite('phase-diagrams'),
    topics: ['phase', 'english'],
    variety: ['representation'],
    vars: {
      ft: range(2000, 8000, 500, 'ft'),
      psi: range(6, 15, 0.5, 'psi', PA_PER_PSI),
    },
    derive: ($) => ({ pa: isaPressure($.ft), p: isaPressure($.ft) + $.psi }),
    text: (T, $) => String.raw`A pressure canner is used at ${T.ft} ft, where the atmosphere is ${($.pa / PA_PER_PSI).toFixed(2)} psia. Its gauge reads ${T.psi} psi. The canner holds water and steam, with the air driven out. Find the absolute pressure inside and the temperature in °F.`,
    parts: [
      num('p', ($) => $.p, 'psia', {
        scale: PA_PER_PSI,
        label: 'absolute pressure',
        traps: [
          [($) => $.psi, 'A gauge reads the pressure above the atmosphere outside. Add that atmosphere.'],
          [($) => $.psi + P_ATM, 'That adds the sea-level atmosphere, 14.70 psi. It is thinner at this height.'],
        ],
      }),
      num('T', ($) => toF(satP($.p).T), '°F', {
        tol: 0.003,
        label: 'temperature',
        alt: ($) => toF(boilTable($.p)),
        traps: [
          [($) => toC(satP($.p).T), 'That temperature is in °C. The part asks for °F.'],
          [($) => toF(satP($.psi + P_ATM).T), 'That is the temperature at sea level with the same gauge reading.'],
        ],
      }),
    ],
    level: 2,
    hints: ['Water and steam are together, so the absolute pressure alone fixes the temperature.', 'Add the gauge reading to the atmosphere at this height. Then use the saturation table by pressure. 1 psi is 6.895 kPa.'],
    steps: ($, sig) => [
      String.raw`$P = ${sig($.pa / PA_PER_PSI)} + ${sig($.psi / PA_PER_PSI)} = ${sig($.p / PA_PER_PSI)}$ psia, which is $${sig($.p / KPA)}$ kPa.`,
      String.raw`At this pressure $T_{sat} = ${sig(toC(satP($.p).T))}$ °C.`,
      String.raw`$T = 1.8 \times ${sig(toC(satP($.p).T))} + 32 = ${sig(toF(satP($.p).T))}$ °F. At sea level the same gauge reading gives $${sig(toF(satP($.psi + P_ATM).T))}$ °F.`,
    ],
    second: ($) => { const p = $.pa / PA_PER_PSI + $.psi / PA_PER_PSI; return { p, T: 1.8 * toC(boilAt(p * PA_PER_PSI)) + 32 }; },
    sim: {
      scenario: 'boil',
      setup(s, $) { s.p = $.p; s.h = satP($.p).hf + 0.5 * satP($.p).hfg; },
      read: (c) => ({ p: c.p, T: toF(c.T) }),
    },
    cases: [kase(cite('phase-diagrams'), { ft: 5000, psi: 10 }, { p: 22.23, T: 233.7 })],
  }),

  problem({
    id: 'u1.2.can',
    title: 'How full a can of refrigerant is',
    exam: 'u1',
    ch: '2',
    lab: 'phase',
    src: cite('quality'),
    topics: ['quality', 'tables'],
    variety: ['unknown'],
    vars: {
      m: range(200, 900, 20, 'g', 1e-3),
      V: range(300, 1000, 50, 'mL', 1e-6),
      tC: celsius(8, 72, 4),
    },
    derive: ($) => { const { f, g } = R134A.sat(fromC($.tC)); return { T: fromC($.tC), v: $.V / $.m, vf: f.v, vg: g.v }; },
    valid: ($) => $.v > 1.15 * $.vf && $.v < 0.5 * $.vg,
    text: (T) => String.raw`A sealed can of ${T.V} mL holds ${T.m} g of R-134a at ${T.tC} °C, part liquid and part vapour. Use the R-134a saturation table. Find the quality, and the share of the can's volume that the liquid fills.`,
    parts: [
      num('x', ($) => ($.v - $.vf) / ($.vg - $.vf), '', {
        tol: 0.01,
        label: 'quality',
        traps: [
          [($) => $.v / $.vg, 'Take away the liquid volume first: x = (v − v_f)/(v_g − v_f).'],
          [($) => $.vf / $.v, 'That is close to the share of the volume, not the share of the mass that is vapour.'],
        ],
      }),
      num('fill', ($) => ((1 - ($.v - $.vf) / ($.vg - $.vf)) * $.vf) / $.v, '%', {
        scale: 0.01,
        tol: 0.01,
        label: 'share filled by liquid',
        traps: [[($) => 1 - ($.v - $.vf) / ($.vg - $.vf), 'That is the share of the mass. Multiply the liquid mass by v_f to get its volume.']],
      }),
    ],
    level: 2,
    hints: [String.raw`Start with the specific volume of everything in the can, $v = V/m$.`, String.raw`The quality is a mass fraction. The liquid's volume is $(1-x)\,m\,v_f$.`],
    steps: ($, sig) => {
      const x = ($.v - $.vf) / ($.vg - $.vf);
      return [
        String.raw`$v = V/m = ${sig($.v)}$ m³/kg. At ${sig($.tC)} °C, $v_f = ${sig($.vf)}$ and $v_g = ${sig($.vg)}$ m³/kg.`,
        String.raw`$x = \dfrac{${sig($.v)} - ${sig($.vf)}}{${sig($.vg)} - ${sig($.vf)}} = ${sig(x)}$.`,
        String.raw`The liquid fills $\dfrac{(1-x)\,v_f}{v} = \dfrac{${sig(1 - x)} \times ${sig($.vf)}}{${sig($.v)}} = ${sig(((1 - x) * $.vf) / $.v)}$ of the can. Little of the mass is vapour, yet it takes a good share of the room.`,
      ];
    },
    second: ($) => { const { x } = R134A.tv($.T, $.v); return { x, fill: 100 * (1 - (x * $.vg) / $.v) }; },
    sim: {
      scenario: 'can',
      setup(s, $) { Object.assign(s, { v: $.v, T: $.T }); },
      read: (c) => ({ x: c.x }),
    },
    cases: [kase(cite('quality'), { m: 340, V: 350, tC: 20 }, { x: 0.006063, fill: 78.8 })],
  }),

  problem({
    id: 'u1.2.superheat-line',
    title: 'Superheat in a refrigerant line',
    exam: 'u1',
    ch: '2',
    lab: null,
    src: cite('property-tables'),
    topics: ['superheated', 'tables', 'interpolation'],
    variety: ['unknown'],
    vars: {
      pg: range(120, 340, 5, 'kPa', KPA),
      tC: celsius(-6, 24, 1),
    },
    derive: ($) => ({ p: $.pg + P_ATM, Ts: R134A.tsat($.pg + P_ATM) }),
    valid: ($) => { const d = fromC($.tC) - $.Ts; return d > 4 && d < 16 && Math.abs(toC($.Ts)) > 1; },
    text: (T) => String.raw`R-134a vapour leaves the evaporator of an air conditioner. A gauge on the pipe reads ${T.pg} kPa, and the pipe is at ${T.tC} °C. The atmosphere is 101.3 kPa. Use the R-134a table. Find the saturation temperature at this pressure and the superheat, which is how far the vapour is above it.`,
    parts: [
      num('Ts', ($) => toC($.Ts), '°C', {
        abs: 0.15,
        label: 'saturation temperature',
        alt: ($) => toC(rBoilTable($.p)),
        traps: [[($) => toC(R134A.tsat($.pg)), 'The table lists absolute pressure. Add the atmosphere to the gauge reading.']],
      }),
      num('d', ($) => fromC($.tC) - $.Ts, 'K', {
        abs: 0.15,
        label: 'superheat',
        alt: ($) => fromC($.tC) - rBoilTable($.p),
        traps: [[($) => fromC($.tC) - R134A.tsat($.pg), 'That used the gauge reading as the absolute pressure, so the superheat looks far too large.']],
      }),
    ],
    level: 2,
    hints: ['A saturation table lists absolute pressure.', 'Find the two rows whose pressures lie either side of yours, and interpolate for the temperature.'],
    steps: ($, sig) => [
      String.raw`$P = ${sig($.pg / KPA)} + 101.3 = ${sig($.p / KPA)}$ kPa.`,
      String.raw`At that pressure $T_{sat} = ${sig(toC($.Ts))}$ °C. Interpolating between the printed rows gives $${sig(toC(rBoilTable($.p)))}$ °C, which is also accepted.`,
      String.raw`The superheat is $${sig($.tC)} - (${sig(toC($.Ts))}) = ${sig(fromC($.tC) - $.Ts)}$ K. Above zero, no liquid is left to reach the compressor.`,
    ],
    second: ($) => { const T = solve(R134A.psat, $.p, 220, 370); return { Ts: toC(T), d: fromC($.tC) - T }; },
    cases: [kase(cite('property-tables'), { pg: 240, tC: 14 }, { Ts: 4.308, d: 9.692 })],
  }),

  problem({
    id: 'u1.2.runs-dry',
    title: 'When a sealed vessel runs dry',
    exam: 'u1',
    ch: '2',
    lab: 'phase',
    src: cite('quality'),
    topics: ['quality', 'tables', 'interpolation'],
    variety: ['unknown'],
    vars: {
      V: range(2, 60, 1, 'L', LITRE),
      m: range(20, 400, 10, 'g', 1e-3),
    },
    derive: ($) => { const v = $.V / $.m; return { v, T: v > 0.02 && v < 1.4 ? solve((T) => -satT(T).vg, -v, 380, 620) : NaN }; },
    valid: ($) => $.v > 0.02 && $.v < 1.4,
    text: (T) => String.raw`A rigid sealed vessel of ${T.V} L holds ${T.m} g of water and no air. It starts at 25 °C and is heated slowly. At what temperature does the last liquid boil away, and what is the pressure then?`,
    parts: [
      num('T', ($) => toC($.T), '°C', {
        tol: 0.01,
        label: 'temperature',
        alt: ($) => toC(dryTable($.v)),
        traps: [
          [($) => 100, 'The vessel is sealed, so the pressure climbs as it heats, and the boiling point climbs with it.'],
          [($) => $.T, 'That temperature is in kelvin. The part asks for °C.'],
        ],
      }),
      num('p', ($) => satT($.T).p, 'kPa', {
        scale: KPA,
        tol: 0.03,
        label: 'pressure',
        alt: ($) => tableInterp((t) => satT(t).p, SAT_T_GRID, dryTable($.v)) / KPA,
        traps: [[($) => P_ATM, 'Nothing holds this vessel at atmospheric pressure. It is the saturation pressure at the temperature you found.']],
      }),
    ],
    level: 3,
    hints: ['Neither the volume nor the mass can change. So one specific property stays fixed all the way.', String.raw`When the last drop goes, the state is saturated vapour, so $v_g = V/m$. Look down the $v_g$ column.`],
    steps: ($, sig) => [
      String.raw`$v = V/m = ${sig($.V)}/${sig($.m)} = ${sig($.v)}$ m³/kg, and it never changes.`,
      String.raw`The last liquid goes when $v_g = ${sig($.v)}$. In the saturation table that is at $${sig(toC($.T))}$ °C.`,
      String.raw`The pressure there is $P_{sat} = ${sig(satT($.T).p / KPA)}$ kPa.`,
      String.raw`Straight-line interpolation between the rows gives $${sig(toC(dryTable($.v)))}$ °C, which is also accepted.`,
    ],
    second: ($) => { const p = solve((q) => -satP(q).vg, -$.v, 60e3, 16.4e6); return { p: p / KPA, T: toC(satP(p).T) }; },
    sim: {
      scenario: 'tank',
      setup(s, $) { Object.assign(s, { v: $.v, T: $.T }); },
      read: (c) => ({ T: toC(c.T), p: c.p }),
    },
    cases: [kase(cite('quality'), { V: 10, m: 50 }, { T: 178.6, p: 970.4 })],
  }),

  problem({
    id: 'u1.2.fate',
    title: 'What a heated tank ends up full of',
    kind: 'conceptual',
    exam: 'u1',
    ch: '2',
    lab: 'phase',
    src: cite('phase-diagrams'),
    topics: ['quality', 'phase'],
    variety: ['configuration'],
    level: 2,
    vars: {
      V: range(10, 100, 5, 'L', LITRE),
      m: range(2, 60, 2, 'kg'),
    },
    derive: ($) => ({ v: $.V / $.m }),
    valid: ($) => $.v > 1.2e-3 && $.v < 0.03 && Math.abs($.v / WATER.vc - 1) > 0.25,
    text: (T) => String.raw`A rigid, strong tank of ${T.V} L holds ${T.m} kg of water, liquid and vapour together at 100 °C. The critical volume of water is 0.003106 m³/kg. The tank is heated until only one phase is left. What fills it at that moment?`,
    parts: [mc('end', [
      ['vapour', 'vapour', 'This happens when v is larger than the critical volume. The path meets the vapour side of the dome.'],
      ['liquid', 'liquid', 'This happens when v is smaller than the critical volume. The liquid swells until it fills the tank.'],
      ['both', 'neither: some liquid always remains', 'At a fixed volume the path climbs out of the dome. One side of the dome is always reached.'],
    ], ($) => ($.v > WATER.vc ? 'vapour' : 'liquid'), { label: 'the tank ends full of' })],
    hints: ['A rigid sealed tank keeps its specific volume. On a T–v diagram the path is a vertical line.', 'Compare V/m with the critical volume. That tells you which side of the dome the line leaves through.'],
    steps: ($, sig) => ($.v > WATER.vc
      ? ['The answer: vapour. The specific volume is larger than the critical volume.', String.raw`$v = V/m = ${sig($.v)}$ m³/kg, against $v_c = 0.003106$. The vertical path leaves the dome on the vapour side, where $v_g$ has shrunk to $v$.`]
      : ['The answer: liquid. The specific volume is smaller than the critical volume.', String.raw`$v = V/m = ${sig($.v)}$ m³/kg, against $v_c = 0.003106$. The liquid swells as it warms, and $v_f$ grows until it equals $v$. After that the pressure climbs steeply.`]),
    second: ($) => ({ end: WATER.sat(fromC(373)).f.v > $.v ? 'liquid' : 'vapour' }),
    sim: {
      scenario: 'tank',
      setup(s, $) { Object.assign(s, { v: $.v, T: fromC(373) }); },
      read: (c) => ({ end: c.phase }),
    },
    cases: [kase(cite('phase-diagrams'), { V: 50, m: 4 }, { end: 'vapour' }), kase(cite('phase-diagrams'), { V: 50, m: 30 }, { end: 'liquid' })],
  }),

  problem({
    id: 'u1.2.squeeze',
    title: 'Squeezing steam at a steady temperature',
    kind: 'conceptual',
    exam: 'u1',
    ch: '2',
    lab: 'phase',
    src: cite('supercritical'),
    topics: ['phase'],
    variety: ['configuration'],
    level: 2,
    vars: {
      tC: celsius(120, 560, 5),
      from: range(20, 90, 10, 'kPa', KPA),
    },
    valid: ($) => $.tC <= 340 || $.tC >= 390,
    text: (T) => String.raw`Steam at ${T.tC} °C and ${T.from} kPa is squeezed slowly by a piston, while its temperature is held. Water's critical temperature is 373.9 °C. The piston keeps going until the fluid is as dense as liquid water. What does the pressure do?`,
    parts: [mc('path', [
      ['flat', 'it rises, holds while the steam condenses, then rises steeply', 'Below the critical temperature the path crosses the dome. The pressure holds there, at the saturation pressure.'],
      ['climbs', 'it rises all the way, with no flat stretch', 'Above the critical temperature the path never enters the dome, so nothing condenses.'],
      ['steady', 'it stays constant, because the temperature does', 'Temperature and pressure are tied together only while two phases are present. A single phase can change its pressure at one temperature.'],
    ], ($) => (fromC($.tC) < WATER.Tc ? 'flat' : 'climbs'), { label: 'the pressure' })],
    hints: ['Picture the T–v diagram. The path is a horizontal line at this temperature.', 'Ask whether that line passes below the top of the dome or above it.'],
    steps: ($, sig) => (fromC($.tC) < WATER.Tc
      ? ['The answer: it rises, holds, then rises steeply. This temperature is below critical, so the steam condenses on the way.', String.raw`The flat stretch is at $P_{sat} = ${sig(WATER.psat(fromC($.tC)) / KPA)}$ kPa. It ends when the last vapour is gone.`]
      : ['The answer: it rises all the way. This temperature is above critical, so there is no boundary between vapour and liquid to cross.', 'The fluid gets denser without ever splitting into two phases. That is a supercritical fluid.']),
    second: ($) => ({ path: isotherm(WATER, fromC($.tC), 2e4, 5e7).some((r) => r.x > 0 && r.x < 1) ? 'flat' : 'climbs' }),
    sim: {
      scenario: 'compress',
      setup(s, $) { Object.assign(s, { T: fromC($.tC), v: 0.004 }); },
      read: (c) => ({ path: c.phase === 'mixture' ? 'flat' : 'climbs' }),
    },
    cases: [kase(cite('supercritical'), { tC: 200, from: 50 }, { path: 'flat' }), kase(cite('supercritical'), { tC: 400, from: 50 }, { path: 'climbs' })],
  }),

  problem({
    id: 'u1.3.scuba',
    title: 'The air in a diving cylinder',
    exam: 'u1',
    ch: '3',
    lab: 'real-gas',
    src: cite('non-ideal'),
    topics: ['compressibility', 'ideal-gas'],
    variety: ['unknown'],
    vars: {
      V: range(7, 18, 0.5, 'L', LITRE),
      bar: range(180, 300, 5, 'bar', 1e5),
      tC: celsius(5, 35, 1),
    },
    derive: ($) => { const T = fromC($.tC); const { v } = AIR_REAL.tp(T, $.bar); return { T, v, Z: ($.bar * v) / (AIR_REAL.R * T) }; },
    valid: ($) => $.Z > 1.012,
    text: (T, $) => String.raw`A diving cylinder of ${T.V} L is filled with air to an absolute pressure of ${T.bar} bar at ${T.tC} °C. At this state $Z = ${$.Z.toFixed(3)}$. Find the mass the ideal-gas law predicts, and the mass really in the cylinder. 1 bar is 100 kPa.`,
    parts: [
      num('ideal', ($) => ($.bar * $.V) / (AIR.R * $.T), 'kg', {
        label: 'ideal-gas mass',
        traps: [
          [($) => ($.bar * $.V) / (AIR.R * $.tC), 'The gas law needs kelvin. °C was used.'],
          [($) => ($.bar * $.V) / (R_UNIVERSAL * $.T), 'That used the universal constant. For a mass, use R of air, 0.2870 kJ/(kg·K).'],
        ],
      }),
      num('m', ($) => $.V / $.v, 'kg', {
        tol: 0.004,
        label: 'true mass',
        traps: [[($) => ($.Z * $.bar * $.V) / (AIR.R * $.T), 'Z is larger than 1, so the gas takes more room than ideal. Less of it fits. Divide by Z.']],
      }),
    ],
    level: 2,
    hints: [String.raw`$PV = mRT$ gives the first mass, with $T$ in kelvin.`, String.raw`For a real gas $PV = ZmRT$. Solve it for the mass.`],
    steps: ($, sig) => [
      String.raw`$m_\text{ideal} = \dfrac{PV}{RT} = \dfrac{${sig($.bar / KPA)} \times ${sig($.V)}}{0.2870 \times ${sig($.T)}} = ${sig(($.bar * $.V) / (AIR.R * $.T))}$ kg.`,
      String.raw`$m = m_\text{ideal}/Z = ${sig(($.bar * $.V) / (AIR.R * $.T))}/${$.Z.toFixed(3)} = ${sig($.V / $.v)}$ kg.`,
      'The ideal-gas law promises air that is not there. The molecules themselves take up part of the cylinder.',
    ],
    second: ($) => { const n = ($.bar * $.V) / (R_UNIVERSAL * $.T); const ideal = n * molarMass('air'); return { ideal, m: ideal / (AIR_REAL.pOf($.T, $.v) * $.v / (AIR_REAL.R * $.T)) }; },
    sim: {
      scenario: 'cylinder',
      setup(s, $) { Object.assign(s, { T: $.T, p: $.bar }); },
      read: (c, state, $) => ({ m: $.V / c.v }),
    },
    cases: [kase(cite('non-ideal'), { V: 12, bar: 200, tC: 20 }, { ideal: 2.852, m: 2.780 })],
  }),

  problem({
    id: 'u1.3.vdw',
    title: 'An equation with size and attraction',
    exam: 'u1',
    ch: '3',
    lab: null,
    src: cite('critical-constants'),
    topics: ['compressibility', 'ideal-gas'],
    variety: ['configuration'],
    vars: {
      m: range(0.4, 2, 0.1, 'kg'),
      V: range(10, 40, 2, 'L', LITRE),
      tC: celsius(40, 120, 5),
      g: choice(['nitrogen', 'nitrogen'], ['co2', 'carbon dioxide'], ['so2', 'sulfur dioxide'], ['ammonia', 'ammonia']),
    },
    derive: ($) => {
      const { Tc, pc, M } = GASES[$.g];
      const R = (R_UNIVERSAL * 1e3) / M;
      const v = $.V / $.m;
      const T = fromC($.tC);
      const a = (27 * R * R * Tc * Tc) / (64 * pc);
      const b = (R * Tc) / (8 * pc);
      return { R, v, T, a, b, ideal: (R * T) / v, p: (R * T) / (v - b) - a / (v * v) };
    },
    // Above its critical temperature, or thin enough to be all vapour, and far enough from ideal to matter.
    valid: ($) => { const { Tc, pc } = GASES[$.g]; return $.T > 1.02 * Tc || $.p < 0.35 * pc ? $.v > 4 * $.b && Math.abs($.p / $.ideal - 1) > 0.02 : false; },
    text: (T, $, sig) => String.raw`${T.m} kg of ${T.g} is in a ${T.V} L cylinder at ${T.tC} °C. Its gas constant is $${sig($.R / 1e3)}$ kJ/(kg·K). For van der Waals, $a = ${sig($.a / 1e3)}$ kPa·m⁶/kg² and $b = ${sig($.b)}$ m³/kg. Find the pressure from the ideal-gas law, and then from the van der Waals equation.`,
    parts: [
      num('ideal', ($) => $.ideal, 'kPa', { scale: KPA, label: 'ideal gas', traps: [[($) => ($.R * $.tC) / $.v, 'The gas law needs kelvins.'], [($) => $.ideal * $.m, 'Use the specific volume, V/m, or put the mass in once.']] }),
      num('p', ($) => $.p, 'kPa', {
        scale: KPA, tol: 0.008, label: 'van der Waals',
        traps: [
          [($) => ($.R * $.T) / ($.v - $.b), 'That allows for the size of the molecules. Now take off a/v² for their attraction.'],
          [($) => $.ideal - $.a / $.v ** 2, 'That allows for attraction. The molecules also take up room: use v − b.'],
          [($) => ($.R * $.T) / ($.v - $.b) + $.a / $.v ** 2, 'Attraction lowers the pressure on the wall. Subtract a/v².'],
        ],
      }),
    ],
    level: 2,
    hints: ['Both equations want the specific volume. Find it first.', String.raw`$P = \dfrac{RT}{v-b} - \dfrac{a}{v^2}$.`],
    steps: ($, sig) => [
      String.raw`$v = ${sig($.V)}/${sig($.m)} = ${sig($.v)}$ m³/kg and $T = ${sig($.T)}$ K.`,
      String.raw`Ideal: $RT/v = ${sig($.R / 1e3)} \times ${sig($.T)}/${sig($.v)} = ${sig($.ideal / 1e3)}$ kPa.`,
      String.raw`Van der Waals: $RT/(v-b) = ${sig(($.R * $.T) / ($.v - $.b) / 1e3)}$ kPa and $a/v^2 = ${sig($.a / $.v ** 2 / 1e3)}$ kPa.`,
      String.raw`$P = ${sig($.p / 1e3)}$ kPa, so $Z = ${sig($.p / $.ideal)}$.`,
    ],
    // The same equation in reduced form, with every quantity divided by its critical value.
    second: ($) => {
      const { Tc, pc } = GASES[$.g];
      const [t, w] = [$.T / Tc, $.v / (3 * $.b)];
      return { ideal: (($.m * $.R * $.T) / $.V) / KPA, p: (pc * ((8 * t) / (3 * w - 1) - 3 / (w * w))) / KPA };
    },
    cases: [kase(cite('critical-constants'), { m: 1, V: 20, tC: 40, g: 'co2' }, { ideal: 2958, p: 2638 })],
  }),

  problem({
    id: 'u1.3.nearer',
    title: 'Which gas can be treated as ideal',
    exam: 'u1',
    ch: '3',
    lab: null,
    src: cite('critical-constants'),
    topics: ['compressibility'],
    variety: ['configuration', 'unknown'],
    vars: {
      p: range(0.3, 1, 0.05, 'MPa', MPA),
      tC: celsius(60, 120, 5),
      light: choice(['nitrogen', 'nitrogen'], ['oxygen', 'oxygen']),
      heavy: choice(['co2', 'carbon dioxide'], ['ammonia', 'ammonia'], ['so2', 'sulfur dioxide']),
      slot: choice(['first', 'first'], ['second', 'second']),
    },
    derive: ($) => { const [A, B] = label($); return { T: fromC($.tC), A, B, H: GASES[$.heavy] }; },
    text: (T, $) => {
      const row = (g) => String.raw`${g.name} ($T_c = ${g.Tc}$ K, $P_c = ${(g.pc / MPA).toFixed(2)}$ MPa)`;
      return String.raw`Two tanks stand side by side at ${T.p} MPa and ${T.tC} °C. Tank A holds ${row($.A)}. Tank B holds ${row($.B)}. Find the reduced pressure and reduced temperature of the ${$.H.name}. Which gas follows the ideal-gas law more closely?`;
    },
    parts: [
      num('Pr', ($) => $.p / $.H.pc, '', { label: 'reduced pressure', traps: [[($) => $.H.pc / $.p, 'That is upside down. Reduced pressure is P divided by the critical pressure.']] }),
      num('Tr', ($) => $.T / $.H.Tc, '', { label: 'reduced temperature', traps: [[($) => $.tC / $.H.Tc, 'The critical temperature is in kelvin, so the temperature must be too.']] }),
      mc('best', [
        ['A', 'the gas in tank A', 'The gas with the higher reduced temperature and the lower-lying critical point attracts itself less, so it is nearer to ideal.'],
        ['B', 'the gas in tank B', 'The gas with the higher reduced temperature and the lower-lying critical point attracts itself less, so it is nearer to ideal.'],
        ['same', 'both the same, since P and T are the same', 'What matters is P and T compared with each gas\'s own critical point. Those differ.'],
      ], ($) => { const e = (g) => Math.abs(chartZ($.T / g.Tc, $.p / g.pc, 'g') - 1); return e($.A) < e($.B) ? 'A' : 'B'; }, { label: 'nearer to ideal' }),
    ],
    level: 2,
    hints: [String.raw`Reduced means divided by the critical value: $P_R = P/P_c$ and $T_R = T/T_c$, in kelvin.`, 'A gas is nearly ideal when it is far above its critical temperature or far below its critical pressure.'],
    steps: ($, sig) => {
      const L = GASES[$.light];
      const z = (g) => chartZ($.T / g.Tc, $.p / g.pc, 'g').toFixed(3);
      return [
        String.raw`For ${$.H.name}: $P_R = ${sig($.p / MPA)}/${sig($.H.pc / MPA)} = ${sig($.p / $.H.pc)}$ and $T_R = ${sig($.T)}/${sig($.H.Tc)} = ${sig($.T / $.H.Tc)}$.`,
        String.raw`For ${L.name}: $T_R = ${sig($.T)}/${sig(L.Tc)} = ${sig($.T / L.Tc)}$, far above critical.`,
        String.raw`The chart gives $Z = ${z(L)}$ for ${L.name} and $${z($.H)}$ for ${$.H.name}. So ${L.name} is nearer to ideal.`,
      ];
    },
    // The virial correlation B P_c/(R T_c) = 0.083 − 0.422/T_R^1.6, for a simple fluid at low pressure.
    second: ($) => {
      const e = (g) => Math.abs(((0.083 - 0.422 / ($.T / g.Tc) ** 1.6) * ($.p / g.pc)) / ($.T / g.Tc));
      return { Pr: 1 / ($.H.pc / $.p), Tr: ($.tC + 273.15) / $.H.Tc, best: e($.A) < e($.B) ? 'A' : 'B' };
    },
    cases: [kase(cite('critical-constants'), { p: 1, tC: 60, light: 'nitrogen', heavy: 'co2', slot: 'first' }, { Pr: 0.1353, Tr: 1.095, best: 'A' })],
  }),

  problem({
    id: 'u1.3.tire',
    title: 'Tire pressure on a cold morning',
    exam: 'u1',
    ch: '3',
    lab: null,
    src: cite('ideal-gas'),
    topics: ['ideal-gas', 'english'],
    variety: ['representation'],
    vars: {
      psi: range(28, 44, 1, 'psi', PA_PER_PSI),
      hot: fahrenheit(60, 100, 5),
      cold: fahrenheit(-10, 40, 5),
    },
    derive: ($) => ({ p2: (($.psi + 14.7 * PA_PER_PSI) * fromF($.cold)) / fromF($.hot) }),
    text: (T) => String.raw`A tire is filled to ${T.psi} psi on its gauge at ${T.hot} °F. Overnight it cools to ${T.cold} °F. No air leaks, and the volume stays the same. The atmosphere is 14.7 psia. What does the gauge read in the morning?`,
    parts: [num('g', ($) => $.p2 - 14.7 * PA_PER_PSI, 'psi', {
      scale: PA_PER_PSI,
      label: 'gauge pressure',
      traps: [
        [($) => ($.psi * fromF($.cold)) / fromF($.hot), 'The gas law needs absolute pressure. Add 14.7 psi first, and take it away at the end.'],
        [($) => (($.psi + 14.7 * PA_PER_PSI) * $.cold) / $.hot - 14.7 * PA_PER_PSI, 'The ratio needs absolute temperature. Add 459.67 to each °F.'],
      ],
    })],
    level: 2,
    hints: ['The mass and the volume are fixed, so P/T is fixed.', 'Use absolute pressure and rankine in the ratio. Turn the answer back into a gauge reading at the end.'],
    steps: ($, sig) => {
      const p1 = $.psi / PA_PER_PSI + 14.7;
      return [
        String.raw`$P_1 = ${sig($.psi / PA_PER_PSI)} + 14.7 = ${sig(p1)}$ psia.`,
        String.raw`$P_2 = P_1\dfrac{T_2}{T_1} = ${sig(p1)} \times \dfrac{${sig($.cold + 459.67)}}{${sig($.hot + 459.67)}} = ${sig($.p2 / PA_PER_PSI)}$ psia.`,
        String.raw`The gauge reads $${sig($.p2 / PA_PER_PSI)} - 14.7 = ${sig($.p2 / PA_PER_PSI - 14.7)}$ psi.`,
      ];
    },
    // Second route: the mass of air in one cubic foot, then the pressure that mass has when cold.
    second: ($) => {
      const p1 = ($.psi / PA_PER_PSI + 14.7) * PA_PER_PSI;
      const rho = p1 / (AIR.R * ($.hot + 459.67) * K_PER_R);
      return { g: (rho * AIR.R * ($.cold + 459.67) * K_PER_R) / PA_PER_PSI - 14.7 };
    },
    cases: [kase(cite('ideal-gas'), { psi: 33, hot: 75, cold: 20 }, { g: 28.09 })],
  }),

  problem({
    id: 'u1.3.air-used',
    title: 'How long an air tank runs a tool',
    exam: 'u1',
    ch: '3',
    lab: null,
    src: cite('ideal-gas'),
    topics: ['ideal-gas'],
    variety: ['unknown'],
    vars: {
      V: range(50, 500, 25, 'L', LITRE),
      p1: range(750, 1000, 25, 'kPa', KPA),
      p2: range(450, 650, 25, 'kPa', KPA),
      flow: range(100, 400, 25, 'L/min', LITRE / 60),
      tC: celsius(10, 35, 5),
    },
    derive: ($) => { const T = fromC($.tC); const m = (($.p1 - $.p2) * $.V) / (AIR.R * T); return { T, m, rho: P_ATM / (AIR.R * T) }; },
    text: (T) => String.raw`A workshop tank of ${T.V} L holds air at ${T.p1} kPa gauge. A tool runs until the tank falls to ${T.p2} kPa gauge. The compressor is off, and the tank stays at ${T.tC} °C. Find the mass of air used. The tool draws ${T.flow} L/min of air, measured at 101.3 kPa and the same temperature. How long does it run?`,
    parts: [
      num('m', ($) => $.m, 'kg', {
        label: 'air used',
        traps: [
          [($) => ($.p1 * $.V) / (AIR.R * $.T), 'That is close to all the air in the tank. Only the drop in pressure has been used.'],
          [($) => (($.p1 - $.p2) * $.V) / (AIR.R * $.tC), 'The gas law needs kelvin. °C was used.'],
        ],
      }),
      num('t', ($) => $.m / ($.rho * $.flow), 'min', {
        scale: 60,
        label: 'running time',
        traps: [[($) => $.V / $.flow, 'The litres in the tank are squeezed. Convert them to litres at 101.3 kPa.']],
      }),
    ],
    level: 2,
    hints: ['Write the mass before and the mass after, each from the gas law, and subtract.', 'The volume and temperature are the same both times. So the mass used follows the drop in pressure, and gauge readings will do.'],
    steps: ($, sig) => [
      String.raw`$m = \dfrac{(P_1 - P_2)V}{RT} = \dfrac{${sig(($.p1 - $.p2) / KPA)} \times ${sig($.V)}}{0.2870 \times ${sig($.T)}} = ${sig($.m)}$ kg. The atmosphere cancels in the difference.`,
      String.raw`At 101.3 kPa that air fills $\dfrac{(P_1 - P_2)V}{101.3} = ${sig((($.p1 - $.p2) * $.V) / P_ATM / LITRE)}$ L.`,
      String.raw`Time $= ${sig((($.p1 - $.p2) * $.V) / P_ATM / LITRE)}/${sig($.flow / (LITRE / 60))} = ${sig($.m / ($.rho * $.flow) / 60)}$ min.`,
    ],
    second: ($) => {
      const mass = (gauge) => ((gauge + P_ATM) * $.V) / (AIR.R * $.T);
      return { m: mass($.p1) - mass($.p2), t: (($.p1 - $.p2) * $.V) / P_ATM / $.flow / 60 };
    },
    cases: [kase(cite('ideal-gas'), { V: 200, p1: 900, p2: 600, flow: 100, tC: 25 }, { m: 0.7011, t: 5.922 })],
  }),

  problem({
    id: 'u1.3.two-tanks',
    title: 'Two tanks joined by a valve',
    exam: 'u1',
    ch: '3',
    lab: null,
    src: cite('ideal-gas'),
    topics: ['ideal-gas'],
    variety: ['unknown'],
    vars: {
      V1: range(0.2, 2, 0.1, 'm³'),
      p1: range(500, 900, 50, 'kPa', KPA),
      V2: range(0.2, 3, 0.1, 'm³'),
      p2: range(100, 250, 25, 'kPa', KPA),
      tC: celsius(10, 35, 5),
    },
    derive: ($) => { const pf = ($.p1 * $.V1 + $.p2 * $.V2) / ($.V1 + $.V2); return { T: fromC($.tC), pf, moved: (($.p1 - pf) * $.V1) / (AIR.R * fromC($.tC)) }; },
    valid: ($) => Math.abs($.V1 - $.V2) > 0.15,
    text: (T) => String.raw`Tank 1 is ${T.V1} m³ and holds air at ${T.p1} kPa. Tank 2 is ${T.V2} m³ and holds air at ${T.p2} kPa. Both pressures are absolute, and both tanks are at ${T.tC} °C. The valve between them is opened. After a long wait everything is back at ${T.tC} °C. Find the final pressure and the mass of air that moved.`,
    parts: [
      num('pf', ($) => $.pf, 'kPa', {
        scale: KPA,
        label: 'final pressure',
        traps: [
          [($) => ($.p1 + $.p2) / 2, 'The plain average works only for equal volumes. The larger tank counts for more.'],
          [($) => ($.p1 * $.V1) / ($.V1 + $.V2), 'Tank 2 was not empty. Count its air as well.'],
        ],
      }),
      num('m', ($) => $.moved, 'kg', {
        label: 'mass moved',
        traps: [[($) => ($.p1 * $.V1) / (AIR.R * $.T), 'That is all the air tank 1 started with. Some of it stays there.']],
      }),
    ],
    level: 3,
    hints: ['No air is lost. Add up the mass in both tanks before the valve opens.', String.raw`With one temperature throughout, $RT$ cancels: $P_f(V_1+V_2) = P_1V_1 + P_2V_2$.`],
    steps: ($, sig) => [
      String.raw`$P_f = \dfrac{P_1V_1 + P_2V_2}{V_1 + V_2} = \dfrac{${sig(($.p1 / KPA) * $.V1)} + ${sig(($.p2 / KPA) * $.V2)}}{${sig($.V1 + $.V2)}} = ${sig($.pf / KPA)}$ kPa.`,
      String.raw`The mass that left tank 1 is $\dfrac{(P_1 - P_f)V_1}{RT} = \dfrac{${sig(($.p1 - $.pf) / KPA)} \times ${sig($.V1)}}{0.2870 \times ${sig($.T)}} = ${sig($.moved)}$ kg.`,
    ],
    // Second route: what tank 2 gains.
    second: ($) => {
      const RT = AIR.R * $.T;
      const total = ($.p1 * $.V1) / RT + ($.p2 * $.V2) / RT;
      const pf = (total * RT) / ($.V1 + $.V2);
      return { pf: pf / KPA, m: ((pf - $.p2) * $.V2) / RT };
    },
    cases: [kase(cite('ideal-gas'), { V1: 0.5, p1: 800, V2: 1.5, p2: 100, tC: 20 }, { pf: 275.0, m: 3.120 })],
  }),
];

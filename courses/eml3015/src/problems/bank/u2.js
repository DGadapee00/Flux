/**
 * Unit 2 bank: hydrostatics, manometers, submerged gates, buoyancy stability, and moving tanks.
 * Preserves existing ids u2.1.* through u2.8.* verbatim and adds 11 varied problems (19 total).
 */
import { LIQUIDS, gateForce, rigidSurface } from '@flux/subjects/mechanics/pressure-fields.js';
import { MANO_LIQUIDS, manometerBalance, multiFluidColumn } from '@flux/subjects/mechanics/eml3015-manometer.js';
import { G, choice, kase, num, problem, range } from '../kit.js';
import { BARGE } from '@flux/subjects/mechanics/floating.js';

const liquid = () => choice(['water', 'water'], ['seawater', 'seawater'], ['oil', 'light oil']);
const rho = ($) => (LIQUIDS[$.fluid] || LIQUIDS.water).rho;
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });
const rhoText = ($) => String.raw`$\rho = ${rho($)}\ \mathrm{kg/m^3}$`;
const TILT = { vertical: 90, sixty: 60, fortyfive: 45 };
const gate = ($) => gateForce({ rho: rho($), d: $.d, L: $.L, b: $.b ?? 1, theta: TILT[$.tilt] ?? 90, g: G });
const H0 = 0.45;
const tank = ($) => rigidSurface({ mode: 'linear', len: 1, h0: H0, ax: $.a, az: 0, rho: rho($), g: G });
const bowl = ($) => rigidSurface({ mode: 'spin', len: 0.3, h0: H0, omega: $.w, az: 0, rho: rho($), g: G });

export const barGM = ($, how = 'right') => {
  const b = Number($.b);
  const d = BARGE.m / (BARGE.rho * b * BARGE.L);
  const BM = (how === 'edge' ? (b ** 3 * BARGE.L) / 3 : (b ** 3 * BARGE.L) / 12) / (b * d * BARGE.L);
  return (how === 'nokb' ? 0 : d / 2) + BM - Number($.KG);
};

export default [
  problem({
    id: 'u2.1.gate-force',
    title: 'Force on a gate',
    exam: 'u2',
    ch: '2.2',
    lab: 'gate',
    src: 'Flux, written for the Gate lab',
    topics: ['hydrostatic-force'],
    principles: ['pressure-force'],
    vars: { fluid: liquid(), d: range(0.5, 5, 0.5, 'm'), L: range(1, 3, 0.5, 'm'), b: range(1, 3, 0.5, 'm') },
    text: (T, $) => String.raw`A vertical rectangular gate ${T.L} tall and ${T.b} wide holds back ${T.fluid} (${rhoText($)}). Its top edge is ${T.d} below the surface. Find the pressure force on the gate.`,
    parts: [num('F', ($) => gate($).F / 1000, 'kN', { label: 'force' })],
    level: 1,
    hints: ['The force is the pressure at the centroid times the area.', 'The centroid is half the gate’s height below its top edge: h_c = d + L/2.'],
    steps: ($, sig) => [String.raw`$h_c = ${sig($.d)} + ${sig($.L)}/2 = ${sig(gate($).hc)}$ m, and $F = \rho g h_c A = ${rho($)}(9.81)(${sig(gate($).hc)})(${sig($.L * $.b)}) = ${sig(gate($).F / 1000)}$ kN.`],
    sim: { scenario: 'surface', setup(s, $) { Object.assign(s, { fluid: $.fluid, d: $.d, L: $.L, b: $.b, theta: 90 }); }, read: (c) => ({ F: c.F / 1000 }) },
    cases: [kase('The notes’ example: water, 2 m by 1 m gate, top edge 3 m down', { fluid: 'water', d: 3, L: 2, b: 1 }, { F: 78.32 })],
  }),

  problem({
    id: 'u2.2.center-of-pressure',
    title: 'Where the force acts',
    exam: 'u2',
    ch: '2.2',
    lab: 'gate',
    src: 'Flux, written for the Gate lab',
    topics: ['hydrostatic-force', 'center-of-pressure'],
    principles: ['center-of-pressure'],
    vars: { tilt: choice(['vertical', 'vertical'], ['sixty', 'tilted 60° from the horizontal'], ['fortyfive', 'tilted 45° from the horizontal']), d: range(1, 3, 0.5, 'm'), L: range(1.5, 3, 0.5, 'm') },
    text: (T) => String.raw`A flat gate ${T.L} long, ${T.tilt}, has its top edge ${T.d} below the water's surface. At what depth does the pressure force on it act?`,
    parts: [num('hcp', ($) => gate($).hcp, 'm', { tol: 0.005, label: 'depth of the centre of pressure' })],
    level: 2,
    hints: ['Measure y along the gate’s plane from the surface: $y_c = d/\\sin\\theta + L/2$.', 'The force acts at $y_c + I_{xc}/(y_c A) = y_c + L^2/(12 y_c)$ along the plane. Multiply by $\\sin\\theta$ to get a depth.'],
    steps: ($, sig) => {
      const g = gate($);
      return [String.raw`$y_c = ${sig(g.yc)}$ m along the plane, so $y_{cp} = ${sig(g.yc)} + ${sig($.L)}^2/(12 \times ${sig(g.yc)}) = ${sig(g.ycp)}$ m, a depth of ${sig(g.hcp)} m.`];
    },
    sim: { scenario: 'surface', setup(s, $) { Object.assign(s, { fluid: 'water', d: $.d, L: $.L, b: 1, theta: TILT[$.tilt] }); }, read: (c) => ({ hcp: c.hcp }) },
    cases: [kase('The notes’ example: vertical, 2 m long, top edge 3 m down', { tilt: 'vertical', d: 3, L: 2 }, { hcp: 4.0833 })],
  }),

  problem({
    id: 'u2.3.deeper-gate',
    title: 'Deeper or shallower',
    exam: 'u2',
    ch: '2.2',
    kind: 'conceptual',
    lab: 'gate',
    src: 'Flux, written for the Gate lab',
    topics: ['hydrostatic-force', 'center-of-pressure'],
    principles: ['center-of-pressure'],
    vars: { move: choice(['deeper', 'lowered from 3 m to 6 m'], ['shallower', 'raised from 3 m to 1 m']) },
    text: (T) => `A vertical gate 2 m tall has its top edge 3 m below the surface. It is ${T.move}. What happens to the distance between its centroid and the point where the pressure force acts?`,
    parts: [
      pick('gap', 'the force’s point compared with the centroid', [
        ['further', 'it moves further below the centroid', 'Nearer the surface the pressure falls toward zero at the top edge, so the load leans on the bottom.'],
        ['closer', 'it moves closer to the centroid', 'Deeper down, the pressure at the top and bottom edges differ by a smaller share, so the load is more even.'],
        ['same', 'it stays the same distance', 'The distance is $L^2/(12 y_c)$, which depends on how deep the centroid is.'],
      ], ($) => ($.move === 'deeper' ? 'closer' : 'further')),
    ],
    level: 1,
    hints: ['The force acts below the centroid by $I_{xc}/(y_c A)$.', 'What happens to that as $y_c$ grows?'],
    steps: ($) => [$.move === 'deeper' ? 'The gap falls from 8.3 cm to 4.8 cm: the force closes in on the centroid.' : 'The gap grows from 8.3 cm to 16.7 cm: the force moves further below the centroid.'],
    sim: { scenario: 'surface', setup(s, $) { Object.assign(s, { fluid: 'water', d: $.move === 'deeper' ? 6 : 1, L: 2, b: 1, theta: 90 }); }, read: (c) => ({ gap: c.offset < 4 / 48 ? 'closer' : 'further' }) },
    cases: [kase('Lowered to 6 m', { move: 'deeper' }, { gap: 'closer' })],
  }),

  problem({
    id: 'u2.4.tank-tilt',
    title: 'Water in an accelerating truck',
    exam: 'u2',
    ch: '2.4',
    lab: 'rigid-tank',
    src: 'Flux, written for the Accelerating tank lab',
    topics: ['rigid-body'],
    principles: ['rigid-body-pressure'],
    vars: { fluid: liquid(), a: range(1, 5, 0.5, 'm/s²') },
    text: (T, $) => String.raw`An open tank 1 m long holds ${T.fluid} (${rhoText($)}) 0.45 m deep. The truck carrying it speeds up steadily at ${T.a}. Once the liquid settles, how far does the level rise at the back wall, and what is the gauge pressure on the floor there?`,
    parts: [
      num('rise', ($) => tank($).rise * 100, 'cm', { label: 'rise at the back wall' }),
      num('p', ($) => tank($).pInner / 1000, 'kPa', { label: 'floor pressure at the back' }),
    ],
    level: 2,
    hints: ['The surface tilts with slope $a/g$, pivoting about the middle of the tank.', 'The back wall is half the tank’s length from the middle. The floor pressure there is $\\rho g$ times the new depth.'],
    steps: ($, sig) => {
      const t = tank($);
      return [String.raw`Rise $= (a/g)(L/2) = (${sig($.a)}/9.81)(0.5) = ${sig(t.rise * 100)}$ cm, and $p = \rho g (0.45 + ${sig(t.rise)}) = ${sig(t.pInner / 1000)}$ kPa.`];
    },
    sim: { scenario: 'rest', setup(s, $) { Object.assign(s, { mode: 'linear', fluid: $.fluid, ax: $.a, az: 0 }); }, read: (c) => ({ rise: (c.back - c.h0) * 100, p: c.pInner / 1000 }) },
    cases: [kase('The notes’ example: water, 3 m/s²', { fluid: 'water', a: 3 }, { rise: 15.29, p: 5.903 })],
  }),

  problem({
    id: 'u2.5.spin-dip',
    title: 'A spinning tank',
    exam: 'u2',
    ch: '2.4',
    lab: 'rigid-tank',
    src: 'Flux, written for the Accelerating tank lab',
    topics: ['rigid-body', 'rigid-body-spin'],
    principles: ['rigid-body-pressure'],
    vars: { fluid: liquid(), w: range(4, 10, 1, 'rad/s') },
    text: (T, $) => String.raw`A round tank of radius 0.3 m holds ${T.fluid} (${rhoText($)}) 0.45 m deep. It spins about its axis at ${T.w} until the liquid turns with it. How far does the centre drop, and what is the gauge pressure on the floor at the rim?`,
    parts: [
      num('drop', ($) => bowl($).rise * 100, 'cm', { label: 'drop at the centre' }),
      num('p', ($) => bowl($).pOuter / 1000, 'kPa', { label: 'floor pressure at the rim' }),
    ],
    level: 3,
    hints: ['The surface is $z = \\omega^2 r^2/(2g) + C$: from centre to rim it climbs $\\omega^2R^2/(2g)$.', 'No liquid is added, so the centre drops half that and the rim rises half that.'],
    steps: ($, sig) => {
      const s = bowl($);
      return [String.raw`Centre to rim climbs $\omega^2R^2/(2g) = ${sig(2 * s.rise * 100)}$ cm, so the centre drops ${sig(s.rise * 100)} cm and the rim rises the same. At the rim $p = \rho g (0.45 + ${sig(s.rise)}) = ${sig(s.pOuter / 1000)}$ kPa.`];
    },
    sim: { scenario: 'spin', setup(s, $) { Object.assign(s, { mode: 'spin', fluid: $.fluid, omega: $.w, az: 0 }); }, read: (c) => ({ drop: (c.h0 - c.inner) * 100, p: c.pOuter / 1000 }) },
    cases: [kase('The notes’ example: water at 6 rad/s', { fluid: 'water', w: 6 }, { drop: 8.257, p: 5.214 })],
  }),

  problem({
    id: 'u2.6.which-wall',
    title: 'Which wall does it climb?',
    exam: 'u2',
    ch: '2.4',
    kind: 'conceptual',
    lab: 'rigid-tank',
    src: 'Flux, written for the Accelerating tank lab',
    topics: ['rigid-body'],
    principles: ['rigid-body-pressure'],
    vars: { motion: choice(['speeding', 'speeding up'], ['braking', 'braking'], ['steady', 'cruising at a steady 25 m/s'], ['lift', 'standing still in a lift that accelerates upward']) },
    text: (T) => `A truck carries an open tank of water. It is ${T.motion}. Once the water settles, where is it highest?`,
    parts: [
      pick('wall', 'the water is highest', [
        ['front', 'at the front wall', 'Slowing down needs a backward push, which takes higher pressure at the front.'],
        ['level', 'nowhere: it stays level', 'With no forward or backward acceleration, nothing tilts the surface. Vertical acceleration only changes the pressure.'],
        ['back', 'at the back wall', 'Speeding up needs a forward push on the water, which takes higher pressure at the back.'],
      ], ($) => ({ speeding: 'back', braking: 'front', steady: 'level', lift: 'level' }[$.motion])),
    ],
    level: 1,
    hints: ['The surface lies square to $\\mathbf g - \\mathbf a$.', 'Which way does the tank accelerate, if at all? Speed alone does nothing.'],
    steps: ($) => [{ speeding: 'The tank accelerates forward, so g − a leans back: the water climbs the back wall.', braking: 'The tank accelerates backward, so the water climbs the front wall.', steady: 'Steady speed is no acceleration: the surface stays level.', lift: 'Upward acceleration adds to g but has no sideways part: the surface stays level.' }[$.motion]],
    sim: { scenario: 'rest', setup(s, $) { Object.assign(s, { mode: 'linear', fluid: 'water', ax: { speeding: 3, braking: -3, steady: 0, lift: 0 }[$.motion], az: $.motion === 'lift' ? 3 : 0 }); }, read: (c) => ({ wall: c.back - c.front > 1e-9 ? 'back' : c.front - c.back > 1e-9 ? 'front' : 'level' }) },
    cases: [kase('Speeding up', { motion: 'speeding' }, { wall: 'back' })],
  }),

  problem({
    id: 'u2.7.gm',
    title: 'A barge’s metacentric height',
    exam: 'u2',
    ch: '2.3',
    lab: 'float',
    src: 'Flux, written for the Floating lab',
    topics: ['stability'],
    principles: ['stability'],
    vars: { b: choice(['2.5', '2.5 m'], ['3', '3 m'], ['4', '4 m']), KG: choice(['1', '1.0 m'], ['1.3', '1.3 m']) },
    text: (T) => `A box barge ${T.b} wide and 6 m long has a mass of 12 t and floats in fresh water. Its centre of gravity is ${T.KG} above the keel. What is its metacentric height GM, in m?`,
    parts: [num('gm', ($) => barGM($), 'm', { label: 'GM', abs: 0.005 })],
    level: 2,
    hints: ['Find the draft from the displaced volume, then KB = d/2.', 'BM = I_wp/V_sub with I_wp = Lb³/12; GM = KB + BM − KG.'],
    steps: ($) => [String.raw`$d = ${(12 / (6 * Number($.b))).toFixed(3)}$ m, $\overline{BM} = b^2/12d = ${(Number($.b) ** 2 / (12 * (12 / (6 * Number($.b))))).toFixed(3)}$ m`, String.raw`$\overline{GM} = ${Number(barGM($).toPrecision(3))}$ m`],
    sim: { scenario: 'wide', setup(s, $) { Object.assign(s, { b: Number($.b), KG: Number($.KG) }); }, read: (c) => ({ gm: c.GM }) },
    cases: [kase('3 m, KG 1.0', { b: '3', KG: '1' }, { gm: 0.4583 })],
  }),

  problem({
    id: 'u2.8.g-above-b',
    title: 'G above B',
    exam: 'u2',
    ch: '2.3',
    kind: 'conceptual',
    lab: 'float',
    src: 'Flux, written for the Floating lab',
    topics: ['stability'],
    principles: ['stability'],
    vars: { boat: choice(['wide', 'a barge 4 m wide with G 1.5 m above the keel'], ['narrow', 'a barge 1.5 m wide with G 1.0 m above the keel']) },
    text: (T) => `The 12 t, 6 m box is built as ${T.boat}. In both cases G is above B. Does it float upright?`,
    parts: [
      pick('a', 'upright', [
        ['no', 'no', 'The metacentre is below G: heeling makes the buoyancy turn it further.'],
        ['yes', 'yes', 'The metacentre is above G, so heeling swings buoyancy to right it.'],
      ], ($) => ($.boat === 'wide' ? 'yes' : 'no')),
    ],
    level: 2,
    hints: ['G above B is not the test.', 'Compare KM = KB + b²/12d with KG.'],
    steps: ($) => [$.boat === 'wide' ? 'KM = 2.92 m > KG = 1.5 m: stable.' : 'KM = 0.81 m < KG = 1.0 m: it capsizes.'],
    sim: { scenario: 'wide', setup(s, $) { Object.assign(s, $.boat === 'wide' ? { b: 4, KG: 1.5 } : { b: 1.5, KG: 1 }); }, read: (c) => ({ a: c.stable ? 'yes' : 'no' }) },
    cases: [kase('narrow', { boat: 'narrow' }, { a: 'no' })],
  }),

  // --- New Unit 2 problems (11 problems -> 19 total) ---
  problem({
    id: 'u2.9.utube-mercury',
    title: 'Mercury U-tube reading',
    exam: 'u2',
    ch: '2.1',
    lab: 'manometer',
    src: 'Flux, written for the Manometer lab',
    topics: ['manometer'],
    principles: ['manometer'],
    vars: { pKpa: range(8, 24, 4, 'kPa'), h1: range(0.15, 0.45, 0.1, 'm') },
    text: (T) => `A water tank ($\\rho_1 = 998$ kg/m³) at gauge pressure ${T.pKpa} connects to a vertical mercury U-tube ($\\rho_2 = 13534$ kg/m³). The water-mercury interface lies ${T.h1} below the tank tap. Find the vertical mercury rise $h_2$ in cm.`,
    parts: [num('h2', ($) => manometerBalance({ pGauge: $.pKpa * 1000, rho1: 998, h1: $.h1, rho2: 13534, thetaDeg: 90 }).h2 * 100, 'cm', { label: 'rise h₂' })],
    level: 1,
    hints: ['Walk from the tank down h₁ in water, across mercury, and up h₂ to air.', 'h₂ = (p_tank + ρ₁gh₁)/(ρ₂g), then convert m to cm.'],
    steps: ($, sig) => {
      const r = manometerBalance({ pGauge: $.pKpa * 1000, rho1: 998, h1: $.h1, rho2: 13534, thetaDeg: 90 });
      return [String.raw`$p_{\text{int}} = ${sig(r.pInterface / 1000)}$ kPa, $h_2 = ${sig(r.h2 * 100)}$ cm.`];
    },
    sim: { scenario: 'water-hg', setup(s, $) { Object.assign(s, { pKpa: $.pKpa, f1: 'water', f2: 'mercury', h1: $.h1, theta: 90 }); }, read: (c) => ({ h2: c.h2 * 100 }) },
    cases: [kase('Notes example: 15 kPa, h₁ = 0.25 m', { pKpa: 15, h1: 0.25 }, { h2: 13.14 })],
  }),

  problem({
    id: 'u2.10.inclined-oil',
    title: 'Inclined manometer reading',
    exam: 'u2',
    ch: '2.1',
    lab: 'manometer',
    src: 'Flux, written for the Manometer lab',
    topics: ['manometer'],
    principles: ['manometer'],
    vars: { pKpa: choice([0.4, '0.4 kPa'], [0.8, '0.8 kPa'], [1.2, '1.2 kPa']), theta: choice([20, '20°'], [30, '30°'], [45, '45°']) },
    text: (T) => `An air duct ($\\rho_1 = 1.2$ kg/m³) at gauge pressure ${T.pKpa} connects to an inclined oil manometer ($\\rho_2 = 860$ kg/m³, $h_1 = 0.05$ m) tilted at ${T.theta} from horizontal. Find (a) vertical rise $h_2$ in cm and (b) slant tube reading $L_2$ in cm.`,
    parts: [
      num('h2', ($) => manometerBalance({ pGauge: Number($.pKpa) * 1000, rho1: 1.2, h1: 0.05, rho2: 860, thetaDeg: Number($.theta) }).h2 * 100, 'cm', { label: 'vertical h₂' }),
      num('L2', ($) => manometerBalance({ pGauge: Number($.pKpa) * 1000, rho1: 1.2, h1: 0.05, rho2: 860, thetaDeg: Number($.theta) }).L2 * 100, 'cm', { label: 'slant L₂' }),
    ],
    level: 2,
    hints: ['Balance vertical height h₂ first using hydrostatic pressure.', 'Slant reading along the tube is L₂ = h₂ / sin θ.'],
    steps: ($, sig) => {
      const r = manometerBalance({ pGauge: Number($.pKpa) * 1000, rho1: 1.2, h1: 0.05, rho2: 860, thetaDeg: Number($.theta) });
      return [String.raw`$h_2 = ${sig(r.h2 * 100)}$ cm.`, String.raw`$L_2 = h_2/\sin(${$.theta}^\circ) = ${sig(r.L2 * 100)}$ cm.`];
    },
    sim: { scenario: 'air-oil', setup(s, $) { Object.assign(s, { pKpa: Number($.pKpa), f1: 'air', f2: 'oil', h1: 0.05, theta: Number($.theta) }); }, read: (c) => ({ h2: c.h2 * 100, L2: c.L2 * 100 }) },
    cases: [kase('Notes example: 0.8 kPa, 30°', { pKpa: 0.8, theta: 30 }, { h2: 9.489, L2: 18.98 })],
  }),

  problem({
    id: 'u2.11.stacked-fluids',
    title: 'Pressure under three stacked liquids',
    exam: 'u2',
    ch: '2.1',
    lab: 'manometer',
    src: 'Flux, written for the Manometer lab',
    topics: ['manometer'],
    principles: ['manometer'],
    vars: { hOil: range(1, 2.5, 0.5, 'm'), hWater: range(1, 3, 0.5, 'm') },
    text: (T) => `An open tank ($p_{\\text{atm}} = 101.325$ kPa) holds ${T.hOil} of light oil ($\\rho = 860$ kg/m³), floating on ${T.hWater} of water ($\\rho = 998$ kg/m³), resting over 0.4 m of mercury ($\\rho = 13534$ kg/m³). Find (a) the gauge pressure at the oil-water boundary and (b) the absolute pressure on the tank bottom, both in kPa.`,
    parts: [
      num('pInt', ($) => (860 * 9.81 * $.hOil) / 1000, 'kPa', { label: 'interface gauge p' }),
      num('pBot', ($) => multiFluidColumn([{ rho: 860, h: $.hOil, name: 'oil' }, { rho: 998, h: $.hWater, name: 'water' }, { rho: 13534, h: 0.4, name: 'mercury' }], 101325).pBottom / 1000, 'kPa', { label: 'bottom absolute p' }),
    ],
    level: 2,
    hints: ['Gauge pressure at the oil-water boundary is just ρ_oil g h_oil.', 'Add ρ_water g h_water, ρ_hg g (0.4 m), and p_atm = 101.325 kPa for bottom absolute pressure.'],
    steps: ($, sig) => {
      const r = multiFluidColumn([{ rho: 860, h: $.hOil, name: 'oil' }, { rho: 998, h: $.hWater, name: 'water' }, { rho: 13534, h: 0.4, name: 'mercury' }], 101325);
      return [String.raw`Oil layer: ${sig((860 * 9.81 * $.hOil) / 1000)} kPa.`, String.raw`Bottom absolute: ${sig(r.pBottom / 1000)} kPa.`];
    },
    second: ($) => {
      const r = multiFluidColumn([{ rho: 860, h: $.hOil, name: 'oil' }, { rho: 998, h: $.hWater, name: 'water' }, { rho: 13534, h: 0.4, name: 'mercury' }], 101325);
      return { pInt: (r.profile[1].p - 101325) / 1000, pBot: r.pSlices / 1000 };
    },
    cases: [kase('1.5 m oil, 2 m water, 0.4 m mercury', { hOil: 1.5, hWater: 2 }, { pInt: 12.65, pBot: 186.7 })],
  }),

  problem({
    id: 'u2.12.inclined-why',
    title: 'Why tilt a manometer?',
    exam: 'u2',
    ch: '2.1',
    kind: 'conceptual',
    lab: 'manometer',
    src: 'Flux, written for the Manometer lab',
    topics: ['manometer'],
    principles: ['manometer'],
    vars: { angle: choice(['20', '20°'], ['30', '30°']) },
    text: (T) => `An engineer tilts a manometer’s open leg down to ${T.angle} from horizontal to measure a small air-duct pressure. What changes compared with a vertical tube?`,
    parts: [
      pick('ans', 'effect of tilting', [
        ['same', 'both vertical height h₂ and slant length L₂ stay unchanged', 'The slant path is longer than its vertical projection: L₂ = h₂/sin θ.'],
        ['longer', 'vertical height h₂ stays the same; slant reading L₂ stretches by 1/sin θ', 'Hydrostatics still fixes h₂ = Δp/(ρg), so tilting purely magnifies the visible scale length.'],
        ['higher', 'vertical height h₂ increases by 1/sin θ', 'Pressure depends only on vertical elevation difference, never tube length.'],
      ], () => 'longer'),
    ],
    level: 1,
    hints: ['Does Δp = ρgh depend on tube angle?', 'Relate vertical rise h₂ to tube length L₂.'],
    steps: () => ['Pressure depends only on vertical height h₂. Tilting lengthens the visible column L₂ = h₂/sin θ.'],
    second: () => ({ ans: 'longer' }),
    cases: [kase('30 degree tilt', { angle: '30' }, { ans: 'longer' })],
  }),

  problem({
    id: 'u2.13.gate-hinge-moment',
    title: 'Latch force on a top-hinged gate',
    exam: 'u2',
    ch: '2.2',
    lab: 'gate',
    src: 'Flux, written for the Gate lab',
    topics: ['hydrostatic-force', 'center-of-pressure'],
    principles: ['center-of-pressure'],
    vars: { d: range(1, 4, 1, 'm'), L: choice([2, '2 m'], [3, '3 m']) },
    text: (T) => `A vertical rectangular gate ${T.L} tall and 1 m wide holds fresh water ($\\rho = 998$ kg/m³), with its top edge ${T.d} below the surface. It is hinged at the top and latched at the bottom. Find (a) total water force F in kN and (b) bottom latch force in kN.`,
    parts: [
      num('F', ($) => gateForce({ rho: 998, d: $.d, L: Number($.L), b: 1, theta: 90, g: G }).F / 1000, 'kN', { label: 'total force' }),
      num('hold', ($) => gateForce({ rho: 998, d: $.d, L: Number($.L), b: 1, theta: 90, g: G }).hold / 1000, 'kN', { label: 'latch force' }),
    ],
    level: 3,
    hints: ['Find F at the centroid and y_cp = y_c + L²/(12 y_c).', 'Take moments about the top hinge: F_hold · L = F · (y_cp − d).'],
    steps: ($, sig) => {
      const g = gateForce({ rho: 998, d: $.d, L: Number($.L), b: 1, theta: 90, g: G });
      return [String.raw`$F = ${sig(g.F / 1000)}$ kN at $y_{cp} = ${sig(g.ycp)}$ m.`, String.raw`Latch $= F(y_{cp}-d)/L = ${sig(g.hold / 1000)}$ kN.`];
    },
    sim: { scenario: 'surface', setup(s, $) { Object.assign(s, { fluid: 'water', d: $.d, L: Number($.L), b: 1, theta: 90 }); }, read: (c) => ({ F: c.F / 1000, hold: c.hold / 1000 }) },
    cases: [kase('Notes example: d = 3 m, L = 2 m', { d: 3, L: 2 }, { F: 78.32, hold: 42.42 })],
  }),

  problem({
    id: 'u2.14.surface-gate-third',
    title: 'Vertical gate starting at the surface',
    exam: 'u2',
    ch: '2.2',
    lab: 'gate',
    src: 'Flux, written for the Gate lab',
    topics: ['hydrostatic-force', 'center-of-pressure'],
    principles: ['center-of-pressure'],
    vars: { L: range(1.5, 4.5, 0.5, 'm'), b: range(1, 3, 0.5, 'm') },
    text: (T) => `A vertical dam gate ${T.L} tall and ${T.b} wide has its top edge flush with the water surface ($d = 0$ m). Find (a) the resultant force in kN and (b) the depth where it acts in m.`,
    parts: [
      num('F', ($) => gateForce({ rho: 998, d: 0, L: $.L, b: $.b, theta: 90, g: G }).F / 1000, 'kN', { label: 'force' }),
      num('hcp', ($) => (2 / 3) * $.L, 'm', { label: 'depth h_cp' }),
    ],
    level: 2,
    hints: ['At the surface, the pressure distribution is a triangle starting at zero.', 'The centroid of a triangle is two-thirds of the way down from the apex.'],
    steps: ($, sig) => {
      const g = gateForce({ rho: 998, d: 0, L: $.L, b: $.b, theta: 90, g: G });
      return [String.raw`$F = \tfrac12\rho g L^2 b = ${sig(g.F / 1000)}$ kN.`, String.raw`$h_{cp} = \frac{2}{3}L = ${sig((2 / 3) * $.L)}$ m.`];
    },
    sim: { scenario: 'surface', setup(s, $) { Object.assign(s, { fluid: 'water', d: 0, L: $.L, b: $.b, theta: 90 }); }, read: (c) => ({ F: c.F / 1000, hcp: c.hcp }) },
    cases: [kase('2 m by 1 m at surface', { L: 2, b: 1 }, { F: 19.58, hcp: 1.333 })],
  }),

  problem({
    id: 'u2.15.max-kg',
    title: 'Maximum safe center of gravity',
    exam: 'u2',
    ch: '2.3',
    lab: 'float',
    src: 'Flux, written for the Floating lab',
    topics: ['stability'],
    principles: ['stability'],
    vars: { b: choice([2, '2.0 m'], [3, '3.0 m'], [4, '4.0 m']) },
    text: (T) => `The 12 t, 6 m long box barge is ${T.b} wide and floats in fresh water. Find (a) its draft $d$ and (b) the highest $KG$ it can have and still stay marginally stable ($GM = 0$).`,
    parts: [
      num('d', ($) => BARGE.m / (BARGE.rho * Number($.b) * BARGE.L), 'm', { label: 'draft' }),
      num('kgMax', ($) => {
        const d = BARGE.m / (BARGE.rho * Number($.b) * BARGE.L);
        return d / 2 + (Number($.b) ** 2) / (12 * d);
      }, 'm', { label: 'max KG' }),
    ],
    level: 3,
    hints: ['Marginal stability happens when KG = KM = KB + BM.', 'Draft comes from displaced volume V = m/ρ = b L d.'],
    steps: ($, sig) => {
      const b = Number($.b);
      const d = BARGE.m / (BARGE.rho * b * BARGE.L);
      const km = d / 2 + (b * b) / (12 * d);
      return [String.raw`$d = 12/(6\times ${b}) = ${sig(d)}$ m.`, String.raw`$KG_{\max} = KM = d/2 + b^2/(12d) = ${sig(km)}$ m.`];
    },
    second: ($) => {
      const b = Number($.b);
      const d = BARGE.m / (BARGE.rho * b * BARGE.L);
      return { d, kgMax: d / 2 + (b * b * b * BARGE.L) / (12 * 12) };
    },
    cases: [kase('Wide 4 m barge', { b: 4 }, { d: 0.5, kgMax: 2.917 })],
  }),

  problem({
    id: 'u2.16.lift-tilt',
    title: 'Accelerating truck inside an elevator',
    exam: 'u2',
    ch: '2.4',
    lab: 'rigid-tank',
    src: 'Flux, written for the Accelerating tank lab',
    topics: ['rigid-body'],
    principles: ['rigid-body-pressure'],
    vars: { ax: choice([3, '3 m/s²'], [4, '4 m/s²']), az: choice([2, '2 m/s²'], [3, '3 m/s²']) },
    text: (T) => `An open water tank accelerates forward at ${T.ax} while simultaneously accelerating upward at ${T.az} in a freight lift. Find (a) the surface tilt angle from horizontal in degrees and (b) the back-wall rise in a 1 m long tank in cm.`,
    parts: [
      num('deg', ($) => (Math.atan(Number($.ax) / (G + Number($.az))) * 180) / Math.PI, '°', { label: 'tilt angle' }),
      num('rise', ($) => (Number($.ax) / (G + Number($.az))) * 50, 'cm', { label: 'back-wall rise' }),
    ],
    level: 3,
    hints: ['Upward acceleration adds directly to gravity: effective g is g + a_z.', 'tan θ = aₓ / (g + a_z), and rise = (L/2) tan θ.'],
    steps: ($, sig) => {
      const slope = Number($.ax) / (G + Number($.az));
      return [String.raw`$\tan\theta = ${$.ax}/(9.81+${$.az}) = ${sig(slope)} \implies \theta = ${sig((Math.atan(slope) * 180) / Math.PI)}^\circ$.`, String.raw`Rise $= 50\times ${sig(slope)} = ${sig(50 * slope)}$ cm.`];
    },
    sim: { scenario: 'lift', setup(s, $) { Object.assign(s, { mode: 'linear', fluid: 'water', ax: Number($.ax), az: Number($.az) }); }, read: (c) => ({ deg: c.angle, rise: c.rise * 100 }) },
    cases: [kase('Lift scenario: ax=3, az=3', { ax: 3, az: 3 }, { deg: 13.17, rise: 11.71 })],
  }),

  problem({
    id: 'u2.17.paradox-shape',
    title: 'Hydrostatic paradox',
    exam: 'u2',
    ch: '2.1',
    kind: 'conceptual',
    lab: 'manometer',
    src: 'Flux, written for the Manometer lab',
    topics: ['manometer'],
    principles: ['manometer'],
    vars: { shape: choice(['cone', 'a wide funnel narrowing to a small base'], ['pipe', 'a thin vertical standpipe'], ['barrel', 'a wide straight drum']) },
    text: (T) => `Three open containers (${T.shape}, plus two others) all have the same base area of 0.1 m² and are filled with water to the same vertical height of 2.0 m. How does the pressure force on the base of your container compare with the others?`,
    parts: [
      pick('ans', 'base pressure force', [
        ['same', 'identical across all three containers', 'Static pressure depends only on fluid density and vertical depth h, so p = ρgh and F = pA match.'],
        ['weight', 'equal to the weight of water inside that container', 'Slanted side walls carry part of the vertical weight (upward or downward), so F_base ≠ W_water except in straight walls.'],
        ['bigger', 'larger in the widest vessel at the top', 'Width above the base does not change the vertical hydrostatic column height h.'],
      ], () => 'same'),
    ],
    level: 1,
    hints: ['Write p = ρgh for the bottom surface.', 'Does vessel width above the floor enter p = ρgh?'],
    steps: () => ['All three bases sit 2.0 m under open water, so p = 19.6 kPa and F = 1.96 kN on every base.'],
    second: () => ({ ans: 'same' }),
    cases: [kase('Funnel case', { shape: 'cone' }, { ans: 'same' })],
  }),

  problem({
    id: 'u2.18.submerged-vs-float',
    title: 'Stability of a submerged drone',
    exam: 'u2',
    ch: '2.3',
    kind: 'conceptual',
    lab: 'float',
    src: 'Flux, written for the Floating lab',
    topics: ['stability'],
    principles: ['stability'],
    vars: { pos: choice(['below', 'below B'], ['above', 'above B']) },
    text: (T) => `A completely submerged underwater glider has its center of gravity G ${T.pos}. What happens if a wave rolls it slightly?`,
    parts: [
      pick('ans', 'submerged stability', [
        ['never', 'it always rights itself regardless of G', 'Buoyancy creates a restoring couple only when G sits below B.'],
        ['yes', 'it rights itself because G is below B', 'With zero waterplane area, M coincides with B; G below B produces a restoring torque.'],
        ['no', 'it rolls over because G is above B', 'With zero waterplane area, BM = 0 and M = B, so G above B is unstable.'],
      ], ($) => ($.pos === 'below' ? 'yes' : 'no')),
    ],
    level: 2,
    hints: ['What is the waterplane moment of inertia I_wp for a fully submerged body?', 'When BM = 0, where does M sit?'],
    steps: ($) => [$.pos === 'below' ? 'BM = 0 so M = B; G below B gives GM > 0 (stable).' : 'BM = 0 so M = B; G above B gives GM < 0 (unstable).'],
    second: ($) => ({ ans: $.pos === 'below' ? 'yes' : 'no' }),
    cases: [kase('G below B', { pos: 'below' }, { ans: 'yes' })],
  }),

  problem({
    id: 'u2.19.spin-spill',
    title: 'Will the spinning tank touch dry bottom?',
    exam: 'u2',
    ch: '2.4',
    kind: 'conceptual',
    lab: 'rigid-tank',
    src: 'Flux, written for the Accelerating tank lab',
    topics: ['rigid-body', 'rigid-body-spin'],
    principles: ['rigid-body-pressure'],
    vars: { factor: choice(['double', 'double ω from 4 rad/s to 8 rad/s'], ['half', 'halve ω from 8 rad/s to 4 rad/s']) },
    text: (T) => `In a spinning round tank of radius 0.3 m (depth 0.45 m at rest), you ${T.factor}. How does the center dip change?`,
    parts: [
      pick('ans', 'change in dip', [
        ['2x', 'it changes by a factor of 2', 'The paraboloid scales with ω², not linearly with ω.'],
        ['4x', 'it grows 4 times deeper', 'z ∝ ω²r²: doubling ω multiplies the dip by 2² = 4.'],
        ['quarter', 'it shrinks to one quarter', 'Halving ω multiplies the dip by (1/2)² = 1/4.'],
      ], ($) => ($.factor === 'double' ? '4x' : 'quarter')),
    ],
    level: 2,
    hints: ['Check the exponent on ω in z(r) = z₀ + ω²r²/(2g).', 'Compute the ratio (ω₂/ω₁)².'],
    steps: ($) => [$.factor === 'double' ? 'Dip ∝ ω², so 2× ω gives 4× dip.' : 'Dip ∝ ω², so ½× ω gives ¼× dip.'],
    second: ($) => ({ ans: $.factor === 'double' ? '4x' : 'quarter' }),
    cases: [kase('Double omega', { factor: 'double' }, { ans: '4x' })],
  }),
];

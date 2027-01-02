/**
 * Unit 4 bank: Euler across bends, Bernoulli, EGL/HGL, cavitation, and flow meters.
 * Preserves existing ids u3.4.bend-pressure, u3.5.which-wall, u3.6.inner-speed verbatim (19 total).
 */
import { bendPressure } from '@flux/subjects/mechanics/flowfields.js';
import { bernoulliProfile, flowMeter } from '@flux/subjects/mechanics/eml3015-bernoulli.js';
import { choice, kase, num, problem, range } from '../kit.js';

const RHO = { water: 998, air: 1.2 };
const bendVars = () => ({ fluid: choice(['water', 'water'], ['air', 'air']), V: range(1, 4, 0.5, 'm/s'), R: range(0.3, 1, 0.1, 'm'), w: range(0.1, 0.2, 0.05, 'm') });
const bendSetup = (s, $) => Object.assign(s, { fluid: $.fluid, V: $.V, R: $.R, w: $.w, profile: 'vortex' });
const bendOf = ($) => bendPressure({ rho: RHO[$.fluid] ?? 998, V: $.V, R: $.R, w: $.w, profile: 'vortex' });
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

export default [
  // --- Preserved legacy ids moved cleanly from u3 -> u4 ---
  problem({
    id: 'u3.4.bend-pressure',
    title: 'Pressure across a bend',
    exam: 'u4',
    ch: '4.1',
    lab: 'bend',
    src: 'Flux, written for the Bend lab',
    topics: ['euler'],
    principles: ['euler-normal'],
    vars: bendVars(),
    text: (T) => String.raw`${T.fluid} flows round a bend with centre-line radius ${T.R}, channel width ${T.w}, and mean speed ${T.V} as a free vortex ($u = K/r$). Find outer minus inner wall pressure in Pa.`,
    parts: [num('dp', ($) => bendOf($).dp, 'Pa', { label: 'Δp' })],
    level: 3,
    hints: ['Find K from Vw = K ln(r₂/r₁) with r₁ = R − w/2 and r₂ = R + w/2.', 'Δp = ½ρK²(1/r₁² − 1/r₂²).'],
    steps: ($, sig) => [String.raw`$\Delta p = ${sig(bendOf($).dp)}$ Pa.`],
    sim: { scenario: 'elbow', setup: bendSetup, read: (c) => ({ dp: c.dp }) },
    cases: [kase('Water elbow, 2 m/s, R = 0.3 m, w = 0.2 m', { fluid: 'water', V: 2, R: 0.3, w: 0.2 }, { dp: 3116 })],
  }),

  problem({
    id: 'u3.5.which-wall',
    title: 'Which wall feels higher pressure?',
    exam: 'u4',
    ch: '4.1',
    kind: 'conceptual',
    lab: 'bend',
    src: 'Flux, written for the Bend lab',
    topics: ['euler'],
    principles: ['euler-normal'],
    vars: { ask: choice(['pressure', 'pressure'], ['speed', 'speed']) },
    text: (T) => `Water rounds a frictionless horizontal bend as a free vortex. On which wall is the ${T.ask} higher?`,
    parts: [
      pick('wall', 'higher wall', [
        ['outer', 'the outer wall', 'Centripetal push requires higher pressure outward: ∂p/∂r = ρu²/r > 0.'],
        ['inner', 'the inner wall', 'In a free vortex u = K/r, so speed is highest at the smallest radius.'],
        ['same', 'equal on both walls', 'Curved streamlines cannot balance without a radial pressure gradient.'],
      ], ($) => ($.ask === 'pressure' ? 'outer' : 'inner')),
    ],
    level: 1,
    hints: ['Apply Euler normal to streamlines: ∂p/∂r = ρu²/r.', 'Apply free vortex law u = K/r.'],
    steps: ($) => [$.ask === 'pressure' ? 'Pressure rises outward.' : 'Speed rises inward.'],
    sim: { scenario: 'elbow', setup(s) { Object.assign(s, { fluid: 'water', V: 2, R: 0.3, w: 0.2, profile: 'vortex' }); }, read: (c, s, $) => ({ wall: $.ask === 'pressure' ? 'outer' : 'inner' }) },
    cases: [kase('Ask pressure', { ask: 'pressure' }, { wall: 'outer' })],
  }),

  problem({
    id: 'u3.6.inner-speed',
    title: 'Speed on the inside wall',
    exam: 'u4',
    ch: '4.1',
    lab: 'bend',
    src: 'Flux, written for the Bend lab',
    topics: ['euler'],
    principles: ['euler-normal'],
    vars: bendVars(),
    text: (T) => String.raw`${T.fluid} rounds a free-vortex bend with mean speed ${T.V}, centre-line radius ${T.R}, and width ${T.w}. Find the speed at the inner wall in m/s.`,
    parts: [num('u1', ($) => bendOf($).uIn, 'm/s', { label: 'inner speed' })],
    level: 2,
    hints: ['Use K = Vw / ln(r₂/r₁).', 'u_in = K / r₁ with r₁ = R − w/2.'],
    steps: ($, sig) => [String.raw`$u_{\text{in}} = ${sig(bendOf($).uIn)}$ m/s.`],
    sim: { scenario: 'elbow', setup: bendSetup, read: (c) => ({ u1: c.uIn }) },
    cases: [kase('Water elbow 2 m/s', { fluid: 'water', V: 2, R: 0.3, w: 0.2 }, { u1: 2.885 })],
  }),

  // --- 16 new Unit 4 problems ---
  problem({
    id: 'u4.1.egl-head',
    title: 'Total head (EGL) in a pipe',
    exam: 'u4',
    ch: '4.2',
    lab: 'bernoulli',
    src: 'Flux, written for the Bernoulli lab',
    topics: ['bernoulli'],
    principles: ['bernoulli'],
    vars: { p1Kpa: range(100, 180, 40, 'kPa'), QLs: choice([35, '35 L/s'], [50, '50 L/s']) },
    text: (T) => `Water (ρ = 998 kg/m³) flows at ${T.QLs} in a 12 cm pipe at elevation z₁ = 0 m with inlet pressure ${T.p1Kpa} abs. Find (a) the inlet speed v₁ in m/s and (b) the total head EGL in m.`,
    parts: [
      num('v1', ($) => bernoulliProfile({ Q: Number($.QLs) / 1000, p1Abs: $.p1Kpa * 1000, d1: 0.12 }).stations[0].v, 'm/s', { label: 'v₁' }),
      num('egl', ($) => bernoulliProfile({ Q: Number($.QLs) / 1000, p1Abs: $.p1Kpa * 1000, d1: 0.12 }).H0, 'm', { label: 'EGL' }),
    ],
    level: 1,
    hints: ['Compute v₁ = Q/A₁ with d₁ = 0.12 m.', 'Add pressure head p₁/(ρg) and velocity head v₁²/(2g).'],
    steps: ($, sig) => {
      const r = bernoulliProfile({ Q: Number($.QLs) / 1000, p1Abs: $.p1Kpa * 1000, d1: 0.12 });
      return [String.raw`$v_1 = ${sig(r.stations[0].v)}$ m/s, $\text{EGL} = ${sig(r.H0)}$ m.`];
    },
    sim: { scenario: 'normal', setup(s, $) { Object.assign(s, { QLs: Number($.QLs), p1Kpa: $.p1Kpa, z2: 1.5, d2Cm: 6 }); }, read: (c) => ({ v1: c.stations[0].v, egl: c.H0 }) },
    cases: [kase('35 L/s, 140 kPa', { p1Kpa: 140, QLs: 35 }, { v1: 3.095, egl: 14.79 })],
  }),

  problem({
    id: 'u4.2.throat-pressure',
    title: 'Pressure drop in a raised constriction',
    exam: 'u4',
    ch: '4.2',
    lab: 'bernoulli',
    src: 'Flux, written for the Bernoulli lab',
    topics: ['bernoulli'],
    principles: ['bernoulli'],
    vars: { z2: range(0.5, 3.0, 0.5, 'm'), d2Cm: choice([6, '6 cm'], [8, '8 cm']) },
    text: (T) => `Water enters a 12 cm pipe at 30 L/s, z₁ = 0 m, p₁ = 180 kPa abs, and flows up to a ${T.d2Cm} throat at elevation z₂ = ${T.z2}. Find (a) throat speed v₂ in m/s and (b) throat absolute pressure p₂ in kPa.`,
    parts: [
      num('v2', ($) => bernoulliProfile({ Q: 0.03, p1Abs: 180000, z1: 0, d1: 0.12, z2: $.z2, d2: Number($.d2Cm) / 100 }).stations[1].v, 'm/s', { label: 'v₂' }),
      num('p2', ($) => bernoulliProfile({ Q: 0.03, p1Abs: 180000, z1: 0, d1: 0.12, z2: $.z2, d2: Number($.d2Cm) / 100 }).stations[1].pAbs / 1000, 'kPa', { label: 'p₂ abs' }),
    ],
    level: 2,
    hints: ['Find v₂ from continuity A₁v₁ = A₂v₂.', 'Subtract z₂ and v₂²/(2g) from the constant EGL to get p₂/(ρg).'],
    steps: ($, sig) => {
      const r = bernoulliProfile({ Q: 0.03, p1Abs: 180000, z1: 0, d1: 0.12, z2: $.z2, d2: Number($.d2Cm) / 100 });
      return [String.raw`$v_2 = ${sig(r.stations[1].v)}$ m/s, $p_2 = ${sig(r.stations[1].pAbs / 1000)}$ kPa abs.`];
    },
    sim: { scenario: 'normal', setup(s, $) { Object.assign(s, { QLs: 30, p1Kpa: 180, z2: $.z2, d2Cm: Number($.d2Cm) }); }, read: (c) => ({ v2: c.stations[1].v, p2: c.stations[1].pAbs / 1000 }) },
    cases: [kase('Notes example: 6 cm throat at 1.5 m', { z2: 1.5, d2Cm: 6 }, { v2: 10.61, p2: 112.6 })],
  }),

  problem({
    id: 'u4.3.cavitation-check',
    title: 'When does a constriction cavitate?',
    exam: 'u4',
    ch: '4.2',
    kind: 'conceptual',
    lab: 'bernoulli',
    src: 'Flux, written for the Bernoulli lab',
    topics: ['bernoulli'],
    principles: ['bernoulli'],
    vars: { cond: choice(['vap', 'absolute pressure drops to vapor pressure (2.34 kPa)'], ['zero', 'gauge pressure drops just below zero'], ['vel', 'speed exceeds 10 m/s']) },
    text: (T) => `Cold water flows steadily through a pipe throat. Does cavitation begin as soon as ${T.cond}?`,
    parts: [
      pick('ans', 'cavitates?', [
        ['yes', 'yes, water flashes into vapor bubbles', 'Cavitation happens whenever local p_abs reaches vapor pressure p_v.'],
        ['no', 'no, that condition alone is not enough', 'Sub-atmospheric gauge pressure or high speed alone stays liquid if p_abs > p_v.'],
      ], ($) => ($.cond === 'vap' ? 'yes' : 'no')),
    ],
    level: 2,
    hints: ['Cavitation depends on absolute pressure compared with vapor pressure p_v.', 'Zero gauge pressure is still 101.3 kPa abs.'],
    steps: ($) => [$.cond === 'vap' ? 'Yes: p_abs ≤ p_v triggers boiling.' : 'No: compare p_abs with p_v = 2.34 kPa.'],
    second: ($) => ({ ans: $.cond === 'vap' ? 'yes' : 'no' }),
    cases: [kase('Vapor pressure', { cond: 'vap' }, { ans: 'yes' })],
  }),

  problem({
    id: 'u4.4.egl-vs-hgl',
    title: 'Gap between EGL and HGL',
    exam: 'u4',
    ch: '4.2',
    kind: 'conceptual',
    lab: 'bernoulli',
    src: 'Flux, written for the Bernoulli lab',
    topics: ['bernoulli'],
    principles: ['bernoulli'],
    vars: { q: choice(['gap', 'the vertical gap EGL − HGL'], ['inviscid', 'the slope of EGL in frictionless flow']) },
    text: (T) => `In steady frictionless pipe flow, what equals ${T.q}?`,
    parts: [
      pick('ans', 'answer', [
        ['vhead', 'velocity head v²/(2g)', 'EGL includes kinetic energy head while HGL stops at z + p/(ρg).'],
        ['zero', 'zero (flat horizontal line)', 'With no friction or shaft work, total mechanical energy head stays constant.'],
        ['phead', 'pressure head p/(ρg)', 'Pressure head lies between pipe elevation z and HGL, not HGL and EGL.'],
      ], ($) => ($.q === 'gap' ? 'vhead' : 'zero')),
    ],
    level: 1,
    hints: ['Compare EGL = z + p/(ρg) + v²/(2g) with HGL = z + p/(ρg).', 'Ask whether total head drops without friction.'],
    steps: ($) => [$.q === 'gap' ? 'EGL − HGL = v²/(2g).' : 'Without losses, EGL is horizontal (slope 0).'],
    second: ($) => ({ ans: $.q === 'gap' ? 'vhead' : 'zero' }),
    cases: [kase('Gap question', { q: 'gap' }, { ans: 'vhead' })],
  }),

  problem({
    id: 'u4.5.venturi-dp',
    title: 'Venturi pressure drop',
    exam: 'u4',
    ch: '4.3',
    lab: 'flowmeter',
    src: 'Flux, written for the Flow meters lab',
    topics: ['flowmeter'],
    principles: ['flowmeter'],
    vars: { QLs: range(10, 25, 5, 'L/s'), beta: choice([0.5, '0.50'], [0.6, '0.60']) },
    text: (T) => `Water (ρ = 998 kg/m³) flows at ${T.QLs} through a Venturi meter (C_d = 0.98, β = ${T.beta}) inside a 10 cm pipe. Find (a) differential pressure Δp in kPa and (b) permanent head loss in m.`,
    parts: [
      num('dp', ($) => flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: $.QLs / 1000 }).dp / 1000, 'kPa', { label: 'Δp' }),
      num('loss', ($) => flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: $.QLs / 1000 }).lossPermanent, 'm', { label: 'permanent loss' }),
    ],
    level: 2,
    hints: ['Solve Q = C_d A₂ √(2Δp / [ρ(1 − β⁴)]) for Δp.', 'Permanent loss is 12% of Δp/(ρg) for this Venturi.'],
    steps: ($, sig) => {
      const r = flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: $.QLs / 1000 });
      return [String.raw`$\Delta p = ${sig(r.dp / 1000)}$ kPa, loss $= ${sig(r.lossPermanent)}$ m.`];
    },
    sim: { scenario: 'venturi', setup(s, $) { Object.assign(s, { type: 'venturi', QLs: $.QLs, beta: Number($.beta) }); }, read: (c) => ({ dp: c.dp / 1000, loss: c.lossPermanent }) },
    cases: [kase('Notes example: 15 L/s, β = 0.5', { QLs: 15, beta: 0.5 }, { dp: 28.43, loss: 0.348 })],
  }),

  problem({
    id: 'u4.6.orifice-vs-venturi',
    title: 'Orifice loss penalty',
    exam: 'u4',
    ch: '4.3',
    lab: 'flowmeter',
    src: 'Flux, written for the Flow meters lab',
    topics: ['flowmeter'],
    principles: ['flowmeter'],
    vars: { QLs: choice([10, '10 L/s'], [15, '15 L/s'], [20, '20 L/s']) },
    text: (T) => `A 10 cm water pipe carries ${T.QLs} through an orifice plate (C_d = 0.62, β = 0.5). Find (a) Δp in kPa and (b) the permanent head loss in m.`,
    parts: [
      num('dp', ($) => flowMeter({ type: 'orifice', D: 0.1, beta: 0.5, Q: Number($.QLs) / 1000 }).dp / 1000, 'kPa', { label: 'Δp' }),
      num('loss', ($) => flowMeter({ type: 'orifice', D: 0.1, beta: 0.5, Q: Number($.QLs) / 1000 }).lossPermanent, 'm', { label: 'permanent loss' }),
    ],
    level: 2,
    hints: ['Lower C_d means a larger pressure drop Δp for the same Q.', 'Permanent loss ratio is 1 − β² = 0.75 of Δp/(ρg).'],
    steps: ($, sig) => {
      const r = flowMeter({ type: 'orifice', D: 0.1, beta: 0.5, Q: Number($.QLs) / 1000 });
      return [String.raw`$\Delta p = ${sig(r.dp / 1000)}$ kPa, permanent loss $= ${sig(r.lossPermanent)}$ m.`];
    },
    sim: { scenario: 'orifice', setup(s, $) { Object.assign(s, { type: 'orifice', QLs: Number($.QLs), beta: 0.5 }); }, read: (c) => ({ dp: c.dp / 1000, loss: c.lossPermanent }) },
    cases: [kase('Notes example: 15 L/s', { QLs: 15 }, { dp: 71.02, loss: 5.441 })],
  }),

  problem({
    id: 'u4.7.pitot-speed',
    title: 'Airspeed from a Pitot-static probe',
    exam: 'u4',
    ch: '4.3',
    lab: 'flowmeter',
    src: 'Flux, written for the Flow meters lab',
    topics: ['flowmeter'],
    principles: ['flowmeter'],
    vars: { dpPa: range(150, 750, 150, 'Pa') },
    text: (T) => `A Pitot-static tube on a light aircraft (air ρ = 1.2 kg/m³, C_d = 1.0) reads stagnation minus static pressure Δp = ${T.dpPa}. Find the airspeed V in m/s.`,
    parts: [num('V', ($) => Math.sqrt((2 * $.dpPa) / 1.2), 'm/s', { label: 'airspeed' })],
    level: 1,
    hints: ['Stagnation pressure adds dynamic pressure ½ρV² to static pressure.', 'Solve V = √(2Δp/ρ).'],
    steps: ($, sig) => [String.raw`$V = \sqrt{2(${$.dpPa})/1.2} = ${sig(Math.sqrt((2 * $.dpPa) / 1.2))}$ m/s.`],
    second: ($) => ({ V: flowMeter({ type: 'pitot', D: 0.1, Q: Math.sqrt((2 * $.dpPa) / 1.2) * Math.PI * 0.0025, rho: 1.2, Cd: 1 }).Qcheck / (Math.PI * 0.0025) }),
    cases: [kase('600 Pa dynamic pressure', { dpPa: 600 }, { V: 31.62 })],
  }),

  problem({
    id: 'u4.8.meter-choice',
    title: 'Choosing a flow meter for pumping cost',
    exam: 'u4',
    ch: '4.3',
    kind: 'conceptual',
    lab: 'flowmeter',
    src: 'Flux, written for the Flow meters lab',
    topics: ['flowmeter'],
    principles: ['flowmeter'],
    vars: { goal: choice(['energy', 'lowest permanent energy loss on a 24/7 water main'], ['cost', 'lowest upfront hardware cost for occasional checks']) },
    text: (T) => `Which differential flow meter best fits ${T.goal}?`,
    parts: [
      pick('ans', 'best choice', [
        ['orifice', 'orifice plate', 'Simple flat plate is cheap to install, though it wastes ~75% of Δp permanently.'],
        ['venturi', 'Venturi meter', 'Smooth diverging cone recovers pressure, wasting only ~12% of Δp.'],
        ['neither', 'neither can measure water', 'Both work well on clean liquids.'],
      ], ($) => ($.goal === 'energy' ? 'venturi' : 'orifice')),
    ],
    level: 1,
    hints: ['Compare purchase cost vs downstream turbulence losses.', 'Check the permanent loss bars in the Flow meters lab.'],
    steps: ($) => [$.goal === 'energy' ? 'Venturi minimizes long-term pumping losses.' : 'Orifice minimizes upfront hardware cost.'],
    second: ($) => ({ ans: $.goal === 'energy' ? 'venturi' : 'orifice' }),
    cases: [kase('Energy efficiency', { goal: 'energy' }, { ans: 'venturi' })],
  }),

  problem({
    id: 'u4.9.torricelli-tank',
    title: 'Jet speed from a hole in a tank',
    exam: 'u4',
    ch: '4.2',
    lab: 'bernoulli',
    src: 'Flux, written for the Bernoulli lab',
    topics: ['bernoulli'],
    principles: ['bernoulli'],
    vars: { h: range(1, 5, 1, 'm') },
    text: (T) => `A large open water tank has a small frictionless hole located ${T.h} below the water surface. Using Bernoulli from surface to jet, find the exit speed in m/s.`,
    parts: [num('v', ($) => Math.sqrt(2 * 9.81 * $.h), 'm/s', { label: 'jet speed' })],
    level: 1,
    hints: ['Both free surface and free jet are at atmospheric pressure.', 'Surface speed is negligible, so v²/(2g) = h.'],
    steps: ($, sig) => [String.raw`$v = \sqrt{2(9.81)(${$.h})} = ${sig(Math.sqrt(2 * 9.81 * $.h))}$ m/s.`],
    second: ($) => ({ v: Math.sqrt(2 * 9.81 * $.h) }),
    cases: [kase('4 m head', { h: 4 }, { v: 8.859 })],
  }),

  problem({
    id: 'u4.10.bend-radius-effect',
    title: 'Tightening a pipe bend',
    exam: 'u4',
    ch: '4.1',
    kind: 'conceptual',
    lab: 'bend',
    src: 'Flux, written for the Bend lab',
    topics: ['euler'],
    principles: ['euler-normal'],
    vars: { change: choice(['doubleV', 'double the flow speed V'], ['air', 'replace water with air at the same speed']) },
    text: (T) => `For a fixed pipe bend, if you ${T.change}, what happens to outer minus inner wall pressure Δp?`,
    parts: [
      pick('ans', 'effect on Δp', [
        ['4x', 'it grows 4 times bigger', 'Δp scales with V², so doubling V quadruples Δp.'],
        ['drop', 'it drops by a factor of ~830', 'Δp scales with density ρ, and air is ~830× lighter than water.'],
        ['same', 'it stays the same', 'Both ρ and V² multiply Δp directly.'],
      ], ($) => ($.change === 'doubleV' ? '4x' : 'drop')),
    ],
    level: 1,
    hints: ['Check ∂p/∂r = ρu²/r.', 'Look at the scaling with ρ and V.'],
    steps: ($) => [$.change === 'doubleV' ? 'Δp ∝ V² → 4×.' : 'Δp ∝ ρ → drops ~830×.'],
    second: ($) => ({ ans: $.change === 'doubleV' ? '4x' : 'drop' }),
    cases: [kase('Double speed', { change: 'doubleV' }, { ans: '4x' })],
  }),

  problem({
    id: 'u4.11.siphon-crest',
    title: 'Minimum pressure at a siphon crest',
    exam: 'u4',
    ch: '4.2',
    lab: 'bernoulli',
    src: 'Flux, written for the Bernoulli lab',
    topics: ['bernoulli'],
    principles: ['bernoulli'],
    vars: { z2: range(5, 9, 1, 'm') },
    text: (T) => `Water (ρ = 998 kg/m³, p₁ = 160 kPa abs at z₁ = 0 m, d₁ = 12 cm) flows at 20 L/s over a pipe crest of d₂ = 8 cm at elevation z₂ = ${T.z2}. Find (a) crest speed v₂ in m/s and (b) crest absolute pressure in kPa.`,
    parts: [
      num('v2', () => bernoulliProfile({ Q: 0.02, p1Abs: 160000, z1: 0, d1: 0.12, z2: 5, d2: 0.08 }).stations[1].v, 'm/s', { label: 'v₂' }),
      num('p2', ($) => bernoulliProfile({ Q: 0.02, p1Abs: 160000, z1: 0, d1: 0.12, z2: $.z2, d2: 0.08 }).stations[1].pAbs / 1000, 'kPa', { label: 'p₂ abs' }),
    ],
    level: 3,
    hints: ['Elevation consumes 1 m of head per m rise.', 'Subtract z₂ and v₂²/(2g) from total head EGL.'],
    steps: ($, sig) => {
      const r = bernoulliProfile({ Q: 0.02, p1Abs: 160000, z1: 0, d1: 0.12, z2: $.z2, d2: 0.08 });
      return [String.raw`$v_2 = ${sig(r.stations[1].v)}$ m/s, $p_2 = ${sig(r.stations[1].pAbs / 1000)}$ kPa abs.`];
    },
    sim: { scenario: 'hill', setup(s, $) { Object.assign(s, { QLs: 20, d2Cm: 8, z2: $.z2, p1Kpa: 160 }); }, read: (c) => ({ v2: c.stations[1].v, p2: c.stations[1].pAbs / 1000 }) },
    cases: [kase('Hill scenario z₂ = 8 m', { z2: 8 }, { v2: 3.979, p2: 75.34 })],
  }),

  problem({
    id: 'u4.12.venturi-q-recover',
    title: 'Recover flow rate from a Venturi Δp',
    exam: 'u4',
    ch: '4.3',
    lab: 'flowmeter',
    src: 'Flux, written for the Flow meters lab',
    topics: ['flowmeter'],
    principles: ['flowmeter'],
    vars: { dpKpa: choice([12, '12 kPa'], [28.4, '28.4 kPa'], [45, '45 kPa']) },
    text: (T) => `A Venturi meter (D = 10 cm, β = 0.5, C_d = 0.98) on a water line (ρ = 998 kg/m³) reads Δp = ${T.dpKpa}. Find the flow rate Q in L/s.`,
    parts: [
      num('Q', ($) => {
        const A2 = (Math.PI * 0.05 ** 2) / 4;
        return 0.98 * A2 * Math.sqrt((2 * Number($.dpKpa) * 1000) / (998 * (1 - 0.5 ** 4))) * 1000;
      }, 'L/s', { label: 'Q' }),
    ],
    level: 3,
    hints: ['Include the velocity-of-approach factor 1/√(1 − β⁴).', 'Convert m³/s to L/s by multiplying by 1,000.'],
    steps: ($, sig) => {
      const A2 = (Math.PI * 0.05 ** 2) / 4;
      const Q = 0.98 * A2 * Math.sqrt((2 * Number($.dpKpa) * 1000) / (998 * (1 - 0.5 ** 4))) * 1000;
      return [String.raw`$Q = ${sig(Q)}$ L/s.`];
    },
    second: ($) => {
      const A2 = (Math.PI * 0.05 ** 2) / 4;
      const Q = 0.98 * A2 * Math.sqrt((2 * Number($.dpKpa) * 1000) / (998 * (1 - 0.5 ** 4)));
      return { Q: flowMeter({ type: 'venturi', D: 0.1, beta: 0.5, Q }).Qcheck * 1000 };
    },
    cases: [kase('28.4 kPa gives 15 L/s', { dpKpa: 28.4 }, { Q: 14.99 })],
  }),

  problem({
    id: 'u4.13.stagnation-point',
    title: 'Stagnation vs static pressure',
    exam: 'u4',
    ch: '4.3',
    kind: 'conceptual',
    lab: 'flowmeter',
    src: 'Flux, written for the Flow meters lab',
    topics: ['flowmeter'],
    principles: ['bernoulli'],
    vars: { port: choice(['nose', 'the nose hole pointing straight into the wind'], ['side', 'the side holes flush with the probe body']) },
    text: (T) => `On a Pitot-static tube flying through air, what pressure does ${T.port} measure?`,
    parts: [
      pick('ans', 'pressure read', [
        ['static', 'static pressure p', 'Fluid slides past the side holes smoothly without stopping.'],
        ['stag', 'stagnation pressure p + ½ρV²', 'Fluid decelerates to zero speed at the nose, converting kinetic energy into pressure.'],
      ], ($) => ($.port === 'nose' ? 'stag' : 'static')),
    ],
    level: 1,
    hints: ['Check where the fluid comes to rest.', 'Apply Bernoulli from freestream to nose.'],
    steps: ($) => [$.port === 'nose' ? 'Nose hole reads stagnation pressure.' : 'Side holes read static pressure.'],
    second: ($) => ({ ans: $.port === 'nose' ? 'stag' : 'static' }),
    cases: [kase('Nose hole', { port: 'nose' }, { ans: 'stag' })],
  }),

  problem({
    id: 'u4.14.bernoulli-limits',
    title: 'When Bernoulli fails',
    exam: 'u4',
    ch: '4.2',
    kind: 'conceptual',
    lab: 'bernoulli',
    src: 'Flux, written for the Bernoulli lab',
    topics: ['bernoulli'],
    principles: ['bernoulli'],
    vars: { site: choice(['pump', 'across a running centrifugal pump'], ['valve', 'across a half-closed gate valve']) },
    text: (T) => `Can you equate z + p/(ρg) + v²/(2g) directly upstream and downstream ${T.site}?`,
    parts: [
      pick('ans', 'valid?', [
        ['no', 'no: external shaft work or viscous loss changes total head', 'Use the extended energy equation with + h_pump or − h_L.'],
        ['yes', 'yes: total head stays constant', 'Pumps add energy and throttled valves dissipate mechanical energy as heat.'],
      ], () => 'no'),
    ],
    level: 1,
    hints: ['Check Bernoulli’s assumptions: inviscid and no shaft work.', 'Does total energy stay constant here?'],
    steps: () => ['No: include pump head h_p or head loss h_L in the energy equation.'],
    second: () => ({ ans: 'no' }),
    cases: [kase('Across a pump', { site: 'pump' }, { ans: 'no' })],
  }),

  problem({
    id: 'u4.15.bend-thin-est',
    title: 'Thin-bend estimate vs free vortex',
    exam: 'u4',
    ch: '4.1',
    lab: 'bend',
    src: 'Flux, written for the Bend lab',
    topics: ['euler'],
    principles: ['euler-normal'],
    vars: { R: choice([0.5, '0.5 m'], [1.0, '1.0 m']), V: range(2, 6, 2, 'm/s') },
    text: (T) => `Water (ρ = 998 kg/m³) flows at ${T.V} around a bend of width w = 0.2 m and radius R = ${T.R}. Find (a) the thin-bend estimate ρV²w/R and (b) the exact free-vortex Δp (both in Pa).`,
    parts: [
      num('est', ($) => (998 * $.V * $.V * 0.2) / Number($.R), 'Pa', { label: 'estimate' }),
      num('exact', ($) => bendPressure({ rho: 998, V: $.V, R: Number($.R), w: 0.2, profile: 'vortex' }).dp, 'Pa', { label: 'exact Δp' }),
    ],
    level: 3,
    hints: ['Thin-bend assumes constant u ≈ V and r ≈ R across the width.', 'As R/w grows, the estimate converges closely to exact free-vortex Δp.'],
    steps: ($, sig) => {
      const est = (998 * $.V * $.V * 0.2) / Number($.R);
      const ex = bendPressure({ rho: 998, V: $.V, R: Number($.R), w: 0.2, profile: 'vortex' }).dp;
      return [String.raw`Estimate $= ${sig(est)}$ Pa, exact $= ${sig(ex)}$ Pa.`];
    },
    sim: { scenario: 'wide', setup(s, $) { Object.assign(s, { fluid: 'water', V: $.V, R: Number($.R), w: 0.2, profile: 'vortex' }); }, read: (c) => ({ est: c.estimate, exact: c.dp }) },
    cases: [kase('Wide R = 1 m, V = 2 m/s', { R: 1, V: 2 }, { est: 798.4, exact: 803.8 })],
  }),

  problem({
    id: 'u4.16.beta-ratio-drop',
    title: 'How β drives meter Δp',
    exam: 'u4',
    ch: '4.3',
    lab: 'flowmeter',
    src: 'Flux, written for the Flow meters lab',
    topics: ['flowmeter'],
    principles: ['flowmeter'],
    vars: { beta: choice([0.4, '0.4'], [0.6, '0.6']) },
    text: (T) => `A Venturi meter (D = 10 cm, C_d = 0.98) passes 15 L/s of water with β = ${T.beta}. Find (a) the throat speed v₂ in m/s and (b) Δp in kPa.`,
    parts: [
      num('v2', ($) => flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: 0.015 }).V2, 'm/s', { label: 'v₂' }),
      num('dp', ($) => flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: 0.015 }).dp / 1000, 'kPa', { label: 'Δp' }),
    ],
    level: 2,
    hints: ['v₂ = Q / (π (βD)² / 4).', 'Include (1 − β⁴) in the Δp relation.'],
    steps: ($, sig) => {
      const r = flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: 0.015 });
      return [String.raw`$v_2 = ${sig(r.V2)}$ m/s, $\Delta p = ${sig(r.dp / 1000)}$ kPa.`];
    },
    sim: { scenario: 'venturi', setup(s, $) { Object.assign(s, { type: 'venturi', QLs: 15, beta: Number($.beta) }); }, read: (c) => ({ v2: c.V2, dp: c.dp / 1000 }) },
    cases: [kase('β = 0.4', { beta: 0.4 }, { v2: 11.94, dp: 71.73 })],
  }),
];

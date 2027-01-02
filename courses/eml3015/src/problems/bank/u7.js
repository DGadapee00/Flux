/**
 * Unit 7 bank: flat-plate boundary layers, drag crisis, airfoil lift, induced drag, and stall.
 * Preserves u3.13.delta, u3.14.thinner, u3.23.drag, u3.24.crisis (19 total).
 */
import { plate } from '@flux/subjects/mechanics/blasius.js';
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { airfoilPerformance } from '@flux/subjects/mechanics/eml3015-airfoil.js';
import { BALLS, cd as dragCd, dragChecked, force as dragForce } from '@flux/subjects/mechanics/spheredrag.js';
import { choice, kase, num, problem, range } from '../kit.js';

export const STREAM = { air: { fluid: 'air', U: 3 }, water: { fluid: 'water', U: 0.2 } };
export const nuOf = (id) => FLUIDS[id].mu / FLUIDS[id].rho;
export const deltaAt = ($, x = $.x) => plate({ U: STREAM[$.flow].U, L: Math.max(x, 0.1), nu: nuOf(STREAM[$.flow].fluid), rho: FLUIDS[STREAM[$.flow].fluid].rho }).delta(x);
export const footballCd = ($) => dragCd((Number($.V) * BALLS.football.D) / 1.5e-5, 'smooth');
export const footballDrag = ($) => dragForce(Number($.V), 'smooth', 'football');
const pick = (id, label, options, correct) => ({ id, kind: 'choice', label, options: options.map(([value, text, why]) => ({ value, label: text, why })), correct, multi: false });

export default [
  // --- Preserved legacy ids moved cleanly from u3 -> u7 ---
  problem({
    id: 'u3.13.delta',
    title: 'How thick is the layer?',
    exam: 'u7',
    ch: '7.1',
    lab: 'layer',
    src: 'Flux, written for the Boundary layer lab',
    topics: ['boundary-layer'],
    principles: ['boundary-layer'],
    vars: { flow: choice(['air', 'air at 3 m/s (ν = 1.54 × 10⁻⁵ m²/s)'], ['water', 'water at 0.2 m/s (ν = 1.00 × 10⁻⁶ m²/s)']), x: range(0.1, 0.9, 0.1, 'm') },
    text: (T) => `A smooth flat plate sits edge-on in a steady stream of ${T.flow}. How thick is the laminar boundary layer ${T.x} from the leading edge, in mm?`,
    parts: [num('d', ($) => deltaAt($) * 1000, 'mm', { label: 'δ' })],
    level: 2,
    hints: ['Find Re_x = Ux/ν and verify it is below 5 × 10⁵.', 'δ = 4.91 x/√Re_x.'],
    steps: ($, sig) => [String.raw`$\delta = ${sig(deltaAt($) * 1000)}$ mm.`],
    sim: { scenario: 'air', setup(s, $) { Object.assign(s, { fluid: STREAM[$.flow].fluid, U: STREAM[$.flow].U, L: $.x }); }, read: (c) => ({ d: c.deltaEnd * 1000 }) },
    cases: [kase('Air, half a metre along', { flow: 'air', x: 0.5 }, { d: 7.862 })],
  }),

  problem({
    id: 'u3.14.thinner',
    title: 'Thicker or thinner?',
    exam: 'u7',
    ch: '7.1',
    kind: 'conceptual',
    lab: 'layer',
    src: 'Flux, written for the Boundary layer lab',
    topics: ['boundary-layer'],
    principles: ['boundary-layer'],
    vars: { change: choice(['speed', 'the stream’s speed doubles, at the same point on the plate'], ['distance', 'you look twice as far from the leading edge, at the same speed']) },
    text: (T) => `A laminar boundary layer grows along a flat plate. What happens to its thickness if ${T.change}?`,
    parts: [
      pick('d', 'the thickness', [
        ['half', 'it halves', 'δ goes as 1/√U, not 1/U.'],
        ['thinner', 'it thins by √2', 'δ = 4.91x/√(Ux/ν) ∝ 1/√U.'],
        ['thicker', 'it grows by √2', 'δ ∝ √x along the plate.'],
        ['double', 'it doubles', 'δ grows as √x, not linearly with x.'],
      ], ($) => ($.change === 'speed' ? 'thinner' : 'thicker')),
    ],
    level: 1,
    hints: ['Write δ = 4.91x/√(Ux/ν) and vary one quantity.', 'Check the exponent on U and x.'],
    steps: ($) => [$.change === 'speed' ? 'δ ∝ U^(−1/2): ×1/√2.' : 'δ ∝ x^(1/2): ×√2.'],
    sim: {
      scenario: 'air',
      setup(s) { Object.assign(s, { fluid: 'air', U: 3, L: 1 }); },
      read: (c, s, $) => {
        const k = $.change === 'speed' ? plate({ U: 2 * s.U, L: s.L, nu: c.nu, rho: c.rho }).delta(0.4) / c.delta(0.4) : c.delta(0.8) / c.delta(0.4);
        return { d: k < 0.6 ? 'half' : k < 1 ? 'thinner' : k < 1.6 ? 'thicker' : 'double' };
      },
    },
    cases: [kase('A faster stream', { change: 'speed' }, { d: 'thinner' })],
  }),

  problem({
    id: 'u3.23.drag',
    title: 'Drag on a football',
    exam: 'u7',
    ch: '7.2',
    lab: 'drag',
    src: 'Flux, written for the Drag lab',
    topics: ['drag'],
    principles: ['drag'],
    vars: { V: choice(['10', '10 m/s'], ['15', '15 m/s'], ['25', '25 m/s']) },
    text: (T, $) => `A smooth ball 220 mm across flies at ${T.V} through air (ρ = 1.2 kg/m³). At its Reynolds number C_D = ${footballCd($).toFixed(3)}. What is the drag force, in N?`,
    parts: [num('F', ($) => footballDrag($), 'N', { label: 'F_D' })],
    level: 1,
    hints: ['F_D = ½ C_D ρ V² A.', 'Frontal area is A = πD²/4.'],
    steps: ($, sig) => [String.raw`$F_D = ${sig(footballDrag($))}$ N.`],
    sim: { scenario: 'football', setup(s, $) { Object.assign(s, { ball: 'football', surface: 'smooth', V: Number($.V) }); }, read: (c) => ({ F: c.F }) },
    cases: [kase('15 m/s', { V: '15' }, { F: 1.966 })],
  }),

  problem({
    id: 'u3.24.crisis',
    title: 'Faster, less drag?',
    exam: 'u7',
    ch: '7.2',
    kind: 'conceptual',
    lab: 'drag',
    src: 'Flux, written for the Drag lab',
    topics: ['drag'],
    principles: ['drag'],
    vars: { V: choice(['25', '25 m/s'], ['28', '28 m/s']) },
    text: (T) => `A smooth football kicked at 15 m/s is at Re ≈ 2.2 × 10⁵, just below its drag crisis. Kicked at ${T.V} instead, is the drag force larger or smaller?`,
    parts: [
      pick('a', 'the drag force', [
        ['larger', 'larger, as V²', 'Only holds when C_D stays constant.'],
        ['smaller', 'smaller', 'Past the drag crisis C_D drops sharply, leaving a narrower wake.'],
      ], () => 'smaller'),
    ],
    level: 2,
    hints: ['Compute the new Re.', 'Check how C_D drops past Re ≈ 3 × 10⁵.'],
    steps: () => ['Re crosses the drag crisis and C_D falls roughly fourfold.'],
    sim: { scenario: 'football', setup(s, $) { s.V = Number($.V); }, read: (c) => ({ a: c.F < dragForce(15, 'smooth', 'football') ? 'smaller' : 'larger' }) },
    cases: [kase('25 m/s', { V: '25' }, { a: 'smaller' })],
  }),

  // --- New Unit 7 problems ---
  problem({
    id: 'u7.1.disp-mom',
    title: 'Displacement and momentum thickness',
    exam: 'u7',
    ch: '7.1',
    lab: 'layer',
    src: 'Flux, written for the Boundary layer lab',
    topics: ['boundary-layer'],
    principles: ['boundary-layer'],
    vars: { fluid: choice(['air', 'air at 5 m/s'], ['oil', 'olive oil at 1 m/s']), L: range(0.5, 1.5, 0.5, 'm') },
    text: (T) => `A laminar boundary layer forms along a flat plate of length ${T.L} in ${T.fluid}. Find displacement thickness δ* (mm) and momentum thickness θ (mm) at the trailing edge.`,
    parts: [
      num('dStar', ($) => {
        const U = $.fluid === 'air' ? 5 : 1;
        return (1.7208 * $.L * 1000) / Math.sqrt((U * $.L) / nuOf($.fluid));
      }, 'mm', { label: 'δ*' }),
      num('theta', ($) => {
        const U = $.fluid === 'air' ? 5 : 1;
        return (0.664 * $.L * 1000) / Math.sqrt((U * $.L) / nuOf($.fluid));
      }, 'mm', { label: 'θ' }),
    ],
    level: 2,
    hints: ['δ* = 1.7208 x / √Re_x.', 'θ = 0.664 x / √Re_x.'],
    steps: ($, sig) => {
      const U = $.fluid === 'air' ? 5 : 1;
      const sRe = Math.sqrt((U * $.L) / nuOf($.fluid));
      return [String.raw`$\delta^* = ${sig((1.7208 * $.L * 1000) / sRe)}$ mm, $\theta = ${sig((0.664 * $.L * 1000) / sRe)}$ mm.`];
    },
    sim: { scenario: 'air', setup(s, $) { Object.assign(s, { fluid: $.fluid, U: $.fluid === 'air' ? 5 : 1, L: $.L }); }, read: (c) => ({ dStar: c.deltaStar * 1000, theta: c.theta * 1000 }) },
    cases: [kase('Air at 5 m/s, 1 m plate', { fluid: 'air', L: 1 }, { dStar: 3.017, theta: 1.164 })],
  }),

  problem({
    id: 'u7.2.transition-x',
    title: 'Where does transition begin?',
    exam: 'u7',
    ch: '7.1',
    lab: 'layer',
    src: 'Flux, written for the Boundary layer lab',
    topics: ['boundary-layer'],
    principles: ['boundary-layer'],
    vars: { fluid: choice(['air', 'air (ν = 1.54×10⁻⁵ m²/s)'], ['water', 'water (ν = 1.00×10⁻⁶ m²/s)']), U: range(8, 16, 4, 'm/s') },
    text: (T) => `With critical transition at Re_x = 5 × 10⁵, find the transition distance x_tr (m) and laminar thickness δ (mm) right at transition for ${T.fluid} flowing at ${T.U}.`,
    parts: [
      num('xTr', ($) => (5e5 * nuOf($.fluid)) / $.U, 'm', { label: 'x_tr' }),
      num('dTr', ($) => ((4.91 * (5e5 * nuOf($.fluid))) / $.U / Math.sqrt(5e5)) * 1000, 'mm', { label: 'δ' }),
    ],
    level: 2,
    hints: ['Solve x_tr = 5×10⁵ ν / U.', 'At Re_x = 5×10⁵, δ = 4.91 x_tr / √(5×10⁵).'],
    steps: ($, sig) => {
      const x = (5e5 * nuOf($.fluid)) / $.U;
      return [String.raw`$x_{tr} = ${sig(x)}$ m, $\delta = ${sig((4.91 * x * 1000) / Math.sqrt(5e5))}$ mm.`];
    },
    second: ($) => {
      const nu = nuOf($.fluid);
      const xTr = (5e5 * nu) / $.U;
      return { xTr, dTr: plate({ U: $.U, L: xTr, nu, rho: FLUIDS[$.fluid].rho }).delta(xTr) * 1000 };
    },
    cases: [kase('Air at 10 m/s', { fluid: 'air', U: 10 }, { xTr: 0.769, dTr: 5.34 })],
  }),

  problem({
    id: 'u7.3.bl-drag',
    title: 'Laminar flat-plate drag force',
    exam: 'u7',
    ch: '7.1',
    lab: 'layer',
    src: 'Flux, written for the Boundary layer lab',
    topics: ['boundary-layer'],
    principles: ['boundary-layer'],
    vars: { U: choice([4, '4 m/s'], [6, '6 m/s']), L: range(0.5, 1.5, 0.5, 'm') },
    text: (T) => `Air (ρ = 1.2 kg/m³, ν = 1.538×10⁻⁵ m²/s) flows over ONE side of a smooth flat plate of length ${T.L} and width 1 m at ${T.U}. Find the average skin-friction coefficient C_f and drag force F_D (mN).`,
    parts: [
      num('Cf', ($) => plate({ U: $.U, L: $.L, nu: nuOf('air'), rho: FLUIDS.air.rho }).Cf, '', { label: 'C_f' }),
      num('F', ($) => plate({ U: $.U, L: $.L, nu: nuOf('air'), rho: FLUIDS.air.rho }).drag * 1000, 'mN', { label: 'F_D' }),
    ],
    level: 3,
    hints: ['C_f = 1.328 / √Re_L for one side of a laminar plate.', 'F_D = ½ C_f ρ U² L (convert N to mN).'],
    steps: ($, sig) => {
      const p = plate({ U: $.U, L: $.L, nu: nuOf('air'), rho: FLUIDS.air.rho });
      return [String.raw`$C_f = ${sig(p.Cf)}$, $F_D = ${sig(p.drag * 1000)}$ mN.`];
    },
    sim: { scenario: 'air', setup(s, $) { Object.assign(s, { fluid: 'air', U: $.U, L: $.L }); }, read: (c) => ({ Cf: c.Cf, F: c.drag * 1000 }) },
    cases: [kase('Air at 4 m/s, 1 m plate', { U: 4, L: 1 }, { Cf: 0.002604, F: 25.0 })],
  }),

  problem({
    id: 'u7.4.shape-factor',
    title: 'Ordering boundary-layer thicknesses',
    exam: 'u7',
    ch: '7.1',
    kind: 'conceptual',
    lab: 'layer',
    src: 'Flux, written for the Boundary layer lab',
    topics: ['boundary-layer'],
    principles: ['boundary-layer'],
    vars: { station: choice(['mid', 'halfway down the plate'], ['end', 'at the trailing edge']) },
    text: (T) => `For a laminar Blasius boundary layer ${T.station}, rank the three thicknesses δ, δ*, and θ from largest to smallest.`,
    parts: [
      pick('order', 'ranking', [
        ['d-ds-th', 'δ > δ* > θ', 'Constants are 4.91 > 1.72 > 0.664.'],
        ['ds-d-th', 'δ* > δ > θ', 'Displacement thickness is always smaller than the 99% edge δ.'],
        ['d-th-ds', 'δ > θ > δ*', 'Momentum thickness θ is always smaller than displacement thickness δ*.'],
      ], () => 'd-ds-th'),
    ],
    level: 2,
    hints: ['Compare the numerical coefficients 4.91, 1.72, and 0.664.', 'Shape factor H = δ*/θ ≈ 2.59 > 1.'],
    steps: () => ['4.91 > 1.72 > 0.664, so δ > δ* > θ always.'],
    second: () => ({ order: 'd-ds-th' }),
    cases: [kase('Mid-plate', { station: 'mid' }, { order: 'd-ds-th' })],
  }),

  problem({
    id: 'u7.5.dimple-golf',
    title: 'Smooth vs dimpled golf ball',
    exam: 'u7',
    ch: '7.2',
    lab: 'drag',
    src: 'Flux, written for the Drag lab',
    topics: ['drag'],
    principles: ['drag'],
    vars: { V: choice([40, '40 m/s'], [50, '50 m/s']) },
    text: (T) => `Compare a smooth golf ball and a dimpled golf ball flying at ${T.V} in air. Find the drag force on the smooth ball F_smooth (N) and the dimpled ball F_dimpled (N).`,
    parts: [
      num('Fs', ($) => dragForce($.V, 'smooth', 'golf'), 'N', { label: 'F_smooth' }),
      num('Fd', ($) => dragForce($.V, 'dimpled', 'golf'), 'N', { label: 'F_dimpled' }),
    ],
    level: 2,
    hints: ['Compute Re = VD/ν and read C_D for smooth vs rough curves.', 'F_D = ½ C_D ρ V² (πD²/4).'],
    steps: ($, sig) => [String.raw`$F_{\text{smooth}} = ${sig(dragForce($.V, 'smooth', 'golf'))}$ N, $F_{\text{dimpled}} = ${sig(dragForce($.V, 'dimpled', 'golf'))}$ N.`],
    second: ($) => ({ Fs: dragChecked({ ball: 'golf', surface: 'smooth', V: $.V }).F, Fd: dragChecked({ ball: 'golf', surface: 'dimpled', V: $.V }).F }),
    cases: [kase('40 m/s', { V: 40 }, { Fs: 0.591, Fd: 0.333 })],
  }),

  problem({
    id: 'u7.6.terminal-v',
    title: 'Terminal velocity of a falling sphere',
    exam: 'u7',
    ch: '7.2',
    lab: 'drag',
    src: 'Flux, written for the Drag lab',
    topics: ['drag'],
    principles: ['drag'],
    vars: { mKg: choice([0.5, '0.5 kg'], [1.0, '1.0 kg']), Cd: choice([0.45, 'C_D = 0.45'], [0.5, 'C_D = 0.50']) },
    text: (T) => `A ${T.mKg} smooth sphere of diameter 0.10 m falls through air (ρ = 1.2 kg/m³) with ${T.Cd}. Find its terminal speed V_t (m/s) and drag force at terminal speed F_D (N).`,
    parts: [
      num('Vt', ($) => Math.sqrt((2 * $.mKg * 9.80665) / ($.Cd * 1.2 * Math.PI * 0.05 * 0.05)), 'm/s', { label: 'V_t' }),
      num('F', ($) => $.mKg * 9.80665, 'N', { label: 'F_D' }),
    ],
    level: 3,
    hints: ['At terminal velocity, drag balances weight: ½ C_D ρ V_t² A = mg.', 'Solve V_t = √(2mg / (C_D ρ A)).'],
    steps: ($, sig) => {
      const vt = Math.sqrt((2 * $.mKg * 9.80665) / ($.Cd * 1.2 * Math.PI * 0.05 * 0.05));
      return [String.raw`$F_D = mg = ${sig($.mKg * 9.80665)}$ N, $V_t = ${sig(vt)}$ m/s.`];
    },
    second: ($) => {
      const F = $.mKg * 9.80665;
      const A = (Math.PI * 0.1 * 0.1) / 4;
      const Vt = Math.sqrt((2 * F) / ($.Cd * 1.2 * A));
      return { Vt, F };
    },
    cases: [kase('0.5 kg, C_D = 0.45', { mKg: 0.5, Cd: 0.45 }, { Vt: 48.08, F: 4.903 })],
  }),

  problem({
    id: 'u7.7.wake-separation',
    title: 'Why turbulence lowers bluff-body drag',
    exam: 'u7',
    ch: '7.2',
    kind: 'conceptual',
    lab: 'drag',
    src: 'Flux, written for the Drag lab',
    topics: ['drag'],
    principles: ['drag'],
    vars: { body: choice(['sphere', 'a sphere'], ['golf', 'a golf ball']) },
    text: (T) => `Why does a turbulent boundary layer cut total drag on ${T.body} compared to a laminar boundary layer?`,
    parts: [
      pick('why', 'physical reason', [
        ['friction', 'Turbulent skin friction is lower', 'Turbulent skin friction is actually higher; pressure drag drops far more.'],
        ['wake', 'Delayed separation shrinks the low-pressure wake', 'Turbulent mixing resists the adverse pressure gradient, cutting pressure drag sharply.'],
        ['density', 'Turbulence reduces air density near the ball', 'Air remains incompressible at these speeds.'],
      ], () => 'wake'),
    ],
    level: 1,
    hints: ['Bluff-body drag is dominated by wake pressure drag, not skin friction.', 'Turbulent layers carry extra momentum near the wall.'],
    steps: () => ['Delayed separation narrows the wake and slashes pressure drag.'],
    second: () => ({ why: 'wake' }),
    cases: [kase('Sphere wake', { body: 'sphere' }, { why: 'wake' })],
  }),

  problem({
    id: 'u7.8.coast-dist',
    title: 'Coast distance to half speed',
    exam: 'u7',
    ch: '7.2',
    lab: 'drag',
    src: 'Flux, written for the Drag lab',
    topics: ['drag'],
    principles: ['drag'],
    vars: { surface: choice(['dimpled', 'dimpled'], ['smooth', 'smooth']), V: range(30, 50, 10, 'm/s') },
    text: (T) => `A ${T.surface} golf ball is launched horizontally at ${T.V} in air (no gravity). Read its drag coefficient C_D and how far it coasts before slowing to half speed (m).`,
    parts: [
      num('cd', ($) => dragChecked({ ball: 'golf', surface: $.surface, V: $.V }).cd, '', { label: 'C_D' }),
      num('coast', ($) => dragChecked({ ball: 'golf', surface: $.surface, V: $.V }).coast, 'm', { label: 'coast' }),
    ],
    level: 2,
    hints: ['Read C_D and coast distance from the Drag lab.', 'Higher C_D slows the ball over a shorter distance.'],
    steps: ($, sig) => {
      const r = dragChecked({ ball: 'golf', surface: $.surface, V: $.V });
      return [String.raw`$C_D = ${sig(r.cd)}$, coast $= ${sig(r.coast)}$ m.`];
    },
    sim: { scenario: 'golf', setup(s, $) { Object.assign(s, { ball: 'golf', surface: $.surface, V: $.V }); }, read: (c) => ({ cd: c.cd, coast: c.coast }) },
    cases: [kase('Dimpled golf ball at 40 m/s', { surface: 'dimpled', V: 40 }, { cd: 0.242, coast: 133.7 })],
  }),

  // --- Section 7.3: Airfoil lift & induced drag ---
  problem({
    id: 'u7.9.lift-force',
    title: 'Wing lift and circulation',
    exam: 'u7',
    ch: '7.3',
    lab: 'airfoil',
    src: 'Flux, written for the Airfoil lab',
    topics: ['airfoil'],
    principles: ['airfoil'],
    vars: { profile: choice(['cambered', 'cambered NACA 2412'], ['flapped', 'cambered + flap']), alpha: range(2, 8, 2, '°') },
    text: (T) => `A ${T.profile} wing (chord 1.2 m, span 10 m) flies at 40 m/s in air (ρ = 1.225 kg/m³) at angle of attack ${T.alpha}. Find total lift L (kN) and bound circulation Γ (m²/s).`,
    parts: [
      num('L', ($) => airfoilPerformance({ profile: $.profile, alphaDeg: $.alpha, V: 40, chord: 1.2, span: 10 }).lift / 1000, 'kN', { label: 'L' }),
      num('gamma', ($) => airfoilPerformance({ profile: $.profile, alphaDeg: $.alpha, V: 40, chord: 1.2, span: 10 }).gamma, 'm²/s', { label: 'Γ' }),
    ],
    level: 2,
    hints: ['L = ½ C_L ρ V² S with S = 12 m².', 'By Kutta-Joukowski, Γ = L / (ρ V b).'],
    steps: ($, sig) => {
      const r = airfoilPerformance({ profile: $.profile, alphaDeg: $.alpha, V: 40, chord: 1.2, span: 10 });
      return [String.raw`$L = ${sig(r.lift / 1000)}$ kN, $\Gamma = ${sig(r.gamma)}$ m²/s.`];
    },
    sim: { scenario: 'cruise', setup(s, $) { Object.assign(s, { profile: $.profile, alphaDeg: $.alpha, V: 40, AR: 10 / 1.2 }); }, read: (c) => ({ L: c.lift / 1000, gamma: c.gamma }) },
    cases: [kase('Cambered at 4°', { profile: 'cambered', alpha: 4 }, { L: 6.13, gamma: 12.52 })],
  }),

  problem({
    id: 'u7.10.induced-drag',
    title: 'Induced and total drag coefficients',
    exam: 'u7',
    ch: '7.3',
    lab: 'airfoil',
    src: 'Flux, written for the Airfoil lab',
    topics: ['airfoil'],
    principles: ['airfoil'],
    vars: { AR: choice([6, 'AR = 6'], [10, 'AR = 10']), CL: choice([0.8, 'C_L = 0.8'], [1.2, 'C_L = 1.2']) },
    text: (T) => `A finite wing with parasitic drag C_D0 = 0.010 and Oswald efficiency e = 0.85 has ${T.AR} and flies at ${T.CL}. Find induced drag C_Di and total drag C_D.`,
    parts: [
      num('CDi', ($) => ($.CL * $.CL) / (Math.PI * 0.85 * $.AR), '', { label: 'C_Di' }),
      num('CD', ($) => 0.01 + ($.CL * $.CL) / (Math.PI * 0.85 * $.AR), '', { label: 'C_D' }),
    ],
    level: 3,
    hints: ['C_Di = C_L² / (π e AR).', 'Total drag is C_D = C_D0 + C_Di.'],
    steps: ($, sig) => {
      const cdi = ($.CL * $.CL) / (Math.PI * 0.85 * $.AR);
      return [String.raw`$C_{Di} = ${sig(cdi)}$, $C_D = ${sig(0.01 + cdi)}$.`];
    },
    second: ($) => {
      const k = 1 / (Math.PI * 0.85 * $.AR);
      const CDi = k * $.CL ** 2;
      return { CDi, CD: 0.01 + CDi };
    },
    cases: [kase('AR = 6, C_L = 0.8', { AR: 6, CL: 0.8 }, { CDi: 0.0399, CD: 0.0499 })],
  }),

  problem({
    id: 'u7.11.wing-ld',
    title: 'Wing lift-to-drag ratio',
    exam: 'u7',
    ch: '7.3',
    lab: 'airfoil',
    src: 'Flux, written for the Airfoil lab',
    topics: ['airfoil'],
    principles: ['airfoil'],
    vars: { profile: choice(['cambered', 'cambered NACA 2412'], ['flapped', 'cambered + flap']), V: range(30, 50, 10, 'm/s') },
    text: (T) => `A ${T.profile} wing (c = 1.2 m, b = 10 m) flies at α = 6° and ${T.V}. Find the drag force D (N) and lift-to-drag ratio L/D.`,
    parts: [
      num('drag', ($) => airfoilPerformance({ profile: $.profile, alphaDeg: 6, V: $.V, chord: 1.2, span: 10 }).drag, 'N', { label: 'D' }),
      num('LD', ($) => airfoilPerformance({ profile: $.profile, alphaDeg: 6, V: $.V, chord: 1.2, span: 10 }).LoverD, '', { label: 'L/D' }),
    ],
    level: 2,
    hints: ['Compute C_L and C_D = C_D0 + C_Di at α = 6°.', 'L/D = C_L / C_D.'],
    steps: ($, sig) => {
      const r = airfoilPerformance({ profile: $.profile, alphaDeg: 6, V: $.V, chord: 1.2, span: 10 });
      return [String.raw`$D = ${sig(r.drag)}$ N, $L/D = ${sig(r.LoverD)}$.`];
    },
    sim: { scenario: 'cruise', setup(s, $) { Object.assign(s, { profile: $.profile, alphaDeg: 6, V: $.V, AR: 10 / 1.2 }); }, read: (c) => ({ drag: c.drag, LD: c.LoverD }) },
    cases: [kase('Flapped at 30 m/s', { profile: 'flapped', V: 30 }, { drag: 485.2, LD: 14.57 })],
  }),

  problem({
    id: 'u7.12.aspect-ratio',
    title: 'Why gliders use high aspect ratio',
    exam: 'u7',
    ch: '7.3',
    kind: 'conceptual',
    lab: 'airfoil',
    src: 'Flux, written for the Airfoil lab',
    topics: ['airfoil'],
    principles: ['airfoil'],
    vars: { wing: choice(['high', 'doubling the aspect ratio AR at fixed C_L'], ['low', 'halving the aspect ratio AR at fixed C_L']) },
    text: (T) => `A glider designer considers ${T.wing}. How does induced drag coefficient C_Di change?`,
    parts: [
      pick('chg', 'induced drag C_Di', [
        ['double', 'Doubles', 'Occurs when AR is halved, strengthening tip vortices.'],
        ['half', 'Halves', 'Since C_Di = C_L²/(πeAR), doubling AR cuts induced drag in half.'],
        ['same', 'Unchanged', 'Tip vortices depend directly on aspect ratio AR.'],
      ], ($) => ($.wing === 'high' ? 'half' : 'double')),
    ],
    level: 2,
    hints: ['Check C_Di = C_L²/(πeAR).', 'Induced drag is inversely proportional to AR.'],
    steps: ($) => [$.wing === 'high' ? 'AR ×2 gives C_Di ×½.' : 'AR ×½ gives C_Di ×2.'],
    second: ($) => ({ chg: $.wing === 'high' ? 'half' : 'double' }),
    cases: [kase('Double AR', { wing: 'high' }, { chg: 'half' })],
  }),

  problem({
    id: 'u7.13.stall-physics',
    title: 'What triggers aerodynamic stall?',
    exam: 'u7',
    ch: '7.3',
    kind: 'conceptual',
    lab: 'airfoil',
    src: 'Flux, written for the Airfoil lab',
    topics: ['airfoil'],
    principles: ['airfoil'],
    vars: { side: choice(['upper', 'high positive angle of attack'], ['flap', 'pitching a flapped wing past 13°']) },
    text: (T) => `An aircraft pitches up at ${T.side} and suddenly stalls. What happens to the flow over the wing?`,
    parts: [
      pick('cause', 'stall mechanism', [
        ['equal', 'Air molecules fail to reunite at the trailing edge', 'Equal transit time is a myth; real flows do not enforce it.'],
        ['speed', 'Flow drops below the speed of sound', 'Subsonic flight works well below sound speed.'],
        ['sep', 'Upper boundary layer separates under adverse pressure', 'Separation drops lift and spikes wake drag.'],
      ], () => 'sep'),
    ],
    level: 1,
    hints: ['Pressure rises toward the trailing edge on the upper surface.', 'When the boundary layer runs out of momentum, it lifts off the wing.'],
    steps: () => ['Boundary-layer separation causes stall, dropping C_L and spiking C_D.'],
    second: () => ({ cause: 'sep' }),
    cases: [kase('High alpha stall', { side: 'upper' }, { cause: 'sep' })],
  }),

  problem({
    id: 'u7.14.stall-speed',
    title: 'Stall speed with and without flaps',
    exam: 'u7',
    ch: '7.3',
    lab: 'airfoil',
    src: 'Flux, written for the Airfoil lab',
    topics: ['airfoil'],
    principles: ['airfoil'],
    vars: { WkN: choice([10, '10 kN'], [15, '15 kN']), S: range(10, 14, 2, 'm²') },
    text: (T) => `A light plane weighing ${T.WkN} with wing area ${T.S} flies in air (ρ = 1.225 kg/m³). Clean C_Lmax = 1.45; with flaps C_Lmax = 2.15. Find stall speed clean V_s (m/s) and with flaps V_s,flap (m/s).`,
    parts: [
      num('Vs', ($) => Math.sqrt((2 * $.WkN * 1000) / (1.225 * $.S * 1.45)), 'm/s', { label: 'V_s' }),
      num('VsFlap', ($) => Math.sqrt((2 * $.WkN * 1000) / (1.225 * $.S * 2.15)), 'm/s', { label: 'V_s,flap' }),
    ],
    level: 3,
    hints: ['Set lift equal to weight: ½ ρ V_s² S C_Lmax = W.', 'Flaps raise C_Lmax, lowering stall speed.'],
    steps: ($, sig) => {
      const vs = Math.sqrt((2 * $.WkN * 1000) / (1.225 * $.S * 1.45));
      const vf = Math.sqrt((2 * $.WkN * 1000) / (1.225 * $.S * 2.15));
      return [String.raw`$V_s = ${sig(vs)}$ m/s, $V_{s,\text{flap}} = ${sig(vf)}$ m/s.`];
    },
    second: ($) => {
      const Vs = Math.sqrt((2 * $.WkN * 1000) / (1.225 * $.S * 1.45));
      return { Vs, VsFlap: Vs * Math.sqrt(1.45 / 2.15) };
    },
    cases: [kase('10 kN, 12 m²', { WkN: 10, S: 12 }, { Vs: 30.65, VsFlap: 25.17 })],
  }),

  problem({
    id: 'u7.15.kj-circulation',
    title: 'Kutta-Joukowski lift from circulation',
    exam: 'u7',
    ch: '7.3',
    lab: 'airfoil',
    src: 'Flux, written for the Airfoil lab',
    topics: ['airfoil'],
    principles: ['airfoil'],
    vars: { CL: choice([0.6, 'C_L = 0.6'], [1.0, 'C_L = 1.0']), V: range(30, 50, 10, 'm/s') },
    text: (T) => `A wing of chord c = 1.2 m and span b = 10 m flies at ${T.V} in air (ρ = 1.225 kg/m³) with ${T.CL}. Find bound circulation Γ (m²/s) and lift L (kN).`,
    parts: [
      num('gamma', ($) => 0.5 * $.V * 1.2 * $.CL, 'm²/s', { label: 'Γ' }),
      num('L', ($) => (1.225 * $.V * (0.5 * $.V * 1.2 * $.CL) * 10) / 1000, 'kN', { label: 'L' }),
    ],
    level: 2,
    hints: ['Circulation is Γ = ½ V c C_L.', 'Lift is L = ρ V Γ b.'],
    steps: ($, sig) => {
      const g = 0.5 * $.V * 1.2 * $.CL;
      return [String.raw`$\Gamma = ${sig(g)}$ m²/s, $L = ${sig((1.225 * $.V * g * 10) / 1000)}$ kN.`];
    },
    second: ($) => {
      const L = (0.5 * $.CL * 1.225 * $.V * $.V * 12) / 1000;
      return { gamma: (L * 1000) / (1.225 * $.V * 10), L };
    },
    cases: [kase('C_L = 0.6 at 40 m/s', { CL: 0.6, V: 40 }, { gamma: 14.4, L: 7.056 })],
  }),
];

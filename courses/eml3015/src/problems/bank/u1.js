/**
 * Unit 1 bank: fluid properties, viscosity, rotating viscometers, rheology, and surface tension.
 * Preserves existing ids u1.1.* through u1.8.* verbatim and adds 10 varied problems (18 total).
 */
import { FLUIDS, couetteStress, settlingTime } from '@flux/subjects/mechanics/couette.js';
import { LIQUIDS } from '@flux/subjects/mechanics/capillary.js';
import { RHEOLOGY_FLUIDS, apparentViscosity, viscometerTorque } from '@flux/subjects/mechanics/eml3015-viscometer.js';
import { choice, kase, num, problem, range } from '../kit.js';

const liquid = () => choice(['water', 'water'], ['mercury', 'mercury'], ['oil', 'olive oil'], ['glycerol', 'glycerol']);
const mu = ($) => FLUIDS[$.fluid].mu;
const nu = ($) => FLUIDS[$.fluid].mu / FLUIDS[$.fluid].rho;
const muText = ($, sig) => String.raw`$\mu = ${sig(mu($))}\ \mathrm{Pa\cdot s}$`;
const pick = (id, label, options, correct) => ({
  id,
  kind: 'choice',
  label,
  options: options.map(([value, text, why]) => ({ value, label: text, why })),
  correct,
  multi: false,
});

export const sink = ($, cos = Math.cos((140 * Math.PI) / 180), rad = (r) => r) => {
  const L = LIQUIDS.mercury;
  return ((-2 * L.sigma * cos) / (L.rho * 9.81 * rad(Number($.r)) * 1e-3)) * 1000;
};
export const jump = ($, k = 2) => (k * LIQUIDS.water.sigma) / (Number($.r) * 1e-3);
export const rise = ($, rad = (r) => r, unit = 1e-3) => {
  const L = LIQUIDS.water;
  return ((2 * L.sigma) / (L.rho * 9.81 * rad(Number($.r)) * unit)) * 1000;
};
export const viscTorque = ($, mode = 'exact') => {
  const R2 = 0.05;
  const R1 = R2 - $.gapMm * 1e-3;
  const r = viscometerTorque({ mu: $.mu, omega: $.omega, R1, R2, L: 0.12, rho: 880 });
  return (mode === 'approx' ? r.torqueApprox : r.torqueExact) * 1000;
};
export const paintMu = ($, g) => apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: g }).muApp;

export default [
  problem({
    id: 'u1.1.shear-stress',
    title: 'Stress under a moving plate',
    exam: 'u1',
    ch: '1.1',
    lab: 'viscosity',
    src: 'Flux, written for the Viscosity lab',
    topics: ['viscosity'],
    principles: ['viscosity-law'],
    vars: { fluid: liquid(), U: range(0.2, 1, 0.1, 'm/s'), h: range(1, 5, 0.5, 'mm', 1e-3) },
    text: (T, $, sig) => String.raw`A plate slides at ${T.U} over a ${T.h} layer of ${T.fluid} (${muText($, sig)}) on a still floor. Find the shear stress on the plate.`,
    parts: [num('tau', ($) => couetteStress(mu($), $.U, $.h), 'Pa', { label: 'shear stress' })],
    level: 1,
    hints: ['The stress is the viscosity times the velocity gradient across the layer.', 'The speed runs from 0 at the floor to U at the plate, so the gradient is U/h, with h in metres.'],
    steps: ($, sig) => [String.raw`$\tau = \mu U/h = ${sig(mu($))} \times ${sig($.U)} / ${sig($.h)} = ${sig(couetteStress(mu($), $.U, $.h))}$ Pa.`],
    sim: {
      scenario: 'water',
      setup(s, $) {
        s.fluid = $.fluid;
        s.U = $.U;
        s.h = $.h * 1000;
      },
      read: (c) => ({ tau: c.tau }),
    },
    cases: [kase('The notes’ water example: 0.5 m/s over 2 mm', { fluid: 'water', U: 0.5, h: 2 }, { tau: 0.2504 })],
  }),

  problem({
    id: 'u1.2.plate-force',
    title: 'Force to drag a plate',
    exam: 'u1',
    ch: '1.1',
    lab: 'viscosity',
    src: 'Flux, written for the Viscosity lab',
    topics: ['viscosity'],
    principles: ['viscosity-law'],
    vars: { fluid: liquid(), U: range(0.2, 1, 0.1, 'm/s'), h: range(1, 5, 0.5, 'mm', 1e-3) },
    text: (T, $, sig) => String.raw`A 0.1 m² plate is dragged at ${T.U} over a ${T.h} layer of ${T.fluid} (${muText($, sig)}). What force holds it at that speed?`,
    parts: [num('F', ($) => couetteStress(mu($), $.U, $.h) * 0.1, 'N', { label: 'force' })],
    level: 2,
    hints: ['At steady speed the pull balances the fluid’s drag on the plate.', 'Find the stress μU/h, then multiply by the plate’s area 0.1 m².'],
    steps: ($, sig) => [String.raw`$F = \tau A = (${sig(mu($))} \times ${sig($.U)} / ${sig($.h)})(0.1) = ${sig(couetteStress(mu($), $.U, $.h) * 0.1)}$ N.`],
    sim: {
      scenario: 'water',
      setup(s, $) {
        s.fluid = $.fluid;
        s.U = $.U;
        s.h = $.h * 1000;
      },
      read: (c) => ({ F: c.force }),
    },
    cases: [kase('The notes’ water example: 0.5 m/s over 2 mm, 0.1 m²', { fluid: 'water', U: 0.5, h: 2 }, { F: 0.02504 })],
  }),

  problem({
    id: 'u1.3.settling-time',
    title: 'Time for a layer to settle',
    exam: 'u1',
    ch: '1.2',
    lab: 'viscosity',
    src: 'Flux, written for the Viscosity lab',
    topics: ['diffusion'],
    principles: ['momentum-diffusion'],
    vars: { fluid: choice(['water', 'water'], ['mercury', 'mercury'], ['oil', 'olive oil'], ['glycerol', 'glycerol'], ['air', 'air']), h: range(1, 4, 0.5, 'mm', 1e-3) },
    text: (T, $, sig) => String.raw`A plate over a ${T.h} layer of ${T.fluid} ($\nu = ${sig(nu($))}\ \mathrm{m^2/s}$) starts from rest. How long until the profile is within 1% of a straight line, using $t_1 = \frac{h^2}{\pi^2\nu}\ln\frac{200}{\pi}$?`,
    parts: [num('t1', ($) => settlingTime(nu($), $.h), 's', { label: 'settling time' })],
    level: 2,
    hints: ['Momentum diffuses at the kinematic viscosity ν = μ/ρ.', 'Convert h to metres before squaring.'],
    steps: ($, sig) => [String.raw`$t_1 = \frac{(${sig($.h)})^2}{\pi^2(${sig(nu($))})}\ln\frac{200}{\pi} = ${sig(settlingTime(nu($), $.h))}$ s.`],
    sim: { scenario: 'water', setup(s, $) { s.fluid = $.fluid; s.h = $.h * 1000; }, read: (c) => ({ t1: c.t1 }) },
    cases: [kase('The notes’ water example: 2 mm', { fluid: 'water', h: 2 }, { t1: 1.6807 })],
  }),

  problem({
    id: 'u1.4.dense-or-thick',
    title: 'Dense is not thick',
    exam: 'u1',
    ch: '1.1',
    kind: 'conceptual',
    lab: 'viscosity',
    src: 'Flux, written for the Viscosity lab',
    topics: ['viscosity'],
    principles: ['viscosity-law'],
    vars: { pair: choice(['mercury', 'mercury (13.5× denser than water)'], ['glycerol', 'glycerol (1.26× denser than water)']) },
    text: (T) => `A plate moves at the same speed over the same thin gap of water, then of ${T.pair}. How does the steady shear stress compare with water’s?`,
    parts: [
      pick('ratio', 'stress compared with water', [
        ['huge', 'much larger, following the viscosity ratio (~1,400×)', 'That matches glycerol, whose viscosity really is ~1,400 times water’s.'],
        ['density', 'larger in proportion to density', 'Density does not enter steady Couette stress τ = μU/h.'],
        ['little', 'only slightly larger (~1.5×)', 'That matches mercury: dense, yet only 1.52 times more viscous than water.'],
      ], ($) => ($.pair === 'mercury' ? 'little' : 'huge')),
    ],
    level: 1,
    hints: ['Check whether density appears in τ = μU/h.', 'Compare dynamic viscosity μ, not density ρ.'],
    steps: ($) => [$.pair === 'mercury' ? 'Mercury has μ = 1.526 mPa·s vs water 1.002 mPa·s, so τ is only 1.52× larger.' : 'Glycerol has μ = 1.412 Pa·s vs water 1.002 mPa·s, about 1,410× larger.'],
    sim: {
      scenario: 'water',
      setup(s, $) { s.fluid = $.pair; },
      read: (c) => ({ ratio: c.tau > 50 ? 'huge' : 'little' }),
    },
    cases: [kase('Mercury against water', { pair: 'mercury' }, { ratio: 'little' })],
  }),

  problem({
    id: 'u1.5.rise',
    title: 'Water up a thin tube',
    exam: 'u1',
    ch: '1.4',
    lab: 'capillary',
    src: 'Flux, written for the Capillary lab',
    topics: ['capillarity'],
    principles: ['capillarity'],
    vars: { r: choice(['0.1', '0.1 mm'], ['0.25', '0.25 mm'], ['0.5', '0.5 mm'], ['1', '1 mm']) },
    text: (T) => `A clean glass tube of radius ${T.r} stands in water (σ = 0.0728 N/m, θ = 0°, ρ = 998 kg/m³). How high does the water rise, in mm?`,
    parts: [num('h', ($) => rise($), 'mm', { label: 'h' })],
    level: 1,
    hints: ['The wall’s pull 2πrσ cos θ holds up the column’s weight ρgπr²h.', 'h = 2σ cos θ/(ρgr), with r in metres.'],
    steps: ($) => [String.raw`$h = \frac{2(0.0728)}{998 \times 9.81 \times ${Number($.r) / 1000}} = ${Number(rise($).toPrecision(3))}$ mm.`],
    sim: { scenario: 'water', setup(s, $) { s.rmm = Number($.r); }, read: (c) => ({ h: c.hmm }) },
    cases: [kase('0.5 mm', { r: '0.5' }, { h: 29.74 })],
  }),

  problem({
    id: 'u1.6.mercury',
    title: 'Mercury in glass',
    exam: 'u1',
    ch: '1.4',
    kind: 'conceptual',
    lab: 'capillary',
    src: 'Flux, written for the Capillary lab',
    topics: ['capillarity'],
    principles: ['capillarity'],
    vars: { r: choice(['0.5', 'a 0.5 mm tube'], ['1', 'a 1 mm tube']) },
    text: (T) => `${T.r} of clean glass is dipped in mercury, which meets glass at about 140°. Where does the mercury inside settle?`,
    parts: [
      pick('a', 'the mercury inside', [
        ['above', 'above the outside level, like water', 'Only a liquid that wets the glass, θ < 90°, rises.'],
        ['below', 'below the outside level', 'cos 140° < 0: surface tension pulls the column down.'],
        ['level', 'level with the outside', 'Only at θ = 90° does the meniscus stay flat and level.'],
      ], () => 'below'),
    ],
    level: 1,
    hints: ['Look at the sign of cos θ.', 'h = 2σ cos θ/(ρgr).'],
    steps: () => ['cos 140° = −0.77, so the capillary height is negative (a depression).'],
    sim: { scenario: 'mercury', setup(s, $) { s.rmm = Number($.r); }, read: (c) => ({ a: c.hmm < 0 ? 'below' : 'above' }) },
    cases: [kase('0.5 mm', { r: '0.5' }, { a: 'below' })],
  }),

  problem({
    id: 'u1.7.sink',
    title: 'How far mercury sinks',
    exam: 'u1',
    ch: '1.4',
    lab: 'capillary',
    src: 'Flux, written for the Capillary lab',
    topics: ['capillarity'],
    principles: ['capillarity'],
    vars: { r: choice(['0.25', '0.25 mm'], ['0.5', '0.5 mm'], ['1', '1 mm']) },
    text: (T) => `A clean glass tube of radius ${T.r} stands in mercury (σ = 0.485 N/m, θ = 140°, ρ = 13 534 kg/m³). How far below the outside level does the mercury inside sit, in mm?`,
    parts: [num('d', ($) => sink($), 'mm', { label: 'depth' })],
    level: 2,
    hints: ['Jurin’s h = 2σ cos θ/(ρgr) is negative here.', 'The positive depression depth is −h.'],
    steps: ($) => [String.raw`$-h = -\frac{2(0.485)\cos 140^\circ}{13534 \times 9.81 \times ${Number($.r) / 1000}} = ${Number(sink($).toPrecision(3))}$ mm.`],
    sim: { scenario: 'mercury', setup(s, $) { s.rmm = Number($.r); }, read: (c) => ({ d: -c.hmm }) },
    cases: [kase('0.5 mm', { r: '0.5' }, { d: 11.19 })],
  }),

  problem({
    id: 'u1.8.jump',
    title: 'Pressure inside a drop',
    exam: 'u1',
    ch: '1.4',
    lab: 'capillary',
    src: 'Flux, written for the Capillary lab',
    topics: ['capillarity'],
    principles: ['capillarity'],
    vars: { r: choice(['0.05', '0.05 mm'], ['0.2', '0.2 mm'], ['1', '1 mm']) },
    text: (T) => `A spherical water drop (σ = 0.0728 N/m) has radius ${T.r}. How much higher is the pressure inside than outside, in Pa?`,
    parts: [num('dp', ($) => jump($), 'Pa', { label: 'Δp' })],
    level: 1,
    hints: ['Δp = σ(1/R₁ + 1/R₂).', 'For a sphere both radii equal R, and a drop has one surface.'],
    steps: ($) => [String.raw`$\Delta p = 2\sigma/R = 2(0.0728)/${Number($.r) / 1000} = ${Number(jump($).toPrecision(3))}$ Pa.`],
    sim: { scenario: 'water', setup(s, $) { s.rmm = Number($.r); }, read: (c) => ({ dp: c.dp }) },
    cases: [kase('0.2 mm', { r: '0.2' }, { dp: 728 })],
  }),

  // --- New Unit 1 problems (10 problems -> 18 total) ---
  problem({
    id: 'u1.9.viscometer-torque',
    title: 'Torque on a rotating spindle',
    exam: 'u1',
    ch: '1.3',
    lab: 'viscometer',
    src: 'Flux, written for the Viscometer lab',
    topics: ['viscometer', 'viscosity'],
    principles: ['rheology'],
    vars: {
      mu: range(0.1, 0.4, 0.05, 'Pa·s'),
      omega: range(6, 20, 2, 'rad/s'),
      gapMm: range(2, 10, 2, 'mm'),
    },
    text: (T) => `A concentric-cylinder viscometer (outer cup radius $R_2 = 50$ mm, wetted length $L = 0.12$ m) holds oil of viscosity ${T.mu} with a radial gap of ${T.gapMm}. The inner spindle rotates at ${T.omega}. Find the exact torque in mN·m.`,
    parts: [num('T', ($) => viscTorque($, 'exact'), 'mN·m', { label: 'exact torque' })],
    level: 2,
    hints: ['Use the exact concentric-cylinder formula with R₁ = R₂ − h in metres.', 'Convert torque from N·m to mN·m by multiplying by 1,000.'],
    steps: ($, sig) => [String.raw`$R_1 = ${(50 - $.gapMm) / 1000}$ m. $T = \frac{4\pi\mu\omega L R_1^2 R_2^2}{R_2^2 - R_1^2} = ${sig(viscTorque($, 'exact'))}$ mN·m.`],
    second: ($) => ({ T: viscometerTorque({ mu: $.mu, omega: $.omega, R1: 0.05 - $.gapMm * 1e-3, R2: 0.05, L: 0.12 }).torqueIntegral * 1000 }),
    cases: [kase('Notes example: oil, 4 mm gap, 12 rad/s', { mu: 0.24, omega: 12, gapMm: 4 }, { T: 59.83 })],
  }),

  problem({
    id: 'u1.10.narrow-gap-error',
    title: 'Exact torque vs narrow-gap estimate',
    exam: 'u1',
    ch: '1.3',
    lab: 'viscometer',
    src: 'Flux, written for the Viscometer lab',
    topics: ['viscometer'],
    principles: ['rheology'],
    vars: { omega: range(8, 24, 4, 'rad/s'), gapMm: range(4, 12, 4, 'mm') },
    text: (T) => `Motor oil ($\\mu = 0.24$ Pa·s) fills a viscometer with $R_2 = 50$ mm, $L = 0.12$ m, and radial gap ${T.gapMm} at ${T.omega}. Find (a) the exact torque and (b) the percentage error of the narrow-gap formula relative to exact torque.`,
    parts: [
      num('T', ($) => viscTorque({ ...$, mu: 0.24 }, 'exact'), 'mN·m', { label: 'exact torque' }),
      num('err', ($) => {
        const ex = viscTorque({ ...$, mu: 0.24 }, 'exact');
        const ap = viscTorque({ ...$, mu: 0.24 }, 'approx');
        return ((ex - ap) / ex) * 100;
      }, '%', { label: 'error' }),
    ],
    level: 3,
    hints: ['Compute both exact cylindrical Couette torque and flat-plate narrow-gap torque.', 'The percentage underestimate is (T_exact − T_approx)/T_exact × 100%.'],
    steps: ($, sig) => {
      const ex = viscTorque({ ...$, mu: 0.24 }, 'exact');
      const ap = viscTorque({ ...$, mu: 0.24 }, 'approx');
      return [
        String.raw`$T_{\text{exact}} = ${sig(ex)}$ mN·m, $T_{\text{approx}} = ${sig(ap)}$ mN·m.`,
        String.raw`Percent difference $= \frac{T_{\text{exact}}-T_{\text{approx}}}{T_{\text{exact}}}\times 100\% = ${sig(((ex - ap) / ex) * 100)}\%$.`,
      ];
    },
    second: ($) => {
      const R1 = 0.05 - $.gapMm * 1e-3;
      const ex = viscometerTorque({ mu: 0.24, omega: $.omega, R1, R2: 0.05, L: 0.12 });
      return { T: ex.torqueIntegral * 1000, err: ((ex.torqueExact - ex.torqueApprox) / ex.torqueExact) * 100 };
    },
    cases: [kase('Wide 12 mm gap at 15 rad/s', { omega: 15, gapMm: 12 }, { T: 18.56, err: 33.12 })],
  }),

  problem({
    id: 'u1.11.bearing-power',
    title: 'Viscous power lost in a journal bearing',
    exam: 'u1',
    ch: '1.3',
    lab: 'viscometer',
    src: 'Flux, written for the Viscometer lab',
    topics: ['viscometer', 'viscosity'],
    principles: ['viscosity-law'],
    vars: { omega: range(20, 100, 20, 'rad/s'), gapMm: choice([0.5, '0.5 mm'], [1, '1 mm']) },
    text: (T) => `A shaft of radius $R_1 = 25$ mm sits inside a fixed sleeve of length $L = 0.08$ m with a uniform ${T.gapMm} oil gap ($\\mu = 0.12$ Pa·s). Turning at ${T.omega}, find (a) the exact torque in N·m and (b) the mechanical power dissipated as heat in W.`,
    parts: [
      num('T', ($) => viscometerTorque({ mu: 0.12, omega: $.omega, R1: 0.025, R2: 0.025 + Number($.gapMm) * 1e-3, L: 0.08 }).torqueExact, 'N·m', { label: 'torque' }),
      num('P', ($) => viscometerTorque({ mu: 0.12, omega: $.omega, R1: 0.025, R2: 0.025 + Number($.gapMm) * 1e-3, L: 0.08 }).powerW, 'W', { label: 'power' }),
    ],
    level: 2,
    hints: ['Find torque T first with R₂ = R₁ + gap.', 'Shaft power is P = T ω with ω in rad/s.'],
    steps: ($, sig) => {
      const r = viscometerTorque({ mu: 0.12, omega: $.omega, R1: 0.025, R2: 0.025 + Number($.gapMm) * 1e-3, L: 0.08 });
      return [String.raw`$T = ${sig(r.torqueExact)}$ N·m.`, String.raw`$P = T\omega = ${sig(r.powerW)}$ W.`];
    },
    second: ($) => {
      const r = viscometerTorque({ mu: 0.12, omega: $.omega, R1: 0.025, R2: 0.025 + Number($.gapMm) * 1e-3, L: 0.08 });
      return { T: r.torqueIntegral, P: r.torqueIntegral * $.omega };
    },
    cases: [kase('60 rad/s, 1 mm gap', { omega: 60, gapMm: 1 }, { T: 0.05996, P: 3.598 })],
  }),

  problem({
    id: 'u1.12.power-law-paint',
    title: 'Shear-thinning paint viscosity',
    exam: 'u1',
    ch: '1.3',
    lab: 'viscometer',
    src: 'Flux, written for the Viscometer lab',
    topics: ['rheology'],
    principles: ['rheology'],
    vars: { g: range(50, 300, 50, 's⁻¹') },
    text: (T) => `Latex paint obeys $\\tau = 3.2\\,\\dot\\gamma^{0.55}$ (Pa, with $\\dot\\gamma$ in s⁻¹). At a shear rate of ${T.g}, find (a) the shear stress $\\tau$ and (b) the apparent viscosity $\\mu_{\\text{app}}$.`,
    parts: [
      num('tau', ($) => apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: $.g }).tau, 'Pa', { label: 'shear stress' }),
      num('muApp', ($) => apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: $.g }).muApp, 'Pa·s', { label: 'apparent viscosity' }),
    ],
    level: 2,
    hints: ['Plug γ̇ into τ = K γ̇^n directly.', 'Apparent viscosity is the secant ratio μ_app = τ/γ̇.'],
    steps: ($, sig) => {
      const r = apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: $.g });
      return [String.raw`$\tau = 3.2(${$.g})^{0.55} = ${sig(r.tau)}$ Pa.`, String.raw`$\mu_{\text{app}} = \tau/\dot\gamma = ${sig(r.muApp)}$ Pa·s.`];
    },
    second: ($) => {
      const r = apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: $.g });
      return { tau: r.tauCheck, muApp: r.tauCheck / $.g };
    },
    cases: [kase('Notes example at 138 s⁻¹', { g: 138 }, { tau: 48.09, muApp: 0.3485 })],
  }),

  problem({
    id: 'u1.13.rheology-kind',
    title: 'Classify a fluid from two readings',
    exam: 'u1',
    ch: '1.3',
    kind: 'conceptual',
    lab: 'viscometer',
    src: 'Flux, written for the Viscometer lab',
    topics: ['rheology'],
    principles: ['rheology'],
    vars: {
      behavior: choice(
        ['thin', 'μ_app falls from 0.35 Pa·s to 0.26 Pa·s'],
        ['thick', 'μ_app rises from 0.73 Pa·s to 1.00 Pa·s'],
        ['bingham', 'holds 100 Pa without flowing, then flows linearly above 120 Pa'],
      ),
    },
    text: (T) => `When you double the spindle speed in a viscometer, a test fluid ${T.behavior}. Which fluid model matches?`,
    parts: [
      pick('kind', 'fluid behavior', [
        ['bingham', 'Bingham plastic (yield stress τ₀ > 0)', 'A Bingham plastic acts like a rigid solid until τ exceeds τ₀.'],
        ['thick', 'shear-thickening (dilatant, n > 1)', 'Dilatant fluids stiffen as shear rate rises.'],
        ['thin', 'shear-thinning (pseudoplastic, n < 1)', 'Pseudoplastic fluids like paint and blood thin when sheared faster.'],
      ], ($) => $.behavior),
    ],
    level: 1,
    hints: ['Check whether μ_app increases, decreases, or waits for a threshold stress.', 'Compare with the flow-curve slopes in the Viscometer lab.'],
    steps: ($) => [$.behavior === 'thin' ? 'Decreasing μ_app means n < 1 (shear-thinning).' : $.behavior === 'thick' ? 'Increasing μ_app means n > 1 (shear-thickening).' : 'A non-zero stress with zero shear rate marks a Bingham plastic.'],
    sim: {
      scenario: 'paint',
      setup(s, $) { s.fluid = $.behavior === 'thin' ? 'paint' : $.behavior === 'thick' ? 'starch' : 'toothpaste'; },
      read: (c) => ({ kind: c.fluid.tau0 > 0 ? 'bingham' : c.fluid.n > 1 ? 'thick' : 'thin' }),
    },
    cases: [kase('Paint example', { behavior: 'thin' }, { kind: 'thin' })],
  }),

  problem({
    id: 'u1.14.bingham-stress',
    title: 'Bingham paste flow',
    exam: 'u1',
    ch: '1.3',
    lab: 'viscometer',
    src: 'Flux, written for the Viscometer lab',
    topics: ['rheology'],
    principles: ['rheology'],
    vars: { g: range(10, 80, 10, 's⁻¹') },
    text: (T) => `A paste behaves as a Bingham plastic with yield stress $\\tau_0 = 120$ Pa and plastic viscosity $K = 1.8$ Pa·s. At shear rate ${T.g}, find (a) the total shear stress and (b) the apparent viscosity.`,
    parts: [
      num('tau', ($) => 120 + 1.8 * $.g, 'Pa', { label: 'shear stress' }),
      num('muApp', ($) => (120 + 1.8 * $.g) / $.g, 'Pa·s', { label: 'apparent viscosity' }),
    ],
    level: 2,
    hints: ['Add the yield stress to the viscous term: τ = τ₀ + K γ̇.', 'Even though K is constant, μ_app = τ/γ̇ decreases with γ̇ because of τ₀/γ̇.'],
    steps: ($, sig) => [String.raw`$\tau = 120 + 1.8(${$.g}) = ${sig(120 + 1.8 * $.g)}$ Pa.`, String.raw`$\mu_{\text{app}} = ${sig((120 + 1.8 * $.g) / $.g)}$ Pa·s.`],
    second: ($) => {
      const r = apparentViscosity({ ...RHEOLOGY_FLUIDS.toothpaste, gammaDot: $.g });
      return { tau: r.tauCheck, muApp: r.tauCheck / $.g };
    },
    cases: [kase('Shear rate 40 s⁻¹', { g: 40 }, { tau: 192, muApp: 4.8 })],
  }),

  problem({
    id: 'u1.15.bubble-vs-drop',
    title: 'Soap bubble vs liquid drop',
    exam: 'u1',
    ch: '1.4',
    lab: 'capillary',
    src: 'Flux, written for the Capillary lab',
    topics: ['capillarity'],
    principles: ['capillarity'],
    vars: { rMm: choice([0.2, '0.2 mm'], [0.5, '0.5 mm'], [1, '1 mm']) },
    text: (T) => `Compare a water droplet and a soapy water bubble (both using $\\sigma = 0.0728$ N/m) of radius ${T.rMm}. Find (a) $\\Delta p$ inside the drop and (b) $\\Delta p$ inside the soap bubble.`,
    parts: [
      num('drop', ($) => (2 * 0.0728) / (Number($.rMm) * 1e-3), 'Pa', { label: 'drop Δp' }),
      num('bubble', ($) => (4 * 0.0728) / (Number($.rMm) * 1e-3), 'Pa', { label: 'bubble Δp' }),
    ],
    level: 2,
    hints: ['Count how many liquid-air interfaces each object has.', 'A drop has one surface (2σ/R); a soap bubble has two (4σ/R).'],
    steps: ($, sig) => {
      const d = (2 * 0.0728) / (Number($.rMm) * 1e-3);
      return [String.raw`Drop: $\Delta p = 2\sigma/R = ${sig(d)}$ Pa.`, String.raw`Bubble: $\Delta p = 4\sigma/R = ${sig(2 * d)}$ Pa.`];
    },
    second: ($) => {
      const R = Number($.rMm) * 1e-3;
      return { drop: 0.0728 * (1 / R + 1 / R), bubble: 2 * 0.0728 * (1 / R + 1 / R) };
    },
    cases: [kase('Radius 0.2 mm', { rMm: 0.2 }, { drop: 728, bubble: 1456 })],
  }),

  problem({
    id: 'u1.16.two-plate-ratio',
    title: 'Design choice: plate gap and viscosity',
    exam: 'u1',
    ch: '1.1',
    kind: 'conceptual',
    lab: 'viscosity',
    src: 'Flux, written for the Viscosity lab',
    topics: ['viscosity'],
    principles: ['viscosity-law'],
    vars: { change: choice(['halfgap', 'halve the gap h'], ['doubleU', 'double the speed U'], ['doubleA', 'double the plate area A']) },
    text: (T) => `A steady laminar slider bearing runs over oil. If you ${T.change} while holding everything else fixed, what happens to the shear stress τ and total drag force F?`,
    parts: [
      pick('effect', 'effect on τ and F', [
        ['tauSameF2', 'τ stays the same; F doubles', 'Area multiplies τ to give F, so changing A alone leaves τ unchanged.'],
        ['both2', 'both τ and F double', 'Both halving h and doubling U double the gradient U/h, which doubles τ and F.'],
        ['tau2Fsame', 'τ doubles; F stays the same', 'Since F = τA with A fixed, F must scale with τ.'],
      ], ($) => ($.change === 'doubleA' ? 'tauSameF2' : 'both2')),
    ],
    level: 3,
    hints: ['Write τ = μU/h and F = τA separately.', 'Check whether the changed variable sits in τ, in A, or neither.'],
    steps: ($) => [$.change === 'doubleA' ? 'A does not enter τ = μU/h, so τ is unchanged while F = τA doubles.' : 'Changing U/h by 2× doubles τ, and at constant area F = τA also doubles.'],
    second: ($) => ({ effect: $.change === 'doubleA' ? 'tauSameF2' : 'both2' }),
    cases: [kase('Doubling area', { change: 'doubleA' }, { effect: 'tauSameF2' })],
  }),

  problem({
    id: 'u1.17.capillary-energy',
    title: 'Column rise and Laplace drop pressure',
    exam: 'u1',
    ch: '1.4',
    lab: 'capillary',
    src: 'Flux, written for the Capillary lab',
    topics: ['capillarity'],
    principles: ['capillarity'],
    vars: { liquid: choice(['water', 'water'], ['ethanol', 'ethanol']), rMm: choice([0.25, '0.25 mm'], [0.5, '0.5 mm'], [1, '1 mm']) },
    text: (T) => `A clean glass capillary of radius ${T.rMm} dips into ${T.liquid} ($\\theta = 0^\\circ$). Find (a) the rise height in mm and (b) the gauge pressure just below the meniscus in Pa (negative because it sits below atmospheric).`,
    parts: [
      num('h', ($) => {
        const L = LIQUIDS[$.liquid];
        return ((2 * L.sigma) / (L.rho * 9.81 * Number($.rMm) * 1e-3)) * 1000;
      }, 'mm', { label: 'rise' }),
      num('p', ($) => {
        const L = LIQUIDS[$.liquid];
        return (-2 * L.sigma) / (Number($.rMm) * 1e-3);
      }, 'Pa', { label: 'pressure below meniscus' }),
    ],
    level: 3,
    hints: ['Just under the concave meniscus, pressure drops by 2σ/r below atmospheric.', 'At the outside free surface, p = p_atm, so p_meniscus = p_atm − ρgh.'],
    steps: ($, sig) => {
      const L = LIQUIDS[$.liquid];
      const h = ((2 * L.sigma) / (L.rho * 9.81 * Number($.rMm) * 1e-3)) * 1000;
      const p = (-2 * L.sigma) / (Number($.rMm) * 1e-3);
      return [String.raw`$h = ${sig(h)}$ mm.`, String.raw`$p_{\text{gauge}} = -\rho g h = -2\sigma/r = ${sig(p)}$ Pa.`];
    },
    sim: {
      scenario: 'water',
      setup(s, $) { s.liquid = $.liquid; s.rmm = Number($.rMm); },
      read: (c) => ({ h: c.hmm, p: -c.dp }),
    },
    cases: [kase('Ethanol in 1 mm tube', { liquid: 'ethanol', rMm: 1 }, { h: 5.762, p: -44.6 })],
  }),

  problem({
    id: 'u1.18.settling-scaling',
    title: 'Startup diffusion and viscosity tradeoff',
    exam: 'u1',
    ch: '1.2',
    lab: 'viscosity',
    src: 'Flux, written for the Viscosity lab',
    topics: ['diffusion', 'viscosity'],
    principles: ['momentum-diffusion'],
    vars: { hMm: choice([2, '2 mm'], [4, '4 mm']) },
    text: (T) => `Compare water ($\\mu = 1.002\\times 10^{-3}$ Pa·s, $\\rho = 998$ kg/m³) and glycerol ($\\mu = 1.412$ Pa·s, $\\rho = 1261$ kg/m³) in a ${T.hMm} gap with a plate at 0.5 m/s. Find (a) glycerol’s 1% settling time in ms and (b) the ratio of glycerol’s steady stress to water’s.`,
    parts: [
      num('tMs', ($) => settlingTime(FLUIDS.glycerol.mu / FLUIDS.glycerol.rho, Number($.hMm) * 1e-3) * 1000, 'ms', { label: 'glycerol settling time' }),
      num('ratio', ($) => couetteStress(FLUIDS.glycerol.mu, 0.5, Number($.hMm) * 1e-3) / couetteStress(FLUIDS.water.mu, 0.5, Number($.hMm) * 1e-3), '', { label: 'stress ratio' }),
    ],
    level: 3,
    hints: ['Settling time scales with h²/ν, where ν = μ/ρ.', 'Steady stress ratio at equal U and h equals μ_glycerol / μ_water.'],
    steps: ($, sig) => {
      const tMs = settlingTime(FLUIDS.glycerol.mu / FLUIDS.glycerol.rho, Number($.hMm) * 1e-3) * 1000;
      const ratio = FLUIDS.glycerol.mu / FLUIDS.water.mu;
      return [String.raw`Glycerol settles in ${sig(tMs)} ms.`, String.raw`Stress ratio $= \mu_g/\mu_w = ${sig(ratio)}$.`];
    },
    second: ($) => ({
      tMs: ((Number($.hMm) * 1e-3) ** 2 / (Math.PI * Math.PI * (FLUIDS.glycerol.mu / FLUIDS.glycerol.rho))) * Math.log(200 / Math.PI) * 1000,
      ratio: FLUIDS.glycerol.mu / FLUIDS.water.mu,
    }),
    cases: [kase('2 mm gap', { hMm: 2 }, { tMs: 1.503, ratio: 1410 })],
  }),

  problem({
    id: 'u1.19.capillary-radius',
    title: 'Wide tube vs narrow tube',
    exam: 'u1',
    ch: '1.4',
    kind: 'conceptual',
    lab: 'capillary',
    src: 'Flux, written for the Capillary lab',
    topics: ['capillarity'],
    principles: ['capillarity'],
    vars: { change: choice(['halve', 'halve the tube radius'], ['double', 'double the tube radius']) },
    text: (T) => `A glass tube stands upright in water. If you ${T.change}, what happens to the height of the capillary column?`,
    parts: [
      pick('dir', 'new height', [
        ['half', 'it falls to half the height', 'The weight of the lifted water grows as r² while the rim pull grows only as r, so doubling r halves h.'],
        ['double', 'it rises to twice the height', 'Halving the radius cuts weight faster than rim pull, doubling the rise h = 2σ cos θ/(ρgr).'],
        ['quad', 'it rises four times higher', 'One power of r cancels between the circumference (2πr) and area (πr²).'],
      ], ($) => ($.change === 'halve' ? 'double' : 'half')),
    ],
    level: 1,
    hints: ['Compare how circumference (pull) and area (weight) scale with r.', 'Check h = 2σ cos θ/(ρgr).'],
    steps: ($) => [$.change === 'halve' ? 'h ∝ 1/r, so halving r doubles h.' : 'h ∝ 1/r, so doubling r halves h.'],
    second: ($) => ({ dir: $.change === 'halve' ? 'double' : 'half' }),
    cases: [kase('Halving radius', { change: 'halve' }, { dir: 'double' })],
  }),
];

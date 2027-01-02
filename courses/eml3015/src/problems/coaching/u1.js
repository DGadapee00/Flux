/**
 * Unit 1 coaching: traps (wrong values from named mistakes) and fixes, per template.
 */
import { FLUIDS, couetteStress, settlingTime } from '@flux/subjects/mechanics/couette.js';
import { LIQUIDS } from '@flux/subjects/mechanics/capillary.js';
import { RHEOLOGY_FLUIDS, apparentViscosity, viscometerTorque } from '@flux/subjects/mechanics/eml3015-viscometer.js';
import { jump, rise, sink, viscTorque } from '../bank/u1.js';

const mu = ($) => FLUIDS[$.fluid].mu;
const nu = ($) => FLUIDS[$.fluid].mu / FLUIDS[$.fluid].rho;

export default {
  'u1.1.shear-stress': {
    traps: {
      tau: [
        [($) => mu($) * $.U, 'Divide by the gap. The stress follows the gradient U/h, not the speed alone.'],
        [($) => (mu($) * $.U) / ($.h * 1000), 'The gap is in millimetres. Convert it to metres before dividing.'],
      ],
    },
  },
  'u1.2.plate-force': {
    traps: {
      F: [
        [($) => couetteStress(mu($), $.U, $.h), 'That is the stress. Multiply by the plate’s 0.1 m² to get a force.'],
        [($) => mu($) * $.U * 0.1, 'Divide by the gap: the stress is μU/h.'],
      ],
    },
  },
  'u1.3.settling-time': {
    traps: {
      t1: [
        [($) => (($.h * $.h) / (Math.PI * Math.PI * mu($))) * Math.log(200 / Math.PI), 'Use the kinematic viscosity ν = μ/ρ, not μ. Motion spreads at ν.'],
        [($) => (($.h * $.h) / nu($)) * Math.log(200 / Math.PI), 'Divide by π² as well: the slowest mode decays on h²/(π²ν).'],
      ],
    },
  },
  'u1.5.rise': {
    traps: {
      h: [
        [($) => rise($, (r) => 2 * r), 'That uses the diameter. h = 2σ cos θ/(ρgr) takes the radius.'],
        [($) => rise($, (r) => r, 1), 'Put the radius in metres: 0.5 mm is 0.0005 m.'],
      ],
    },
  },
  'u1.7.sink': {
    traps: {
      d: [
        [($) => sink($, -1), 'Keep cos 140° = −0.77: the contact angle weakens the pull as well as reversing it.'],
        [($) => sink($, Math.cos((140 * Math.PI) / 180), (r) => 2 * r), 'That uses the diameter. Jurin’s law takes the radius.'],
      ],
    },
  },
  'u1.8.jump': {
    traps: {
      dp: [
        [($) => jump($, 1), 'A sphere curves both ways: Δp = σ(1/R + 1/R) = 2σ/R.'],
        [($) => jump($, 4), 'That is a soap bubble, which has two surfaces. A drop has one: 2σ/R.'],
      ],
    },
  },
  'u1.9.viscometer-torque': {
    traps: {
      T: [
        [($) => viscTorque($, 'approx'), 'That is the narrow-gap flat-plate estimate. Use the exact concentric-cylinder formula.'],
        [($) => viscTorque($, 'exact') / 1000, 'Convert torque from N·m to mN·m by multiplying by 1,000.'],
      ],
    },
  },
  'u1.10.narrow-gap-error': {
    traps: {
      T: [
        [($) => viscTorque({ ...$, mu: 0.24 }, 'approx'), 'That is the narrow-gap estimate, not the exact concentric-cylinder torque.'],
        [($) => viscTorque({ ...$, mu: 0.24 }, 'exact') / 1000, 'Answer in mN·m, not N·m.'],
      ],
    },
  },
  'u1.11.bearing-power': {
    traps: {
      P: [
        [($) => viscometerTorque({ mu: 0.12, omega: $.omega, R1: 0.025, R2: 0.025 + Number($.gapMm) * 1e-3, L: 0.08 }).torqueExact, 'That is the torque in N·m. Multiply by ω to get power in W.'],
        [($) => viscometerTorque({ mu: 0.12, omega: $.omega, R1: 0.025, R2: 0.025 + Number($.gapMm) * 1e-3, L: 0.08 }).torqueApprox * $.omega, 'Use the exact cylindrical torque before multiplying by ω.'],
      ],
    },
  },
  'u1.12.power-law-paint': {
    traps: {
      tau: [
        [($) => RHEOLOGY_FLUIDS.paint.K * $.g, 'Apply the power exponent n = 0.55 to γ̇; this fluid is shear-thinning, not Newtonian.'],
        [($) => apparentViscosity({ ...RHEOLOGY_FLUIDS.paint, gammaDot: $.g }).muApp, 'That is μ_app = τ/γ̇, not the stress τ.'],
      ],
    },
  },
  'u1.14.bingham-stress': {
    traps: {
      tau: [
        [($) => 1.8 * $.g, 'Add the yield stress τ₀ = 120 Pa to the viscous term K γ̇.'],
        [($) => (120 + 1.8 * $.g) / $.g, 'That is the apparent viscosity τ/γ̇, not the shear stress τ.'],
      ],
    },
  },
  'u1.15.bubble-vs-drop': {
    traps: {
      bubble: [
        [($) => (2 * 0.0728) / (Number($.rMm) * 1e-3), 'That is a single-surface drop. A soap bubble has inner and outer films: 4σ/R.'],
        [($) => 0.0728 / (Number($.rMm) * 1e-3), 'A spherical film curves in two directions and a bubble has two films: 4σ/R.'],
      ],
    },
  },
  'u1.17.capillary-energy': {
    traps: {
      p: [
        [($) => (2 * LIQUIDS[$.liquid].sigma) / (Number($.rMm) * 1e-3), 'Below the rising concave meniscus, pressure sits BELOW atmospheric, so gauge pressure is negative.'],
        [($) => (-LIQUIDS[$.liquid].sigma) / (Number($.rMm) * 1e-3), 'A spherical meniscus curves in both directions: Δp = −2σ/r.'],
      ],
    },
  },
  'u1.18.settling-scaling': {
    traps: {
      tMs: [
        [($) => settlingTime(FLUIDS.glycerol.mu / FLUIDS.glycerol.rho, Number($.hMm) * 1e-3), 'Convert settling time from seconds to milliseconds (× 1,000).'],
        [($) => settlingTime(FLUIDS.water.mu / FLUIDS.water.rho, Number($.hMm) * 1e-3) * 1000, 'That is water’s settling time, not glycerol’s. Glycerol diffuses momentum over 1,100× faster.'],
      ],
    },
  },
};

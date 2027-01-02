/**
 * Unit 3 coaching: traps and fixes for kinematics, continuity, RTT, and CV momentum problems.
 */
import { nozzleParticle } from '@flux/subjects/mechanics/flowfields.js';
import { boxForce, vaneFx } from '../bank/u3.js';

const RATIO = { gentle: 2, medium: 4, sharp: 6 };

export default {
  'u3.1.exit-acceleration': {
    traps: {
      u: [
        [($) => $.u0, 'That is the inlet speed. Continuity speeds water up as area shrinks.'],
        [($) => $.u0 / RATIO[$.shape], 'Invert the area ratio: u_exit = u₀ (A_in / A_exit).'],
      ],
      a: [
        [($) => (RATIO[$.shape] * (RATIO[$.shape] - 1) * $.u0) / $.L, 'That is ∂u/∂x alone. Multiply by u at the exit.'],
        [($) => (RATIO[$.shape] * (RATIO[$.shape] - 1) * $.u0 * $.u0) / $.L, 'Use the exit speed, not the inlet speed.'],
      ],
    },
  },
  'u3.2.transit-time': {
    traps: {
      T: [
        [($) => $.L / $.u0, 'That assumes constant inlet speed. The particle speeds up.'],
        [($) => $.L / ($.u0 * RATIO[$.shape]), 'That assumes constant exit speed. The particle starts slower.'],
        [($) => (2 * $.L) / ($.u0 * (1 + RATIO[$.shape])), 'Integrate dx/u rather than averaging inlet and exit speeds.'],
      ],
    },
  },
  'u3.7.cv-net': {
    traps: {
      net: [
        [($) => 1.2 * ($.field === 'piston' ? -$.a : 2 * $.a) * $.h, 'Multiply by the box area h², not side h.'],
        [($) => ($.field === 'piston' ? -$.a : 2 * $.a) * $.h * $.h, 'Multiply volume outflow by density 1.2 kg/m³.'],
      ],
    },
  },
  'u3.15.box-force': {
    traps: {
      F: [
        [($) => boxForce($).box - boxForce($).flux, 'Flux is out minus in, so add it to the storage term.'],
        [($) => boxForce($).box, 'Include the convective momentum flux ρQ²(1/A_out − 1/A_in).'],
      ],
    },
  },
  'u3.17.vane-force': {
    traps: {
      F: [
        [($) => vaneFx($, 'none'), 'Include exit momentum flux: factor is 1 − cos θ.'],
        [($) => vaneFx($, 'minus'), 'Keep the incoming flux: 1 − cos θ, not −cos θ.'],
      ],
    },
  },
  'u3.25.ramp-accel': {
    traps: {
      tot: [
        [() => nozzleParticle({ u0: 1, L: 0.5, CR: 4, ramp: 0 }, 0.5).accel, 'Include the inflow ramp r in both local acceleration and the faster exit speed.'],
        [($) => 4 * Number($.ramp), 'That is only the local term ∂u/∂t. Include convective acceleration u ∂u/∂x.'],
      ],
    },
  },
  'u3.26.density-rate': {
    traps: {
      drho: [
        [($) => 1.2 * 2 * $.a, 'Expanding gas drops in density: ∂ρ/∂t = −ρ(∇·v) is negative.'],
        [($) => -1.2 * $.a, 'In 2D (u=ax, v=ay), divergence is ∂u/∂x + ∂v/∂y = 2a, not a.'],
      ],
    },
  },
  'u3.27.rtt-both-terms': {
    traps: {
      tot: [
        [($) => boxForce({ flow: 'rising', xb: Number($.xb) }).flux, 'Include the unsteady storage term ρQ′(0.5 m) = 2.5 N.'],
        [($) => 2.5, 'That is storage alone. Add convective momentum flux across the nozzle faces.'],
      ],
    },
  },
  'u3.28.moving-vane-power': {
    traps: {
      P: [
        [($) => 250.8 * ($.uRatio === 'third' ? 20 / 3 : 10), 'Use relative speed w = V − U when computing force F_x.'],
        [($) => 250.8 * (1 - ($.uRatio === 'third' ? 1 / 3 : 0.5)) * ($.uRatio === 'third' ? 20 / 3 : 10), 'Relative speed enters squared in F_x = ρAw²(1 − cos θ).'],
      ],
    },
  },
  'u3.30.pipe-continuity': {
    traps: {
      v2: [
        [($) => $.v1 * (Number($.d1) / Number($.d2)), 'Area scales with diameter squared, so v₂/v₁ = (d₁/d₂)².'],
        [($) => $.v1 * (Number($.d2) / Number($.d1)) ** 2, 'A narrower pipe speeds water up, not down.'],
      ],
    },
  },
  'u3.31.vane-resultant': {
    traps: {
      F: [
        [($) => 998 * ((Math.PI * 0.02 ** 2) / 4) * $.V * $.V, 'That is only F_x. Combine F_x and F_y as √(F_x² + F_y²) = √2 ṁV.'],
        [($) => 2 * 998 * ((Math.PI * 0.02 ** 2) / 4) * $.V * $.V, 'That is a 180° vane. For 90°, resultant is √2 ṁV.'],
      ],
    },
  },
};

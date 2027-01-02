/** Unit 5 coaching: named numeric traps per numeric part. */
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { PI_CASES, PI_FLUIDS, collapseData } from '@flux/subjects/mechanics/eml3015-pi.js';
import { SCALE } from '../bank/u5.js';

const nu = (id) => FLUIDS[id].mu / FLUIDS[id].rho;

export default {
  'u3.11.froude': {
    traps: {
      Vm: [
        [($) => $.Vp / SCALE[$.scale], 'Fr has √L, not L: the speed scales with the square root of the length.'],
        [($) => $.Vp, 'At the ship speed the model Froude number is √N times too big, and its waves are wrong.'],
      ],
    },
  },
  'u5.1.pi-count': {
    traps: {
      k: [
        [($) => PI_CASES[$.sys].n + PI_CASES[$.sys].r, 'Subtract the base dimensions from n: k = n − r, not n + r.'],
        [($) => PI_CASES[$.sys].n, 'That forgets to remove the r repeating variables that fix units.'],
      ],
    },
  },
  'u5.2.re-group': {
    traps: {
      Re: [
        [($) => (PI_FLUIDS[$.fluid].rho * $.V * $.Dcm) / PI_FLUIDS[$.fluid].mu, 'Convert diameter from cm to m before computing Re.'],
        [($) => (PI_FLUIDS[$.fluid].rho * $.V * $.V * ($.Dcm / 100)) / PI_FLUIDS[$.fluid].mu, 'Re uses V, not V².'],
      ],
      Cd: [
        [($) => {
          const fl = PI_FLUIDS[$.fluid];
          return 2 * collapseData({ caseId: 'sphere-drag', fluid: $.fluid, D: $.Dcm / 100 }).master((fl.rho * $.V * ($.Dcm / 100)) / fl.mu);
        }, 'Include the ½ in dynamic pressure ½ρV².'],
        [($) => {
          const fl = PI_FLUIDS[$.fluid];
          return 0.5 * collapseData({ caseId: 'sphere-drag', fluid: $.fluid, D: $.Dcm / 100 }).master((fl.rho * $.V * ($.Dcm / 100)) / fl.mu);
        }, 'C_D is defined directly from F_D / (½ρV²A), without multiplying by an extra ½.'],
      ],
    },
  },
  'u5.5.collapse-drag': {
    traps: {
      Re: [
        [($) => (1.2 * $.V * $.Dcm) / 1.81e-5, 'Convert diameter from cm to m.'],
        [($) => (1.2 * $.V * $.V * ($.Dcm / 100)) / 1.81e-5, 'Do not square V inside Re.'],
      ],
      F: [
        [($) => {
          const D = $.Dcm / 100;
          const Re = (1.2 * $.V * D) / 1.81e-5;
          const Cd = collapseData({ caseId: 'sphere-drag', fluid: 'air', D }).master(Re);
          return Cd * 1.2 * $.V * $.V * ((Math.PI * D * D) / 4);
        }, 'Keep the ½ in F_D = ½ C_D ρ V² A.'],
        [($) => {
          const D = $.Dcm / 100;
          const Re = (1.2 * $.V * D) / 1.81e-5;
          const Cd = collapseData({ caseId: 'sphere-drag', fluid: 'air', D }).master(Re);
          return 0.5 * Cd * 1.2 * $.V * $.V * D * D;
        }, 'Frontal area of a sphere is πD²/4, not D².'],
      ],
    },
  },
  'u5.6.water-to-air-speed': {
    traps: {
      Va: [
        [($) => $.Vw * ((PI_FLUIDS.water.mu / PI_FLUIDS.water.rho) / (PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho)) / $.scale, 'The test fluid is thicker kinematically than water: multiply by ν₂ / ν_water, not its inverse.'],
        [($) => $.Vw * ((PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho) / (PI_FLUIDS.water.mu / PI_FLUIDS.water.rho)), 'Divide by the diameter scale factor D₂/D_w when the sphere grows.'],
      ],
      ratio: [
        [($) => (PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho) / (PI_FLUIDS.water.mu / PI_FLUIDS.water.rho) * $.scale, 'A larger sphere needs less speed, so divide by the size ratio.'],
        [($) => (PI_FLUIDS.water.mu / PI_FLUIDS.water.rho) / (PI_FLUIDS[$.pair].mu / PI_FLUIDS[$.pair].rho), 'Invert the viscosity ratio: ν₂ / ν_w is much larger than 1.'],
      ],
    },
  },
  'u5.8.pi-force-scale': {
    traps: {
      V2: [
        [($) => $.V1 * ($.D2 / $.D1) * ((PI_FLUIDS[$.fluid2].mu / PI_FLUIDS[$.fluid2].rho) / (PI_FLUIDS.water.mu / PI_FLUIDS.water.rho)), 'Larger D₂ requires slower speed: use D₁/D₂, not D₂/D₁.'],
        [($) => $.V1 * ($.D1 / $.D2), 'Remember to multiply by ν₂ / ν_water when switching fluids.'],
      ],
      F2: [
        [($) => {
          const fl2 = PI_FLUIDS[$.fluid2];
          const nuW = PI_FLUIDS.water.mu / PI_FLUIDS.water.rho;
          const nu2 = fl2.mu / fl2.rho;
          const D1 = $.D1 / 100;
          const D2 = $.D2 / 100;
          const V2 = ($.V1 * (D1 / D2) * nu2) / nuW;
          const Cd = collapseData({ caseId: 'sphere-drag', fluid: 'water', D: D1 }).master(($.V1 * D1) / nuW);
          return Cd * fl2.rho * V2 * V2 * ((Math.PI * D2 * D2) / 4);
        }, 'Include the factor of ½ in dynamic pressure.'],
        [($) => {
          const fl2 = PI_FLUIDS[$.fluid2];
          const nuW = PI_FLUIDS.water.mu / PI_FLUIDS.water.rho;
          const nu2 = fl2.mu / fl2.rho;
          const D1 = $.D1 / 100;
          const D2 = $.D2 / 100;
          const V2 = ($.V1 * (D1 / D2) * nu2) / nuW;
          const Cd = collapseData({ caseId: 'sphere-drag', fluid: 'water', D: D1 }).master(($.V1 * D1) / nuW);
          return 0.5 * Cd * 998 * V2 * V2 * ((Math.PI * D2 * D2) / 4);
        }, 'Use the second fluid density for sphere 2, not water density.'],
      ],
    },
  },
  'u5.9.weber-num': {
    traps: {
      We: [
        [($) => ((($.liq === 'water' ? 998 : 789) * $.V * ($.Dmm / 1000)) / ($.liq === 'water' ? 0.0728 : 0.0221)), 'Weber number squares the velocity: We = ρV²D/σ.'],
        [($) => ((($.liq === 'water' ? 998 : 789) * $.V * $.V * $.Dmm) / ($.liq === 'water' ? 0.0728 : 0.0221)), 'Convert droplet diameter from mm to m.'],
      ],
    },
  },
  'u5.10.strouhal-freq': {
    traps: {
      f: [
        [($) => ($.St * $.V) / $.Dcm, 'Convert diameter from cm to m.'],
        [($) => ($.St * ($.Dcm / 100)) / $.V, 'Solve f = St·V/D, not St·D/V.'],
      ],
      Tms: [
        [($) => ($.Dcm / 100) / ($.St * $.V), 'That is the period in seconds. Multiply by 1000 for milliseconds.'],
        [($) => ($.St * $.V) / ($.Dcm / 100), 'Period is the reciprocal of frequency: T = 1/f.'],
      ],
    },
  },
  'u5.11.sub-re-speed': {
    traps: {
      Vm: [
        [($) => $.Vp / $.inv, 'Submerged Re matching scales speed UP as 1/λ, not down.'],
        [($) => $.Vp * Math.sqrt($.inv), 'Use 1/λ for Reynolds matching, not 1/√λ (which is Froude).'],
      ],
      ReP: [
        [($) => ($.Vp * 80) / 1e-3, 'Divide by kinematic viscosity ν = μ/ρ, not dynamic viscosity μ.'],
        [($) => ($.Vp * (80 / $.inv)) / nu('water'), 'That is a scaled-length Re at prototype speed; use full L_p = 80 m.'],
      ],
    },
  },
  'u5.12.nu-needed': {
    traps: {
      Vm: [
        [($) => $.Vp / $.inv, 'Froude speed scales as √λ, not λ.'],
        [($) => $.Vp, 'Model must move slower than the ship to match Froude number.'],
      ],
      nuNeeded: [
        [($) => (1e9 * nu('water')) / $.inv, 'Both length and velocity shrink, so ν_needed = ν_p λ^{3/2}.'],
        [($) => 1e9 * nu('water') * Math.sqrt(1 / $.inv), 'The exponent on λ is 3/2, not 1/2.'],
      ],
    },
  },
  'u5.13.ship-wave-force': {
    traps: {
      Vm: [
        [($) => $.Vp / $.inv, 'Froude matching sets V_m = V_p √λ.'],
        [($) => $.Vp, 'Ship speed overestimates the model Froude speed.'],
      ],
      Fp: [
        [($) => ($.Fm * $.inv ** 2) / 1000, 'Include (V_p/V_m)² = N in addition to area ratio N², giving N³.'],
        [($) => $.Fm * $.inv ** 3, 'Convert the answer from N to kN by dividing by 1000.'],
      ],
    },
  },
  'u5.14.power-scaling': {
    traps: {
      Pm: [
        [($) => $.Fm * ($.Vp / $.inv), 'Use V_m = V_p √λ in P_m = F_m V_m.'],
        [($) => $.Fm * $.Vp, 'Use the model speed V_m, not ship speed V_p.'],
      ],
      Pp: [
        [($) => ($.Fm * ($.Vp / Math.sqrt($.inv)) * $.inv ** 3) / 1e6, 'Power scales as N^{7/2}: force gives N³ and speed adds N^{1/2}.'],
        [($) => ($.Fm * ($.Vp / Math.sqrt($.inv)) * $.inv ** 3.5) / 1e3, 'Divide watts by 10⁶ for MW, not 10³ (which gives kW).'],
      ],
    },
  },
  'u5.17.re-mismatch': {
    traps: {
      ratio: [
        [($) => (1 / $.inv) * (nu('water') / nu($.fluid)), 'Include the speed factor √λ: total scaling is λ^{3/2}.'],
        [($) => (1 / $.inv) ** 1.5 * (nu($.fluid) / nu('water')), 'Multiply by ν_p / ν_m, not ν_m / ν_p.'],
      ],
    },
  },
};

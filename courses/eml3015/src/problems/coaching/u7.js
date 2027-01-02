/** Unit 7 coaching: named numeric traps per numeric part. */
import { plate } from '@flux/subjects/mechanics/blasius.js';
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { airfoilPerformance } from '@flux/subjects/mechanics/eml3015-airfoil.js';
import { dragChecked, force as dragForce } from '@flux/subjects/mechanics/spheredrag.js';
import { STREAM, deltaAt, footballDrag, nuOf } from '../bank/u7.js';

export default {
  'u3.13.delta': {
    traps: {
      d: [
        [($) => ((4.91 * $.x) / ((STREAM[$.flow].U * $.x) / nuOf(STREAM[$.flow].fluid))) * 1000, 'Take the square root of Re_x: δ = 4.91x/√Re_x.'],
        [($) => deltaAt($, 1) * 1000, 'Use distance x to the point, not 1 m, in both x and Re_x.'],
      ],
    },
  },
  'u3.23.drag': {
    traps: {
      F: [
        [($) => 2 * footballDrag($), 'Keep the ½: dynamic pressure is ½ρV².'],
        [($) => footballDrag($) * (4 / Math.PI), 'Frontal area is πD²/4, not D².'],
      ],
    },
  },
  'u7.1.disp-mom': {
    traps: {
      dStar: [
        [($) => (4.91 * $.L * 1000) / Math.sqrt((($.fluid === 'air' ? 5 : 1) * $.L) / nuOf($.fluid)), '4.91 is for δ (99% edge); use 1.72 for displacement thickness δ*.'],
        [($) => (0.664 * $.L * 1000) / Math.sqrt((($.fluid === 'air' ? 5 : 1) * $.L) / nuOf($.fluid)), '0.664 is for momentum thickness θ; use 1.72 for δ*.'],
      ],
      theta: [
        [($) => (1.7208 * $.L * 1000) / Math.sqrt((($.fluid === 'air' ? 5 : 1) * $.L) / nuOf($.fluid)), '1.72 is for δ*; use 0.664 for momentum thickness θ.'],
        [($) => (4.91 * $.L * 1000) / Math.sqrt((($.fluid === 'air' ? 5 : 1) * $.L) / nuOf($.fluid)), '4.91 is for δ; use 0.664 for θ.'],
      ],
    },
  },
  'u7.2.transition-x': {
    traps: {
      xTr: [
        [($) => (5e5 * nuOf($.fluid)) * $.U, 'Divide by speed U: x_tr = Re_cr ν / U.'],
        [($) => (5e5 * FLUIDS[$.fluid].mu) / $.U, 'Use kinematic viscosity ν = μ/ρ, not dynamic viscosity μ.'],
      ],
      dTr: [
        [($) => ((4.91 * (5e5 * nuOf($.fluid))) / $.U) * 1000, 'Divide by √Re_cr = √(5×10⁵).'],
        [($) => ((1.72 * (5e5 * nuOf($.fluid))) / $.U / Math.sqrt(5e5)) * 1000, 'Use 4.91 for 99% thickness δ, not 1.72 (δ*).'],
      ],
    },
  },
  'u7.3.bl-drag': {
    traps: {
      Cf: [
        [($) => plate({ U: $.U, L: $.L, nu: nuOf('air'), rho: FLUIDS.air.rho }).Cf / 2, '1.328/√Re_L is average C_f; 0.664/√Re_L is local C_f at the trailing edge.'],
        [($) => plate({ U: $.U, L: $.L, nu: nuOf('air'), rho: FLUIDS.air.rho }).Cf * 2, 'This asks for average C_f on one side: 1.328/√Re_L.'],
      ],
      F: [
        [($) => plate({ U: $.U, L: $.L, nu: nuOf('air'), rho: FLUIDS.air.rho }).drag * 2000, 'Problem asks for ONE side of the plate, not both sides.'],
        [($) => plate({ U: $.U, L: $.L, nu: nuOf('air'), rho: FLUIDS.air.rho }).drag, 'Multiply by 1000 to convert N to mN.'],
      ],
    },
  },
  'u7.5.dimple-golf': {
    traps: {
      Fs: [
        [($) => 2 * dragForce($.V, 'smooth', 'golf'), 'Include the ½ in ½C_DρV²A.'],
        [($) => dragForce($.V, 'dimpled', 'golf'), 'That is the dimpled ball drag, not the smooth ball.'],
      ],
      Fd: [
        [($) => 2 * dragForce($.V, 'dimpled', 'golf'), 'Include the ½ in ½C_DρV²A.'],
        [($) => dragForce($.V, 'smooth', 'golf'), 'That is the smooth ball drag, not the dimpled ball.'],
      ],
    },
  },
  'u7.6.terminal-v': {
    traps: {
      Vt: [
        [($) => Math.sqrt(($.mKg * 9.80665) / ($.Cd * 1.2 * Math.PI * 0.05 * 0.05)), 'Include the 2 in V_t = √(2mg/(C_DρA)).'],
        [($) => (2 * $.mKg * 9.80665) / ($.Cd * 1.2 * Math.PI * 0.05 * 0.05), 'Take the square root to solve for V_t.'],
      ],
      F: [
        [($) => $.mKg, 'At terminal speed, drag equals weight mg, not mass m.'],
        [($) => 2 * $.mKg * 9.80665, 'Drag equals weight mg directly.'],
      ],
    },
  },
  'u7.8.coast-dist': {
    traps: {
      cd: [
        [($) => 2 * dragChecked({ ball: 'golf', surface: $.surface, V: $.V }).cd, 'Use C_D directly from F_D / (½ρV²A).'],
        [($) => 0.5 * dragChecked({ ball: 'golf', surface: $.surface, V: $.V }).cd, 'Do not halve C_D.'],
      ],
      coast: [
        [($) => 0.5 * dragChecked({ ball: 'golf', surface: $.surface, V: $.V }).coast, 'Check the coast distance integral: m/(½ρC_DA) ln 2.'],
        [($) => 2 * dragChecked({ ball: 'golf', surface: $.surface, V: $.V }).coast, 'Use ½ρ in the denominator, giving ln 2 times m/(½ρC_DA).'],
      ],
    },
  },
  'u7.9.lift-force': {
    traps: {
      L: [
        [($) => airfoilPerformance({ profile: $.profile, alphaDeg: $.alpha, V: 40, chord: 1.2, span: 10 }).lift / 500, 'Include the ½ in L = ½C_LρV²S.'],
        [($) => airfoilPerformance({ profile: $.profile, alphaDeg: $.alpha, V: 40, chord: 1.2, span: 10 }).lift, 'Divide by 1000 to convert N to kN.'],
      ],
      gamma: [
        [($) => 2 * airfoilPerformance({ profile: $.profile, alphaDeg: $.alpha, V: 40, chord: 1.2, span: 10 }).gamma, 'Γ = ½VcC_L (keep the ½).'],
        [($) => 0.5 * airfoilPerformance({ profile: $.profile, alphaDeg: $.alpha, V: 40, chord: 1.2, span: 10 }).gamma, 'Do not halve Γ twice.'],
      ],
    },
  },
  'u7.10.induced-drag': {
    traps: {
      CDi: [
        [($) => $.CL / (Math.PI * 0.85 * $.AR), 'Square C_L: C_Di = C_L²/(πeAR).'],
        [($) => ($.CL * $.CL) / (Math.PI * $.AR), 'Include Oswald efficiency e = 0.85 in the denominator.'],
      ],
      CD: [
        [($) => ($.CL * $.CL) / (Math.PI * 0.85 * $.AR), 'Add parasitic drag C_D0 = 0.010 to induced drag C_Di.'],
        [($) => 0.01 + $.CL / (Math.PI * 0.85 * $.AR), 'Square C_L in induced drag.'],
      ],
    },
  },
  'u7.11.wing-ld': {
    traps: {
      drag: [
        [($) => 2 * airfoilPerformance({ profile: $.profile, alphaDeg: 6, V: $.V, chord: 1.2, span: 10 }).drag, 'Include the ½ in D = ½C_DρV²S.'],
        [($) => airfoilPerformance({ profile: $.profile, alphaDeg: 6, V: $.V, chord: 1.2, span: 10 }).drag / 1000, 'Answer is requested in N, not kN.'],
      ],
      LD: [
        [($) => 1 / airfoilPerformance({ profile: $.profile, alphaDeg: 6, V: $.V, chord: 1.2, span: 10 }).LoverD, 'Compute L/D, not D/L.'],
        [($) => 2 * airfoilPerformance({ profile: $.profile, alphaDeg: 6, V: $.V, chord: 1.2, span: 10 }).LoverD, 'Dynamic pressure cancels identically in L/D = C_L/C_D.'],
      ],
    },
  },
  'u7.14.stall-speed': {
    traps: {
      Vs: [
        [($) => Math.sqrt(($.WkN * 1000) / (1.225 * $.S * 1.45)), 'Keep the 2 inside √(2W/(ρSC_Lmax)).'],
        [($) => (2 * $.WkN * 1000) / (1.225 * $.S * 1.45), 'Take the square root to get speed V_s.'],
      ],
      VsFlap: [
        [($) => Math.sqrt((2 * $.WkN * 1000) / (1.225 * $.S * 1.45)), 'Flaps raise C_Lmax to 2.15, reducing stall speed.'],
        [($) => Math.sqrt(($.WkN * 1000) / (1.225 * $.S * 2.15)), 'Keep the 2 inside the square root.'],
      ],
    },
  },
  'u7.15.kj-circulation': {
    traps: {
      gamma: [
        [($) => $.V * 1.2 * $.CL, 'Include the ½ in Γ = ½VcC_L.'],
        [($) => 0.5 * $.V * 10 * $.CL, 'Use chord c = 1.2 m, not span b = 10 m.'],
      ],
      L: [
        [($) => 1.225 * $.V * (0.5 * $.V * 1.2 * $.CL) * 10, 'Divide by 1000 to convert N to kN.'],
        [($) => (1.225 * $.V * ($.V * 1.2 * $.CL) * 10) / 1000, 'Include the ½ in Γ = ½VcC_L.'],
      ],
    },
  },
};

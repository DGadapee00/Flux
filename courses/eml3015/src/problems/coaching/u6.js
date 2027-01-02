/** Unit 6 coaching: named numeric traps per numeric part. */
import { FLUIDS } from '@flux/subjects/mechanics/couette.js';
import { operatingPoint } from '@flux/subjects/mechanics/eml3015-pump.js';
import { headLoss } from '@flux/subjects/mechanics/headloss.js';
import { laminarLoss, parallelQA, pipeQ } from '../bank/u6.js';

export default {
  'u3.9.poiseuille': {
    traps: {
      Q: [
        [($) => pipeQ($, 2 * $.R) * 1e6, 'That uses the diameter where the formula wants the radius: 2⁴ = 16 times too much.'],
        [($) => (pipeQ($) * 1e6) / ($.R * $.R), 'R is to the fourth power: peak speed goes as R² and area as R².'],
      ],
    },
  },
  'u3.19.laminar-loss': {
    traps: {
      h: [
        [($) => laminarLoss($, 16), 'f = 16/Re is the Fanning factor, a quarter of Darcy. Use f = 64/Re.'],
        [($) => laminarLoss($, 64, 1), 'Divide dynamic head by 2g: h_L = f(L/D)V²/(2g).'],
      ],
    },
  },
  'u3.21.parallel': {
    traps: {
      qa: [
        [($) => parallelQA($, 'area'), 'Not by area: parallel pipes share head loss (∝ LQ²/D⁵).'],
        [($) => parallelQA($, 'even'), 'Not evenly: the split balances equal head losses.'],
      ],
    },
  },
  'u6.1.slot-flow': {
    traps: {
      q: [
        [($) => (((($.dpKpa * 1000) * ($.hMm / 1000) ** 3) / (8 * FLUIDS[$.fluid].mu * 0.1)) * 1e6), 'Use 12 in the denominator for a slot (8 is for a round pipe).'],
        [($) => (((($.dpKpa * 1000) * ($.hMm / 1000) ** 2) / (12 * FLUIDS[$.fluid].mu * 0.1)) * 1e6), 'Slot flow scales as h³, not h².'],
      ],
      tau: [
        [($) => (($.hMm / 1000) * ($.dpKpa * 1000)) / 0.1, 'Divide by 2 because shear acts on both walls of the slot.'],
        [($) => ($.dpKpa * 1000) / 0.2, 'Multiply by slot gap h (in m) so units are Pa.'],
      ],
    },
  },
  'u6.2.re-transition': {
    traps: {
      V: [
        [($) => (2300 * FLUIDS[$.fluid].mu) / (FLUIDS[$.fluid].rho * $.Dcm), 'Convert pipe diameter from cm to m.'],
        [($) => (4000 * FLUIDS[$.fluid].mu) / (FLUIDS[$.fluid].rho * ($.Dcm / 100)), 'Use the laminar threshold Re = 2300, not 4000.'],
      ],
      Q: [
        [($) => ((2300 * FLUIDS[$.fluid].mu) / (FLUIDS[$.fluid].rho * ($.Dcm / 100))) * ((Math.PI * ($.Dcm / 100) ** 2) / 4), 'Multiply by 1000 to convert m³/s to L/s.'],
        [($) => ((2300 * FLUIDS[$.fluid].mu) / (FLUIDS[$.fluid].rho * ($.Dcm / 100))) * ((Math.PI * ($.Dcm / 100) ** 2)) * 1000, 'Pipe area is πD²/4, not πD².'],
      ],
    },
  },
  'u6.4.head-loss-turb': {
    traps: {
      f: [
        [($) => headLoss({ fluid: 'water', Q: $.QLs / 1000, D: 0.05, eps: $.epsMm / 1000, L: 10 }).f / 4, 'Use Darcy friction factor f, not Fanning factor f/4.'],
        [($) => headLoss({ fluid: 'water', Q: $.QLs / 1000, D: 0.05, eps: $.epsMm / 1000, L: 10 }).f * 2, 'Read f directly from Colebrook without doubling it.'],
      ],
      hL: [
        [($) => headLoss({ fluid: 'water', Q: $.QLs / 1000, D: 0.05, eps: $.epsMm / 1000, L: 10 }).hL * 2, 'Divide dynamic head by 2g, not g.'],
        [($) => headLoss({ fluid: 'water', Q: $.QLs / 1000, D: 0.05, eps: $.epsMm / 1000, L: 10 }).hL / 4, 'Use Darcy f, not Fanning f/4.'],
      ],
    },
  },
  'u6.5.minor-loss': {
    traps: {
      h: [
        [($) => $.KL * (($.V * $.V) / 9.80665), 'Divide velocity head by 2g, not g.'],
        [($) => $.KL * ($.V / (2 * 9.80665)), 'Square the velocity in V²/(2g).'],
      ],
      dp: [
        [($) => ($.KL * 998 * $.V * $.V) / 1000, 'Include the ½ in dynamic pressure ½ρV².'],
        [($) => $.KL * 0.5 * 998 * $.V * $.V, 'Divide by 1000 to convert Pa to kPa.'],
      ],
    },
  },
  'u6.6.series-pipes': {
    traps: {
      hTot: [
        [($) => {
          const Q = $.QLs / 1000;
          const h = (L, D) => 0.025 * (L / D) * ((Q / (Math.PI * D * D / 4)) ** 2 / (2 * 9.80665));
          return h(20, 0.05);
        }, 'Add losses from both pipes in series.'],
        [($) => {
          const Q = $.QLs / 1000;
          const h = (L, D) => 0.025 * (L / D) * ((Q / (Math.PI * D * D / 4)) ** 2 / (2 * 9.80665));
          return 2 * (h(20, 0.05) + h(30, $.D2cm / 100));
        }, 'Divide velocity head by 2g, not g.'],
      ],
      frac1: [
        [($) => 20 / 50, 'Diameter enters as D⁻⁵, so length ratio alone is wrong unless diameters match.'],
        [($) => {
          const Q = $.QLs / 1000;
          const h = (L, D) => 0.025 * (L / D) * ((Q / (Math.PI * D * D / 4)) ** 2 / (2 * 9.80665));
          const h1 = h(20, 0.05);
          return h(30, $.D2cm / 100) / (h1 + h(30, $.D2cm / 100));
        }, 'Report Pipe 1 fraction h₁/h_total, not Pipe 2 fraction.'],
      ],
    },
  },
  'u6.7.pump-operating': {
    traps: {
      Q: [
        [($) => Math.sqrt((36 - $.dz) / 45000) * 1000, 'Include pipe friction and minor losses when solving H_p = H_sys.'],
        [($) => Math.sqrt(36 / 45000) * 1000, 'That is free discharge (H = 0), ignoring static lift and friction.'],
      ],
      H: [
        [($) => $.dz, 'Pump head must overcome both static lift Δz and friction losses.'],
        [($) => 36, '36 m is shut-off head at Q = 0; head drops with flow.'],
      ],
    },
  },
  'u6.8.pump-power': {
    traps: {
      Wf: [
        [($) => (998 * 9.80665 * $.QLs * $.H) / 1000, 'Convert Q from L/s to m³/s by dividing by 1000.'],
        [($) => (998 * ($.QLs / 1000) * $.H) / 1000, 'Multiply by g = 9.80665 m/s² to get ρgQH.'],
      ],
      Wb: [
        [($) => (998 * 9.80665 * ($.QLs / 1000) * $.H) / 1000, 'Divide fluid power by efficiency η to get shaft power.'],
        [($) => ((998 * 9.80665 * ($.QLs / 1000) * $.H) / 1000) * $.eta, 'Shaft power must be larger than fluid power: divide by η, do not multiply.'],
      ],
    },
  },
  'u6.10.npsha': {
    traps: {
      npsh: [
        [($) => 101325 / (998 * 9.80665) - $.zS - $.hLs, 'Subtract vapor pressure head p_v/(ρg) = 0.24 m.'],
        [($) => (101325 - 2340) / (998 * 9.80665) - $.zS + $.hLs, 'Suction friction loss reduces NPSHa: subtract h_{L,s}.'],
      ],
      margin: [
        [($) => (101325 - 2340) / (998 * 9.80665) - $.zS - $.hLs, 'Subtract NPSHr = 3.0 m to compute the safety margin.'],
        [($) => (101325 - 2340) / (998 * 9.80665) - $.zS - $.hLs + 3, 'Subtract NPSHr = 3.0 m rather than adding it.'],
      ],
    },
  },
  'u6.11.affinity-law': {
    traps: {
      Q2: [
        [($) => $.Q1 * $.ratio * $.ratio, 'Flow scales linearly with speed (N), not N².'],
        [($) => $.Q1 / $.ratio, 'Faster pump speed increases flow.'],
      ],
      H2: [
        [($) => $.H1 * $.ratio, 'Head scales with speed squared: (N₂/N₁)².'],
        [($) => $.H1 * $.ratio ** 3, 'Power scales as N³; head scales as N².'],
      ],
    },
  },
  'u6.13.wall-shear-dp': {
    traps: {
      tau: [
        [($) => ($.Rmm / 1000) * ($.dpKpa * 1000), 'Divide by 2: τ_w = RΔp/(2L).'],
        [($) => (($.Rmm / 1000) * $.dpKpa) / 2, 'Convert pressure drop from kPa to Pa.'],
      ],
      F: [
        [($) => 2 * Math.PI * ($.Rmm / 1000) * ($.dpKpa * 1000), 'Axial force is pressure times cross-section area πR², not circumference.'],
        [($) => Math.PI * ($.Rmm / 1000) ** 2 * $.dpKpa, 'Convert Δp from kPa to Pa.'],
      ],
    },
  },
};

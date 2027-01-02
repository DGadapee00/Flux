/**
 * Unit 4 coaching: traps and fixes for Euler bends, Bernoulli, and flow meters.
 */
import { bendPressure } from '@flux/subjects/mechanics/flowfields.js';
import { bernoulliProfile, flowMeter } from '@flux/subjects/mechanics/eml3015-bernoulli.js';

const RHO = { water: 998, air: 1.2 };
const bend = ($) => bendPressure({ rho: RHO[$.fluid] ?? 998, V: $.V, R: $.R, w: $.w, profile: 'vortex' });

export default {
  'u3.4.bend-pressure': {
    traps: {
      dp: [
        [($) => 2 * bend($).dp, 'Keep the ½ in Δp = ½ρK²(1/r₁² − 1/r₂²).'],
        [($) => bendPressure({ rho: RHO[$.fluid] ?? 998, V: $.V, R: $.R, w: 2 * $.w, profile: 'vortex' }).dp, 'Use half width w/2 from the centerline: r₁ = R − w/2, r₂ = R + w/2.'],
      ],
    },
  },
  'u3.6.inner-speed': {
    traps: {
      u1: [
        [($) => $.V, 'Free-vortex inner wall moves faster than the mean speed.'],
        [($) => bend($).uOut, 'That is the outer wall. K/r is highest at smaller radius r₁.'],
      ],
    },
  },
  'u4.1.egl-head': {
    traps: {
      egl: [
        [($) => ($.p1Kpa * 1000) / (998 * 9.81), 'Add the velocity head v₁²/(2g) to pressure head to get EGL.'],
        [($) => bernoulliProfile({ Q: Number($.QLs) / 1000, p1Abs: $.p1Kpa * 1000, d1: 0.12 }).stations[0].vHead, 'That is velocity head only; add p₁/(ρg).'],
      ],
    },
  },
  'u4.2.throat-pressure': {
    traps: {
      p2: [
        [($) => 180 - 998 * 9.81 * $.z2 / 1000, 'Subtract the increase in kinetic energy head ρ(v₂² − v₁²)/2 as well.'],
        [($) => 180 - 0.5 * 998 * (bernoulliProfile({ Q: 0.03, p1Abs: 180000, z1: 0, d1: 0.12, z2: $.z2, d2: Number($.d2Cm) / 100 }).stations[1].v ** 2 - bernoulliProfile({ Q: 0.03, p1Abs: 180000, z1: 0, d1: 0.12, z2: $.z2, d2: Number($.d2Cm) / 100 }).stations[0].v ** 2) / 1000, 'Remember the elevation drop ρg z₂ as well.'],
      ],
    },
  },
  'u4.5.venturi-dp': {
    traps: {
      dp: [
        [($) => flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: $.QLs / 1000, Cd: 1 }).dp / 1000, 'Include discharge coefficient C_d = 0.98.'],
        [($) => flowMeter({ type: 'orifice', D: 0.1, beta: Number($.beta), Q: $.QLs / 1000 }).dp / 1000, 'Use Venturi C_d = 0.98, not orifice C_d = 0.62.'],
      ],
    },
  },
  'u4.6.orifice-vs-venturi': {
    traps: {
      loss: [
        [($) => flowMeter({ type: 'venturi', D: 0.1, beta: 0.5, Q: Number($.QLs) / 1000 }).lossPermanent, 'An orifice wastes ~75% of Δp/(ρg), far more than a Venturi.'],
        [($) => flowMeter({ type: 'orifice', D: 0.1, beta: 0.5, Q: Number($.QLs) / 1000 }).dp / (998 * 9.81), 'Multiply differential head by the loss fraction (1 − β² = 0.75).'],
      ],
    },
  },
  'u4.7.pitot-speed': {
    traps: {
      V: [
        [($) => Math.sqrt($.dpPa / 1.2), 'Include the factor of 2: dynamic pressure is ½ρV².'],
        [($) => (2 * $.dpPa) / 1.2, 'Take the square root to solve for speed V.'],
      ],
    },
  },
  'u4.9.torricelli-tank': {
    traps: {
      v: [
        [($) => Math.sqrt(9.81 * $.h), 'Include the factor of 2: v = √(2gh).'],
        [($) => 2 * 9.81 * $.h, 'Take the square root to get speed.'],
      ],
    },
  },
  'u4.11.siphon-crest': {
    traps: {
      p2: [
        [($) => 160 - (998 * 9.81 * $.z2) / 1000, 'Include the velocity head drop ρ(v₂² − v₁²)/2 as the pipe narrows to 8 cm.'],
        [($) => 160, 'Pressure drops from both elevation climb and narrowing speed-up.'],
      ],
    },
  },
  'u4.12.venturi-q-recover': {
    traps: {
      Q: [
        [($) => {
          const A2 = (Math.PI * 0.05 ** 2) / 4;
          return 0.98 * A2 * Math.sqrt((2 * Number($.dpKpa) * 1000) / 998) * 1000;
        }, 'Include the velocity-of-approach factor 1/√(1 − β⁴).'],
        [($) => {
          const A2 = (Math.PI * 0.05 ** 2) / 4;
          return A2 * Math.sqrt((2 * Number($.dpKpa) * 1000) / (998 * (1 - 0.5 ** 4))) * 1000;
        }, 'Multiply by discharge coefficient C_d = 0.98.'],
      ],
    },
  },
  'u4.15.bend-thin-est': {
    traps: {
      est: [
        [($) => (998 * $.V * $.V) / Number($.R), 'Multiply by the channel width w = 0.2 m in ρV²w/R.'],
        [($) => (998 * $.V * 0.2) / Number($.R), 'Square the velocity V in the thin-bend estimate ρV²w/R.'],
      ],
    },
  },
  'u4.16.beta-ratio-drop': {
    traps: {
      dp: [
        [($) => flowMeter({ type: 'orifice', D: 0.1, beta: Number($.beta), Q: 0.015 }).dp / 1000, 'Use Venturi C_d = 0.98, not orifice C_d = 0.62.'],
        [($) => (0.5 * 998 * flowMeter({ type: 'venturi', D: 0.1, beta: Number($.beta), Q: 0.015 }).V1 ** 2) / 1000, 'Use the throat speed v₂, not the inlet speed v₁.'],
      ],
    },
  },
};

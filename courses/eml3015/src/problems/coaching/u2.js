/**
 * Unit 2 coaching: traps and fixes, per template.
 */
import { LIQUIDS, gateForce } from '@flux/subjects/mechanics/pressure-fields.js';
import { manometerBalance, multiFluidColumn } from '@flux/subjects/mechanics/eml3015-manometer.js';
import { G } from '../kit.js';
import { BARGE } from '@flux/subjects/mechanics/floating.js';
import { barGM } from '../bank/u2.js';

const rho = ($) => (LIQUIDS[$.fluid] || LIQUIDS.water).rho;
const TILT = { vertical: 90, sixty: 60, fortyfive: 45 };
const sin = ($) => Math.sin(((TILT[$.tilt] ?? 90) * Math.PI) / 180);

export default {
  'u2.1.gate-force': {
    traps: {
      F: [
        [($) => (rho($) * G * $.d * $.L * $.b) / 1000, 'That uses the depth of the top edge. Use the depth of the centroid, d + L/2.'],
        [($) => (rho($) * G * ($.d + $.L) * $.L * $.b) / 1000, 'That uses the depth of the bottom edge. The average pressure is at the centroid, d + L/2.'],
        [($) => (rho($) * G * ($.d + $.L / 2) * $.L) / 1000, 'Multiply by the width as well: the area is L times b.'],
      ],
    },
  },
  'u2.2.center-of-pressure': {
    traps: {
      hcp: [
        [($) => $.d + ($.L / 2) * sin($), 'That is the centroid’s depth. The force acts below it, by I/(y_c A) along the gate.'],
        [($) => (2 / 3) * ($.d + $.L * sin($)), 'Two thirds of the way down holds only when the top edge is at the surface.'],
      ],
    },
  },
  'u2.4.tank-tilt': {
    traps: {
      rise: [
        [($) => ($.a / G) * 100, 'That is the rise over the full length. The surface pivots about the middle, so the back wall rises over half the length.'],
        [($) => ($.a / (G + $.a)) * 50, 'The slope is a/g, not a/(g + a). Only upward acceleration adds to g.'],
      ],
      p: [
        [($) => (rho($) * G * 0.45) / 1000, 'That is the floor pressure at rest. At the back wall the liquid is deeper now.'],
        [($) => (rho($) * G * (0.45 - (0.5 * $.a) / G)) / 1000, 'That is the front wall. The liquid piles at the back when the truck speeds up.'],
      ],
    },
  },
  'u2.5.spin-dip': {
    traps: {
      drop: [
        [($) => ($.w * $.w * 9) / (2 * G), 'That is the climb from centre to rim. The centre drops only half of it; the rim rises the other half.'],
        [($) => ($.w * $.w * 36) / (4 * G), 'Use the radius, 0.3 m, not the diameter.'],
      ],
      p: [
        [($) => (rho($) * G * 0.45) / 1000, 'That is the floor pressure at rest. The liquid is deeper at the rim now.'],
        [($) => (rho($) * G * (0.45 - ($.w * $.w * 0.09) / (4 * G))) / 1000, 'That is the centre. The liquid is deepest at the rim.'],
      ],
    },
  },
  'u2.7.gm': {
    traps: {
      gm: [
        [($) => barGM($, 'nokb'), 'Measure from the keel: GM = KB + BM − KG, with KB = d/2.'],
        [($) => barGM($, 'edge'), 'The waterplane rolls about its centre line: I = Lb³/12, not Lb³/3.'],
      ],
    },
  },
  'u2.9.utube-mercury': {
    traps: {
      h2: [
        [($) => (($.pKpa * 1000) / (13534 * G)) * 100, 'Add the water leg ρ₁gh₁ before dividing by ρ₂g.'],
        [($) => (($.pKpa * 1000 - 998 * G * $.h1) / (13534 * G)) * 100, 'Walking down the water leg increases pressure, so add ρ₁gh₁ instead of subtracting.'],
      ],
    },
  },
  'u2.10.inclined-oil': {
    traps: {
      L2: [
        [($) => manometerBalance({ pGauge: Number($.pKpa) * 1000, rho1: 1.2, h1: 0.05, rho2: 860, thetaDeg: Number($.theta) }).h2 * 100, 'That is the vertical height h₂. Divide by sin θ to get slant reading L₂.'],
        [($) => manometerBalance({ pGauge: Number($.pKpa) * 1000, rho1: 1.2, h1: 0.05, rho2: 860, thetaDeg: Number($.theta) }).h2 * Math.sin((Number($.theta) * Math.PI) / 180) * 100, 'Divide by sin θ rather than multiplying: tilting stretches the column.'],
      ],
    },
  },
  'u2.11.stacked-fluids': {
    traps: {
      pBot: [
        [($) => (multiFluidColumn([{ rho: 860, h: $.hOil }, { rho: 998, h: $.hWater }, { rho: 13534, h: 0.4 }], 101325).pBottom - 101325) / 1000, 'That is gauge pressure. Add atmospheric pressure (101.325 kPa) for absolute pressure.'],
        [($) => (101325 + 998 * G * ($.hOil + $.hWater + 0.4)) / 1000, 'Each layer has its own density; do not treat the whole column as water.'],
      ],
    },
  },
  'u2.13.gate-hinge-moment': {
    traps: {
      hold: [
        [($) => gateForce({ rho: 998, d: $.d, L: Number($.L), b: 1, theta: 90, g: G }).F / 2000, 'Half the force acts at the latch only if pressure were uniform. Because y_cp is below the centroid, the latch takes over half.'],
        [($) => gateForce({ rho: 998, d: $.d, L: Number($.L), b: 1, theta: 90, g: G }).F / 1000, 'That is the total force; take moments about the top hinge to find the bottom latch share.'],
      ],
    },
  },
  'u2.14.surface-gate-third': {
    traps: {
      hcp: [
        [($) => 0.5 * $.L, 'That is the centroid. For a triangular pressure load starting at the surface, the force acts at 2/3 L.'],
        [($) => (1 / 3) * $.L, 'Measured from the surface downward it is 2/3 L (it is 1/3 L above the bottom).'],
      ],
    },
  },
  'u2.15.max-kg': {
    traps: {
      kgMax: [
        [($) => {
          const d = BARGE.m / (BARGE.rho * Number($.b) * BARGE.L);
          return (Number($.b) ** 2) / (12 * d);
        }, 'That is BM alone. Add KB = d/2 to get KM = KG_max.'],
        [($) => {
          const d = BARGE.m / (BARGE.rho * Number($.b) * BARGE.L);
          return d / 2;
        }, 'That is KB, the limit only for a submerged body with no waterplane area.'],
      ],
    },
  },
  'u2.16.lift-tilt': {
    traps: {
      deg: [
        [($) => (Math.atan(Number($.ax) / G) * 180) / Math.PI, 'Include upward acceleration in effective gravity: g_eff = g + a_z.'],
        [($) => (Math.atan(Number($.ax) / (G - Number($.az))) * 180) / Math.PI, 'Upward acceleration adds to g rather than subtracting.'],
      ],
    },
  },
};

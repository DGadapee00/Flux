/**
 * How hard each problem loads its part, as a fraction of what the part can take. A version past 1 is
 * never drawn: the elastic formulas would not hold there, and nobody would build the part. Steel
 * yields at 250 MPa in tension and 144 MPa in shear (von Mises) unless the problem names its own
 * strength. problems-check fails when a loaded problem is in neither list below.
 */
import { M_PER_FT, M_PER_IN, N_PER_LBF, PA_PER_PSI } from '@flux/subjects/convert.js';
import { rectColumn, secantColumn } from '@flux/subjects/mechanics/buckling.js';
import { circleArea, iSection, pinShear, rectSection, shearStress, teeSection, vonMisesPlane } from '@flux/subjects/mechanics/materials.js';
import { channel } from '@flux/subjects/mechanics/thinwall.js';
import { polarJ, torqueFromPower } from '@flux/subjects/mechanics/torsion.js';
import { impactDrop } from '@flux/subjects/mechanics/strain-energy.js';
import { EYE_BF, EYE_HW, EYE_TF, EYE_TW } from '../data/shear.js';

const MPA = 1e6;
export const YIELD = 250 * MPA;
export const YIELD_SHEAR = YIELD / Math.sqrt(3);
/** Bending strength of clear softwood, taken low. */
const WOOD = 35 * MPA;
/** The membrane formulas want r/t of 10 or more. */
const THIN = 10;
const E = 200e9;

const pull = (P, A, limit = YIELD) => Math.abs(P) / A / limit;
const shear = (tau, limit = YIELD_SHEAR) => Math.abs(tau) / limit;
const bend = (M, b, h, limit = YIELD) => (6 * Math.abs(M)) / (b * h * h) / limit;
const twist = (T, d) => (16 * Math.abs(T)) / (Math.PI * d ** 3) / YIELD_SHEAR;
const round = (P, M, T, d) => vonMisesPlane((4 * P) / (Math.PI * d * d) + (32 * M) / (Math.PI * d ** 3), 0, (16 * T) / (Math.PI * d ** 3)) / YIELD;
const plane = (sx, sy, txy) => vonMisesPlane(sx, sy, txy) / YIELD;
const strained = (ex, ey, g, nu = 0.3) => plane((E * (ex + nu * ey)) / (1 - nu * nu), (E * (ey + nu * ex)) / (1 - nu * nu), (E * g) / (2 * (1 + nu)));
const vessel = (hoop, r, t) => Math.max(hoop / YIELD, THIN / (r / t));
const strut = (L, K = 1, h = 0.02) => rectColumn(L, 0.0012 / h, h, E, YIELD, K).stress / YIELD;
const rail = (dT) => (29e6 * PA_PER_PSI * 11.7e-6 * Math.abs(dT)) / YIELD;
/** The lab's truss under P and 2P: the end post carries the most in the chords, the hanger CF in the web. */
const truss = (P, Ac, Aw) => Math.max(pull((5 * Math.SQRT2 * P) / 3, Ac), pull(2 * P, Aw));
/** The same truss with one load W anywhere on it: the end posts are worst with W at B or C, and so are the verticals. */
const crossing = (W, Ac, Aw) => Math.max(pull((2 * Math.SQRT2 * W) / 3, Ac), pull(W, Aw));
const tee = (M) => {
  const s = teeSection(0.12, 0.012, 0.012, 0.1);
  return (Math.abs(M) * Math.max(Math.abs(s.topY), Math.abs(s.botY))) / s.I / YIELD;
};
const eye = (V) => {
  const s = iSection(EYE_BF, EYE_TF, EYE_TW, EYE_HW);
  const Q = EYE_BF * EYE_TF * s.yf + (EYE_TW * EYE_HW ** 2) / 8;
  return shear(shearStress(V, Q, s.I, EYE_TW));
};

/** Problem id to the fraction of its strength that a version uses. */
export const USE = {
  'u1.1.avg-normal': ($) => pull($.P, circleArea($.d)),
  'u1.1.avg-normal-english': ($) => pull($.P, circleArea($.d)),
  'u1.1.inclined': ($) => pull($.P, $.A),
  'u1.1.truss-stress': ($) => truss($.P, $.Ac, $.Aw),
  'u1.1.double-shear': ($) => shear(pinShear($.P, $.d, 2)),
  'u1.1.fos': ($) => pull($.P, circleArea($.d), $.sY),
  'u1.1.lug': ($) => $.net / YIELD,
  'u1.1.plane': ($) => pull($.P, $.A),
  'u1.1.planes': ($) => shear(pinShear($.P, $.d, 1)),
  'u1.1.area-force': ($) => 2 * truss($.P, $.Ac, $.Ac),
  'u1.1.moving-load': ($) => crossing($.W, 400e-6, $.Aw),
  'u1.1.crossing': ($) => crossing($.W, 400e-6, 400e-6),
  'u1.1.margin': ($) => ($.change === 'load' ? 2 : 1) * pull(30e3, circleArea($.d)),
  'u2.2.hooke': ($) => pull($.P, circleArea($.d)),
  'u2.2.brace-english': ($) => pull($.P, circleArea(0.75 * M_PER_IN)),
  'u2.2.rigid-bar': ($) => pull(($.P * $.b) / $.a, circleArea($.dw)),
  'u2.3.squeeze': ($) => $.sigma / YIELD,
  'u2.2.modulus': ($) => $.sigma / YIELD,
  'u2.3.constants': ($) => $.sigma / YIELD,
  'u2.3.volume': ($) => pull($.P, circleArea($.d)),
  'u2.3.diagonal': ($) => shear($.tau),
  'u3.4.uniform': ($) => pull($.P, $.A),
  'u3.4.stepped': ($) => Math.max(pull($.P + $.Q, $.A1), pull($.P, $.A2)),
  'u3.4.taper': ($) => pull($.P, circleArea($.d1)),
  'u3.4.walls': ($) => pull(($.P * Math.max($.a, 2 - $.a)) / 2, 400e-6),
  'u3.4.thermal': ($) => rail($.dT),
  'u3.4.gap': ($) => rail(Math.max(0, $.dT - $.gap / ($.L * 11.7e-6))),
  'u3.4.rail-english': ($) => rail($.dT / 1.8),
  'u3.4.length': ($) => rail($.dT),
  'u3.4.joint': ($) => Math.max(pull($.Nh, $.A1), pull($.Ns, $.A2)),
  'u3.4.three-bar': ($) => pull($.Nm, $.A),
  'u3.4.hole': ($) => $.peak / YIELD,
  'u3.4.push-back': ($) => Math.max(pull($.N1, $.A1), pull($.P, $.A2)),
  'u3.4.two-metals': ($) => pull($.P, $.A),
  'u3.4.wall-stress': ($) => Math.max($.sl, -$.sr) / YIELD,
  'u3.4.rod-tube': ($) => Math.max($.ss, $.sa) / YIELD,
  // A wire-rope leg is rated at a fifth of its 23,000 lb strength.
  'u3.4.sling': ($) => $.N / (4600 * N_PER_LBF),
  'u3.4.slot': ($) => $.across / YIELD,
  'u9.5.solid': ($) => twist($.T, $.d),
  'u9.5.hollow': ($) => shear(($.T * $.d) / 2 / polarJ($.d / 2, $.di / 2)),
  'u9.5.power': ($) => twist(torqueFromPower($.P, $.rpm).T, $.d),
  'u9.5.step': ($) => twist($.T, Math.min($.d1, $.d2)),
  'u9.5.fixed': ($) => twist($.T * Math.max($.a, 1 - $.a), $.d),
  'u9.5.motor': ($) => twist(torqueFromPower($.hp, $.rpm).T, 1.125 * M_PER_IN),
  'u9.5.box-tube': ($) => shear($.tau),
  'u9.5.rect-bar': ($) => shear($.tau),
  'u9.5.slit': ($) => shear($.openTau),
  'u9.5.shoulder': ($) => shear($.peak),
  'u9.5.fixed-step': ($) => shear($.tmax),
  'u9.5.scale': ($) => ($.change === 'torque' ? 2 : 1) * twist($.T, $.d),
  'u6.6.rect': ($) => bend($.M, $.b, $.h),
  'u6.6.tee': ($) => tee($.M),
  'u6.6.joist': ($) => {
    const w = ($.live + 10 * (N_PER_LBF / M_PER_FT ** 2)) * $.space;
    return bend((w * $.span ** 2) / 8, 1.5 * M_PER_IN, 9.25 * M_PER_IN, WOOD);
  },
  'u6.6.allow': ($) => $.sig / YIELD,
  'u6.6.tilted': ($) => $.smax / YIELD,
  'u6.6.composite': ($) => Math.max($.steel / YIELD, $.wood / WOOD),
  'u6.6.axis': ($) => ($.shape === 'tee' ? tee($.mag) : 0),
  'u7.7.rect': ($) => shear((1.5 * $.V) / ($.b * $.h)),
  'u7.7.profile': ($) => shear((1.5 * $.V) / ($.b * $.h)),
  'u7.7.web': ($) => eye($.V),
  'u7.7.where': ($) => shear((1.5 * $.mag) / (0.04 * 0.08)),
  'u7.7.flange': ($) => shear($.tauW),
  'u7.7.shear-centre': ($) => shear($.V / ($.h * $.t)),
  'u4.8.cylinder': ($) => vessel(($.p * $.r) / $.t, $.r, $.t),
  'u4.8.sphere': ($) => vessel(($.p * $.r) / (2 * $.t), $.r, $.t),
  'u4.8.allow': ($) => vessel($.sig, $.r, $.t),
  'u4.8.tank-english': ($) => vessel(($.p * (6.1 - 0.078)) / 0.078, 6.1, 0.078),
  'u4.10.hooke': ($) => plane($.sx, $.sy, 0),
  'u4.10.hidden': ($) => plane($.sx, ($.sx - E * $.ex) / $.nu, 0),
  'u4.10.gauge-angle': ($) => strained($.ex, $.ey, $.g),
  'u4.10.strain-circle': ($) => strained($.ex, $.ey, $.g),
  'u4.10.rosette': ($) => strained($.ex, $.ey, $.g),
  'u4.10.tank-gauge': ($) => vessel(($.p * $.r) / $.t, $.r, $.t),
  'u5.9.rotate': ($) => plane($.sx, $.sy, $.txy),
  'u5.9.principal': ($) => plane($.sx, $.sy, $.txy),
  'u5.9.shear': ($) => plane($.sx, $.sy, $.txy),
  'u5.9.combined': ($) => round($.P, $.M, $.T, $.d),
  'u5.9.torque': ($) => $.allow / YIELD,
  'u5.9.hitch-english': ($) => round($.W, $.H * M_PER_IN, 0, M_PER_IN),
  'u5.9.side': ($) => round($.W, $.H * M_PER_IN, 0, M_PER_IN),
  'u5.9.from-principals': ($) => plane($.s1, $.s2, 0),
  'u5.9.abs-shear': ($) => plane($.sx, $.sy, $.txy),
  'u5.9.plane': ($) => $.scale * plane(80 * MPA, 20 * MPA, 30 * MPA),
  'u5.9.theory': ($) => plane($.kind === 'shear' ? 0 : $.mag, 0, $.kind === 'axial' ? 0 : $.kind === 'shear' ? $.mag : $.mag / 2),
  'u8.12.tip': ($) => bend($.P * $.L, $.b, $.h),
  'u8.12.uniform': ($) => bend(($.w * $.L ** 2) / 8, $.b, $.h),
  'u8.12.offset': ($) => bend($.P * $.L * $.aFrac * (1 - $.aFrac), 0.04, 0.08),
  'u8.12.prop': ($) => bend(($.w * $.L ** 2) / 8, 0.04, 0.08),
  'u8.12.shelf': ($) => bend(($.load * (N_PER_LBF / M_PER_FT) * ($.span * M_PER_IN) ** 2) / 8, 11.25 * M_PER_IN, 0.75 * M_PER_IN, WOOD),
  'u8.12.allow': ($) => (E * $.h * 48) / (10 * 360 * $.L) / 2 / YIELD,
  'u8.12.two-loads': ($) => bend(Math.max($.RA * $.a1, ($.P1 + $.P2 - $.RA) * ($.L - $.a2)), 0.04, $.h),
  'u8.12.superpose': ($) => bend($.kind === 'simple' ? ($.w * $.L ** 2) / 8 + ($.P * $.L) / 4 : ($.w * $.L ** 2) / 2 + $.P * $.L, 0.04, $.h),
  'u8.12.fixed': ($) => bend(($.w * $.L ** 2) / 12, 0.05, $.h),
  'u11.13.euler': ($) => strut($.L),
  'u11.13.ends': ($) => strut($.L, $.K),
  'u11.13.weak': ($) => 9 * strut($.L),
  'u11.13.length': ($) => ($.change === 'modulus' ? 2 : 1) * strut($.L),
  'u11.13.axis': ($) => ($.change === 'turn' ? 9 : 1) * strut($.L),
  'u11.13.secant': ($) => secantColumn($.P, $.e, $.h / 2, $.A, $.I, E, $.L).sigma / YIELD,
  'u10.14.axial': ($) => pull($.N, $.A),
  'u10.14.beam': ($) => bend($.P * $.L, $.b, $.h),
  'u10.14.station': ($) => bend($.P * $.L, 0.04, 0.08),
  'u10.14.truss': ($) => pull(($.P * Math.hypot($.span / 2, $.rise)) / (2 * $.rise), $.A),
  'u10.14.shaft': ($) => twist($.T, $.d),
  'u10.14.impact': ($) => impactDrop($.W, $.L, circleArea($.d), E, $.h).stress / YIELD,
  'u10.14.height': ($) => $.sig / YIELD,
  'u10.14.truss-unit': ($) => pull($.P * Math.max(1, Math.hypot($.half, $.rise) / (2 * $.rise), $.half / (2 * $.rise)), $.A),
  'u10.14.beam-unit': ($) => bend(($.w * $.L ** 2) / 8, 0.04, $.h),
  'u10.14.beam-drop': ($) => $.peak / YIELD,
  'u10.14.scale': ($) => ($.change === 'load' ? 2 : 1) * pull($.N, 400e-6),
};

/** Problems with a load and no strength to compare it with, and why. */
export const NO_LIMIT = {
  'u1.1.scarf': 'the answer is the largest load the glue allows',
  'u1.1.internal-loads': 'no section is given',
  'u1.1.truss-area': 'the answer is the area that meets the strength',
  'u1.1.pin-joint': 'the answer is the largest load the pin allows',
  'u1.1.pin-diameter-english': 'the answer is the diameter that meets the strength',
  'u1.1.shackle': 'a fraction of the catalog load',
  'u1.1.best-scarf': 'the answer is the largest load the glue allows',
  'u1.1.clamp': 'no section is given',
  'u1.1.punch': 'the plate is meant to shear, and the punch is tool steel',
  'u1.1.bolts': 'the answer is the number of bolts the limits need',
  'u2.3.fatigue': 'a stress next to a stated fatigue limit',
  'u2.2.compare': 'no section is given',
  'u2.2.pad': 'rubber, under 200 kPa',
  'u2.2.stiff-strong': 'the answer is the diameter that meets the limits',
  'u2.3.offset': 'pulled to its yield on purpose',
  'u2.3.resilience': 'pulled to its yield on purpose',
  'u2.3.rod-set': 'pulled past yield on purpose',
  'u2.3.sn-life': 'a stress on a stated fatigue line',
  'u3.4.short-side': 'no section is given',
  'u3.4.notch': 'the peak at a crack tip is the point of the question',
  'u3.4.stop-drill': 'the elastic peak is the measure being compared, and the text says so',
  'u3.4.which-piece': 'no section is given',
  'u3.4.leave-gap': 'the rail is free, so it carries no stress',
  'u3.4.spread': 'no section is given',
  'u9.5.size': 'the answer is the diameter that meets the limits',
  'u9.5.side': 'no section is given',
  'u9.5.fast': 'no section is given',
  'u6.6.point': 'no section is given',
  'u6.6.uniform': 'no section is given',
  'u6.6.fiber': 'no section is given',
  'u6.6.peak': 'no section is given',
  'u6.6.overhang': 'no section is given',
  'u6.6.couple': 'no section is given',
  'u6.6.bandsaw': 'the answer is the wheel that keeps the blade under its limit',
  'u7.7.flow': 'the answer is a flow; the boards stay under 1 MPa',
  'u7.7.space': 'the answer is the spacing the nails allow',
  'u7.7.header': 'a load from the header table',
  'u7.7.carry': 'no section is given',
  'u7.7.nailwhere': 'a load from the header table',
  'u7.7.load-where': 'no section is given',
  'u4.8.which': 'no section is given',
  'u4.8.scale': 'no section is given',
  'u4.10.transverse': 'no section is given',
  'u4.10.gauge45': 'equal strains up to a stated size',
  'u5.9.brittle': 'the answer is the factor of safety, kept above 1',
  'u5.9.shaft-size': 'the answer is the diameter that meets the strength',
  'u8.12.where': 'no section is given',
  'u8.12.stiff': 'no section is given',
  'u8.12.held': 'no section is given',
  'u8.12.prop-point': 'no section is given',
  'u11.13.tangent': 'the curve past yield is the point of the question',
  'u10.14.rope': 'rope wire, far stronger than structural steel',
  'u10.14.release': 'rope wire, far stronger than structural steel',
  'u10.14.dummy': 'no section is given',
  'u10.14.unit-where': 'no section is given',
};

/** A template that refuses the versions its part could not carry. */
export function withinStrength(tpl) {
  const use = USE[tpl.id];
  return use ? { ...tpl, valid: ($) => tpl.valid($) && use($) <= 1 } : tpl;
}

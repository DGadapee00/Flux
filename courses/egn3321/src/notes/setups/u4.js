/**
 * Impulse and momentum (id u4, Unit 3) worked examples the labs can show. See ../setups.js.
 * Each opens at its answer: a push or a burn when it is over, a stop at its peak, two pucks after they part.
 */
const on = (values) => (s) => { Object.assign(s, values); };
const push = (values) => on({ v0: 0, s1: 0, t: 99, ...values });
const stop = (values) => on({ mass: 5, h: 1.96, shape: 'half-sine', t: values.tau / 2000, ...values });
const hit = (values) => on({ u2: 0, theta: 0, t: 0.75, ...values });
const burn = (values) => on({ m0: 200, mf: 80, ve: 1500, mdot: 40, g: 0, t: 99, ...values });
const ln = Math.log;

export default {
  s1: [
    { tag: 'equal areas', lab: 'impulse', scenario: 'pair', setup: push({ mass: 2, f1: 100, t1: 0.4, f2: 40, t2: 1 }), read: (c) => ({ j1: [c.j1, 40], j2: [c.j2, 40], dv: [c.dv, 40], v: [c.v, 40] }) },
    { tag: 'a short pulse', lab: 'impulse', scenario: 'short', setup: push({ mass: 2, f1: 400, t1: 0.1, f2: 20, t2: 1 }), read: (c) => ({ j1: [c.j1, 40], j2: [c.j2, 20], dv: [c.dv, 30], v: [c.v, 30] }) },
    { tag: 'a force that ramps up', lab: 'impulse', scenario: 'ramp', setup: push({ mass: 2, f1: 0, s1: 20, t1: 3, f2: 0, t2: 0 }), read: (c) => ({ J: [c.J, 90], v: [c.v, 45] }) },
  ],
  s3: [
    { tag: 'a direct collision', lab: 'impact', scenario: 'central', setup: hit({ m1: 1, m2: 1, u1: 4, e: 0.5 }), read: (c) => ({ vn1: [c.vn1, 1], vn2: [c.vn2, 3], loss: [c.loss, 3] }) },
    { tag: 'they stick', lab: 'impact', scenario: 'stick', setup: hit({ m1: 1, m2: 3, u1: 8, e: 0 }), read: (c) => ({ vn1: [c.vn1, 2], vn2: [c.vn2, 2], loss: [c.loss, 24] }) },
    { tag: 'a head-on meeting', lab: 'impact', scenario: 'central', setup: hit({ m1: 2, m2: 1, u1: 3, u2: -1, e: 0.8 }), read: (c) => ({ vn1: [c.vn1, 0.6], vn2: [c.vn2, 3.8], loss: [c.loss, 1.92] }) },
  ],
  s4: [
    { tag: 'the tangent is unchanged', lab: 'impact', scenario: 'oblique', setup: hit({ m1: 2, m2: 2, u1: 4, e: 1, theta: 30 }), read: (c) => ({ vt1: [c.vt1, 2], vn1: [c.vn1, 0], vn2: [c.vn2, 4 * Math.cos(Math.PI / 6)], loss: [c.loss, 0] }) },
    { tag: 'two pucks, partly elastic', lab: 'impact', scenario: 'oblique', setup: hit({ m1: 1, m2: 1, u1: 3, e: 0.5, theta: 45 }), read: (c) => ({ vn1: [c.vn1, 0.53], vn2: [c.vn2, 1.59], vt1: [c.vt1, 2.12], speed1: [c.speed1, 2.19] }) },
  ],
  s6: [
    { tag: 'a coasting burn', lab: 'rocket', scenario: 'coast', setup: burn({}), read: (c) => ({ dv: [c.dv, 1500 * ln(2.5)], burned: [c.burned, 120], ratio: [c.ratio, 2.5] }) },
    { tag: 'the same mass burned', lab: 'rocket', scenario: 'heavy', setup: burn({ m0: 400, mf: 280 }), read: (c) => ({ dv: [c.dv, 1500 * ln(400 / 280)], burned: [c.burned, 120], ratio: [c.ratio, 400 / 280] }) },
    { tag: 'gravity during the burn', lab: 'rocket', scenario: 'gravity', setup: burn({ g: 9.81 }), read: (c) => ({ dv: [c.dv, 1500 * ln(2.5) - 9.81 * 3] }) },
    { tag: 'dropping the empty tank', lab: 'rocket', scenario: 'stage', setup: burn({ load: 20, split: 0.5 }), read: (c) => ({ dv1: [c.dv1, 535], dv2: [c.dv2, 1183], dv: [c.dv, 1718] }) },
  ],
  s7: [
    { tag: 'the CPSC drop', lab: 'impulse', scenario: 'cpsc', setup: stop({ tau: 6, e: 0.1 }), read: (c) => ({ v0: [c.v0, 6.2], J: [c.J, 34.4], gMean: [c.gMean, 117], gPeak: [c.gPeak, 184] }) },
    { tag: 'no helmet', lab: 'impulse', scenario: 'bare', setup: stop({ tau: 1, e: 0.5 }), read: (c) => ({ J: [c.J, 46.6], gPeak: [c.gPeak, 1490] }) },
    { tag: 'an ideal liner', lab: 'impulse', scenario: 'cpsc', setup: stop({ tau: 6, e: 0.1, shape: 'square' }), read: (c) => ({ J: [c.J, 34.4], gPeak: [c.gPeak, 117], crush: [c.crush * 1000, 16.9] }) },
    { tag: 'the shortest pulse that passes', lab: 'impulse', scenario: 'cpsc', setup: stop({ tau: 3.66, e: 0.1 }), read: (c) => ({ tauMin: [c.tauMin, 3.66], gPeak: [c.gPeak, 300] }) },
  ],
};

/** Unit 2 worked examples the labs can show. See ../setups.js. An example with a moment opens there and stops. */
import { MPH } from '@flux/subjects/mechanics/highway.js';
import { loopRide } from '@flux/subjects/mechanics/track.js';

const on = (values) => (s) => { Object.assign(s, values); };
const loop = (vb, phi) => (s) => { Object.assign(s, { mass: 0.5, radius: 0.4, vb, t: loopRide({ radius: 0.4, vb }).timeAt(phi) }); };
const crate = { block: 3, theta: 30, mus: 0.2, muk: 0.15 };

export default {
  s1: [
    { tag: 'a heavier side', lab: 'pulleys', scenario: 'atwood', setup: on({ t: 0.5 }), read: (c) => ({ a: [c.a, 3.27], T: [c.T, 26.16] }) },
  ],
  s2: [
    { tag: 'a block that slides', lab: 'fma', scenario: 'incline', setup: on({ ...crate, t: 0.8 }), read: (c) => ({ a: [c.a, 3.6306436183311974], N: [c.N, 25.48712763337603] }) },
    { tag: 'a block that holds', lab: 'fma', scenario: 'incline', setup: on({ ...crate, theta: 10, t: 0 }), read: (c) => ({ a: [c.a, 0], f: [c.f, 5.11], limit: [c.limit, 5.8] }) },
    { tag: 'launched up the slope', lab: 'fma', scenario: 'launch', setup: on({ ...crate, v0: -4, t: 0.647 }), read: (c) => ({ stop: [c.tStop, 0.647], far: [c.far, 1.29] }) },
  ],
  s3: [
    { tag: 'a hanging tow', lab: 'fma', scenario: 'tow', setup: on({ block: 4, hang: 6, theta: 30, mus: 0.3, muk: 0.2, t: 0.6 }), read: (c) => ({ a: [c.a, 3.2443432631099727], T: [c.T, 39.39394042134017] }) },
    { tag: 'a tow that holds', lab: 'fma', scenario: 'tow', setup: on({ block: 4, hang: 3, theta: 30, mus: 0.3, muk: 0.2, t: 0 }), read: (c) => ({ a: [c.a, 0], T: [c.T, 29.43] }) },
  ],
  s4: [
    { tag: 'a table-top Atwood', lab: 'pulleys', scenario: 'single', setup: on({ t: 0.6 }), read: (c) => ({ aB: [c.aB, 3.27], T: [c.T, 13.08] }) },
    { tag: 'a movable pulley', lab: 'pulleys', scenario: 'single', setup: on({ n: 2, t: 0.8 }), read: (c) => ({ aB: [c.aB, 1.09], aA: [c.aA, 2.18], T: [c.T, 8.72], up: [c.n * c.T, 17.44] }) },
    { tag: 'with friction', lab: 'pulleys', scenario: 'movable', setup: on({ t: 0.6 }), read: (c) => ({ f: [c.f, 7.848], aB: [c.aB, 1.962], T: [c.T, 23.54] }) },
    { tag: 'the same drop by energy', lab: 'pulleys', scenario: 'movable', setup: on({ t: 0.714 }), read: (c) => ({ sB: [c.sB, 0.5], vB: [c.vB, 1.401] }) },
    { tag: 'a load the block can hold', lab: 'pulleys', scenario: 'heavy', setup: on({ t: 0.5 }), read: (c) => ({ aB: [c.aB, 2.146] }) },
  ],
  s5: [
    { tag: 'one coffee filter', lab: 'drag', scenario: 'filters', setup: on({ t: 1.2 }), read: (c) => ({ k: [c.k, 0.008085], vt: [c.vt, 1.102], t95: [c.t95, 0.2057] }) },
    { tag: 'four filters nested', lab: 'drag', scenario: 'filters', setup: on({ stack: 4, t: 1.2 }), read: (c) => ({ vt: [c.vtOther, 2.203] }) },
    { tag: 'a skydiver', lab: 'drag', scenario: 'skydiver', setup: on({ t: 5 }), read: (c) => ({ vt: [c.vt, 50.62], v: [c.v, 37.88], a: [c.a, 4.318], t90: [c.t90, 7.597] }) },
    { tag: 'a baseball', lab: 'drag', scenario: 'ball', setup: on({ t: 1 }), read: (c) => ({ vt: [c.vt, 39.35], v: [c.v, 9.612], other: [c.vtOther, 111.3] }) },
    { tag: 'thrown up', lab: 'drag', scenario: 'throw', setup: on({ t: 2.62 }), read: (c) => ({ h: [c.high, 36.16], free: [c.highFree, 45.87] }) },
  ],
  s6: [
    { tag: 'no friction', lab: 'curve', scenario: 'bank', setup: on({ t: 11.95 }), read: (c) => ({ v: [c.vDesign, 11.950812521584371] }) },
    { tag: 'a band of speeds', lab: 'curve', scenario: 'band', setup: on({ t: 12 }), read: (c) => ({ vMax: [c.vMax, 15.4], vMin: [c.vMin, 7.74], f: [c.f, 27.7] }) },
    { tag: 'a 60 mph rural highway', lab: 'curve', scenario: 'highway', setup: on({ t: 60 * MPH }), read: (c) => ({ vLim: [c.vMax / MPH, 60.21], e: [c.e, 0.08] }) },
    { tag: 'a driver over the limit', lab: 'curve', scenario: 'highway', setup: on({ t: 75 * MPH, top: 75 * MPH }), read: (c) => ({ need: [c.need, 0.2276] }) },
  ],
  s7: [
    { tag: 'the top of the loop', lab: 'loop', scenario: 'loop', setup: loop(5, 180), read: (c) => ({ N: [c.N, 6.724999999999997], speed: [c.speed, 3.0502458917274193] }) },
    { tag: 'just enough speed', lab: 'loop', scenario: 'loop', setup: loop(4.43, 180), read: (c) => ({ speed: [c.speed, 1.98] }) },
    { tag: 'falling short', lab: 'loop', scenario: 'low', setup: loop(4, 134), read: (c) => ({ phi: [c.phiLeaves, 133.8] }) },
    { tag: 'how high to start', lab: 'loop', scenario: 'low', setup: loop(4.42, 165), read: (c) => ({ h: [c.least, 1] }) },
    { tag: 'a car over a hill', lab: 'loop', scenario: 'hill', setup: on({ mass: 1200, radius: 50, vb: 18, t: 0 }), read: (c) => ({ N: [c.N, 3996], v: [c.leaveSpeed, 22.15] }) },
  ],
  s8: [
    {
      tag: 'a cord drawing a collar in',
      lab: 'polar',
      scenario: 'arm',
      setup(s) {
        Object.assign(s, { r0: 0.5, u: -1, ad: 0, w: 4, al: 0, t: 0, tEnd: 0.4 });
      },
      read: (c) => ({ ar: [c.ar, -8], ath: [c.ath, -8] }),
    },
    {
      tag: 'letting out on a speeding arm',
      lab: 'polar',
      scenario: 'arm',
      setup(s) {
        Object.assign(s, { r0: 0.8, u: 0.5, ad: 0, w: 3, al: 2, t: 0, tEnd: 1 });
      },
      read: (c) => ({ T: [-2 * c.ar, 14.4], N: [2 * c.ath, 9.2] }),
    },
    {
      tag: 'a free bead',
      lab: 'polar',
      scenario: 'arm',
      setup(s) {
        Object.assign(s, { r0: 0.3, u: 0, ad: 7.5, w: 5, al: 0, t: 0, tEnd: 0.5 });
      },
      read: (c) => ({ rdd: [c.rdd, 7.5], ar: [c.ar + 1, 1] }),
    },
  ],
};

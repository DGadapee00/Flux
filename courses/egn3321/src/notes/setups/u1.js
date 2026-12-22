/** Unit 1 worked examples the labs can show. See ../setups.js. */
/** Speed up at a1 to v, hold it for `hold` seconds, brake at a2. */
const trip = (a1, a2, v, hold = 0) => (s) => {
  let t = 0;
  s.pieces = [[v / a1, a1], ...(hold ? [[hold, 0]] : []), [v / a2, -a2]].map(([dt, a]) => { const p = { t0: t, t1: t + dt, coeff: [a] }; t += dt; return p; });
  s.t = t;
};
const run = (total, time) => (c) => ({ distance: [c.distance, total], time: [c.t, time] });

export default {
  s2: [
    {
      tag: 'a reversal',
      lab: 'rectilinear',
      scenario: 'brake',
      setup(s) {
        s.s0 = 0;
        s.v0 = 4;
        s.pieces = [{ t0: 0, t1: 5, coeff: [-2] }];
        s.t = 5;
      },
      read: (c) => ({ s: [c.s, -5], v: [c.v, -6], distance: [c.distance, 13] }),
    },
  ],
  s3: [
    {
      tag: 'three steps',
      lab: 'rectilinear',
      scenario: 'cruise',
      setup(s) {
        s.s0 = 0;
        s.v0 = 0;
        s.pieces = [
          { t0: 0, t1: 3, coeff: [2] },
          { t0: 3, t1: 5, coeff: [-1] },
          { t0: 5, t1: 6, coeff: [0] },
        ];
        s.t = 6;
      },
      read: (c) => ({ s: [c.s, 23], v: [c.v, 4] }),
    },
    {
      tag: 'a ramp in acceleration',
      lab: 'rectilinear',
      scenario: 'ramp',
      setup(s) {
        s.t = 2;
      },
      read: (c) => ({ s: [c.s, 6.67], v: [c.v, 5], a: [c.a, 2] }),
    },
    {
      tag: 'a ball thrown up',
      lab: 'rectilinear',
      scenario: 'brake',
      setup(s) {
        s.v0 = 12;
        s.pieces = [{ t0: 0, t1: 2, coeff: [-9.81] }];
        s.t = 12 / 9.81;
      },
      read: (c) => ({ s: [c.s, 7.34], t: [c.t, 1.22] }),
    },
    { tag: 'a metro train', lab: 'rectilinear', scenario: 'metro', setup: trip(1.1, 0.8, 22), read: (c) => ({ vTop: [c.vTop, 22], ...run(522.5, 47.5)(c) }) },
    { tag: 'the same speed, a gentler start', lab: 'rectilinear', scenario: 'metro', setup: trip(0.55, 0.8, 22), read: run(742.5, 67.5) },
    { tag: 'a speed limit', lab: 'rectilinear', scenario: 'cruise', setup: trip(1.1, 0.8, 25, (1500 - 625 / 2.2 - 625 / 1.6) / 25), read: run(1500, 87) },
    { tag: 'a short yard hop', lab: 'rectilinear', scenario: 'metro', setup: trip(0.5, 0.5, 5), read: run(50, 20) },
  ],
  s4: [
    { tag: 'level ground', lab: 'projectile', scenario: 'level', read: (c) => ({ range: [c.range, 35.3], h: [c.hMax, 5.1], t: [c.tFlight, 2.04] }) },
    {
      tag: 'off a cliff',
      lab: 'projectile',
      scenario: 'cliff',
      setup(s) {
        s.t = 1.4;
      },
      read: (c) => ({ range: [c.range, 30.3], t: [c.tFlight, 2.02], v: [c.vLand, 24.8], vy: [-c.vyLand, 19.8] }),
    },
    {
      tag: 'a punt in feet',
      lab: 'projectile',
      scenario: 'level',
      setup(s) {
        s.v0 = 80 * 0.3048;
        s.th = 50;
      },
      read: (c) => ({ range: [c.range / 0.3048, 196], h: [c.hMax / 0.3048, 58.3], t: [c.tFlight, 3.81] }),
    },
  ],
  s5: [
    {
      tag: 'a parabola',
      lab: 'path-nt',
      scenario: 'parabola',
      setup(s) {
        s.shape = 'parabola';
        s.c = 1;
        s.x = 2;
        s.speed = 3;
        s.at = 0;
      },
      read: (c) => ({ rho: [c.rho, 11.18], an: [c.an, 0.805] }),
    },
    {
      tag: 'speeding up through a bend',
      lab: 'path-nt',
      scenario: 'turn',
      setup(s) {
        s.shape = 'parabola';
        s.c = 0.8;
        s.x = 1.2;
        s.speed = 4;
        s.at = 1.5;
      },
      read: (c) => ({ rho: [c.rho, 3.33], an: [c.an, 4.81], magA: [c.magA, 5.03] }),
    },
  ],
  s6: [
    { tag: 'a collar on a turning arm', lab: 'polar', scenario: 'arm', setup: (s) => { s.t = 0.5; }, read: (c) => ({ v: [c.v, Math.hypot(0.3, 1.1)], ar: [c.ar, -2.2], ath: [c.ath, 1.2] }) },
    {
      tag: 'laws in time',
      lab: 'polar',
      scenario: 'arm',
      setup(s) {
        Object.assign(s, { r0: 0, u: 0, ad: 1, w: 0, al: 1, t: 2, tEnd: 2.5 });
      },
      read: (c) => ({ v: [c.v, Math.hypot(2, 4)], ar: [c.ar, -7], ath: [c.ath, 10], a: [c.a, Math.hypot(7, 10)] }),
    },
    { tag: 'a cam follower', lab: 'polar', scenario: 'cam', setup: (s) => { s.t = 0.3; }, read: (c) => ({ r: [c.r, 0.35], rd: [c.rd, -0.188], rdd: [c.rdd, -0.448], ar: [c.ar, -3.6], ath: [c.ath, -1.128] }) },
    {
      tag: 'a radar gun',
      lab: 'polar',
      scenario: 'radar',
      setup(s) {
        Object.assign(s, { d: 10, u: 20, x0: -10 / Math.tan(Math.PI / 6), t: 0, tEnd: 2 });
      },
      read: (c) => ({ r: [c.r, 20], rd: [c.rd, -17.32], thd: [Math.abs(c.thd), 0.5], rdd: [c.rdd, 5] }),
    },
    {
      tag: 'the closest point',
      lab: 'polar',
      scenario: 'radar',
      setup(s) {
        Object.assign(s, { d: 40, u: 25, x0: -100, t: 4 });
      },
      read: (c) => ({ thd: [Math.abs(c.thd), 0.625], rdd: [c.rdd, 15.625] }),
    },
    {
      tag: 'a circle in polar',
      lab: 'polar',
      scenario: 'arm',
      setup(s) {
        Object.assign(s, { r0: 0.8, u: 0, ad: 0, w: 3, al: 0, t: 0 });
      },
      read: (c) => ({ v: [c.v, 2.4], ar: [c.ar, -7.2] }),
    },
  ],
  s7: [
    {
      tag: 'two velocities',
      lab: 'relative',
      scenario: 'cross',
      setup(s) {
        s.vax = 3;
        s.vay = 1;
        s.vbx = 1;
        s.vby = 4;
        s.aax = 0;
        s.aay = 0;
        s.abx = 0;
        s.aby = 0;
      },
      read: (c) => ({ vx: [c.vx, -2], vy: [c.vy, 3], speed: [c.speed, 3.61] }),
    },
    {
      tag: 'rain on a windscreen',
      lab: 'relative',
      scenario: 'cross',
      setup(s) {
        Object.assign(s, { ax: 0, ay: 0, bx: 12, by: 6, vax: 20, vay: 0, vbx: 0, vby: -8, T: 0.7, names: { a: 'car', b: 'raindrop' } });
      },
      read: (c) => ({ vx: [c.vx, -20], vy: [c.vy, -8], speed: [c.speed, 21.5] }),
    },
    {
      tag: 'closest approach',
      lab: 'relative',
      scenario: 'ships',
      setup(s) {
        // The example is in km and hours. The lab is in metres and seconds: 6 and 8 km/h, rounded.
        Object.assign(s, { ax: 0, ay: 0, bx: 10000, by: 0, vax: 1.67, vay: 0, vbx: 0, vby: 2.22, T: 3600, t: 2160 });
      },
      read: (c) => ({ hours: [c.nearT / 3600, 0.6], km: [c.nearD / 1000, 8], speed: [c.speed * 3.6, 10] }),
    },
  ],
};

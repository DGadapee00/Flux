/** Unit 5 worked examples the labs can show. See ../setups.js. Each opens at the instant the example asks about. */
const DEG = Math.PI / 180;
/** A ladder that has slid from 75° to `deg`. */
const ladder = (deg, more = {}) => (s) => { Object.assign(s, { length: 4, theta: 75, foot: 2, ...more }); s.t = (4 * (Math.cos(deg * DEG) - Math.cos(75 * DEG))) / 2; };
/** The 0.2 m crank and 0.8 m rod, turned from in line to `deg`. */
const crank = (deg) => (s) => { Object.assign(s, { r: 0.2, l: 0.8, theta: 0, omega: 10, alpha: 0, t: (deg * DEG) / 10 }); };
/** The shaper, its crank turned to `deg`. */
const shaper = (deg) => (s) => { Object.assign(s, { r: 0.1, d: 0.25, omega: 4, alpha: 0, phi: 0, t: (deg * DEG) / 4 }); };
/** The 0.4 m wheel at 2 m/s, rolled until the point that began on the ground is `deg` round. */
const wheel = (deg) => (s) => { Object.assign(s, { radius: 0.4, speed: 2, accel: 0, mark: 1, start: 0, t: (deg * DEG * 0.4) / 2 }); };
const set = (values) => (s) => { Object.assign(s, values); };

export default {
  s1: [
    { tag: 'an open belt', lab: 'gearbox', scenario: 'belt', setup: set({ r1: 0.15, r2: 0.3, w1: 20 }), read: (c) => ({ v: [c.v, 3], w2: [c.w2, 10] }) },
    { tag: 'external gears', lab: 'gearbox', scenario: 'pair', setup: set({ r1: 0.1, r2: 0.25, w1: 8, a1: 2 }), read: (c) => ({ w2: [c.w2, -3.2], a2: [c.a2, -0.8], v: [c.v, 0.8] }) },
    { tag: 'a pinion in a ring gear', lab: 'gearbox', scenario: 'ring', setup: set({ r1: 0.1, r2: 0.25, w1: 8 }), read: (c) => ({ w2: [c.w2, 3.2], v: [c.v, 0.8] }) },
  ],
  s2: [
    { tag: 'mid stroke', lab: 'slider-crank', scenario: 'mid', setup: crank(90), read: (c) => ({ x: [c.x, 0.8 * Math.sqrt(0.9375)], v: [c.v, -2] }) },
    { tag: 'fully extended', lab: 'slider-crank', scenario: 'mid', setup: crank(0), read: (c) => ({ x: [c.x, 1], v: [c.v, 0] }) },
    { tag: 'at 45°', lab: 'slider-crank', scenario: 'mid', setup: crank(45), read: (c) => ({ x: [c.x, 0.929], v: [c.v, -1.67], phiDot: [Math.abs(c.phiDot), 1.8] }) },
    { tag: 'the ladder by geometry', lab: 'ic', scenario: 'ladder', setup: ladder(60), read: (c) => ({ omega: [c.omega, 0.577], down: [c.vy, -1.155] }) },
  ],
  s3: [
    { tag: 'a bar', lab: 'ic', scenario: 'bar', setup: set({ vx: 1, vy: 0.5, barOmega: 2, bx: 0.4, by: 0.3, mark: 1, t: 0 }), read: (c) => ({ vx: [c.vx, 0.4], vy: [c.vy, 1.3] }) },
    { tag: 'the ladder by relative velocity', lab: 'ic', scenario: 'ladder', setup: ladder(60), read: (c) => ({ omega: [c.omega, 0.577], vx: [c.vx, 0], vy: [c.vy, -1.155] }) },
  ],
  s4: [
    { tag: 'a sliding ladder', lab: 'ic', scenario: 'ladder', setup: ladder(60), read: (c) => ({ omega: [c.omega, 1 / Math.sqrt(3)], speed: [c.speed, 2 / Math.sqrt(3)] }) },
    { tag: 'a shallower ladder', lab: 'ic', scenario: 'ladder', setup: ladder(30), read: (c) => ({ omega: [c.omega, 1], speed: [c.speed, 2 * Math.sqrt(3)] }) },
    { tag: 'the contact point', lab: 'ic', scenario: 'wheel', setup: set({ radius: 0.4, speed: 2, mark: 1, t: 0 }), read: (c) => ({ omega: [c.omega, -5], speed: [c.speed, 4] }) },
    { tag: 'the middle of the ladder', lab: 'ic', scenario: 'ladder', setup: ladder(60, { mark: 0.5 }), read: (c) => ({ here: [c.here, 1.155], away: [c.away, 2] }) },
    { tag: 'a free bar', lab: 'ic', scenario: 'bar', setup: set({ vx: 1, vy: 0.5, barOmega: 2, bx: 0.4, by: 0.3, mark: 1, t: 0 }), read: (c) => ({ icx: [c.icx, -0.25], icy: [c.icy, 0.5], away: [c.away, 0.68], here: [c.here, 1.36] }) },
    { tag: 'a four-bar', lab: 'ic', scenario: 'linkage', setup: set({ linkTheta: 0, linkOmega: 2, t: (60 * DEG) / 2 }), read: (c) => ({ omega: [c.omega, -0.516], speed: [c.speed, 1.17], icx: [c.icx, 2.44], icy: [c.icy, 4.22] }) },
  ],
  s5: [
    { tag: 'the outer dead centre', lab: 'slider-crank', scenario: 'mid', setup: crank(0), read: (c) => ({ a: [c.a, -25], v: [c.v, 0] }) },
    { tag: 'the inner dead centre', lab: 'slider-crank', scenario: 'mid', setup: crank(180), read: (c) => ({ a: [c.a, 15], v: [c.v, 0] }) },
    { tag: 'the slider at 45°', lab: 'slider-crank', scenario: 'mid', setup: crank(45), read: (c) => ({ a: [c.a, -14.2] }) },
  ],
  s6: [
    { tag: 'the shaper at 30°', lab: 'coriolis', scenario: 'shaper', setup: shaper(30), read: (c) => ({ rho: [c.rho, 0.3122], W: [c.W, 0.9231], vRel: [c.vRel, 0.2774], cor: [c.coriolis, 0.512], Wd: [c.Wd, 1.913], without: [c.WdWithout, 3.553] }) },
    { tag: 'the top of the stroke', lab: 'coriolis', scenario: 'shaper', setup: shaper(90), read: (c) => ({ W: [c.W, 0.4 / 0.35] }) },
    { tag: 'the quick return', lab: 'coriolis', scenario: 'shaper', setup: shaper(270), read: (c) => ({ W: [Math.abs(c.W), 0.4 / 0.15] }) },
    { tag: 'walking on a turntable', lab: 'coriolis', scenario: 'walk', setup: set({ r0: 0.3, u: 1, W: 1, t: 1.7 }), read: (c) => ({ r: [c.rNow, 2], cor: [c.cor, 2], pull: [c.pull, 2] }) },
    { tag: 'a puck let go', lab: 'coriolis', scenario: 'coast', setup: set({ r0: 0.8, u: 0.6, W: 1, t: 0 }), read: (c) => ({ ground: [c.ground, 0], vGround: [c.vGround, 1], pull: [c.pull, 0.8], cor: [c.cor, 1.2], aRel: [c.aRel, 1.44] }) },
    { tag: 'walking to stand still', lab: 'coriolis', scenario: 'round', setup: set({ r0: 1.3, u: 1.3, W: 1, t: 1.5 }), read: (c) => ({ ground: [c.ground, 0], pull: [c.pull, 1.3], cor: [c.cor, 2.6], aRel: [c.aRel, 1.3] }) },
  ],
  s7: [
    { tag: 'the contact point', lab: 'rolling', scenario: 'contact', setup: wheel(360), read: (c) => ({ speed: [c.speed, 0], aMag: [c.aMag, 10] }) },
    { tag: 'the top point', lab: 'rolling', scenario: 'contact', setup: wheel(180), read: (c) => ({ speed: [c.speed, 4], aMag: [c.aMag, 10] }) },
    { tag: 'a side point', lab: 'rolling', scenario: 'contact', setup: wheel(90), read: (c) => ({ speed: [c.speed, 2 * Math.SQRT2], aMag: [c.aMag, 10] }) },
    { tag: 'a wheel speeding up', lab: 'rolling', scenario: 'speedup', setup: set({ radius: 0.4, speed: 2, accel: 1, mark: 1, start: 180, t: 0 }), read: (c) => ({ aMag: [c.aMag, 10.2], across: [c.ax, 2], up: [c.ay, -10] }) },
    { tag: 'the flange of a train wheel', lab: 'rolling', scenario: 'flange', setup: set({ radius: 0.46, speed: 20, mark: 1.07, start: 0, t: 99 }), read: (c) => ({ omega: [c.omega, -43.5], back: [c.vx, -1.4] }) },
    { tag: 'a planet gear', lab: 'rolling', scenario: 'planet', setup: set({ sun: 0.2, planet: 0.1, arm: 3, mark: 1, t: 0.7 }), read: (c) => ({ omega: [c.omega, 9], vHub: [c.vHub, 0.9] }) },
  ],
  s8: [
    { tag: 'a two-stage reduction', lab: 'gearbox', scenario: 'reduction', read: (c) => ({ w2: [c.w2, -10000], w4: [c.w4, 5000], v12: [c.v12, 62.8], v34: [c.v34, 26.2] }) },
    { tag: 'a second stage that steps up', lab: 'gearbox', scenario: 'step-up', read: (c) => ({ w2: [c.w2, -10000], w4: [c.w4, 20000], v34: [c.v34, 41.9] }) },
    { tag: 'an idler', lab: 'gearbox', scenario: 'idler', read: (c) => ({ w2: [c.w2, -15000], w4: [c.w4, 12000], v12: [c.v12, 62.8], v34: [c.v34, 62.8] }) },
    { tag: 'bigger teeth', lab: 'gearbox', scenario: 'reduction', setup: set({ m: 4 }), read: (c) => ({ w4: [c.w4, 5000], v12: [c.v12, 126] }) },
  ],
  s9: [
    { tag: 'cruising, 34/17', lab: 'gearbox', scenario: 'cruise', read: (c) => ({ wheel: [c.wheelRpm, 180], v: [c.v, 6.33], kmh: [c.kmh, 22.8], chain: [c.chain, 0.648] }) },
    { tag: 'the same ratio on the big ring', lab: 'gearbox', scenario: 'cruise', setup: set({ Nf: 50, Nr: 25 }), read: (c) => ({ wheel: [c.wheelRpm, 180], kmh: [c.kmh, 22.8], chain: [c.chain, 0.953] }) },
    { tag: 'top gear, 50/11', lab: 'gearbox', scenario: 'cruise', setup: set({ cadence: 100, Nf: 50, Nr: 11 }), read: (c) => ({ wheel: [c.wheelRpm, 454.5], v: [c.v, 16.0], kmh: [c.kmh, 57.6], chain: [c.chain, 1.06], rr: [c.rr * 1000, 22.5], surge: [c.surge, 0.0405] }) },
    { tag: 'climbing, 34/28', lab: 'gearbox', scenario: 'cruise', setup: set({ cadence: 80, Nf: 34, Nr: 28 }), read: (c) => ({ wheel: [c.wheelRpm, 97.1], kmh: [c.kmh, 12.3], dev: [c.development, 2.56] }) },
    { tag: 'the cadence for 30 km/h', lab: 'gearbox', scenario: 'cruise', setup: set({ Nf: 50, Nr: 17, cadence: 80.5 }), read: (c) => ({ kmh: [c.kmh, 30], wheel: [c.wheelRpm, 237] }) },
  ],
};

/** Unit 7 worked examples the labs can show. See ../setups.js. Each opens at the instant the example asks about. */
import { fallTo, rollTo, tiltTo } from '../../scene/instants.js';

const G = 9.81;
const { PI, sin, sqrt } = Math;
const DEG = PI / 180;
const race = (s) => { Object.assign(s, { mass: 2, radius: 0.18, theta: 30, distance: 2 }); rollTo(s, 1); };
const rod = (to, values) => (s) => { Object.assign(s, values); fallTo(s, to); };
const tilt = (to, values = {}) => (s) => { Object.assign(s, values); tiltTo(s, to); };
/** The wheelchair, at the foot of its ramp. */
const chair = (t, values = {}) => (s) => { Object.assign(s, { rise: 30, run12: 12, rider: 80, mw: 1.2, c: 0.012, ...values }); s.t = t; };
const roll = (k) => sqrt((2 * 2 * (1 + k)) / (G * 0.5));
const slot = sqrt(((3 * G) / 1.5) * (sin(60 * DEG) - sin(30 * DEG)));
const held = (deg) => 3 * G * 0.75 * sin(deg * DEG) + 20 * (1.5 * Math.cos(deg * DEG) - 1.5) ** 2;

export default {
  s1: [
    { tag: 'the same drop', lab: 'race', scenario: 'even', setup: race, read: (c) => ({ ball: [c.sphere, sqrt((2 * G) / 1.4)], disk: [c.disk, sqrt((2 * G) / 1.5)], hoop: [c.hoop, sqrt(G)], energy: [c.energy, 2 * G] }) },
  ],
  s2: [
    { tag: 'a bar released from horizontal', lab: 'linkage', scenario: 'bar', setup: rod(0, { mass: 4, length: 2, from: 90 }), read: (c) => ({ omega: [c.omega, sqrt(1.5 * G)], vG: [c.vG, sqrt(1.5 * G)] }) },
    { tag: 'a torsional spring', lab: 'linkage', scenario: 'couple', setup: rod(0, { mass: 4, length: 2, from: 90, kappa: 15, rest: 0 }), read: (c) => ({ omega: [c.omega, sqrt((2 * (4 * G + 7.5 * (PI / 2) ** 2)) / (16 / 3))], work: [c.work, 7.5 * (PI / 2) ** 2] }) },
    { tag: 'a coil that stops the bar', lab: 'linkage', scenario: 'couple', setup: rod(30, { mass: 2, length: 1, from: 90, rest: 90, kappa: 15.49 }), read: (c) => ({ stop: [c.stop, 30], given: [c.gravity, 8.5], held: [-c.work, 8.5] }) },
  ],
  s3: [
    { tag: 'a block beats them all', lab: 'race', scenario: 'block', setup(s) { Object.assign(s, { kA: 0, kB: 0.4, theta: 30, distance: 2 }); rollTo(s, 0.4); }, read: (c) => ({ block: [c.vA, 4.43], ball: [c.vB, 3.74] }) },
    { tag: 'a sphere finishes first', lab: 'race', scenario: 'even', setup: race, read: (c) => ({ ball: [c.tSphere, roll(2 / 5)], disk: [c.tDisk, roll(1 / 2)], hoop: [c.tHoop, roll(1)] }) },
  ],
  s4: [
    { tag: 'a rod in two slots', lab: 'linkage', scenario: 'slots', setup: rod(30, { mass: 3, length: 1.5, from: 60 }), read: (c) => ({ omega: [c.omega, slot], vG: [c.vG, 0.75 * slot] }) },
    { tag: 'a spring at the foot', lab: 'linkage', scenario: 'spring', setup: rod(30, { mass: 3, length: 1.5, from: 60, k: 40 }), read: (c) => ({ T: [c.T, held(60) - held(30)], omega: [c.omega, sqrt((2 * (held(60) - held(30))) / 2.25)] }) },
  ],
  s6: [
    { tag: 'a squat machine', lab: 'tipover', scenario: 'squat', setup: tilt(90), read: (c) => ({ dh: [c.dh, 1.0], IO: [c.IO, 5100], omegaC: [c.omegaC, 1.52], tilt: [c.theta, 13.8] }) },
    { tag: 'a harder bump', lab: 'tipover', scenario: 'squat', setup: tilt((Math.atan2(2, 1.5)) / DEG, { w0: 1.6 }), read: (c) => ({ T0: [c.T0, 6530], wTop: [c.omega, 0.502] }) },
    { tag: 'a tall cabinet on a narrow base', lab: 'tipover', scenario: 'tall', setup: tilt((Math.atan2(1.5, 4)) / DEG), read: (c) => ({ r: [c.r, 4.27], dh: [c.dh, 0.272], omegaC: [c.omegaC, 0.467], T0: [c.T0, 3680], barrier: [c.barrier, 3200] }) },
    { tag: 'widening the base', lab: 'tipover', scenario: 'wide', setup: tilt(90), read: (c) => ({ omegaC: [c.omegaC, 0.792], tilt: [c.theta, 8.5] }) },
    { tag: 'a uniform box', lab: 'tipover', scenario: 'box', setup: tilt(90, { m: 600, h: 1.5, b: 2, kG: sqrt(25 / 12) }), read: (c) => ({ IOm: [c.IOm, 8.333], omegaC: [c.omegaC, 1.53] }) },
    { tag: 'a push that tips a crate', lab: 'tipover', scenario: 'box', setup: tilt(Math.atan2(0.3, 0.8) / DEG, { m: 100, h: 0.8, b: 0.3, kG: sqrt(0.73 / 3), w0: sqrt((4 * 53.37) / 97.33) }), read: (c) => ({ climb: [c.dh, 0.0544], needs: [c.barrier, 53.4], IO: [c.IO, 97.3], top: [c.omega, 1.05] }) },
  ],
  s7: [
    { tag: 'the ADA limit', lab: 'race', scenario: 'chair', setup: chair(4.8, { c: 0 }), read: (c) => ({ L: [c.L, 9.18], mEff: [c.mEff, 97.2], drop: [c.drop, 710], v: [c.v, 3.82], t: [c.tA, 4.8] }) },
    { tag: 'the wheels\' share', lab: 'race', scenario: 'chair', setup: chair(4.8, { c: 0 }), read: (c) => ({ rear: [c.rear, 12.5], caster: [c.caster, 50.2], spin: [c.Trot, 16.4], share: [c.Trot / c.drop, 0.023] }) },
    { tag: 'with rolling resistance', lab: 'race', scenario: 'chair', setup: chair(5.18), read: (c) => ({ lost: [c.lost, 102], v: [c.v, 3.54] }) },
    { tag: 'too steep, same rise', lab: 'race', scenario: 'chair', setup: chair(3.2, { run12: 8, c: 0 }), read: (c) => ({ v: [c.v, 3.82], L: [c.L, 6.14], t: [c.tA, 3.2] }) },
  ],
};

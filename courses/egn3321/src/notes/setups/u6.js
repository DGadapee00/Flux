/** Unit 6 worked examples the labs can show. See ../setups.js. Each opens at the instant the example asks about. */
import { axisTo } from '../../scene/axis.js';

const G = 9.81;
/** A body with the axis x to the right of its middle. */
const axis = (x, values) => (s) => { Object.assign(s, values); axisTo(s, x); };
/** A crate, at the push that starts it. The push grows by a quarter of the weight each second. */
const crate = (values) => (s) => { Object.assign(s, values); const high = s.truck ? s.h / 2 : s.hp; s.t = Math.min(s.mu, s.b / (2 * high)) / 0.25; };
const slide = (values) => (s) => { Object.assign(s, { mass: 2, radius: 0.25, theta: 30, P: 0, e: 0, v0: 0, t: 0.8, ...values }); };
const bar = (values) => (s) => { Object.assign(s, { mass: 4, length: 2, theta: 90, omega: 0, t: 0, ...values }); };

export default {
  s1: [
    { tag: 'a rod about its end', lab: 'inertia', scenario: 'rod', setup: axis(1, { mass: 6, length: 2 }), read: (c) => ({ center: [c.center, 2], end: [c.I, 8], k: [c.k, Math.sqrt(8 / 6)] }) },
    { tag: 'the same mass and radius', lab: 'inertia', scenario: 'hoop', setup: axis(0, { mass: 2, radius: 0.5 }), read: (c) => ({ hoop: [c.hoop, 0.5], disk: [c.disk, 0.25], sphere: [c.sphere, 0.2] }) },
  ],
  s2: [
    { tag: 'a plate and a disk', lab: 'inertia', scenario: 'plate', setup: axis(0, { plateM: 5, plateW: 0.6, plateH: 0.4, diskM: 2, diskR: 0.1, diskX: 0.2 }), read: (c) => ({ I: [c.I, 5 * (0.36 + 0.16) / 12 + 0.01 + 0.08], disk: [c.part, 0.09] }) },
    { tag: 'a disk with a hole', lab: 'inertia', scenario: 'hole', setup: axis(0, { mass: 12, radius: 0.3, holeR: 0.1, holeX: 0.12 }), read: (c) => ({ I: [c.I, 0.514], removed: [c.removed, 1.333], share: [-c.part, 0.0259] }) },
  ],
  s3: [
    { tag: 'a crate that slides', lab: 'tip-slide', scenario: 'low', setup: crate({ m: 40, b: 0.5, h: 0.5, hp: 0.5, mu: 0.25 }), read: (c) => ({ slide: [c.slide, 98.1], tip: [c.tip, 196.2] }) },
    { tag: 'a crate that tips', lab: 'tip-slide', scenario: 'high', setup: crate({ m: 20, b: 0.4, h: 0.8, hp: 0.8, mu: 0.5 }), read: (c) => ({ slide: [c.slide, 98.1], tip: [c.tip, 49.05], corner: [c.xN, 0.2] }) },
    { tag: 'pushing lower', lab: 'tip-slide', scenario: 'both', setup: crate({ m: 20, b: 0.4, h: 0.8, hp: 0.4, mu: 0.5 }), read: (c) => ({ slide: [c.slide, 98.1], tip: [c.tip, 98.1], tie: [c.tie, 0.4] }) },
    { tag: 'a crate on a braking truck', lab: 'tip-slide', scenario: 'truck', setup: crate({ m: 20, b: 0.5, h: 1.2, mu: 0.5 }), read: (c) => ({ slide: [c.aSlide, 4.905], tip: [c.aTip, 4.0875] }) },
  ],
  s4: [
    { tag: 'a horizontal bar', lab: 'pendulum', scenario: 'bar', setup: bar(), read: (c) => ({ pin: [c.pin, G], alpha: [c.alpha, (3 * G) / 4], ratio: [c.ratio, 0.25] }) },
    { tag: 'a hanging bar', lab: 'pendulum', scenario: 'hanging', setup: bar({ theta: 0 }), read: (c) => ({ pin: [c.pin, 4 * G], alpha: [c.alpha, 0] }) },
    { tag: 'swinging through the bottom', lab: 'pendulum', scenario: 'hanging', setup: bar({ theta: 0, omega: Math.sqrt((3 * G) / 2) }), read: (c) => ({ pin: [c.pin, 98.1], alpha: [c.alpha, 0] }) },
    { tag: 'a square plate', lab: 'pendulum', scenario: 'plate', setup(s) { Object.assign(s, { mass: 2, side: 0.4, theta: 135, omega: 0, t: 0 }); }, read: (c) => ({ Ox: [c.Ox, (2 * G * 3) / 8], Oy: [c.Oy, (2 * G * 5) / 8], alpha: [c.alpha, (3 * G * 0.4) / (2 * 0.32)] }) },
    { tag: 'a falling stick beats a falling coin', lab: 'pendulum', scenario: 'bar', setup: bar({ mass: 0.2, length: 1 }), read: (c) => ({ alpha: [c.alpha, 14.7], end: [c.alpha * 1, 14.7] }) },
  ],
  s5: [
    { tag: 'a disk that rolls', lab: 'roll-slip', scenario: 'disk', setup: slide({ shape: 'disk', mu: 0.3 }), read: (c) => ({ a: [c.a, G / 3], f: [c.f, G / 3] }) },
    { tag: 'a hoop that slips', lab: 'roll-slip', scenario: 'hoop', setup: slide({ shape: 'hoop', mu: 0.15 }), read: (c) => ({ a: [c.a, G * (0.5 - 0.15 * Math.cos(Math.PI / 6))], f: [c.f, 0.15 * 2 * G * Math.cos(Math.PI / 6)], mu: [c.muMin, 0.289] }) },
    { tag: 'a sphere that rolls', lab: 'roll-slip', scenario: 'sphere', setup: slide({ shape: 'sphere', mu: 0.3 }), read: (c) => ({ a: [c.a, (5 / 7) * G * 0.5], f: [c.f, (G * 2) / 7] }) },
    { tag: 'a disk pulled at its centre', lab: 'roll-slip', scenario: 'pull', setup: slide({ theta: 0, mu: 0.4, P: 6, e: 0 }), read: (c) => ({ a: [c.a, 2], f: [c.fs, -2] }) },
    { tag: 'a ball that slides, then rolls', lab: 'roll-slip', scenario: 'thrown', setup(s) { Object.assign(s, { shape: 'sphere', mass: 6, radius: 0.11, mu: 0.2, v0: 3.5, t: 1 / (0.2 * G) }); }, read: (c) => ({ t: [c.tRoll, 0.51], v: [c.vRoll, 2.5], d: [c.xRoll, 1.53] }) },
  ],
};

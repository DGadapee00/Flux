/**
 * Work and energy (id u3, Unit 4) worked examples the labs can show. See ../setups.js.
 * Each opens at its answer: a collar where the example asks for its speed, a puck at the end of its route, a car at rest.
 */
import { slideRun } from '@flux/subjects/mechanics/energy-line.js';

/** Set the collar off and stop the clock where it first gets to `goal`, or at its nth turn, or at rest. */
const slide = (values, { goal = null, turn } = {}) => (s) => {
  Object.assign(s, { mass: 2, k: 80, theta: 30, mu: 0, x1: 0.5, v1: 0, ...values, goal });
  const q = slideRun(s);
  s.t = turn ? q.turns[turn - 1].t : goal === null ? q.T : q.timeAt(goal);
};
const board = (values) => (s) => { Object.assign(s, { mass: 1.2, k: 20, rest: 0.4, tilt: 30, t: 99, ...values }); };
const car = (values) => (s) => { Object.assign(s, { V: 60, react: 2.5, a: 11.2, grade: 0, sight: null, t: 99, ...values }); };

export default {
  s1: [
    { tag: 'released from a stretch', lab: 'collar', scenario: 'smooth', setup: slide({}, { goal: 0 }), read: (c) => ({ spring: [c.spring, 10], gravity: [c.gravity, -4.905], speed: [c.speed, 2.257] }) },
    { tag: 'halfway up', lab: 'collar', scenario: 'smooth', setup: slide({}, { goal: 0.25 }), read: (c) => ({ spring: [c.spring, 7.5], gravity: [c.gravity, -2.4525], speed: [c.speed, 2.247] }) },
  ],
  s2: [
    { tag: 'out and back', lab: 'collar', scenario: 'return', setup: slide({ k: 50, theta: 25, mu: 0.2, x1: 0.2, v1: 4 }, { goal: 0.2 }), read: (c) => ({ turn: [c.turn, 0.902], spring: [c.spring, 0], friction: [c.friction, -4.99], speed: [c.speed, 3.32] }) },
  ],
  s3: [
    { tag: 'a rough slide', lab: 'collar', scenario: 'rough', setup: slide({ mu: 0.2 }, { goal: 0 }), read: (c) => ({ spring: [c.spring, 10], friction: [c.friction, -1.699], speed: [c.speed, 1.843] }) },
    { tag: 'where it stops', lab: 'collar', scenario: 'level', setup: slide({ k: 40, theta: 0, mu: 0.1, x1: 0, v1: 3 }, { turn: 1 }), read: (c) => ({ turn: [c.turn, 0.624], friction: [c.friction, -1.22], held: [c.stored, 7.78] }) },
    { tag: 'the rebound', lab: 'collar', scenario: 'level', setup: slide({ k: 40, theta: 0, mu: 0.1, x1: 0, v1: 3 }, { goal: 0 }), read: (c) => ({ kinetic: [c.kinetic, 6.55], speed: [c.speed, 2.56] }) },
    { tag: 'where it comes to rest', lab: 'collar', scenario: 'rough', setup: slide({ mu: 0.2 }), read: (c) => ({ rests: [c.rests, 0.16], run: [c.travelled, 1.66], pull: [c.pull, 3.4] }) },
  ],
  s5: [
    { tag: 'three routes', lab: 'paths', scenario: 'smooth', setup: board({}), read: (c) => ({ VA: [c.VA, 5.78], VB: [c.VB, 0.299], work: [c.work, 5.48] }) },
    { tag: 'friction on the detour', lab: 'paths', scenario: 'rough', setup: board({ mu: 0.25 }), read: (c) => ({ drag: [c.drag, 2.549], length: [c.length, 2.5], friction: [c.friction, -6.38], straight: [c.frictionStraight, -4.69] }) },
    { tag: 'where a collar turns', lab: 'collar', scenario: 'smooth', setup: slide({}, { turn: 1 }), read: (c) => ({ E: [c.E, 5.1], balance: [c.balance, 0.1226], turn: [c.turn, -0.255], fastest: [c.fastest, 2.39] }) },
  ],
  s6: [
    { tag: '60 mph on the level', lab: 'collar', scenario: 'design60', setup: car({ sight: 570 }), read: (c) => ({ reaction: [c.reaction, 220], braking: [c.braking, 346], total: [c.total, 566], head: [c.head0, 120.2] }) },
    { tag: '30 mph in town', lab: 'collar', scenario: 'design60', setup: car({ V: 30, sight: 200, room: 300 }), read: (c) => ({ reaction: [c.reaction, 110], braking: [c.braking, 86.4], total: [c.total, 196], head: [c.head0, 30.1] }) },
    { tag: 'the same sight line on a 6% downgrade', lab: 'collar', scenario: 'down6', setup: car({ grade: -0.06, sight: 570 }), read: (c) => ({ decel: [c.decel, 9.25], braking: [c.braking, 419], total: [c.total, 639], left: [c.left, 24.3] }) },
    { tag: 'the speed a sight line allows', lab: 'collar', scenario: 'down6', setup: car({ V: 56, grade: -0.06, sight: 570 }), read: (c) => ({ vMax: [c.vMax, 56] }) },
  ],
};

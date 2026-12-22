const DEG = 180 / Math.PI;
const at = (tag, lab, scenario, values, read) => ({ tag, lab, scenario, setup: (s) => Object.assign(s, values), read });
export default {
  s1: [
    at('Two tanks in one vector', 'phase-portrait', 'tanks', { t: 13.86294361 }, (c) => ({ a: [c.x, 10], b: [c.y, 5] })),
    at('One equation, two coordinates', 'phase-portrait', 'sink', { A: [0, 1, -2, -2], x0: 1, y0: 0, t: 1 }, (c) => ({ x: [c.x, 0.508326], v: [c.y, -0.61912] })),
  ],
  s2: [
    at('What the two tanks have in common at the end', 'phase-portrait', 'tanks', { t: 30 }, (c) => ({ a: [c.x, 4.4626], b: [c.y, 3.46686] })),
    at('Match the direction to the rate', 'phase-portrait', 'saddle', { A: [2, -4, 1, -3], x0: 4, y0: 1, t: 1 }, (c) => ({ x: [c.x, 10.8731], y: [c.y, 2.71828] })),
  ],
  s3: [
    at('The roof is pulled and let go', 'normal-modes', 'roof', { t: 0.1 }, (c) => ({ x1: [c.x1, 0.00956449], x2: [c.x2, 0.00664458], E: [c.energy, 900], w1: [c.w1, 10], w2: [c.w2, 20] })),
    at('A soft ground floor', 'normal-modes', 'soft', {}, (c) => ({ w1: [c.w1, 5.60231], shape: [c.r1, 1.18614] })),
    at('Unequal masses need unequal mode vectors', 'normal-modes', 'unequal', {}, (c) => ({ x1: [c.x1, 0.357498], x2: [c.x2, 4.69133] })),
  ],
  s4: [
    at('A balancing robot, falling and held up', 'phase-portrait', 'held', { t: 0.5 }, (c) => ({ lean: [c.x, 0.00296569] })),
    at('Same roots, different geometry', 'phase-portrait', 'defective', { t: 1 }, (c) => ({ x: [c.x, 0.367879], y: [c.y, 0.367879] })),
  ],
  s5: [
    at('A shove at the robot', 'phase-portrait', 'held', { x0: 0, y0: 0.4, t: 0.2 }, (c) => ({ lean: [c.x, 0.0393693], rate: [c.y, 0.0348363] })),
    at('Growth and rotation together', 'phase-portrait', 'spiral', { A: [1, 1, -4, 1], x0: 1, y0: 2, t: 1, long: 1.2 }, (c) => ({ x: [c.x, 1.34052], y: [c.y, -7.20586] })),
  ],
  s6: [at('Predators and prey near balance', 'linearize', 'prey', { t: 3 }, (c) => ({ x: [c.x, 2.22892], y: [c.y, 2.18864], linearX: [c.linearX, 2.1441], linearY: [c.linearY, 2.29858], turn: [c.turn, 0.866025] }))],
  s7: [at('A pendulum let go from 60°', 'linearize', 'pendulum', { t: 5 }, (c) => ({ true: [c.x * DEG, -26.8], linear: [c.linearX * DEG, -59.9] }))],
  s8: [
    at('Air drag that the Jacobian cannot see', 'linearize', 'drag', { t: 1.0682568 }, (c) => ({ reach: [c.x, -0.762785] })),
    at('The same centre can conceal repulsion', 'linearize', 'source', {}, (c) => ({ r: [c.radius, 0.351123], x: [c.x, -0.34761], y: [c.y, 0.0495505] })),
  ],
  s9: [
    at('The push that sets the swing', 'clock-pendulum', 'wide', { t: 40 }, (c) => ({ settles: [c.settles * DEG, 3.98] })),
    at('Different starts approach one orbit', 'clock-pendulum', 'inside', { t: 5 }, (c) => ({ r: [c.r, 0.999771] })),
  ],
  s10: [at('Two shaken pendulums, half a degree apart', 'clock-pendulum', 'chaos', { t: 45 }, (c) => ({ apart: [c.apart * DEG, 158] }))],
  s11: [
    at('What a wider swing costs a clock', 'clock-pendulum', 'small', { x0: 4 / DEG, t: 1 }, (c) => ({ T: [c.period, 4.00122] })),
    at('Large amplitude delays the teaching pendulum', 'clock-pendulum', 'large', { t: 1 }, (c) => ({ T: [c.period, 4.39284], theta: [c.theta, 0.173523], omega: [c.v, -1.75286] })),
    at('The weight has run down', 'clock-pendulum', 'nopush', { t: 4.00814 }, (c) => ({ E0: [c.initial, 0.0135291], E: [c.energy, 0.00606911] })),
  ],
};

/** Each example opens in the lab that shows it and runs up to the time in the question.
 * Method examples are bare equations for exam practice. */
const at = (tag, lab, scenario, values, read) => ({ tag, lab, scenario, setup: (s) => Object.assign(s, structuredClone(values)), read });
export default {
  s1: [at('An integral is an exact solution', 'slope-field', 'gaussian', { y0: 1, t: 1 }, (c) => ({ y: [c.y, 1.746824] }))],
  s2: [
    at('A negative branch', 'slope-field', 'separate', { a: 1, y0: -2, t: 1 }, (c) => ({ y: [c.y, -3.29744] })),
    at('The interval is part of the answer', 'slope-field', 'blowup', { y0: 2, t: 0.25 }, (c) => ({ y: [c.y, 4], pole: [c.pole, 0.5] })),
    at('How long a tank takes to drain', 'slope-field', 'drain', { y0: 1, d: 0.04, D: 1, t: 200 }, (c) => ({ h: [c.y, 0.2909], empty: [c.empty, 434.2] })),
  ],
  s3: [at('An empty tank does not say when it emptied', 'slope-field', 'drain', { y0: 0, t0: 400, d: 0.04, D: 1, t: 500 }, (c) => ({ now: [c.y, 0], most: [c.most, 0.8489] }))],
  s4: [at('Resolving decay', 'slope-field', 'decay', { a: -1, y0: 1, t: 2, h: 0.1 }, (c) => ({ euler: [c.euler, 0.121577], exact: [c.y, 0.135335], error: [c.error, 0.013758], half: [c.fineError, 0.006823] }))],
  s5: [
    at('A thermometer in warming water', 'slope-field', 'lag', { a: 0.5, b: 1, y0: 0, t: 6 }, (c) => ({ y: [c.y, 8.199], water: [c.target, 12], late: [c.late, 2] })),
    at('A variable coefficient', 'slope-field', 'variable', { y0: -1, t: 1 }, (c) => ({ y: [c.y, 0.264241] })),
    at('Dosing a tank while it fills', 'slope-field', 'mixing', { y0: 15, t: 10, mix: { V0: 60, qin: 4, qout: 2, ci: 0.2 } }, (c) => ({ mass: [c.y, 18.25], strength: [c.strength, 0.228125] })),
  ],
  s6: [at('A reciprocal phasor', 'first-order-response', 'slow', { a: 1, A: 1, w: 1, y0: 0, t: 8 }, (c) => ({ gain: [c.gain, 0.707107], lag: [c.phase, 0.785398] }))],
  s7: [at('Gain and transient are different', 'first-order-response', 'slow', { a: 1, A: 2, w: 1, y0: 0, t: 2 }, (c) => ({ amplitude: [c.amp, 1.41421], total: [c.y, 0.357815] }))],
  s8: [at('How much can a fishery take?', 'phase-line', 'harvest', { r: 1, K: 10, H: 1, y0: 8, t: 3 }, (c) => ({ lower: [c.lower, 1.12702], upper: [c.upper, 8.87298], y: [c.y, 8.77784], limit: [c.critical, 2.5] }))],
  s9: [
    at('When is the part cool enough to handle?', 'first-order-response', 'cool', { y0: 90, Ta: 20, Ta2: 20, a: 0.001, target: 45, t: 600 }, (c) => ({ T: [c.T, 58.4168], half: [c.half, 693.1], when: [c.when, 1029.6] })),
    at('Carry it outside to cool', 'first-order-response', 'switch', { y0: 90, Ta: 20, Ta2: 5, a: 0.001, move: 300, target: 45, t: 813.7 }, (c) => ({ T: [c.T, 45], when: [c.when, 813.7] })),
  ],
  s10: [at('Doubling initial data need not double the trajectory', 'slope-field', 'blowup', { y0: 2, t: 0.25 }, (c) => ({ y: [c.y, 4] }))],
  s12: [
    at('Following one temperature across a plate', 'exact-substitution', 'plate', { x0: 0, y0: 1, t0: 0, t: 2 }, (c) => ({ y: [c.y, -0.1231], T: [c.C, 75] })),
    at('A factor of x', 'exact-substitution', 'factor', { x0: 1, y0: 1, t0: 1, t: 2 }, (c) => ({ y: [c.y, 0.179449], level: [c.C, 1.5] })),
  ],
  s13: [
    at('The ratio y/x', 'slope-field', 'ratio', { t0: 1, y0: 1, t: 2 }, (c) => ({ y: [c.y, 3.08953] })),
    at('A Bernoulli pole', 'slope-field', 'bernoulli', { t0: 1, y0: 1, t: 1.5 }, (c) => ({ y: [c.y, 4 / 3], pole: [c.pole, 2] })),
  ],
  s14: [
    at('Two rinse tanks', 'first-order-models', 'tanks', { q: 5, V1: 100, V2: 50, a0: 20, b0: 0, t: 12 }, (c) => ({ tank2: [c.y, 4.95235], peak: [c.peak, 13.8629], most: [c.top, 5] })),
    at('A building lags the weather', 'first-order-response', 'heated', { a: 0.2, M0: 10, B: 8, H: 2, y0: 15, t: 30 }, (c) => ({ T: [c.y, 16.136], swing: [c.swing, 4.857], lag: [c.lag, 3.508], mean: [c.mean, 20] })),
    at('Linear drag from rest', 'skydiver', 'linear', { m: 2, b: 0.5, v0: 0, t: 4 }, (c) => ({ v: [c.v, 24.80], x: [c.x, 57.74], vt: [c.vt, 39.24] })),
    at('A skydiver near terminal speed', 'skydiver', 'free', { m: 80, c: 0.25, v0: 0, t: 6 }, (c) => ({ v: [c.v, 43.81], vt: [c.vt, 56.03], x: [c.x, 151.3] })),
    at('Opening the parachute', 'skydiver', 'sudden', { open: 12, over: 0, canopy: 23, t: 13 }, (c) => ({ start: [c.vOpen, 54.377], vt: [c.vCanopy, 5.8414], v: [c.v, 6.178], pull: [c.jolt, 86.7] })),
  ],
};

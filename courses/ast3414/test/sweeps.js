/** Every slider at values from its lowest to its highest. */
export const SWEEPS = {
  galaxies: { H: [50, 100], a: [0.6, 1.5] },
  night: { R: [2, 200], w: [0.1, 1.5], n: [0.5, 8] },
  stretch: { logS: [0.02, 1.2], u: [0.05, 1] },
  triangle: { K: [-1, 1], s: [0.2, 1.6] },
  throw: { H: [30, 130], n: [0.2, 16], t: [-8, 60] },
  mix: { logA: [-5, 0.7] },
  fate: { m: [0.05, 2.5], L: [-1, 2] },
  candle: { z: [0.05, 1.8], m: [0.1, 1.2], L: [-0.5, 1] },
  ruler: { logZ: [-1.3, 1.08], size: [10, 500000] },
  glow: { logA: [-3.5, 0.3] },
  fog: { T: [2600, 4600], logEta: [-10, -8] },
  patches: { k: [-0.1, 0.1] },
  neutrons: { logt: [-2, 3], tau: [200, 1500], kinds: [2, 5] },
  helium: { logEta: [-10.3, -8], kinds: [2, 5], tau: [200, 1500] },
  lens: { logM: [11, 15.3], b: [0, 60] },
  growth: { logD: [-5, -1.5], logA: [-3.03, 0] },
  horizon: { angle: [0.5, 180], N: [0, 70] },
  flat: { start: [0.1, 3], N: [50, 70] },
};
/** Parts of problems that a slider of the lab would give away. */
export const GIVEN = { galaxies: ['H'], night: ['R', 'w', 'n'], triangle: ['K', 's'], throw: ['H', 'n'], fate: ['m', 'L'], candle: ['z', 'm', 'L'], ruler: ['size'], fog: ['T'], patches: ['k'], neutrons: ['tau', 'kinds'], helium: ['tau', 'kinds'], lens: ['b'], growth: ['logD'], horizon: ['angle'], flat: ['start'] };

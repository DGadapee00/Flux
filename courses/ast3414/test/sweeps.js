/** Every slider at values from its lowest to its highest. */
export const SWEEPS = {
  galaxies: { H: [50, 100], a: [0.6, 1.5] },
  night: { R: [2, 200], w: [0.1, 1.5], n: [0.5, 8] },
  stretch: { logS: [0.02, 1.2], u: [0.05, 1] },
  triangle: { K: [-1, 1], s: [0.2, 1.6] },
  throw: { H: [30, 130], n: [0.2, 16], t: [-8, 60] },
  mix: { logA: [-5, 0.7] },
  fate: { m: [0.05, 2.5], L: [-1, 2] },
};
/** Parts of problems that a slider of the lab would give away. */
export const GIVEN = { galaxies: ['H'], night: ['R', 'w', 'n'], triangle: ['K', 's'], throw: ['H', 'n'], fate: ['m', 'L'] };

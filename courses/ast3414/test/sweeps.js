/** Every slider at values from its lowest to its highest. */
export const SWEEPS = {
  galaxies: { H: [50, 100], a: [0.6, 1.5] },
  night: { R: [2, 200], w: [0.1, 1.5], n: [0.5, 8] },
  stretch: { logS: [0.02, 1.2], u: [0.05, 1] },
  triangle: { K: [-1, 1], s: [0.2, 1.6] },
};
/** Parts of problems that a slider of the lab would give away. */
export const GIVEN = { galaxies: ['H'], night: ['R', 'w', 'n'], triangle: ['K', 's'] };

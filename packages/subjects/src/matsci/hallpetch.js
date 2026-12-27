/**
 * Grain size and yield strength: the Hall–Petch relation (EMA 3010, strengthening).
 *
 * Grain boundaries stop dislocations: slip in one grain must pile up against the boundary before it
 * can set off slip in the next. Smaller grains hold shorter pile-ups, which need more stress, so
 *   σ_y = σ₀ + k_y d^{−1/2}.
 * A real metal has a spread of grain sizes, often close to log-normal with median d₅₀ and spread s in
 * ln d. Averaging d^{−1/2} over it gives E[d^{−1/2}] = d₅₀^{−1/2} e^{s²/8}, so the yield strength is
 * σ₀ + k_y d₅₀^{−1/2} e^{s²/8}.
 *
 * The second method integrates d^{−1/2} over the log-normal distribution by Simpson's rule.
 */

/** Friction stress σ₀ (MPa) and k_y (MPa·m^½). Steel and titanium are from Wikipedia's Grain boundary strengthening. Copper's are typical round values. */
export const METALS = {
  steel: { name: 'Mild steel', s0: 70, ky: 0.74 },
  titanium: { name: 'Titanium', s0: 80, ky: 0.4 },
  copper: { name: 'Copper', s0: 25, ky: 0.11 },
};

export function hpClosed({ metal, ld, s }) {
  const m = METALS[metal];
  const d = 10 ** ld * 1e-6;
  const mean = d ** -0.5 * Math.exp((s * s) / 8);
  return { d, dum: d * 1e6, invRoot: mean, sy: m.s0 + m.ky * mean, single: m.s0 + m.ky * d ** -0.5, s0: m.s0, ky: m.ky };
}

export function hpNumeric({ ld, s }, n = 2000) {
  const d50 = 10 ** ld * 1e-6;
  if (s < 1e-9) return d50 ** -0.5;
  const mu = Math.log(d50);
  const lo = mu - 8 * s;
  const h = (16 * s) / n;
  const f = (y) => (Math.exp(-((y - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-y / 2);
  let sum = f(lo) + f(lo + n * h);
  for (let i = 1; i < n; i++) sum += f(lo + i * h) * (i % 2 ? 4 : 2);
  return (sum * h) / 3;
}

/** The log-normal density in d (µm) for drawing. */
export function sizeDensity({ ld, s }, dum) {
  const mu = Math.log(10 ** ld);
  return Math.exp(-((Math.log(dum) - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
}

export function hpChecked(state) {
  const cf = hpClosed(state);
  const num = hpNumeric(state);
  const syNum = METALS[state.metal].s0 + METALS[state.metal].ky * num;
  return { ...cf, syNum, gap: Math.abs(syNum - cf.sy) / cf.sy };
}

/** Yield strength (MPa) for grains `dum` micrometres across, and the grain size for a wanted yield. */
export const yieldAt = ({ metal, dum }) => METALS[metal].s0 + METALS[metal].ky / Math.sqrt(dum * 1e-6);
export const grainFor = ({ metal, sy }) => (METALS[metal].ky / (sy - METALS[metal].s0)) ** 2 * 1e6;

/**
 * The pile-up itself: n dislocations pushed by a shear stress against one that cannot move. Distances are in units of
 * A/τ, A = Gb/2π(1 − ν). Newton's method finds where each one rests. Returns the places and the push on the locked
 * one, in units of τ.
 */
export function pileup(n) {
  let x = Array.from({ length: n }, (_, i) => (2 * n * (i + 1) ** 2) / (n + 1) ** 2 + 0.1);
  for (let it = 0; it < 400; it++) {
    const f = x.map((xi, i) => 1 / xi + x.reduce((s, xj, j) => (j === i ? s : s + 1 / (xi - xj)), 0) - 1);
    const J = x.map((xi, i) => x.map((xj, j) => (i === j ? -1 / xi ** 2 - x.reduce((s, xk, k) => (k === i ? s : s + 1 / (xi - xk) ** 2), 0) : 1 / (xi - xj) ** 2)));
    // Gaussian elimination.
    const M = J.map((r, i) => [...r, -f[i]]);
    for (let c = 0; c < n; c++) for (let r = c + 1; r < n; r++) { const q = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= q * M[c][k]; }
    const dx = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) dx[r] = (M[r][n] - dx.reduce((s, v, k) => (k > r ? s + M[r][k] * v : s), 0)) / M[r][r];
    // Never let two pass each other.
    let step = 1;
    const ok = (g) => x.every((v, i) => v + g * dx[i] > (i ? x[i - 1] + g * dx[i - 1] : 0));
    while (!ok(step)) step /= 2;
    x = x.map((v, i) => v + step * dx[i]);
    if (Math.max(...dx.map(Math.abs)) < 1e-12) break;
  }
  return { x, length: x[n - 1], push: 1 + x.reduce((s, v) => s + 1 / v, 0) };
}

/** Second method for the lab: raise the stress until (σ − σ₀)²d reaches the value k_y² at which slip passes on. */
export function yieldBySearch({ metal, dum }) {
  const { s0, ky } = METALS[metal];
  let [lo, hi] = [s0, s0 + 5000];
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if ((m - s0) ** 2 * dum * 1e-6 < ky * ky) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

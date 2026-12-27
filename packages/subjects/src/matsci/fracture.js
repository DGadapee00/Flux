/**
 * A cracked plate under tension: fracture toughness (EMA 3010).
 *
 * A through crack of length 2a in a wide plate under remote stress σ concentrates stress at its tips.
 * Close to a tip the opening stress goes as K/√(2πr), with the stress intensity K = σ√(πa). The
 * plate breaks when K reaches the material's toughness K_Ic, at
 *   σ_c = K_Ic/√(πa),   or for a given stress, a_c = (1/π)(K_Ic/σ)².
 * A crack can break a part at a stress well below yield: a safety factor on strength alone does not
 * protect it. Irwin's estimate of the plastic zone at the tip is r_p = (1/2π)(K/σ_y)².
 *
 * The second method takes the exact elastic stress on the crack line (Westergaard),
 * σ_yy = σx/√(x² − a²), and extrapolates √(2πr) σ_yy to the tip, r → 0, by Richardson's method.
 */

/** Typical room-temperature values: K_Ic (MPa·m^½), σ_y (MPa) and Young's modulus E (GPa). Glass breaks before it yields, so it has no σ_y. */
export const ALLOYS = {
  steel: { name: '4340 steel, high strength', KIc: 50, sy: 1470, E: 205 },
  aluminium: { name: '7075-T651 aluminium', KIc: 24, sy: 495, E: 72 },
  titanium: { name: 'Ti-6Al-4V titanium', KIc: 55, sy: 910, E: 114 },
  glass: { name: 'Window glass', KIc: 0.75, sy: null, E: 70 },
};

export const westergaard = (sigma, a, r) => (sigma * (a + r)) / Math.sqrt((a + r) ** 2 - a * a);

export function crackClosed({ alloy, amm, sigma }) {
  const m = ALLOYS[alloy];
  const a = amm / 1000;
  const K = sigma * Math.sqrt(Math.PI * a);
  const ac = (m.KIc / sigma) ** 2 / Math.PI;
  const sc = m.KIc / Math.sqrt(Math.PI * a);
  return { a, K, ac, sc, rp: m.sy ? (K / m.sy) ** 2 / (2 * Math.PI) : null, breaks: K >= m.KIc, yields: !!m.sy && sigma >= m.sy, KIc: m.KIc, sy: m.sy, safety: m.sy ? m.sy / sigma : null };
}

export function kNumeric({ amm, sigma }) {
  const a = amm / 1000;
  const f = (r) => Math.sqrt(2 * Math.PI * r) * westergaard(sigma, a, r);
  // Richardson table in r = r₀/2^k: the error is a series in r.
  const r0 = a * 1e-2;
  const R = [];
  for (let k = 0; k < 7; k++) {
    R.push([f(r0 / 2 ** k)]);
    for (let j = 1; j <= k; j++) R[k].push((2 ** j * R[k][j - 1] - R[k - 1][j - 1]) / (2 ** j - 1));
  }
  return R[6][6];
}

export function crackChecked(state) {
  const cf = crackClosed(state);
  const Kn = kNumeric(state);
  return { ...cf, Knum: Kn, gap: Math.abs(Kn - cf.K) / cf.K };
}

/**
 * The opening stress at (x, y) in a wide plate pulled by `sigma` along y, with a crack from −a to a along x.
 * Westergaard's exact solution: σ_yy = Re Z + y Im Z′, with Z = σz/√(z² − a²) and Z′ = −σa²/(z² − a²)^{3/2}.
 */
export function openingStress(x, y, a, sigma) {
  const [X, Y] = [Math.abs(x), Math.abs(y)];
  // √(z − a)·√(z + a), each on its own principal branch, is the branch that goes to z far away.
  const [r1, t1, r2, t2] = [Math.hypot(X - a, Y), Math.atan2(Y, X - a), Math.hypot(X + a, Y), Math.atan2(Y, X + a)];
  const [r, t] = [Math.sqrt(r1 * r2), (t1 + t2) / 2];
  if (r < 1e-12) return Infinity;
  const Z = (sigma * (X * Math.cos(t) + Y * Math.sin(t))) / r;
  const slope = (sigma * a * a * Math.sin(3 * t)) / r ** 3;
  return Z + Y * slope;
}

/** Griffith's balance for each metre of thickness: energy let go, energy of the two new faces, and the length where their difference peaks. */
export function crackEnergy({ sigma, a, E, gamma }) {
  const freed = (Math.PI * sigma ** 2 * a ** 2) / E;
  const spent = 4 * a * gamma;
  return { freed, spent, net: spent - freed, ac: (2 * E * gamma) / (Math.PI * sigma ** 2) };
}

/** The energy let go again, as the work to press the open crack shut: half the pull times the opening, summed along it. */
export function freedByClosing({ sigma, a, E }, n = 2000) {
  let sum = 0;
  // x = a sin u, so the ends are smooth.
  for (let i = 0; i < n; i++) {
    const u = -Math.PI / 2 + ((i + 0.5) * Math.PI) / n;
    sum += 0.5 * sigma * ((4 * sigma * a * Math.cos(u)) / E) * a * Math.cos(u) * (Math.PI / n);
  }
  return sum;
}

/** The peak stress at the end of an elliptical hole of half-length a and tip radius ρ, over the pull far away. */
export const pileUp = (a, rho) => 1 + 2 * Math.sqrt(a / rho);

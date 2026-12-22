/**
 * Real fluids from a published Helmholtz-energy equation of state. One function of temperature and
 * density gives every property. SI base units: K, Pa, m³/kg, J/kg, J/(kg·K).
 *
 *   R-134a  Tillner-Roth and Baehr, J. Phys. Chem. Ref. Data 23, 657 (1994). The refrigerant tables in
 *           textbooks come from this equation. h and s are zero for saturated liquid at −40 °C, as there.
 *   air     Lemmon, Jacobsen, Penoncello and Friend, J. Phys. Chem. Ref. Data 29, 331 (2000), as a pure
 *           substance, above 140 K only, where air is one phase at every pressure. Pressure and volume
 *           only: use idealgas.js for its energies.
 *
 * PROVENANCE.md says where the coefficients were read and how they are checked.
 */

/** [n, d, t, l]: n δ^d τ^t exp(−δ^l), with no exponential when l is 0. */
const R134A_TERMS = [
  [0.05586817, 2, -0.5, 0], [0.498223, 1, 0, 0], [0.02458698, 3, 0, 0], [0.0008570145, 6, 0, 0],
  [0.0004788584, 6, 1.5, 0], [-1.800808, 1, 1.5, 0], [0.2671641, 1, 2, 0], [-0.04781652, 2, 2, 0],
  [0.01423987, 5, 1, 1], [0.3324062, 2, 3, 1], [-0.007485907, 2, 5, 1], [0.0001017263, 4, 1, 2],
  [-0.5184567, 1, 5, 2], [-0.08692288, 4, 5, 2], [0.2057144, 1, 6, 2], [-0.005000457, 2, 10, 2],
  [0.0004603262, 4, 10, 2], [-0.003497836, 1, 10, 3], [0.006995038, 5, 18, 3], [-0.01452184, 3, 22, 3],
  [-0.0001285458, 10, 50, 4],
];
const AIR_TERMS = [
  [0.118160747229, 1, 0, 0], [0.713116392079, 1, 0.33, 0], [-1.61824192067, 1, 1.01, 0], [0.0714140178971, 2, 0, 0],
  [-0.0865421396646, 3, 0, 0], [0.134211176704, 3, 0.15, 0], [0.0112626704218, 4, 0, 0], [-0.0420533228842, 4, 0.2, 0],
  [0.0349008431982, 4, 0.35, 0], [0.000164957183186, 6, 1.35, 0], [-0.101365037912, 1, 1.6, 1], [-0.17381369097, 3, 0.8, 1],
  [-0.0472103183731, 5, 0.95, 1], [-0.0122523554253, 6, 1.25, 1], [-0.146629609713, 1, 3.6, 2], [-0.0316055879821, 3, 6, 2],
  [0.000233594806142, 11, 3.25, 2], [0.0148287891978, 1, 3.5, 3], [-0.00938782884667, 3, 15, 3],
];

/** Residual energy and its first derivatives in δ and τ, and the second in δ. */
function residual(terms, d, t) {
  let a = 0;
  let ad = 0;
  let at = 0;
  let add = 0;
  for (const [n, i, j, l] of terms) {
    const dl = l ? d ** l : 0;
    const f = n * d ** i * t ** j * (l ? Math.exp(-dl) : 1);
    const k = i - l * dl;
    a += f;
    ad += (f * k) / d;
    at += (f * j) / t;
    add += (f * (k * (k - 1) - l * l * dl)) / (d * d);
  }
  return { a, ad, at, add };
}

function pressureOf({ terms, R, Tr, rhor }) {
  return (T, rho) => {
    const d = rho / rhor;
    const r = residual(terms, d, Tr / T);
    return { p: rho * R * T * (1 + d * r.ad), slope: R * T * (1 + 2 * d * r.ad + d * d * r.add) };
  };
}
/** The density in [lo, hi] with pressure p, where pressure rises with density. */
function solveDensity(P, T, p, lo, hi) {
  let [a, b] = [lo, hi];
  let x = (a + b) / 2;
  for (let i = 0; i < 100; i++) {
    const { p: q, slope } = P(T, x);
    if (q < p) a = x;
    else b = x;
    const next = x - (q - p) / slope;
    const step = next > a && next < b ? next : (a + b) / 2;
    if (Math.abs(step - x) < 1e-13 * x) return step;
    x = step;
  }
  return x;
}

export const airReal = (() => {
  const c = { terms: AIR_TERMS, R: 8.31451 / 0.02896546, Tr: 132.6312, rhor: 10447.7 * 0.02896546 };
  const P = pressureOf(c);
  return { R: c.R, Tc: 132.5306, pc: 3.786e6, tp: (T, p) => ({ T, p, v: 1 / solveDensity(P, T, p, 1e-9, 1000) }), pOf: (T, v) => P(T, 1 / v).p };
})();

export const r134aRaw = (() => {
  const c = { terms: R134A_TERMS, R: 8.314471 / 0.102032, Tr: 374.18, rhor: 4978.830171 * 0.102032 };
  const [Tc, pc, rhoc] = [374.21, 4.05928e6, 5017.053 * 0.102032];
  const EDGE = Tc - 0.5;
  const P = pressureOf(c);
  const ideal = (d, t) => ({
    a: Math.log(d) - 1.019535 + 9.047135 * t - 1.629789 * Math.log(t) - 9.723916 * t ** -0.5 - 3.92717 * t ** -0.75,
    at: 9.047135 - 1.629789 / t + 4.861958 * t ** -1.5 + 2.9453775 * t ** -1.75,
  });
  function full(T, rho) {
    const d = rho / c.rhor;
    const t = c.Tr / T;
    const r = residual(c.terms, d, t);
    const o = ideal(d, t);
    const p = rho * c.R * T * (1 + d * r.ad);
    const u = c.R * T * t * (o.at + r.at);
    return { T, p, v: 1 / rho, u, h: u + p / rho, s: c.R * (t * (o.at + r.at) - o.a - r.a) };
  }
  /** Fitted densities on the boiling line, good enough to start Newton's method. */
  const guess = (T) => {
    const th = 1 - T / Tc;
    const sum = (n, e) => n.reduce((q, k, i) => q + k * th ** e[i], 0);
    return [
      rhoc * (1 + sum([18.772731940930015, -51.49939472178225, 40.793536440596085, -1481.6500471538966, 1600.534434298925, -67338.52423732559], [0.673, 0.994, 1.257, 5.783, 5.943, 19.94])),
      rhoc * Math.exp((Tc / T) * sum([-5.147386240766544, 5.34618043286371, -7.611015272838434, -28.85436432788653, -9.079306067130748, 64], [0.476, 0.966, 1.321, 8.491, 13.463, 13.463])),
    ];
  };
  /** Liquid and vapour densities with the same pressure and the same Gibbs energy (Newton on both). */
  function boil(T) {
    // In the last half kelvin the two densities run together and Newton's method fails. There they follow
    // the cube-root closing of the dome, from its last solved row to the critical density.
    if (T > EDGE) {
      const f = ((Tc - T) / (Tc - EDGE)) ** (1 / 3);
      return boil(EDGE).map((rho) => rhoc + f * (rho - rhoc));
    }
    let [a, b] = guess(T);
    for (let i = 0; i < 60; i++) {
      const [x, y] = [a, b].map((rho) => {
        const d = rho / c.rhor;
        const r = residual(c.terms, d, c.Tr / T);
        return { J: d * (1 + d * r.ad), K: d * r.ad + r.a + Math.log(d), Jd: 1 + 2 * d * r.ad + d * d * r.add, Kd: 2 * r.ad + d * r.add + 1 / d };
      });
      const det = y.Jd * x.Kd - x.Jd * y.Kd;
      const da = ((y.K - x.K) * y.Jd - (y.J - x.J) * y.Kd) / det;
      const db = ((y.K - x.K) * x.Jd - (y.J - x.J) * x.Kd) / det;
      a += da * c.rhor;
      b += db * c.rhor;
      if (Math.abs(da) + Math.abs(db) < 1e-14) break;
    }
    return [a, b];
  }
  return { R: c.R, Tc, pc, vc: 1 / rhoc, EDGE, full, boil, solve: (T, p, lo, hi) => solveDensity(P, T, p, lo, hi) };
})();

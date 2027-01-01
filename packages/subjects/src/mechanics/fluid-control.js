/**
 * Control volumes and scaling (EML 3015): a pipe bend, a pumped or falling supply, and the collapse of
 * drag measurements onto one curve. Our own derivations, SI units. Each has a second route and `gap`.
 */
import { bisect, simpson } from './fluid-rest.js';
import { cd } from './spheredrag.js';

const G = 9.81;
const RHO = 998;
const { PI, abs, cos, hypot, log, max, min, sin, sqrt } = Math;
const area = (D) => (PI * D * D) / 4;

/**
 * Water turns through θ in a level bend that narrows from D1 to D2. With no loss, Bernoulli gives p2.
 * The force on the bend is (p₁A₁ + ρQV₁) along the inlet less (p₂A₂ + ρQV₂) along the outlet.
 * The second route adds up the wall: a slice ds of a curved pipe feels (pA + ρQV)κ ds outward and p dA
 * along the pipe.
 */
export function elbow({ Q, D1, D2, theta, p1 }) {
  const th = (theta * PI) / 180;
  const [A1, A2] = [area(D1), area(D2)];
  const [V1, V2] = [Q / A1, Q / A2];
  const p2 = p1 + 0.5 * RHO * (V1 * V1 - V2 * V2);
  const [J1, J2] = [p1 * A1 + RHO * Q * V1, p2 * A2 + RHO * Q * V2];
  const Fx = J1 - J2 * cos(th);
  const Fy = -J2 * sin(th);
  const A = (s) => A1 + (A2 - A1) * s;
  const p = (s) => p1 + 0.5 * RHO * Q * Q * (1 / A1 ** 2 - 1 / A(s) ** 2);
  const J = (s) => p(s) * A(s) + (RHO * Q * Q) / A(s);
  const wx = simpson((s) => J(s) * th * sin(th * s) - p(s) * (A2 - A1) * cos(th * s), 0, 1);
  const wy = simpson((s) => -J(s) * th * cos(th * s) - p(s) * (A2 - A1) * sin(th * s), 0, 1);
  const F = hypot(Fx, Fy);
  return { V1, V2, p2, mdot: RHO * Q, Fx, Fy, F, angle: (Math.atan2(Fy, Fx) * 180) / PI, pressurePart: p1 * A1 - p2 * A2 * cos(th), fluxPart: RHO * Q * (V1 - V2 * cos(th)), gap: hypot(wx - Fx, wy - Fy) / max(F, J1, 1e-9) };
}

/**
 * Water moves between two open reservoirs a height z apart through a pipe (f = 0.02) with a machine in
 * it. Uphill the machine is a pump and gives h = z + h_L. Downhill it is a turbine and takes h = z − h_L.
 */
export const PLANT = { f: 0.02, L: 300, K: 3, eta: 0.8 };
export function plant({ mode, z, Q, D }) {
  const { f, L, K, eta } = PLANT;
  const V = Q / area(D);
  const hv = (V * V) / (2 * G);
  const hL = (f * (L / D) + K) * hv;
  const h = mode === 'pump' ? z + hL : z - hL;
  const shaft = mode === 'pump' ? (RHO * G * Q * h) / eta : RHO * G * Q * h * eta;
  // Energy each second: what the water has at one surface, less what friction takes metre by metre.
  const start = mode === 'pump' ? 0 : RHO * Q * G * z;
  let e = start;
  const n = 300;
  for (let i = 0; i < n; i++) e -= (RHO * Q * f * (L / n) * V * V) / (2 * D);
  e -= (RHO * Q * K * V * V) / 2;
  const end = mode === 'pump' ? RHO * Q * G * z : 0;
  const given = mode === 'pump' ? end - e : e - end;
  const slope = (hL / (Q * Q)) || 0;
  const best = sqrt(z / (3 * slope));
  return { V, hv, hL, h, friction: f * (L / D) * hv, minor: K * hv, water: RHO * G * Q * h, shaft, best, works: h > 0, gap: abs(given - RHO * G * Q * h) / max(RHO * G * Q * (z + hL), 1e-9) };
}

/** Three spheres towed through two liquids. Each row is a set of drag readings over a range of speed. */
export const TOWED = [
  { name: '2 cm in water', D: 0.02, rho: 998, mu: 1e-3, V: [0.05, 2] },
  { name: '10 cm in water', D: 0.1, rho: 998, mu: 1e-3, V: [0.02, 1] },
  { name: '10 cm in syrup', D: 0.1, rho: 1260, mu: 0.2, V: [0.05, 5] },
];
const drag = ({ D, rho, mu }, V) => 0.5 * cd((rho * V * D) / mu) * rho * V * V * area(D);
/**
 * Plot F/(ρVᵃDᵇ) against Re. At a = b = 2 the three rows fall on one curve. Elsewhere, two rows with the
 * same Re differ by (V₁/V₂)^{2−a}(D₁/D₂)^{2−b}, which the second route reads straight off the exponents.
 */
export function collapse({ a, b }) {
  const rows = TOWED.map((row) => ({
    ...row,
    pts: Array.from({ length: 14 }, (_, i) => {
      const V = row.V[0] * (row.V[1] / row.V[0]) ** (i / 13);
      const F = drag(row, V);
      return { V, F, Re: (row.rho * V * row.D) / row.mu, y: F / (row.rho * V ** a * row.D ** b) };
    }),
  }));
  const pick = (row, Re) => {
    const V = bisect((v) => (row.rho * v * row.D) / row.mu - Re, 0, 100);
    return { V, y: drag(row, V) / (row.rho * V ** a * row.D ** b) };
  };
  let [spread, gap] = [0, 0];
  for (const [i, j, Re] of [[0, 1, 5000], [1, 2, 2500], [0, 2, 2000]]) {
    const [p, q] = [pick(TOWED[i], Re), pick(TOWED[j], Re)];
    const seen = log(p.y / q.y);
    const said = (2 - a) * log(p.V / q.V) + (2 - b) * log(TOWED[i].D / TOWED[j].D);
    spread = max(spread, abs(seen));
    gap = max(gap, abs(seen - said));
  }
  return { rows, spread: Math.exp(spread), units: [a - 2, b - 2], gap };
}
export const clampTo = (v, lo, hi) => min(hi, max(lo, v));

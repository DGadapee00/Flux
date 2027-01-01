/**
 * Duct flow with a moving wall, and a pump on a pipe (EML 3015). Our own derivations, SI units.
 */
import { bisect } from './fluid-rest.js';
import { churchill } from './pipenet.js';

const G = 9.81;
const RHO = 998;
const NU = 1e-6;
const { PI, abs, max, sqrt } = Math;
const area = (D) => (PI * D * D) / 4;

/**
 * A liquid between two flat walls h apart. A pressure gradient G = Δp/L pushes it, and the upper wall
 * slides at U: u = Uy/h + Gy(h − y)/(2μ). The second route solves μu″ = −G on a grid of points.
 */
export function slotFlow({ h, mu, grad, U }) {
  const u = (y) => (U * y) / h + (grad * y * (h - y)) / (2 * mu);
  const q = (U * h) / 2 + (grad * h ** 3) / (12 * mu);
  const n = 100;
  const dy = h / n;
  // Tridiagonal solve of u[i−1] − 2u[i] + u[i+1] = −G dy²/μ.
  const c = [];
  const d = [];
  const rhs = (-grad * dy * dy) / mu;
  for (let i = 1; i < n; i++) {
    const r = rhs - (i === n - 1 ? U : 0);
    const m = -2 - (c[i - 2] ?? 0);
    c.push(1 / m);
    d.push((r - (d[i - 2] ?? 0)) / m);
  }
  const v = [0];
  let next = U;
  for (let i = n - 1; i >= 1; i--) {
    next = d[i - 1] - (i === n - 1 ? 0 : c[i - 1] * next);
    v[i] = next;
  }
  v[n] = U;
  const big = max(abs(U), (abs(grad) * h * h) / (8 * mu), 1e-12);
  let gap = 0;
  for (let i = 0; i <= n; i++) gap = max(gap, abs(v[i] - u(i * dy)) / big);
  return { u, q, V: q / h, top: (mu * U) / h - (grad * h) / 2, bottom: (mu * U) / h + (grad * h) / 2, gap };
}

/**
 * A pump lifts water z from a sump to a tank through 40 m of 50 mm pipe and a valve. At its rated speed
 * the pump gives H = 40 − 2.4 × 10⁶ Q². At another speed the head goes as N² and the flow as N.
 * The chosen suction line is 6 m long. NPSH is the head at the pump's inlet above boiling.
 */
export const PUMP = { H0: 40, a: 2.4e6, best: 0.0025, eff: 0.72, D: 0.05, L: 40, Ls: 6, Ks: 2, eps: 4.5e-5, pAtm: 101325 };
/** Water's vapor pressure in Pa, t in °C, from Buck's formula. */
export const vapor = (t) => 611.21 * Math.exp((18.678 - t / 234.5) * (t / (257.14 + t)));
export function pumpSystem({ z, K, N, zs, T = 20 }) {
  const P = PUMP;
  const lossIn = (Q, L, k) => {
    if (Q <= 0) return 0;
    const V = Q / area(P.D);
    return ((churchill((V * P.D) / NU, P.eps / P.D) * (L / P.D) + k) * V * V) / (2 * G);
  };
  const system = (Q) => z + lossIn(Q, P.L, K + 3);
  const head = (Q) => P.H0 * N * N - P.a * Q * Q;
  const runs = P.H0 * N * N > z;
  const most = N * sqrt(P.H0 / P.a);
  const Q = runs ? bisect((q) => system(q) - head(q), 0, most) : 0;
  // Second route: hold f, solve for Q, find f again, and repeat.
  let g = runs ? 0.002 : 0;
  if (runs) {
    for (let i = 0; i < 60; i++) {
      const V = g / area(P.D);
      const f = churchill((V * P.D) / NU, P.eps / P.D);
      const k = (f * (P.L / P.D) + K + 3) / (2 * G * area(P.D) ** 2);
      g = sqrt((P.H0 * N * N - z) / (P.a + k));
    }
  }
  const H = runs ? head(Q) : P.H0 * N * N;
  const x = Q / (P.best * N);
  const eff = P.eff * max(0, 1 - (x - 1) ** 2);
  const pv = vapor(T);
  const have = (P.pAtm - pv) / (RHO * G) - zs - lossIn(Q, P.Ls, P.Ks);
  const need = 1.5 * N * N + 3.5e5 * Q * Q;
  return { Q, H, system, head, most, eff, water: RHO * G * Q * H, shaft: eff > 0 ? (RHO * G * Q * H) / eff : 0, have, need, npsh: (q) => (P.pAtm - pv) / (RHO * G) - zs - lossIn(q, P.Ls, P.Ks), needAt: (q) => 1.5 * N * N + 3.5e5 * q * q, boils: runs && have < need, runs, pv, gap: runs ? abs(g - Q) / Q : 0 };
}

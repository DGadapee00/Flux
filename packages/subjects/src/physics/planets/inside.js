/**
 * What is inside a world, and how long it stays warm (AST 3113 unit 4).
 *
 * Core. A ball of density ρ_core out to xR and ρ_rock outside. Its mean density and its moment of inertia factor are
 *   ρ̄ = ρ_core x³ + ρ_rock (1 − x³),   k = C/(MR²) = 0.4 [ρ_core x⁵ + ρ_rock (1 − x⁵)]/ρ̄.
 *
 * Warmth. Heat moves through still rock as ∂T/∂t = κ∇²T + H(t)/c, with the surface held at a fixed temperature.
 * The answer is a sum of sine waves in r. Each fades at the rate κ(nπ/R)².
 */
import { off } from './orbits.js';

const { PI, exp, sin, max, abs } = Math;

/** Mean density and spin factor as measured: radius km, density g/cm³, factor. */
export const WORLDS = {
  earth: { R: 6371, mean: 5.514, k: 0.3307 },
  moon: { R: 1737.4, mean: 3.344, k: 0.3929 },
  mars: { R: 3389.5, mean: 3.934, k: 0.3644 },
  ganymede: { R: 2634, mean: 1.936, k: 0.3115 },
};
/** `x` is the core's share of the radius. The rock around it follows from the mean density. */
export function core({ x, dense, mean, k: target }) {
  const rock = (mean - dense * x ** 3) / (1 - x ** 3);
  const k = (0.4 * (dense * x ** 5 + rock * (1 - x ** 5))) / mean;
  // Second route: add up thin shells.
  const n = 600;
  let m = 0;
  let I = 0;
  for (const [a, b, rho] of [[0, x, dense], [x, 1, rock]]) for (let i = 0; i < n; i++) { const r = a + ((i + 0.5) * (b - a)) / n; const dm = rho * r * r * ((b - a) / n); m += dm; I += (2 / 3) * dm * r * r; }
  return { x, dense, mean, target, rock, k, massShare: (dense * x ** 3) / mean, miss: k - target, gap: max(off(3 * m, mean), off(I / m, k)) };
}
export const spinOf = (x, dense, mean) => { const rock = (mean - dense * x ** 3) / (1 - x ** 3); return (0.4 * (dense * x ** 5 + rock * (1 - x ** 5))) / mean; };

const YEAR = 3.156e7;
const GYR = 1e9 * YEAR;
/** Heat makers in rock: watts per kg of rock now, and half-life in billion years. */
export const MAKERS = [['uranium-238', 2.91e-12, 4.47], ['uranium-235', 1.25e-13, 0.704], ['thorium-232', 3.27e-12, 14], ['potassium-40', 1.08e-12, 1.25]];
export const AGE = 4.5;
/** W/kg at time t (billion years) after the start. */
export const heatAt = (t) => MAKERS.reduce((s, [, h, half]) => s + h * 2 ** ((AGE - t) / half), 0);
export const ROCKY = { rho: 3300, c: 1100, kappa: 1e-6, cold: 250, soft: 1400 };
const K = ROCKY.kappa * ROCKY.rho * ROCKY.c;
export const conductivity = K;

/** Temperature at depth share u = r/R, t billion years after the start at `T0`, for a radius in km. */
export function warmth(Rkm, t, T0, us) {
  const R = Rkm * 1000;
  const s = t * GYR;
  const N = 160;
  const terms = Array.from({ length: N }, (_, i) => {
    const n = i + 1;
    const b = ROCKY.kappa * ((n * PI) / R) ** 2;
    let a = (T0 - ROCKY.cold) * exp(-b * s);
    for (const [, h, half] of MAKERS) { const l = Math.LN2 / (half * GYR); const h0 = h * 2 ** (AGE / half); a += (h0 / ROCKY.c) * (abs(b - l) * s < 1e-9 ? s * exp(-b * s) : (exp(-l * s) - exp(-b * s)) / (b - l)); }
    return 2 * (n % 2 ? 1 : -1) * a;
  });
  return us.map((u) => {
    let sum = 0;
    terms.forEach((a, i) => { const q = (i + 1) * PI; sum += u < 1e-9 ? a * (i === N - 1 ? 0.5 : 1) : (a * sin(q * u)) / (q * u); });
    return ROCKY.cold + sum;
  });
}
/** The same by small steps in time on a line of 120 points, for u = rT. Returns the middle and half-way values. */
export function warmthBySteps(Rkm, t, T0) {
  const n = 120;
  const R = Rkm * 1000;
  const d = R / n;
  let T = Array.from({ length: n + 1 }, (_, i) => (i === n ? 0 : T0 - ROCKY.cold));
  const steps = 700;
  const at = (j) => t * GYR * (j / steps) ** 2;
  for (let j = 1; j <= steps; j++) {
    const h = at(j) - at(j - 1);
    const q = (h * heatAt(((at(j) + at(j - 1)) / 2) / GYR)) / ROCKY.c;
    const w = (ROCKY.kappa * h) / (d * d);
    // Backward step for v = rT, solved by one sweep down and one up.
    const cc = [0];
    const dd = [0];
    for (let i = 1; i < n; i++) { const rhs = i * d * (T[i] + q); const den = 1 + 2 * w + w * cc[i - 1]; cc[i] = -w / den; dd[i] = (rhs + w * dd[i - 1]) / den; }
    const v = new Array(n + 1).fill(0);
    for (let i = n - 1; i >= 1; i--) v[i] = dd[i] - cc[i] * v[i + 1];
    T = v.map((x, i) => (i === 0 ? 0 : x / (i * d)));
    T[0] = (4 * T[1] - T[2]) / 3;
  }
  return [T[0] + ROCKY.cold, T[n / 2] + ROCKY.cold];
}
const US = Array.from({ length: 81 }, (_, i) => i / 80);
export function ball({ R, t, T0 }) {
  const profile = warmth(R, t, T0, US).map((v) => max(ROCKY.cold, v));
  const middle = profile[0];
  let soft = 0;
  for (let i = 80; i > 0; i--) if (profile[i - 1] >= ROCKY.soft) { soft = US[i - 1] + ((profile[i - 1] - ROCKY.soft) / (profile[i - 1] - profile[i])) * (US[i] - US[i - 1]); break; }
  const [a, b] = warmthBySteps(R, t, T0);
  const flux = (K * (profile[78] - ROCKY.cold)) / ((2 / 80) * R * 1000);
  return { R, t, T0, profile, us: US, middle, soft, lid: (1 - soft) * R, flux, heat: heatAt(t), ratio: heatAt(t) / heatAt(AGE), fade: ((R * 1000) ** 2 / (PI * PI * ROCKY.kappa)) / GYR, gap: max(off(a, middle), off(b, profile[40])) };
}
/** Steady middle temperature above the surface for a steady heating H. */
export const steady = (Rkm, H) => (ROCKY.rho * H * (Rkm * 1000) ** 2) / (6 * K);

/**
 * Copper worked cold, then heated (EMA 3010, strength).
 *
 * Pulled past yield, a metal follows its flow curve, σ = K(ε₀ + ε)ⁿ, with ε the true plastic strain put in so far.
 * Let go, and it springs back along a straight line of slope E. Pull again, and it yields where it left off, so the
 * flow curve is also the yield strength after cold work. K and n for annealed copper are Wikipedia's (Strain
 * hardening exponent). ε₀ is set so that the curve starts at the yield strength of the grain size, by Hall–Petch.
 *
 * The strength comes from dislocations. A forest of them, ρ metres of line in each m³, adds MαGb√ρ (Taylor).
 *
 * Heated for a time, new grains without the tangle eat the old ones: X = 1 − exp(−ln 2 (t/t½)²) (Avrami). More cold
 * work makes that start sooner. After that the new grains grow: d² = d₀² + k t. The constants of both steps are
 * chosen, of the size seen in pure copper. The recovery that comes before is left out.
 *
 * Second methods: each curve is also marched from its own rate equation (Runge–Kutta).
 */
import { METALS, yieldAt } from './hallpetch.js';
import { R_GAS } from './diffusion.js';

const { exp, log, max, min, sqrt } = Math;
/** Moduli in MPa, b in m. α and M (the Taylor factor for FCC) have no unit. */
export const COPPER = { E: 115e3, G: 48e3, b: 2.556e-10, K: 325, n: 0.54, d: 50, alpha: 0.3, M: 3.06, rho0: 1e10 };
/** Chosen: half the metal is new after an hour at 250 °C when ε = 0.7. */
export const ANNEAL = { Q: 120e3, half: 3600, at: 250 + 273.15, eps: 0.7, power: 2, avrami: 2, size: 10, Qg: 110e3, k0: 3.8e-6 };

/** The yield strength (MPa) of soft copper with grains d micrometres across, and the strain that puts it on the curve. */
export const softYield = (d = COPPER.d) => yieldAt({ metal: 'copper', dum: d });
export const headStart = (d = COPPER.d) => (softYield(d) / COPPER.K) ** (1 / COPPER.n);
/** The yield strength (MPa) after a true plastic strain e. */
export const flow = (e, d = COPPER.d) => COPPER.K * (headStart(d) + e) ** COPPER.n;
/** The strain that gives a wanted yield strength. */
export const strainFor = (sy, d = COPPER.d) => (sy / COPPER.K) ** (1 / COPPER.n) - headStart(d);

/** True strain from the share of the cross-section taken away, and back. */
export const strainOf = (cut) => -log(1 - cut);
export const cutOf = (e) => 1 - exp(-e);

/** A pulled bar necks where the curve's slope has fallen to the stress itself: ε₀ + ε = n. What is left before that. */
export const leftToNeck = (sy) => max(0, COPPER.n - (sy / COPPER.K) ** (1 / COPPER.n));

/** Dislocation line in each m³ (1/m²) from the strength it adds, and the other way. */
export const LINE = COPPER.M * COPPER.alpha * COPPER.G * COPPER.b; // MPa·m
export const tangle = (added) => COPPER.rho0 + (max(0, added) / LINE) ** 2;
export const addedBy = (rho) => LINE * sqrt(max(0, rho - COPPER.rho0));

/** Seconds until half the metal is new, at T °C after strain e. */
export const halfTime = (e, TC) => ANNEAL.half * exp((ANNEAL.Q / R_GAS) * (1 / (TC + 273.15) - 1 / ANNEAL.at)) * (ANNEAL.eps / max(e, 1e-3)) ** ANNEAL.power;
export const newShare = (e, TC, t) => -Math.expm1(-log(2) * (t / halfTime(e, TC)) ** ANNEAL.avrami);
/** The size new grains start with, and after t seconds (micrometres). More strain gives more starts, so smaller grains. */
export const firstSize = (e) => ANNEAL.size * sqrt(ANNEAL.eps / max(e, 0.05));
export const growth = (TC) => ANNEAL.k0 * exp(-ANNEAL.Qg / (R_GAS * (TC + 273.15))); // m²/s
export const sizeAfter = (e, TC, t) => sqrt(firstSize(e) ** 2 + growth(TC) * t * 1e12);

/** Everything the lab shows: strain e worked in, then `t` seconds at TC (none when TC is null). */
export function worked({ e, TC = null, t = 3600 }) {
  const cold = flow(e);
  const X = TC === null ? 0 : newShare(e, TC, t);
  const d = TC === null ? COPPER.d : sizeAfter(e, TC, t);
  const fresh = softYield(d);
  const sy = X * fresh + (1 - X) * cold;
  return { e, cold, soft: softYield(), X, d, fresh, sy, rho: tangle(cold - softYield()), left: leftToNeck(sy), cut: cutOf(e) };
}

function march(f, y, a, b, n = 400) {
  const h = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const x = a + i * h;
    const k1 = f(x, y);
    const k2 = f(x + h / 2, y + (h * k1) / 2);
    const k3 = f(x + h / 2, y + (h * k2) / 2);
    const k4 = f(x + h, y + h * k3);
    y += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
  }
  return y;
}

/** Second method: the same numbers from rates. dσ/dε = nσ/(ε₀ + ε), dX/dt = 2 ln 2 t/t½² (1 − X), dd/dt = k/2d. */
export function workedByRates({ e, TC = null, t = 3600 }) {
  const e0 = headStart();
  // Marched in the logarithm of ε₀ + ε, where the slope is gentle.
  const cold = march((_, s) => COPPER.n * s, softYield(), log(e0), log(e0 + e));
  if (TC === null) return { cold, X: 0, d: COPPER.d, sy: cold };
  const half = halfTime(e, TC);
  const until = min(t, 6 * half); // after six half-times nothing old is left
  const X = march((u, x) => ((2 * log(2) * u) / half ** 2) * (1 - x), 0, 0, until, 2000);
  const d = march((_, y) => (growth(TC) * 1e12) / (2 * y), firstSize(e), 0, t, 4000);
  return { cold, X, d, sy: X * (METALS.copper.s0 + (METALS.copper.ky * 1e3) / sqrt(d)) + (1 - X) * cold };
}

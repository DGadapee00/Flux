/**
 * A crack growing under cyclic load: the Paris law (EMA 3010, fatigue).
 *
 * An edge crack of depth a in a steel part sees a stress that cycles from 0 to σ_max, so
 * ΔK = Yσ_max√(πa) with Y = 1.12. Each cycle the crack grows by da/dN = C(ΔK)^m. It grows until
 * K_max reaches the toughness, at a_c = (1/π)(K_Ic/Yσ_max)². With m ≠ 2 the life integrates to
 *   N_f = [a_c^{1−m/2} − a₀^{1−m/2}] / [C(YΔσ√π)^m (1 − m/2)].
 * A stress well below yield still grows the crack every cycle: the part fails, only later.
 *
 * The second method integrates dN = da / C(ΔK)^m by Simpson's rule in ln a.
 */

export const PART = { C: 1e-11, m: 3, Y: 1.12, KIc: 60, sy: 500 };

export function parisClosed({ ds, a0mm }) {
  const { C, m, Y, KIc } = PART;
  const a0 = a0mm / 1000;
  const ac = (KIc / (Y * ds)) ** 2 / Math.PI;
  const k = C * (Y * ds * Math.sqrt(Math.PI)) ** m;
  const e = 1 - m / 2;
  const N = ac > a0 ? (ac ** e - a0 ** e) / (k * e) : 0;
  // a(N) from the same integral, inverted.
  const aAt = (n) => (a0 ** e + k * e * n) ** (1 / e);
  return { a0, ac, N, aAt, dK0: Y * ds * Math.sqrt(Math.PI * a0), rate0: k * a0 ** (m / 2) };
}

export function parisNumeric({ ds, a0mm }, n = 2000) {
  const { C, m, Y, KIc } = PART;
  const a0 = a0mm / 1000;
  const ac = (KIc / (Y * ds)) ** 2 / Math.PI;
  if (ac <= a0) return 0;
  const lo = Math.log(a0);
  const h = (Math.log(ac) - lo) / n;
  const f = (y) => {
    const a = Math.exp(y);
    return a / (C * (Y * ds * Math.sqrt(Math.PI * a)) ** m);
  };
  let s = f(lo) + f(lo + n * h);
  for (let i = 1; i < n; i++) s += f(lo + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

export function parisChecked(state) {
  const cf = parisClosed(state);
  const Nn = parisNumeric(state);
  return { ...cf, Nnum: Nn, gap: cf.N > 0 ? Math.abs(Nn - cf.N) / cf.N : 0 };
}

/** Cycles from the start until the crack is `amm` deep, no less than none and no more than the whole life. */
export function cyclesTo({ ds, a0mm }, amm) {
  const { C, m, Y } = PART;
  const { a0, ac, N } = parisClosed({ ds, a0mm });
  const a = Math.min(amm / 1000, ac);
  if (N === 0 || a <= a0) return 0;
  const e = 1 - m / 2;
  return (a ** e - a0 ** e) / (C * (Y * ds * Math.sqrt(Math.PI)) ** m * e);
}

/** The depth after n cycles, by taking the growth law in many short steps (midpoint rule, with steps that shrink as the crack speeds up). */
export function depthBySteps({ ds, a0mm }, n, steps = 4000) {
  const { C, m, Y } = PART;
  const rate = (a) => C * (Y * ds * Math.sqrt(Math.PI * a)) ** m;
  const { N } = parisClosed({ ds, a0mm });
  let a = a0mm / 1000;
  let at = 0;
  const end = n / N;
  for (let i = 1; i <= steps; i++) {
    const next = 1 - (1 - end) ** (i / steps) || (end * i) / steps;
    const h = (next - at) * N;
    a += h * rate(a + (h / 2) * rate(a));
    at = next;
  }
  return a;
}

/**
 * Fatigue life of a smooth part, from start to break: S = A·N^(−b), with S the stress amplitude in MPa.
 * The numbers are round ones of the size seen in tests. The steel line stops at its fatigue limit. Aluminum has none.
 */
export const SMOOTH = {
  steel: { name: 'Tempered steel', A: 1400, b: 0.1, limit: 350, Su: 800 },
  aluminium: { name: 'Aluminum alloy', A: 800, b: 0.12, limit: 0, Su: 480 },
};
export const lifeAt = (metal, S) => { const m = SMOOTH[metal]; return S < m.limit ? Infinity : (S / m.A) ** (-1 / m.b); };
/** Goodman: the amplitude about zero that does the same harm as amplitude `amp` about the mean `mean`. */
export const aboutZero = (amp, mean, Su) => amp / (1 - mean / Su);

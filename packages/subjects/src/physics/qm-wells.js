/** Unit 2 of Quantum Physics: bound states. Closed forms, and a Runge–Kutta shot across the same potential. */
import { HBAR, KE, bisect, rk4, simpson } from './qm-core.js';

const { PI, sqrt, asin, sin, cos, exp, abs, tanh } = Math;
const H = 2 * PI * HBAR;

/** Energy of state n in a box of the given width (nm), eV. */
export const boxEnergy = (n, width, mass = 1) => (KE / mass) * ((n * PI) / width) ** 2;
export const boxState = (n, width) => (x) => (x <= 0 || x >= width ? 0 : sqrt(2 / width) * sin((n * PI * x) / width));
/** The same energy from the average slope squared. */
export const boxEnergyBySlope = (n, width, mass = 1) => (KE / mass) * simpson((x) => (2 / width) * ((n * PI) / width) ** 2 * cos((n * PI * x) / width) ** 2, 0, width, 400);

/**
 * Carries ψ and its slope across pieces of constant potential `[length, V]` by Runge and Kutta, at energy
 * E. Steps end on the edges of the pieces. Returns the values at the far end.
 */
export function shoot(pieces, E, [psi, slope], mass = 1, per = 400) {
  let y = [psi, slope];
  for (const [len, V] of pieces) {
    const q = (mass * (V - E)) / KE;
    const n = Math.max(20, Math.ceil(per * len * Math.max(1, sqrt(abs(q)) / 6)));
    for (let i = 0; i < n; i++) y = rk4((_, [a, b]) => [b, q * a], 0, y, len / n);
  }
  return y;
}

/** Bound states of a well of depth V0 (eV) and width L (nm). Energies are counted from the floor. */
export function finiteWell({ V0 = 10, L = 0.6, mass = 1 } = {}) {
  const k0 = sqrt((mass * V0) / KE);
  const count = Math.ceil((k0 * L) / PI - 1e-12);
  const levels = Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    // Each state fits kL = nπ − 2 asin(k/k₀).
    const k = bisect((q) => q * L - n * PI + 2 * asin(Math.min(1, q / k0)), 0, k0);
    return { n, k, E: (KE / mass) * k * k, kappa: sqrt(Math.max(0, k0 * k0 - k * k)) };
  });
  return { k0, count, levels };
}
/**
 * The solution at any energy below V0 that dies away on the left, with the well from −L/2 to L/2. On the
 * right it is a·e^(κx) + b·e^(−κx), x from the wall. Only where `a` is zero does it die away there too.
 */
export function trial({ V0, L, E, mass = 1 }) {
  const k = sqrt((mass * E) / KE);
  const kap = sqrt((mass * (V0 - E)) / KE);
  const inside = (u) => cos(k * u) + (kap / k) * sin(k * u);
  const slope = -k * sin(k * L) + kap * cos(k * L);
  const a = (inside(L) + slope / kap) / 2;
  const b = (inside(L) - slope / kap) / 2;
  return { k, kap, a, b, psi: (x) => (x < -L / 2 ? exp(kap * (x + L / 2)) : x <= L / 2 ? inside(x + L / 2) : a * exp(kap * (x - L / 2)) + b * exp(-kap * (x - L / 2))) };
}
export function missByShot({ V0, L, E, mass = 1 }) {
  const kap = sqrt((mass * (V0 - E)) / KE);
  const [p, s] = shoot([[L, 0]], E, [1, kap], mass);
  return (p + s / kap) / 2;
}
/** The chance of finding the particle outside the well, in state n. */
export function outside({ V0, L, mass = 1 }, n) {
  const { k, kappa } = finiteWell({ V0, L, mass }).levels[n - 1];
  // From the walls inward: cos or sin about the middle.
  const even = n % 2 === 1;
  const edge = even ? cos((k * L) / 2) : sin((k * L) / 2);
  const inner = L / 2 + ((even ? 1 : -1) * sin(k * L)) / (2 * k);
  const outer = (edge * edge) / kappa;
  return outer / (outer + inner);
}

/** One bound state of V = −α δ(x), with α in eV·nm. */
export const deltaWell = (alpha, mass = 1) => { const kappa = (alpha * mass) / (2 * KE); return { kappa, E: (-KE / mass) * kappa ** 2, reach: 1 / kappa }; };

/** Oscillator states. `quantum` is ħω in eV. */
export function oscillator({ quantum = 0.5, mass = 1, n = 0 } = {}) {
  const b = sqrt((2 * KE) / (mass * quantum));
  return { b, E: (n + 0.5) * quantum, turn: b * sqrt(2 * n + 1), spread: b * sqrt(n + 0.5), spring: mass * quantum ** 2 / (2 * KE), V: (x) => (quantum / 2) * (x / b) ** 2, psi: (x) => hermite(n, x / b) / sqrt(b) };
}
/** Normalized Hermite functions of u, by the ladder h(n+1) = √(2/(n+1)) u h(n) − √(n/(n+1)) h(n−1). */
export function hermite(n, u) {
  let [a, b] = [0, PI ** -0.25 * exp((-u * u) / 2)];
  for (let i = 0; i < n; i++) [a, b] = [b, sqrt(2 / (i + 1)) * u * b - sqrt(i / (i + 1)) * a];
  return b;
}
/** The chance of being found past the turning points of the same classical energy. */
export const pastTurning = (n) => 1 - 2 * simpson((u) => hermite(n, u) ** 2, 0, sqrt(2 * n + 1), 600);

/**
 * Two boxes of width `a` between hard walls, with a barrier of height `Vb` and width `w` between them. The
 * two lowest states, for a barrier higher than their energy.
 */
export function doubleWell({ a = 0.8, w = 0.2, Vb = 4, mass = 1 } = {}) {
  const kap = (k) => sqrt(Math.max(1e-12, (mass * Vb) / KE - k * k));
  const edge = Math.min((PI - 1e-12) / a, sqrt((mass * Vb) / KE) * (1 - 1e-12));
  const solve = (f) => bisect(f, PI / (2 * a), edge);
  // ψ = sin kx in the left box. Under the barrier it is cosh for the even state and sinh for the odd one.
  const even = solve((k) => k * cos(k * a) + kap(k) * tanh((kap(k) * w) / 2) * sin(k * a));
  const odd = solve((k) => k * cos(k * a) * tanh((kap(k) * w) / 2) + kap(k) * sin(k * a));
  const make = (k, sign) => {
    const q = kap(k);
    const mid = a + w / 2;
    const join = sin(k * a) / (sign > 0 ? Math.cosh((q * w) / 2) : Math.sinh((q * w) / 2));
    const raw = (x) => (x <= 0 || x >= 2 * a + w ? 0 : x < a ? sin(k * x) : x <= a + w ? join * (sign > 0 ? Math.cosh(q * (mid - x)) : Math.sinh(q * (mid - x))) : sign * sin(k * (2 * a + w - x)));
    const size = sqrt(2 * (simpson((x) => raw(x) ** 2, 0, a, 300) + simpson((x) => raw(x) ** 2, a, mid, 120)));
    return { k, E: (KE / mass) * k * k, psi: (x) => raw(x) / size };
  };
  const lo = make(even, 1);
  const hi = make(odd, -1);
  const gap = hi.E - lo.E;
  const mid = a + w / 2;
  const cross = simpson((x) => lo.psi(x) * hi.psi(x), 0, a, 300) + simpson((x) => lo.psi(x) * hi.psi(x), a, mid, 120);
  return { lo, hi, gap, period: H / gap, mid, full: 2 * mid, cross, left: (t) => 0.5 + cross * cos((gap * t) / HBAR), density: (x, t) => { const [p, q] = [lo.psi(x), hi.psi(x)]; return (p * p + q * q) / 2 + p * q * cos((gap * t) / HBAR); } };
}
/** The same two energies from a Runge–Kutta shot wall to wall. */
export function doubleByShot({ a, w, Vb, mass = 1 }, near) {
  const f = (E) => shoot([[a, 0], [w, Vb], [a, 0]], E, [0, 1], mass)[0];
  const g = (near.hi.E - near.lo.E) / 3;
  return [bisect(f, near.lo.E - g, near.lo.E + g, 60), bisect(f, near.hi.E - g, near.hi.E + g, 60)];
}

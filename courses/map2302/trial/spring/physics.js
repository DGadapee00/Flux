/** m x″ + c x′ + k x = 0. x is measured from where the mass hangs at rest, so gravity cancels. */

export const alpha = (p) => p.c / (2 * p.m);
export const omega0 = (p) => Math.sqrt(p.k / p.m);
export const critical = (p) => 2 * Math.sqrt(p.k * p.m);
export const zeta = (p) => p.c / critical(p);
export const accel = (p, x, v) => -(p.c * v + p.k * x) / p.m;
export const energy = (p, x, v) => 0.5 * p.m * v * v + 0.5 * p.k * x * x;

export function regime(p) {
  const z = zeta(p);
  if (z < 1e-9) return 'none';
  if (Math.abs(z - 1) < 1e-3) return 'critical';
  return z < 1 ? 'under' : 'over';
}

/** One RK4 step of the state [x, v]. This is what moves the mass. */
export function step(p, x, v, h) {
  const a1 = accel(p, x, v);
  const v2 = v + (h / 2) * a1;
  const a2 = accel(p, x + (h / 2) * v, v2);
  const v3 = v + (h / 2) * a2;
  const a3 = accel(p, x + (h / 2) * v2, v3);
  const v4 = v + h * a3;
  const a4 = accel(p, x + h * v3, v4);
  return [x + (h / 6) * (v + 2 * v2 + 2 * v3 + v4), v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4)];
}

/** The exact state a time t after (x0, v0). This is what draws the future. */
export function exact(p, x0, v0, t) {
  const a = alpha(p);
  const d = a * a - p.k / p.m; // positive: two real roots; negative: a complex pair
  let C;
  let S; // e^{-at} times cosh and sinh(st)/s, or cos and sin(wt)/w
  if (Math.abs(d) * t * t < 1e-8) {
    C = Math.exp(-a * t) * (1 + (d * t * t) / 2);
    S = Math.exp(-a * t) * t * (1 + (d * t * t) / 6);
  } else if (d > 0) {
    const s = Math.sqrt(d);
    const slow = Math.exp((s - a) * t);
    const fast = Math.exp(-(s + a) * t);
    C = (slow + fast) / 2;
    S = (slow - fast) / (2 * s);
  } else {
    const w = Math.sqrt(-d);
    C = Math.exp(-a * t) * Math.cos(w * t);
    S = (Math.exp(-a * t) * Math.sin(w * t)) / w;
  }
  return [x0 * C + (v0 + a * x0) * S, v0 * C - (a * v0 + (p.k / p.m) * x0) * S];
}

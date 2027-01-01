/**
 * Fluids at rest and the rotating viscometer (EML 3015). Our own derivations, SI units.
 * Each model has a closed form and a second route, and returns `gap`, the difference as a share.
 */
const G = 9.81;
const { PI, abs, cos, sin, sqrt } = Math;

/** Simpson's rule on n (even) intervals. */
export function simpson(f, a, b, n = 400) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}
/** The root of a rising function between lo and hi. */
export function bisect(f, lo, hi, n = 80) {
  for (let i = 0; i < n; i++) {
    const m = (lo + hi) / 2;
    if (f(m) < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/**
 * A bob of radius R1 turns at ω in a still cup of radius R2, filled to a length L with a liquid of
 * τ = K γ̇ⁿ. The same torque T crosses every radius, so τ = T/(2πr²L). Integrating γ̇ = −r dω/dr
 * gives ω = (n/2)(T/2πLK)^{1/n}(R1^{−2/n} − R2^{−2/n}).
 */
export const BOB = { R1: 0.02, L: 0.06 };
/** Flow curves. K is in Pa·sⁿ. The numbers are chosen to be typical, and are not measurements. */
export const FLOW_CURVES = {
  oil: { name: 'Motor oil', K: 0.25, n: 1 },
  honey: { name: 'Honey', K: 8, n: 1 },
  paint: { name: 'Wall paint', K: 6, n: 0.5 },
  starch: { name: 'Cornstarch in water', K: 0.5, n: 1.5 },
};
export function viscometer({ liquid, rpm, gapMm }) {
  const { K, n } = FLOW_CURVES[liquid];
  const { R1, L } = BOB;
  const R2 = R1 + gapMm / 1000;
  const omega = (rpm * 2 * PI) / 60;
  const shape = R1 ** (-2 / n) - R2 ** (-2 / n);
  const T = 2 * PI * L * K * ((2 * omega) / (n * shape)) ** n;
  const rate = (r) => (T / (2 * PI * r * r * L * K)) ** (1 / n);
  const check = simpson((r) => rate(r) / r, R1, R2);
  const wall = rate(R1);
  const tau = K * wall ** n;
  // The narrow-gap estimate treats the gap as a flat layer.
  const flat = { rate: (omega * R1) / (R2 - R1), T: 2 * PI * R1 * R1 * L * K * ((omega * R1) / (R2 - R1)) ** n };
  return { K, n, R2, omega, T, wall, tau, mu: tau / wall, flat, speed: (r) => r * (omega - simpson((x) => rate(x) / x, R1, r, 60)), gap: abs(check - omega) / omega };
}

/**
 * A U-tube on a pipe. At rest both levels stand `a0` below the pipe's centre. Gauge pressure p pushes
 * the near level down h/2 and the far one up h/2: p + ρ_f g(a0 + h/2) = ρ_m g h.
 */
export const GAUGE_LIQUIDS = {
  mercury: { name: 'mercury', rho: 13550 },
  water: { name: 'water', rho: 998 },
  oil: { name: 'red gauge oil', rho: 827 },
};
export const PIPE_FLUIDS = {
  water: { name: 'water', rho: 998 },
  air: { name: 'air', rho: 1.2 },
  oil: { name: 'light oil', rho: 870 },
};
export function manometer({ p, pipe, gauge, a0 = 0.3 }) {
  const rf = PIPE_FLUIDS[pipe].rho;
  const rm = GAUGE_LIQUIDS[gauge].rho;
  // Walk from the open level round to the pipe, adding ρg for each step down and taking it off for each step up.
  const walk = (h) => {
    const n = 800;
    let q = 0;
    const bottom = a0 + 1;
    const [far, near] = [a0 - h / 2, a0 + h / 2];
    for (let i = 0; i < n; i++) q += rm * G * ((bottom - far) / n);
    for (let i = 0; i < n; i++) q -= rm * G * ((bottom - near) / n);
    for (let i = 0; i < n; i++) q -= rf * G * (near / n);
    return q;
  };
  const h = (p + rf * G * a0) / (G * (rm - rf / 2));
  const hWalk = bisect((x) => walk(x) - p, -50, 50);
  return { h, rf, rm, near: a0 + h / 2, far: a0 - h / 2, pNear: rm * G * h, legs: rf * G * (a0 + h / 2), naive: p / (rm * G), gap: abs(hWalk - h) / Math.max(abs(h), 0.01) };
}

/**
 * The floor of a tank curves up into its wall through a quarter circle of radius R. Its top edge is d
 * below the surface. The sideways force is the one on the wall's upright shadow. The downward force is
 * the weight of the water above. Every bit of pressure points through the circle's centre, so the
 * resultant does too. The second route adds up slices of the arc.
 */
export function roundWall({ rho, d, R, b }) {
  const FH = rho * G * (d + R / 2) * R * b;
  const FV = rho * G * b * (d * R + (PI * R * R) / 4);
  const p = (t) => rho * G * (d + R * sin(t));
  const H = simpson((t) => p(t) * cos(t) * R * b, 0, PI / 2);
  const V = simpson((t) => p(t) * sin(t) * R * b, 0, PI / 2);
  const F = sqrt(FH * FH + FV * FV);
  return { FH, FV, F, angle: (Math.atan2(FV, FH) * 180) / PI, gap: (abs(H - FH) + abs(V - FV)) / F };
}

/**
 * Inside a star: a ball of gas in balance (Lane–Emden), fusion rates, and when a layer boils. SI units.
 * Every number the course shows has a second route beside it, and `gap` is how far the two are apart.
 */
const G = 6.6743e-11;
const KB = 1.380649e-23;
const MH = 1.6735575e-27;
const SIGMA = 5.670374419e-8;
export const MSUN = 1.98841e30;
export const RSUN = 6.957e8;
export const LSUN = 3.828e26;
const off = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300);

/** Average mass of a particle in a fully stripped gas, in hydrogen masses. X hydrogen, Y helium, the rest heavy. */
export const mu = (X, Y) => 1 / (2 * X + 0.75 * Y + 0.5 * (1 - X - Y));

/** θ″ + 2θ′/ξ = −θⁿ from the middle out, by fourth-order steps. */
const kept = new Map();
export function laneEmden(n, h = 0.004) {
  const key = `${n}|${h}`;
  if (kept.has(key)) return kept.get(key);
  const xi = [0];
  const th = [1];
  const dt = [0];
  let [x, t, d] = [1e-4, 1 - 1e-8 / 6, -1e-4 / 3];
  const f = (x0, t0, d0) => [d0, -(Math.max(t0, 0) ** n) - (2 * d0) / x0];
  while (t > 0 && x < 60) {
    const [a1, b1] = f(x, t, d);
    const [a2, b2] = f(x + h / 2, t + (h / 2) * a1, d + (h / 2) * b1);
    const [a3, b3] = f(x + h / 2, t + (h / 2) * a2, d + (h / 2) * b2);
    const [a4, b4] = f(x + h, t + h * a3, d + h * b3);
    const [t2, d2] = [t + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4), d + (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4)];
    if (t2 <= 0) { const s = t / (t - t2); x += s * h; d += s * (d2 - d); t = 0; } else { x += h; t = t2; d = d2; }
    xi.push(x); th.push(t); dt.push(d);
  }
  const out = { xi, th, dt, edge: x, slope: -d };
  kept.set(key, out);
  return out;
}

/** The middle of a ball of gas of mass M and radius R (in Suns), when pressure goes as density to 1 + 1/n. */
export function middle({ M, R, n, m = 0.61 }) {
  const { edge, slope } = laneEmden(n);
  const [mass, radius] = [M * MSUN, R * RSUN];
  const mean = mass / ((4 / 3) * Math.PI * radius ** 3);
  const rho = (mean * edge) / (3 * slope);
  const P = (G * mass * mass) / (4 * Math.PI * (n + 1) * slope ** 2 * radius ** 4);
  return { mean, rho, P, T: (m * MH * P) / (KB * rho) };
}

/** The star at a share x of its radius: pressure, density, temperature and the mass inside. */
export function layer({ M, R, n, x, m = 0.61 }) {
  const L = laneEmden(n);
  const c = middle({ M, R, n, m });
  const s = Math.min(x, 1) * L.edge;
  let [lo, hi] = [0, L.xi.length - 1];
  while (hi - lo > 1) { const k = (lo + hi) >> 1; if (L.xi[k] > s) hi = k; else lo = k; }
  const u = (s - L.xi[lo]) / (L.xi[hi] - L.xi[lo]);
  const th = L.th[lo] + u * (L.th[hi] - L.th[lo]);
  const d = L.dt[lo] + u * (L.dt[hi] - L.dt[lo]);
  const inside = (s * s * -d) / (L.edge ** 2 * L.slope);
  return { ...c, x, share: th, rhoAt: c.rho * th ** n, PAt: c.P * th ** (n + 1), TAt: c.T * th, inside, g: x > 1e-4 ? (G * inside * M * MSUN) / (x * R * RSUN) ** 2 : 0 };
}

/** The same star in kilograms and metres: start from the middle and hold up each shell's weight. */
export function byWeight({ M, R, n, x }, steps = 4000) {
  const c = middle({ M, R, n });
  const K = c.P / c.rho ** (1 + 1 / n);
  const dr = (R * RSUN) / steps;
  let [P, m, r] = [c.P, 0, 0];
  let at = null;
  const rho = (p) => (Math.max(p, 0) / K) ** (n / (n + 1));
  const f = (r0, P0, m0) => (r0 < 1 ? [0, 0] : [(-G * m0 * rho(P0)) / r0 ** 2, 4 * Math.PI * r0 * r0 * rho(P0)]);
  for (let i = 0; i < steps; i++) {
    if (!at && r >= x * R * RSUN - dr / 2) at = { P, m: m / (M * MSUN) };
    const [p1, m1] = f(r, P, m);
    const [p2, m2] = f(r + dr / 2, P + (dr / 2) * p1, m + (dr / 2) * m1);
    P += dr * p2; m += dr * m2; r += dr;
  }
  return { ...(at || { P: Math.max(P, 0), m: m / (M * MSUN) }), total: m / (M * MSUN) };
}
/** The layers lab. */
export function layers({ logM, logR, n, x }) {
  const [M, R] = [10 ** logM, 10 ** logR];
  const a = layer({ M, R, n, x });
  const grid = Math.round(x * 4000) / 4000;
  const b = byWeight({ M, R, n, x: grid });
  const same = layer({ M, R, n, x: grid });
  return { M, R, n, ...a, gap: Math.max(off(b.total, 1), Math.abs(b.P - same.PAt) / a.P, Math.abs(b.m - same.inside)) };
}

/** Exponents of the two barriers: τ = A/T₆^⅓. */
const PP = 33.80;
const CNO = 152.28;
const bend = (A, t) => 1 + (5 * Math.cbrt(t)) / (12 * A);
/**
 * Power from a kilogram of gas, W/kg. The two front numbers come from the measured strength of the slowest step of
 * each chain, 4.0 × 10⁻²² and 1.66 keV·barn. test/starcore.test.js works them out again from the collisions. T in millions of kelvins, rho in kg/m³, X hydrogen, N the C, N and O by mass.
 */
export const burnPP = (T, rho, X) => 0.2455 * rho * X * X * T ** (-2 / 3) * Math.exp(-PP / Math.cbrt(T)) * bend(PP, T);
export const burnCNO = (T, rho, X, N) => 4.34e20 * rho * X * N * T ** (-2 / 3) * Math.exp(-CNO / Math.cbrt(T)) * bend(CNO, T);

/**
 * The same dependence on heat from the collisions themselves: nuclei of every energy E (in units of kT), the share
 * that have it, e^−E, and the chance to slip through the barrier, e^(−b/√E). Relative to 15 million K.
 */
export function collisions(A, T, n = 2000) {
  const sum = (t) => {
    const tau = A / Math.cbrt(t);
    const b = 2 * (tau / 3) ** 1.5;
    const peak = tau / 3;
    const wide = 4 * Math.sqrt(peak / 3);
    const lo = Math.max(1e-6, peak - 3 * wide);
    const h = (peak + 4 * wide - lo) / n;
    let s = 0;
    for (let i = 0; i <= n; i++) { const E = lo + i * h; s += Math.exp(tau - E - b / Math.sqrt(E)) * (i === 0 || i === n ? 0.5 : 1); }
    return [s * h, tau];
  };
  const [[a, ta], [b, tb]] = [sum(T), sum(15)];
  return (a / b) * Math.exp(tb - ta) * Math.sqrt(15 / T);
}
/** The fusion lab: both ways to make helium, in the same gas. */
export function furnaces({ T, X = 0.7, Z = 0.01, rho = 1e5 }) {
  const [pp, cno] = [burnPP(T, rho, X), burnCNO(T, rho, X, Z)];
  const total = pp + cno;
  const more = (f) => Math.log(f(T * 1.005) / f(T / 1.005)) / (2 * Math.log(1.005));
  const gap = Math.max(off(burnPP(T, 1, 1) / burnPP(15, 1, 1), collisions(PP, T)), off(burnCNO(T, 1, 1, 1) / burnCNO(15, 1, 1, 1), collisions(CNO, T)));
  return { T, X, Z, rho, pp, cno, total, share: cno / total, powerPP: more((t) => burnPP(t, rho, X)), powerCNO: more((t) => burnCNO(t, rho, X, Z)), power: more((t) => burnPP(t, rho, X) + burnCNO(t, rho, X, Z)), gap };
}
/** Where the two ways make the same, by halving. */
export function crossing(X = 0.7, Z = 0.01) {
  let [lo, hi] = [5, 60];
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (burnCNO(m, 1, X, Z) > burnPP(m, 1, X)) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

/** How steeply the temperature must fall if light alone carries the energy: d ln T / d ln P. */
export const steepness = ({ kappa, L, P, m, T }) => (3 * kappa * L * LSUN * P) / (64 * Math.PI * SIGMA * G * m * MSUN * T ** 4);
/** The same number from the flow of light through a slab, and the weight of the slab. */
export function steepnessBySlab({ kappa, L, P, m, T }) {
  const r = 3e8;
  const rho = 1e3;
  const dr = 1;
  const flux = (L * LSUN) / (4 * Math.PI * r * r);
  const dT4 = (3 * kappa * rho * flux * dr) / (4 * SIGMA);
  const dP = (rho * G * m * MSUN * dr) / r ** 2;
  return (dT4 / (4 * T ** 4)) / (dP / P);
}
/** A gas that swaps no heat cools by this power of the pressure. */
export const FREE = 0.4;
/** Lift a blob until the pressure has fallen by e^−h. */
export function lift({ T, grad, h }) {
  const around = T * Math.exp(-grad * h);
  const blob = T * Math.exp(-FREE * h);
  // The blob again, in small steps: it loses the work it does, dT/T = (2/5) dP/P.
  const n = 2000;
  let t = T;
  let u = T;
  for (let i = 0; i < n; i++) { const p = Math.exp((-h * i) / n); const q = Math.exp((-h * (i + 1)) / n); const mid = (p + q) / 2; const d = (q - p) / mid / 2; t *= (1 + 0.4 * d) / (1 - 0.4 * d); u *= (1 + grad * d) / (1 - grad * d); }
  return { around, blob, warmer: blob - around, push: blob / around - 1, size: Math.exp(h * (1 - FREE) / 3), gap: Math.max(off(t, blob), off(u, around)) };
}

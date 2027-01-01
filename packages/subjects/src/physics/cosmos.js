/**
 * The expanding universe: Hubble's law, curved space, the Friedmann equation, and distances.
 * Written for the cosmology course. Each `...Check` is a second road to the same number.
 *
 * A model is { H, m, r, L }: the expansion rate now in km/s per Mpc, and the shares of matter, radiation and dark
 * energy in units of the critical density now. Distances are in Mpc and times in billions of years (Gyr).
 */
export const C_KMS = 299792.458;
export const MPC = 3.0856775814913673e22;
export const GYR = 3.15576e16;
export const G_SI = 6.6743e-11;
export const M_SUN = 1.98841e30;
export const M_PROTON = 1.67262192e-27;
export const LY_PER_PC = 3.261563777;
/** A rounded fit to all the data: the expansion rate and shares the course uses. Radiation is light at 2.7255 K and three light neutrinos. */
export const RADIATION = 9.1e-5;
export const STANDARD = { H: 67.7, m: 0.31, r: RADIATION, L: 1 - 0.31 - RADIATION };

const { sqrt, exp, log, log10, abs, sin, sinh, cos, cosh, tan, tanh, acos, atan, asinh, PI, max, min } = Math;
export const off = (a, b) => abs(a - b) / max(abs(a), abs(b), 1e-300);

export function simpson(f, a, b, n = 400) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
export function rk4(f, t, y, h) {
  const add = (u, k, s) => u.map((v, i) => v + s * k[i]);
  const k1 = f(t, y);
  const k2 = f(t + h / 2, add(y, k1, h / 2));
  const k3 = f(t + h / 2, add(y, k2, h / 2));
  const k4 = f(t + h, add(y, k3, h));
  return y.map((v, i) => v + (h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6);
}
export function bisect(f, a, b, n = 80) {
  let fa = f(a);
  for (let i = 0; i < n; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (fa * fm <= 0) b = m;
    else { a = m; fa = fm; }
  }
  return (a + b) / 2;
}

/* ---- Hubble's law ---- */
/** 1/H in billions of years. */
export const hubbleTime = (H) => MPC / (H * 1000) / GYR;
export const recession = (H, d) => H * d;
/** The speed from watching two galaxies on a grid that grows: no law used, only positions a moment apart. */
export function recessionByGrowth(H, d) {
  const dt = 1e-5; // Gyr
  const grow = exp((H * 1000 * GYR * dt) / MPC);
  return (((d * grow - d) * MPC) / (dt * GYR)) / 1000;
}

/* ---- The dark night ---- */
/** The share of directions that end on a tree of width w, for n trees in each unit of area, seen out to R. */
export const cover = (n, w, R) => 1 - exp(-n * w * R);
/** The same by walking outward ring by ring and blocking a little of what is still open. */
export function coverByRings(n, w, R, steps = 4000) {
  let open = 1;
  const dr = R / steps;
  for (let i = 0; i < steps; i++) open *= 1 - (n * w * dr) / 2, open /= 1 + (n * w * dr) / 2;
  return 1 - open;
}

/* ---- Curved space ---- */
/** An equal-sided triangle with sides s in space of curvature K (one over a radius squared). Its angle, the sum, and its area. */
export function triangle(K, s) {
  const q = sqrt(abs(K)) * s;
  const angle = abs(K) < 1e-9 ? PI / 3 : K > 0 ? acos(cos(q) / (1 + cos(q))) : acos(cosh(q) / (1 + cosh(q)));
  const area = abs(K) < 1e-9 ? (sqrt(3) / 4) * s * s : (3 * angle - PI) / K;
  return { angle, sum: 3 * angle, area };
}
/** The distance from the middle of the triangle to a corner and to the middle of a side. */
export function triangleReach(K, s) {
  const k = sqrt(abs(K));
  const A = triangle(K, s).angle;
  if (k * s < 1e-4) return { corner: s / sqrt(3), side: s / (2 * sqrt(3)) };
  // Right triangle from the middle: the half side faces 60 degrees, and the angle at the corner is A/2.
  if (K > 0) return { corner: acos(1 / (tan(PI / 3) * tan(A / 2))) / k, side: acos(cos(A / 2) / sin(PI / 3)) / k };
  const acosh = Math.acosh;
  return { corner: acosh(1 / (tan(PI / 3) * tan(A / 2))) / k, side: acosh(cos(A / 2) / sin(PI / 3)) / k };
}
/** How far out the side of the triangle is, in a direction `phi` from the middle of that side. */
export function triangleEdge(K, side, phi) {
  const k = sqrt(abs(K));
  if (k * side < 1e-4) return side / cos(phi);
  return K > 0 ? atan(tan(k * side) / cos(phi)) / k : Math.atanh(min(1 - 1e-15, tanh(k * side) / cos(phi))) / k;
}
/** The area by adding thin slices from the middle. The sum of the angles then follows from area × curvature. */
export function triangleCheck(K, s) {
  const { side } = triangleReach(K, s);
  const k = sqrt(abs(K));
  const slice = (phi) => {
    const r = triangleEdge(K, side, phi);
    if (k * r < 1e-4) return (r * r) / 2;
    return K > 0 ? (2 * sin((k * r) / 2) ** 2) / K : (2 * sinh((k * r) / 2) ** 2) / -K;
  };
  const area = 6 * simpson(slice, 0, PI / 3, 600);
  return { area, sum: PI + K * area };
}
/** How long the way round a circle of radius d is, in curvature K. */
export const wayRound = (K, d) => {
  const k = sqrt(abs(K));
  return k * d < 1e-6 ? 2 * PI * d : K > 0 ? (2 * PI * sin(k * d)) / k : (2 * PI * sinh(k * d)) / k;
};

/* ---- The Friedmann equation ---- */
export const curvatureShare = ({ m, r = 0, L = 0 }) => 1 - m - r - L;
/** (H/H₀)² when distances are `a` times today's. */
export const E2 = (a, M) => (M.r || 0) / a ** 4 + M.m / a ** 3 + curvatureShare(M) / a ** 2 + (M.L || 0);
export const rate = (a, M) => M.H * sqrt(E2(a, M));
/** Critical density in kg/m³ for a rate in km/s per Mpc. */
export const criticalDensity = (H) => (3 * ((H * 1000) / MPC) ** 2) / (8 * PI * G_SI);
/** The same from a ball 1 Mpc wide whose edge moves at exactly its escape speed: M = v²R/2G, shared over its volume. */
export function criticalByEscape(H) {
  const R = MPC;
  const v = H * 1000;
  return (v * v * R) / (2 * G_SI) / ((4 / 3) * PI * R ** 3);
}

/** Time from a1 to a2 in Gyr. The variable √a keeps the integrand smooth at the start. */
export function timeBetween(a1, a2, M, n = 600) {
  const f = (s) => (s <= 0 ? 0 : 2 / (s * sqrt(E2(s * s, M))));
  return hubbleTime(M.H) * simpson(f, sqrt(a1), sqrt(a2), n);
}
export const ageAt = (a, M) => timeBetween(0, a, M);
/** The same by stepping ln a. */
export function ageCheck(a, M, n = 1500) {
  const a0 = a * 1e-7;
  const lead = 1 / sqrt(E2(a0, M)) / ((M.r || 0) / a0 > M.m ? 2 : 1.5);
  const h = log(a / a0) / n;
  let t = [lead];
  for (let i = 0; i < n; i++) t = rk4((x) => [1 / sqrt(E2(a0 * exp(x), M))], i * h, t, h);
  return hubbleTime(M.H) * t[0];
}
/** Flat, matter and dark energy only: the age in closed form. */
export const ageFlat = (H, m) => (hubbleTime(H) * 2 * asinh(sqrt((1 - m) / m))) / (3 * sqrt(1 - m));

/** Comoving distance to redshift z, in Mpc. */
export function comoving(z, M, n = 600) {
  const f = (s) => 2 / (s ** 3 * sqrt(E2(s * s, M)));
  return (C_KMS / M.H) * simpson(f, sqrt(1 / (1 + z)), 1, n);
}
/** The same by letting light run: dx = c dt / a, stepped in ln a. */
export function comovingCheck(z, M, n = 1200) {
  const h = log(1 + z) / n;
  let x = [0];
  for (let i = 0; i < n; i++) x = rk4((u) => [exp(u) / sqrt(E2(exp(-u), M))], i * h, x, h);
  return (C_KMS / M.H) * x[0];
}
/** Comoving distance corrected for curved space: it sets how big an angle looks and how far light has spread. */
export function across(z, M, from = comoving) {
  const d = from(z, M);
  const k = curvatureShare(M);
  const R = C_KMS / M.H / sqrt(abs(k) || 1);
  if (abs(k) < 1e-9) return d;
  return k > 0 ? R * sinh(d / R) : R * sin(d / R);
}
export const luminosityDistance = (z, M, from) => (1 + z) * across(z, M, from);
export const angularDistance = (z, M, from) => across(z, M, from) / (1 + z);
/** Distance modulus: how many magnitudes dimmer than from 10 pc. */
export const modulus = (Mpc) => 5 * log10(Mpc * 1e5);
export const ARCSEC = 180 * 3600 / PI;
/** The angle in arcseconds of something `kpc` wide at redshift z. */
export const angleOf = (kpc, z, M, from) => ((kpc / 1000) / angularDistance(z, M, from)) * ARCSEC;

/** Slowing (positive) or speeding up (negative) now. */
export const slowing = ({ m, r = 0, L = 0 }) => m / 2 + r - L;
/** What becomes of a model: does it turn round, did it ever start, and is it speeding up? */
export function destiny(M) {
  const grid = (a) => E2(a, M);
  let turn = null;
  for (let u = 0; u < 7; u += 0.004) if (grid(exp(u)) <= 0) { turn = bisect(grid, exp(u - 0.004), exp(u)); break; }
  let bounce = null;
  for (let u = 0; u > -9; u -= 0.004) if (grid(exp(u)) <= 0) { bounce = bisect(grid, exp(u), exp(u + 0.004)); break; }
  const q = slowing(M);
  const k = curvatureShare(M);
  return { turn, bounce, q, k, shape: abs(k) < 0.005 ? 'flat' : k < 0 ? 'closed' : 'open' };
}
/** The history of the scale factor by stepping Newton's second law for it. Times in Gyr from now. */
export function history(M, { back = 1, ahead = 2, steps = 400 } = {}) {
  const tH = hubbleTime(M.H);
  const f = (t, [a, v]) => [v, -(M.r || 0) / a ** 3 - M.m / 2 / a ** 2 + (M.L || 0) * a];
  const go = (dir, span) => {
    const out = [];
    let y = [1, 1];
    let t = 0;
    while (t < span) {
      const h = min(span / steps, 0.02 * y[0] / max(abs(y[1]), 0.05) + 1e-5);
      y = rk4(f, t, y, dir * h);
      t += h;
      if (!(y[0] > 0.004) || y[0] > 60) break;
      out.push([dir * t * tH, y[0]]);
    }
    return out;
  };
  return { past: go(-1, back).reverse(), future: go(1, ahead) };
}
/** Age by the stepped history: where the past reaches zero size. */
export function ageByHistory(M) {
  const { past } = history(M, { back: 6, steps: 6000 });
  if (!past.length || past[0][1] > 0.02) return Infinity;
  const [t, a] = past[0];
  return -t + ageAt(a, M);
}

/* ---- Newton's ball ---- */
/** An expanding ball with its density as a share of the critical one. The energy of its edge decides. Radius 1 and time 1/H now. */
export function ball({ omega }) {
  const energy = (1 - omega) / 2; // of a unit mass at the edge, in units of (HR)²
  const top = omega > 1 ? omega / (omega - 1) : Infinity;
  const M = { H: 1, m: omega, r: 0, L: 0 };
  // Closed form for the age by the cycloid, and its open and flat partners.
  let age = 2 / 3;
  if (omega > 1 + 1e-6) {
    const th = acos(2 / omega - 1);
    age = (omega / (2 * (omega - 1) ** 1.5)) * (th - sin(th));
  } else if (omega < 1 - 1e-6 && omega > 0) {
    const th = Math.acosh(2 / omega - 1);
    age = (omega / (2 * (1 - omega) ** 1.5)) * (sinh(th) - th);
  }
  const crunch = omega > 1 + 1e-6 ? (PI * omega) / (omega - 1) ** 1.5 : Infinity;
  const ageCheckValue = simpson((s) => (s <= 0 ? 0 : 2 / (s * sqrt(E2(s * s, M)))), 0, 1, 600);
  return { energy, top, age, crunch, gap: off(age, ageCheckValue) };
}

/* ---- What fills it ---- */
/** Shares, rate, age and temperature when distances are `a` times today's. */
export function contents(a, M = STANDARD) {
  const total = E2(a, M);
  const now = criticalDensity(M.H);
  const r = M.r / a ** 4;
  const m = M.m / a ** 3;
  const L = M.L;
  return { a, z: 1 / a - 1, r: r / total, m: m / total, L: L / total, rho: { r: r * now, m: m * now, L: L * now }, total: total * now, H: M.H * sqrt(total), T: 2.7255 / a, age: ageAt(a, M), ageCheck: ageCheck(a, M) };
}
export const equality = (M = STANDARD) => ({ light: M.r / M.m, dark: (M.m / M.L) ** (1 / 3), faster: (M.m / (2 * M.L)) ** (1 / 3) });

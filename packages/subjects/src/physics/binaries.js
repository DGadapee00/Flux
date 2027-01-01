/**
 * Stars in pairs: eclipses, gas that crosses over, and the last turns of two dead stars.
 * Units: Suns (mass, radius, light), days, kelvins. Gravitational waves use SI. Each number has a second route.
 */
const { PI, sqrt, log, acos, cbrt } = Math;
export const SUN_TIME = 4.92549e-6; // GM/c³ of the Sun, in seconds
const LIGHT = 299792.458; // km/s
const T_SUN = 5772;
/** Distance between two stars in solar radii, from their masses and the days of one turn. */
export const separation = (M, days) => cbrt(M * (days / 365.25) ** 2) * 215.032;

/** Shared area of two discs of radius a and b whose centres are z apart. */
export function overlap(a, b, z) {
  if (z >= a + b) return 0;
  if (z <= Math.abs(a - b)) return PI * Math.min(a, b) ** 2;
  const p = acos((z * z + a * a - b * b) / (2 * z * a));
  const q = acos((z * z + b * b - a * a) / (2 * z * b));
  return a * a * p + b * b * q - 0.5 * sqrt((-z + a + b) * (z + a - b) * (z - a + b) * (z + a + b));
}
/** The same by cutting the smaller disc into thin strips. */
export function overlapByStrips(a, b, z, n = 4000) {
  const r = Math.min(a, b); const R = Math.max(a, b); let s = 0;
  for (let i = 0; i < n; i++) {
    const y = -r + (2 * r * (i + 0.5)) / n; if (Math.abs(y) > R) continue;
    const h = sqrt(r * r - y * y); const H = sqrt(R * R - y * y);
    s += Math.max(0, Math.min(h, z + H) - Math.max(-h, z - H)) * ((2 * r) / n);
  }
  return s;
}
/** Light of the pair at a place in the orbit. Phase 0 puts star 2 in front of star 1. */
export function seen({ R1, R2, T1, T2, a, tilt, phase }) {
  const th = 2 * PI * phase; const ci = Math.cos((tilt * PI) / 180); const si = sqrt(1 - ci * ci);
  const x = a * Math.sin(th); const y = -a * ci * Math.cos(th); const depth = a * si * Math.cos(th);
  const z = Math.hypot(x, y); const hid = overlap(R1, R2, z);
  const [f1, f2] = [(T1 / T_SUN) ** 4, (T2 / T_SUN) ** 4];
  const [L1, L2] = [R1 * R1 * f1, R2 * R2 * f2];
  const light = L1 + L2 - ((depth > 0 ? f1 : f2) * hid) / PI;
  return { x, y, z, front: depth > 0 ? 2 : 1, hid, L1, L2, light: light / (L1 + L2) };
}
export function eclipse(s) {
  const now = seen(s);
  const first = 1 - seen({ ...s, phase: 0 }).light; const second = 1 - seen({ ...s, phase: 0.5 }).light;
  const zs = s.a * Math.cos((s.tilt * PI) / 180);
  const lasts = zs < s.R1 + s.R2 ? (Math.asin(Math.min(1, sqrt((s.R1 + s.R2) ** 2 - zs * zs) / (s.a * Math.sin((s.tilt * PI) / 180)))) / PI) : 0;
  const other = overlapByStrips(s.R1, s.R2, now.z, 1500);
  return { ...now, first, second, lasts, grazes: 90 - (Math.asin((s.R1 + s.R2) / s.a) * 180) / PI, gap: Math.abs(other - now.hid) / (PI * Math.min(s.R1, s.R2) ** 2) };
}

/** Eggleton's formula for the size of a star's own ground, as a share of the separation. q = this star over the other. */
export const lobe = (q) => { const c = cbrt(q); return (0.49 * c * c) / (0.6 * c * c + log(1 + c)); };
/** The pull and spin of the pair, per unit GM of both over a. Star 1, of mass share m, is at 0 and star 2 at 1. */
export const pot = (m, x, y, z = 0) => -m / Math.hypot(x, y, z) - (1 - m) / Math.hypot(x - 1, y, z) - 0.5 * ((x - (1 - m)) ** 2 + y * y);
/** The balance point between the stars, as a share of the separation from star 1. */
export function balancePoint(m) {
  let [lo, hi] = [1e-4, 1 - 1e-4];
  for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2; if (m / (x * x) - (1 - m) / (1 - x) ** 2 - (x - (1 - m)) > 0) lo = x; else hi = x; }
  return lo;
}
/** Edge of star 1's lobe in a direction (unit vector), by halving. */
export function edge(m, ux, uy, uz = 0, level = pot(m, balancePoint(m), 0)) {
  let [lo, hi] = [1e-4, balancePoint(m)];
  for (let i = 0; i < 40; i++) { const r = (lo + hi) / 2; if (pot(m, r * ux, r * uy, r * uz) < level) lo = r; else hi = r; }
  return lo;
}
/** The radius of a ball with the lobe's volume, by adding up cones. */
export function lobeByVolume(q, n = 60) {
  const m = q / (1 + q); const level = pot(m, balancePoint(m), 0); let v = 0;
  for (let i = 0; i < n; i++) { const c = -1 + (2 * (i + 0.5)) / n; const s = sqrt(1 - c * c); for (let j = 0; j < n; j++) { const f = (PI * (j + 0.5)) / n; v += edge(m, c, s * Math.cos(f), s * Math.sin(f), level) ** 3; } }
  return cbrt(v / (n * n));
}
export function roche({ M1, M2, a, R }) {
  const q = M1 / M2; const room = lobe(q) * a; const m = M1 / (M1 + M2);
  const days = 365.25 * sqrt((a / 215.032) ** 3 / (M1 + M2));
  return { q, m, room, fill: R / room, spills: R >= room * 0.995, other: lobe(1 / q) * a, L1: balancePoint(m) * a, days, widens: q < 1, gap: Math.abs(separation(M1 + M2, days) / a - 1) };
}
/** The separation after a mass dm has moved from star 1 to star 2, with none lost: a·(M1·M2)² stays the same. */
export const afterTransfer = (M1, M2, a, dm) => a * ((M1 * M2) / ((M1 - dm) * (M2 + dm))) ** 2;
export function transferBySteps(M1, M2, a, dm, n = 4000) { let [p, q, r] = [M1, M2, a]; const d = dm / n; for (let i = 0; i < n; i++) { const [u, v] = [p - d / 2, q + d / 2]; r += 2 * r * d * (1 / u - 1 / v); p -= d; q += d; } return r; }

/** The mass that sets the pace of a chirp, in Suns. */
export const chirpMass = (M1, M2) => (M1 * M2) ** 0.6 / (M1 + M2) ** 0.2;
/** Pitch of the waves in hertz, `left` seconds before the end. Waves come twice for each turn. */
export const pitch = (M1, M2, left) => (1 / PI) * (5 / (256 * left)) ** 0.375 * (chirpMass(M1, M2) * SUN_TIME) ** -0.625;
export const timeLeft = (M1, M2, f) => (5 / 256) * (PI * f) ** (-8 / 3) * (chirpMass(M1, M2) * SUN_TIME) ** (-5 / 3);
/** Distance between the two, in km, when the waves have this pitch. */
export const gapAt = (M, f) => cbrt((M * SUN_TIME) / (PI * f) ** 2) * LIGHT;
/** Time left from the size of the orbit, by adding up the shrinking. */
export function timeBySteps(M1, M2, km, n = 2000) {
  const M = M1 + M2; const K = ((64 / 5) * M1 * M2 * M * SUN_TIME ** 3) * LIGHT ** 4; // da/dt = −K/a³, km
  let t = 0; for (let i = 0; i < n; i++) { const a = km * ((i + 0.5) / n); t += (a ** 3 / K) * (km / n); } return t;
}
export const pitchAtTouch = (M) => 1 / (6 ** 1.5 * PI * M * SUN_TIME);
export function chirp({ M1, M2, logLeft }) {
  const M = M1 + M2; const top = pitchAtTouch(M);
  const left = Math.max(10 ** logLeft, timeLeft(M1, M2, top));
  const f = pitch(M1, M2, left); const km = gapAt(M, f);
  return { M, pace: chirpMass(M1, M2), top, left, f, km, speed: (PI * f * km) / LIGHT, holes: [2, 2].map((k, i) => k * [M1, M2][i] * SUN_TIME * LIGHT), ended: 10 ** logLeft <= timeLeft(M1, M2, top), turns: (8 / 5) * f * left / 2, gap: Math.abs(timeBySteps(M1, M2, km) / left - 1) };
}

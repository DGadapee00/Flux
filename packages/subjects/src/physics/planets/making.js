/**
 * How planets are put together (AST 3113 unit 7).
 *
 * Disc. Temperature 280 K/√r (times L^¼). Solids: 7.1 g/cm² of rock at 1 AU, falling as r^(−3/2), and 30/7.1 times as
 * much where ice can form, below 170 K. These are the round numbers of Hayashi's disc.
 * Feeding. A body sweeps up what lies within 2√3 of its Hill radii on each side. It stops when its ring is empty:
 *   M = (4πB r²Σ)^(3/2) / (3M★)^(1/2).
 * Gathering. A passing rock is pulled in. All that aim within R√(1 + v_esc²/v²) hit.
 */
import { off } from './orbits.js';

const { PI, sqrt, max, abs, cbrt, hypot } = Math;
const G = 6.674e-11;
export const SUN_KG = 1.989e30;
export const EARTH_KG = 5.972e24;
export const AU_M = 1.496e11;
export const ICY = 170;
export const REACH = 2 * sqrt(3);
export const ICE_MORE = 30 / 7.1;

export const warmth = (r, L = 1) => (280 * L ** 0.25) / sqrt(r);
export const snowLine = (L = 1) => (280 / ICY) ** 2 * sqrt(L);
/** Solids in kg/m² (10 kg/m² is 1 g/cm²). */
export const solids = (r, rich = 1, L = 1) => 71 * rich * r ** -1.5 * (warmth(r, L) < ICY ? ICE_MORE : 1);
export function feeding({ r, rich = 1, L = 1, star = 1 }) {
  const sigma = solids(r, rich, L);
  const Ms = star * SUN_KG;
  const a = r * AU_M;
  const M = (4 * PI * REACH * a * a * sigma) ** 1.5 / sqrt(3 * Ms);
  // Grow it mouthful by mouthful until the ring it can reach holds no more.
  let m = EARTH_KG / 100;
  for (let i = 0; i < 200; i++) m = 2 * PI * a * sigma * 2 * REACH * a * cbrt(m / (3 * Ms));
  const hill = r * cbrt(M / (3 * Ms));
  return { r, T: warmth(r, L), sigma, icy: warmth(r, L) < ICY, line: snowLine(L), mass: M / EARTH_KG, reach: REACH * hill, hill, gap: off(M, m) };
}

/** Escape speed in km/s from a ball of R km and density rho. */
export const leave = (R, rho) => sqrt((8 * PI * G * rho) / 3) * R;
/** Path of a rock that comes from far off with speed v (units: body radii, and v in units of escape speed), aimed b to the side. */
export function pass(b, w, far = 14) {
  // Pull −1/(2r²) in these units, since v_esc² = 1 at r = 1.
  const e0 = (w * w) / 2;
  // The true hyperbola, with the energy and the turning of a rock from far off.
  const h = b * w;
  const k = 0.5; const ecc = sqrt(1 + (2 * e0 * h * h) / (k * k));
  const p = (h * h) / k;
  const pts = [];
  if (abs(b) < 1e-6) return { pts: [[-far, 0], [-1, 0]], near: 0, hit: true };
  // Angle from the near point, negative on the way in. The far way in lies along −x.
  const open = Math.acos(-1 / ecc);
  const near = p / (1 + ecc);
  const s = Math.sign(b);
  const turn = (f) => { const q = p / (1 + ecc * Math.cos(f)); const t = PI - (f + open); return [q * Math.cos(t), s * q * Math.sin(t)]; };
  const n = 160;
  for (let i = 1; i < n; i++) { const f = -open + (2 * open * i) / n; const [x, y] = turn(f); const q = hypot(x, y); if (q > far * 1.6) continue; if (q < 1) break; pts.push([x, y]); }
  return { pts, near, hit: near <= 1 };
}
/** The same passage stepped through time, for a check of the nearest point. */
export function nearBySteps(b, w) {
  let x = -400; let y = b; const r0 = hypot(x, y);
  // Speed and turning as from infinity.
  const v0 = sqrt(w * w + 1 / r0); const h = b * w; const ur = [x / r0, y / r0];
  const vt = h / r0; const vr = -sqrt(max(0, v0 * v0 - vt * vt));
  let vx = vr * ur[0] + vt * ur[1]; let vy = vr * ur[1] - vt * ur[0];
  let least = r0;
  for (let i = 0; i < 200000; i++) {
    const r = hypot(x, y); if (r < 0.02) return 0;
    const dt = 0.004 * r / sqrt(w * w + 1 / r);
    const k = (0.5 / r ** 3) * dt * 0.5;
    vx -= x * k; vy -= y * k; x += vx * dt; y += vy * dt;
    const q = hypot(x, y); const kk = (0.5 / q ** 3) * dt * 0.5; vx -= x * kk; vy -= y * kk;
    if (q > least) break; least = q;
  }
  return least;
}
export function gather({ R, v, rho = 3000, aim = 0 }) {
  const out = leave(R, rho);
  const w = v / out;
  const wide = sqrt(1 + 1 / (w * w));
  // Where the aim brings it: the near point, by a closed form and by steps.
  const edge = nearBySteps(wide, w);
  return { R, v, out, w, wide, times: wide * wide, aim, ...pass(aim, w), strike: sqrt(v * v + out * out), kg: (4 / 3) * PI * rho * (R * 1000) ** 3, gap: off(edge, 1) };
}

/** Heat from aluminium-26 in J for each kg of rock, if it forms t million years late. Aluminium is 1% of it. */
export const AL_SHARE = 5.2e-5;
export const AL_HALF = 0.717;
export const alHeat = (t, part = 0.01) => (part * AL_SHARE * 2 ** (-t / AL_HALF) * 3.1e6 * 1.602e-19) / (26 * 1.661e-27);

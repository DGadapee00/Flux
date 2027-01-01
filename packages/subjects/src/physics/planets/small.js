/**
 * Moons kneaded by tides, comets, and rocks that fall (AST 3113 unit 6).
 *
 * Tidal heat. A moon on an orbit that is a little oval is pulled more at its near point than at its far one. It bends and
 * warms: E = (21/2)(k₂/Q) n⁵R⁵e²/G. The check builds the tide on the moon's surface hour by hour from a true Kepler
 * orbit, and averages its square over the globe and the orbit.
 * Ice shell. Heat flows out through ice of conductivity 567/T, so the shell is 567 ln(T_sea/T_top)/F thick.
 * Comet. S(1 − A)/4r² = σT⁴ + L Z(T), with Z = P√(m/2πkT) and P the vapour pressure of ice.
 * Falling rock. Drag slows it. Past its strength it breaks, and the pieces spread as one flat cloud.
 */
import { off, place } from './orbits.js';
import { AMU, K, SIGMA, SUNLIGHT } from './air.js';

const { PI, sqrt, log, exp, sin, cos, max, min, abs } = Math;
const G = 6.674e-11;
const DAY = 86400;

/** The mean of e-sized tide squared, in units where the formula's number is 21/2. */
let NUMBER = 0;
function number() {
  if (NUMBER) return NUMBER;
  const e = 1e-4; const nt = 48; const nc = 24; const np = 24;
  const now = Array.from({ length: nt }, (_, i) => place(1, e, (2 * PI * i) / nt)).map(([x, y], i) => ({ r: Math.hypot(x, y), lag: Math.atan2(y, x) - (2 * PI * i) / nt }));
  let all = 0;
  for (let i = 0; i < nc; i++) {
    const c = -1 + (2 * (i + 0.5)) / nc; const s = sqrt(1 - c * c);
    for (let j = 0; j < np; j++) {
      const f = (2 * PI * (j + 0.5)) / np;
      const v = now.map((p) => { const u = s * cos(f - p.lag); return (1.5 * u * u - 0.5) / p.r ** 3; });
      const mean = v.reduce((a, b) => a + b, 0) / nt;
      all += (v.reduce((a, b) => a + (b - mean) ** 2, 0) / nt) * (2 / nc) * ((2 * PI) / np);
    }
  }
  NUMBER = (5 / (8 * PI)) * 2 * (all / (e * e));
  return NUMBER;
}
/** M of the planet in kg, a in thousand km, R in km, soft = k₂/Q, own = heat from its rock in W/m². */
export function kneaded({ M, a, e, R, soft, own = 0, top = 100, deep = 100 }) {
  const n = sqrt((G * M) / (a * 1e6) ** 3);
  const unit = (soft * (n * R * 1000) ** 5 * e * e) / G;
  const heat = 10.5 * unit;
  const area = 4 * PI * (R * 1000) ** 2;
  const tidal = heat / area;
  const flow = tidal + own;
  const ice = flow > 0 ? (567 * log(270 / top)) / flow / 1000 : Infinity;
  // The ice again, in thin layers from the top down.
  let T = top; let z = 0;
  if (flow > 0) { const k = 400; const d = (270 - top) / k; for (let i = 0; i < k; i++) { z += ((567 / (T + d / 2)) * d) / flow; T += d; } }
  return { a, e, R, days: (2 * PI) / n / DAY, heat, tidal, flow, ice, shell: min(ice, deep), sea: max(0, deep - ice), gap: max(off(10.5, number()), flow > 0 ? off(ice, z / 1000) : 0) };
}

/** Ice turning to gas: kg for each m² and second, at T kelvin. */
export const LIFT = 2.84e6;
export const vapour = (T) => 3.56e12 * exp(-6141.667 / T);
export const gasRate = (T) => vapour(T) * sqrt((18 * AMU) / (2 * PI * K * T));
export function warmIce(r, A = 0.04) {
  const inn = (SUNLIGHT * (1 - A)) / (4 * r * r);
  let [lo, hi] = [20, 400];
  for (let i = 0; i < 60; i++) { const T = (lo + hi) / 2; if (SIGMA * T ** 4 + LIFT * gasRate(T) > inn) hi = T; else lo = T; }
  return { T: lo, inn, Z: gasRate(lo) };
}
/** Comet: size R km across its middle to edge, share f of it active, on an orbit of nearest point q and shape e, at angle nu. */
export function comet({ q, e, nu, R, f }) {
  const r = (q * (1 + e)) / (1 + e * cos(nu));
  const { T, inn, Z } = warmIce(r);
  const gas = 4 * PI * (R * 1000) ** 2 * f * Z;
  // The balance again: let the ice warm step by step until it settles.
  let t = (inn / SIGMA) ** 0.25;
  for (let i = 0; i < 200; i++) { const over = SIGMA * t ** 4 + LIFT * gasRate(t) - inn; t -= over / (4 * SIGMA * t ** 3 + (LIFT * gasRate(t) * 6141.667) / (t * t)); }
  return { r, T, inn, Z, gas, x: r * cos(nu), y: r * sin(nu), share: (LIFT * Z) / inn, bare: (inn / SIGMA) ** 0.25, gap: max(off(T, t), off(Z, gasRate(t))) };
}

/** A rock of size L metres, v km/s, angle from the ground, density rho, strength MPa. Falls through Earth's air. */
const DEEP = 8000; // m, scale height
export const SEA = 1.225;
export const MEGATON = 4.184e15;
const run = ({ L, v, angle, rho, strength }, h, keep) => {
  const m0 = (PI / 6) * rho * L ** 3; const s = sin((angle * PI) / 180);
  let z = 100000; let u = v * 1000; let w = L / 2; let dw = 0; let m = m0; let broke = null;
  const track = []; let peak = { dep: 0, z: 0 };
  const E0 = 0.5 * m0 * u * u;
  const slope = (q) => { const air = SEA * exp(-q.z / DEEP); const p = air * q.u * q.u; const t = s * q.u; return { u: -(0.5 * 1.2 * PI * q.w ** 2 * p) / m / t, w: q.b ? q.dw / t : 0, dw: q.b && q.w < 4 * L ? (0.6 * (air / rho) * q.u * q.u) / q.w / t : 0 }; };
  while (z > 0) {
    if (!broke && SEA * exp(-z / DEEP) * u * u > strength * 1e6) broke = z;
    const q = { z, u, w, dw, b: broke }; const a = slope(q);
    const mid = slope({ z: z - h / 2, u: u * exp((a.u * h) / (2 * u)), w: w + (a.w * h) / 2, dw: dw + (a.dw * h) / 2, b: broke });
    const next = max(100, u * exp((mid.u * h) / (u * exp((a.u * h) / (2 * u)))));
    const dep = (0.5 * m * (u * u - next * next)) / E0 / (h / 1000);
    if (dep > peak.dep) peak = { dep, z: z - h / 2 };
    if (keep) track.push({ z: z / 1000, dep: max(0, dep), left: (u / (v * 1000)) ** 2, w });
    u = next; w = min(w + mid.w * h, 4 * L); dw += mid.dw * h; z -= h;
  }
  return { E0, m: m0, left: (u / (v * 1000)) ** 2, broke, peak, track };
};
export function fall(s) {
  const a = run(s, 50, true); const b = run(s, 25, false);
  const firm = run({ ...s, strength: Infinity }, 50, false).left;
  const lands = a.left > 0.3;
  return { ...s, kg: a.m, joules: a.E0, mt: a.E0 / MEGATON, left: a.left, lands, burst: lands ? 0 : a.peak.z / 1000, broke: a.broke === null ? null : a.broke / 1000, track: a.track, gap: max(abs(a.left - b.left), abs(a.peak.z - b.peak.z) / 1e5, firm > 1e-3 ? abs(sqrt(firm) - whole(s, 0)) : 0) };
}
/** How fast a rock that stays whole slows: the share of speed left at height z, in closed form (no pull). */
export const whole = ({ L, angle, rho }, z) => exp((-0.6 * 1.5 * SEA * DEEP * exp(-z / DEEP)) / (rho * L * sin((angle * PI) / 180)));

/** A push on a small moonlet: speed change in mm/s, and the change of its period in minutes. */
export const shove = ({ beta, m, v, M }) => (beta * m * v * 1e6) / M;

/**
 * Orbits round the Sun (AST 3113 unit 1). Distances in AU, times in days or years, speeds in km/s.
 *
 * Mars by sight lines: Mars is back at one point of its orbit every 686.98 days, while Earth is somewhere else.
 * Lines drawn from Earth on nights one Mars year apart all cross at that point. With a wrong Mars year they miss.
 *
 * Path: position from Kepler's equation, speed from energy, v² = GM(2/r − 1/a).
 *
 * Transfer: half an ellipse that touches both orbits.
 *
 * Second routes: the crossing by the law of sines, the speed by stepping the position in time, the trip by adding
 * up the time in each small angle at constant angular momentum.
 */
import { solveKepler } from '../../mechanics/kepler.js';

const { PI, sin, cos, tan, atan2, sqrt, hypot, abs, max } = Math;
export const TAU = 2 * PI;
export const AU_KM = 1.495978707e8;
export const MU = 1.32712440018e11; // km³/s², the Sun
export const DAY = 86400;
export const YEAR_DAYS = 365.25;
const RAD = PI / 180;
export const off = (a, b) => abs(a - b) / max(abs(a), abs(b), 1e-300);
export const turn = (x) => ((x % TAU) + TAU) % TAU;

/** J2000 orbits, flat. `lon` is the longitude of perihelion and `M0` the mean anomaly at the start, in degrees. */
export const EARTH = { a: 1.00000102, e: 0.0167086, lon: 102.947, M0: 358.617 };
export const MARS = { a: 1.52368055, e: 0.0934, lon: 336.079, M0: 19.412 };
export const years = (a) => a ** 1.5;
export const days = (a) => (TAU * sqrt((a * AU_KM) ** 3 / MU)) / DAY;
export const MARS_YEAR = days(MARS.a);

/** Position in AU at the mean anomaly M, perihelion along +x. */
export function place(a, e, M) {
  const { E } = solveKepler(turn(M), e);
  return [a * (cos(E) - e), a * sqrt(1 - e * e) * sin(E)];
}
export function where({ a, e, lon, M0 }, day) {
  const [x, y] = place(a, e, M0 * RAD + (TAU * day) / days(a));
  const [c, s] = [cos(lon * RAD), sin(lon * RAD)];
  return [c * x - s * y, s * x + c * y];
}

/** Where the line from P along u crosses the line from Q along w. Null when they are nearly side by side. */
export function crossing(P, u, Q, w) {
  const d = u[0] * w[1] - u[1] * w[0];
  if (abs(d) < 0.03) return null;
  const k = ((Q[0] - P[0]) * w[1] - (Q[1] - P[1]) * w[0]) / d;
  return [P[0] + k * u[0], P[1] + k * u[1]];
}
const unit = ([x, y]) => { const h = hypot(x, y); return [x / h, y / h]; };
const toward = (P, Q) => unit([Q[0] - P[0], Q[1] - P[1]]);

/** The crossing by the triangle: one side and the two angles at its ends. */
function bySines(P, u, Q, w) {
  const base = hypot(Q[0] - P[0], Q[1] - P[1]);
  const b = toward(P, Q);
  const A = atan2(b[0] * u[1] - b[1] * u[0], b[0] * u[0] + b[1] * u[1]);
  const B = atan2(b[0] * w[1] - b[1] * w[0], -b[0] * w[0] - b[1] * w[1]);
  const k = (base * sin(B)) / sin(A + B);
  return [P[0] + k * u[0], P[1] + k * u[1]];
}

/** Three nights, one guessed Mars year apart. */
export function nights(day, guess) {
  return [0, 1, 2].map((i) => {
    const t = day + i * guess;
    const [earth, mars] = [where(EARTH, t), where(MARS, t)];
    return { t, earth, look: toward(earth, mars) };
  });
}
/** How far from closed the three sight lines are, in AU: the largest gap between their crossings. Capped at 1. */
function missAt(day, guess) {
  const n = nights(day, guess);
  const X = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => crossing(n[i].earth, n[i].look, n[j].earth, n[j].look)).filter(Boolean);
  if (X.length < 2) return null;
  let most = 0;
  for (let i = 0; i < X.length; i++) for (let j = 0; j < i; j++) most = max(most, hypot(X[i][0] - X[j][0], X[i][1] - X[j][1]));
  return Math.min(1, most);
}
export function miss(guess) {
  let [s, n] = [0, 0];
  for (let i = 0; i < 90; i++) { const m = missAt(i * 7.7 + 1, guess); if (m !== null) { s += m; n++; } }
  return s / n;
}
/** The best pair of nights for a crossing at this date: the widest angle between two sight lines. */
function best(n) {
  const sharp = ([i, j]) => abs(n[i].look[0] * n[j].look[1] - n[i].look[1] * n[j].look[0]);
  return [[0, 1], [1, 2], [0, 2]].sort((p, q) => sharp(q) - sharp(p))[0];
}
export function sight(day, guess) {
  const n = nights(day, guess);
  const [i, j] = best(n);
  const at = crossing(n[i].earth, n[i].look, n[j].earth, n[j].look);
  return { nights: n, at, pair: [i, j] };
}
export function mars({ day, guess }) {
  const s = sight(day, guess);
  const n = s.nights;
  const [i, j] = s.pair;
  const other = s.at && bySines(n[i].earth, n[i].look, n[j].earth, n[j].look);
  const r = s.at ? hypot(...s.at) : null;
  return {
    ...s, r, truth: where(MARS, day), miss: miss(guess), dots: Array.from({ length: 23 }, (_, k) => sight(k * 30, guess).at),
    gap: s.at ? hypot(s.at[0] - other[0], s.at[1] - other[1]) / r : 0,
  };
}

/** Speed on an orbit of size a (AU) at distance r (AU), in km/s. */
export const speed = (r, a) => sqrt(MU * (2 / (r * AU_KM) - 1 / (a * AU_KM)));
export function path({ a, e, phase }) {
  const M = TAU * phase;
  const P = days(a);
  const at = place(a, e, M);
  const r = hypot(...at);
  const v = speed(r, a);
  const h = 1e-5;
  const [p, q] = [place(a, e, M - h), place(a, e, M + h)];
  const dt = ((2 * h) / TAU) * P * DAY;
  const step = [((q[0] - p[0]) * AU_KM) / dt, ((q[1] - p[1]) * AU_KM) / dt];
  // The area swept in a twelfth of the period, from thin triangles.
  let area = 0;
  let last = at;
  for (let i = 1; i <= 400; i++) { const now = place(a, e, M + (TAU * i) / 4800); area += (last[0] * now[1] - last[1] * now[0]) / 2; last = now; }
  const share = area / (PI * a * a * sqrt(1 - e * e));
  return { a, e, at, r, v, days: P, years: P / YEAR_DAYS, dir: unit(step), near: a * (1 - e), far: a * (1 + e), fast: speed(a * (1 - e), a), slow: speed(a * (1 + e), a), share, gap: max(off(v, hypot(...step)), off(share, 1 / 12)) };
}

/** A trip from a circle of r1 to a circle of r2, AU, on half an ellipse that touches both. */
export function transfer({ r1 = 1, r2 }) {
  const a = (r1 + r2) / 2;
  const [c1, c2] = [speed(r1, r1), speed(r2, r2)];
  const [v1, v2] = [speed(r1, a), speed(r2, a)];
  const trip = days(a) / 2;
  const [P1, P2] = [days(r1), days(r2)];
  // How far ahead of the ship's start the target must be when the ship leaves.
  const lead = 180 - (360 * trip) / P2;
  const wait = 1 / abs(1 / P1 - 1 / P2);
  // Second route: angular momentum from the two distances, then time = ∫ r² dθ / h.
  const [R1, R2] = [r1 * AU_KM, r2 * AU_KM];
  const h = sqrt((2 * MU * R1 * R2) / (R1 + R2));
  const e = abs(r2 - r1) / (r1 + r2);
  const p = (h * h) / MU;
  let t = 0;
  const n = 4000;
  for (let i = 0; i < n; i++) { const th = ((i + 0.5) * PI) / n; t += (p / (1 + e * cos(th))) ** 2 / h; }
  t *= PI / n / DAY;
  return { r1, r2, a, e, c1, c2, v1, v2, dv1: abs(v1 - c1), dv2: abs(c2 - v2), total: abs(v1 - c1) + abs(c2 - v2), trip, lead, wait, gap: max(off(v1, h / R1), off(v2, h / R2), off(trip, t)) };
}
/** Escape speed in km/s from a body of mass kg and radius km. */
export const escape = (kg, km) => sqrt((2 * 6.6743e-11 * kg) / (km * 1000)) / 1000;

/**
 * Active galaxies (AST 3303, unit 7): a disc of gas that feeds a black hole, a jet that seems to outrun light, and
 * the echo that weighs the hole. Newton's gravity, with the disc's inner edge set so that it gives off a tenth of mc².
 */
import { AU_KM, C_KMS, G_SI, L_SUN_W, M_P, M_SUN, SIGMA_T, YEAR_S, apart, simpson } from './galaxy-units.js';
import { horizon } from './galaxy-center.js';

const { PI, sqrt, sin, cos, acos, abs, max } = Math;
const C = C_KMS * 1e3;
const SB = 5.670374e-8;
/** Share of mc² that the falling gas gives off as light. */
export const YIELD = 0.1;
/** Inner edge of the disc in horizon radii: half the gravity's energy there, GM/2r, is a tenth of c². */
export const INNER = 2.5;
/** The most light, W for each Sun of mass, before light pushes the gas away. */
export const LIMIT = (4 * PI * G_SI * M_SUN * M_P * C) / SIGMA_T;
export const LIMIT_SUNS = LIMIT / L_SUN_W;
/** Light, W, from D Suns of gas a year. */
export const shine = (D) => (YIELD * D * M_SUN * C * C) / YEAR_S;
/** Disc temperature, K, at x horizon radii. */
export function heat(M, D, x) {
  if (x <= INNER) return 0;
  const r = x * horizon(M) * 1e3;
  return ((3 * G_SI * M * M_SUN * D * M_SUN) / YEAR_S / (8 * PI * SB * r ** 3) * (1 - sqrt(INNER / x))) ** 0.25;
}
/** Years for a hole at a share f of the limit to grow by e: it keeps nine tenths of what falls in. */
export const folding = (f) => ((YIELD / (1 - YIELD)) * M_SUN * C * C) / (f * LIMIT) / YEAR_S;
export function feed({ logM, logD }) {
  const [M, D] = [10 ** logM, 10 ** logD];
  const L = shine(D);
  const rs = horizon(M);
  const f = L / (LIMIT * M);
  // The disc is hottest at 49/36 of its inner edge.
  const top = (INNER * 49) / 36;
  const T = heat(M, D, top);
  // Again: add up what each ring gives off, both faces, out to where the rest is known.
  const far = 4000;
  const g = (l) => { const x = INNER * Math.exp(l); return 2 * SB * heat(M, D, x) ** 4 * 2 * PI * (x * rs * 1e3) ** 2; };
  const tail = (1.5 * INNER) / far;
  const sum = simpson(g, 0, Math.log(far / INNER), 1200) / (1 - tail);
  return { M, D, L, suns: L / L_SUN_W, f, rs, au: rs / AU_KM, T, peak: top, wave: 2.898e6 / T, fold: folding(f), hours: (rs * 1e3) / C / 3600, gap: apart(L, sum) };
}

/** Speed across the sky, in units of c, of a blob at b of light speed, at an angle th degrees from our line of sight. */
export const across = (b, th) => { const a = (th * PI) / 180; return (b * sin(a)) / (1 - b * cos(a)); };
export function jet({ b, th }) {
  const a = (th * PI) / 180;
  const g = 1 / sqrt(1 - b * b);
  const seen = across(b, th);
  // Again: two flashes a year apart, each timed to an eye far away.
  const D = 1e6;
  const eye = (t) => { const [x, y] = [b * t * cos(a), b * t * sin(a)]; const [p, q] = [D - x, y]; return { at: t - x + (q * q) / (p + sqrt(p * p + q * q)), y: y / (1 - x / D) }; };
  const [u, v] = [eye(0), eye(1)];
  return { b, th, g, seen, best: (acos(b) * 180) / PI, most: g * b, shift: 1 / (g * (1 - b * cos(a))), back: 1 / (g * (1 + b * cos(a))), wait: 1 - b * cos(a), gap: apart(seen, (v.y - u.y) / (v.at - u.at)) };
}

/** A round value for how the cloud's shape enters the weighing. */
export const FORM = 4;
const WAVES = [[1.1, 640, 0.9], [0.8, 260, 2.1], [0.5, 110, 4.4], [0.35, 45, 1.2]];
/** Light of the disc on day t, about its mean. */
export const flicker = (t) => WAVES.reduce((s, [a, p, q]) => s + a * sin((2 * PI * t) / p + q), 0);
/** Light of the clouds: a shell sends each flash back spread evenly from no delay to twice R/c. */
export const answer = (t, lag) => WAVES.reduce((s, [a, p, q]) => { const k = (PI * 2 * lag) / p; return s + a * (k ? sin(k) / k : 1) * sin((2 * PI * (t - lag)) / p + q); }, 0);
export function echo({ lag, v }) {
  const R = (lag * 86400 * C_KMS) / AU_KM; // AU
  const M = (FORM * R * AU_KM * 1e3 * (v * 1e3) ** 2) / G_SI / M_SUN;
  // Again: walk over the shell, time each patch's detour, and find the lap of a cloud there.
  const mean = simpson((m) => ((1 - m) * lag) / 2, -1, 1, 20);
  const lap = (2 * PI * mean * 86400 * C_KMS) / v;
  const again = (FORM * 4 * PI * PI * (mean * 86400 * C) ** 3) / (G_SI * M_SUN * lap * lap);
  return { lag, v, R, M, rs: horizon(M) / AU_KM, lap: lap / YEAR_S, gap: max(apart(M, again), abs(answer(50, lag) - simpson((d) => flicker(50 - d) / (2 * lag), 0, 2 * lag, 600)) / 10) };
}
/** Mass of a galaxy's black hole from the spread of its stars' speeds. */
export const fromSpread = (s) => 3.1e8 * (s / 200) ** 4;

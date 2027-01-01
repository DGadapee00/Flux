/**
 * The Milky Way from inside (AST 3303, unit 1): how far starlight carries through dust, where the globular clusters
 * are centered, and how a star's motion shows on the sky. Each number has a second route, in `gap` or in the tests.
 */
import { ARCSEC, AU_KM, PC_KM, YEAR_S, apart, bisect } from './galaxy-units.js';

const { LN10, PI, log10, log, exp, sqrt, hypot, sin, cos, atan2 } = Math;

/** Magnitude seen, for absolute magnitude M at d kpc through A magnitudes of dust per kpc. */
export const seen = (M, d, A) => M + 5 * log10(d * 100) + A * d;

/** Lambert's W for x > 0: the w with w·eʷ = x. */
export function lambert(x) {
  let w = x > 3 ? log(x) - log(log(x)) : x / (1 + x);
  for (let i = 0; i < 40; i++) {
    const e = exp(w);
    const f = w * e - x;
    w -= f / (e * (w + 1) - ((w + 2) * f) / (2 * w + 2));
  }
  return w;
}
/** Distance in kpc at which a star of absolute magnitude M fades to magnitude m. */
export function reach(M, m, A) {
  const clear = 10 ** ((m - M - 10) / 5);
  if (A < 1e-9) return clear;
  const a = (A * LN10) / 5;
  return lambert(a * clear) / a;
}
export function sight({ M, m, A }) {
  const clear = reach(M, m, 0);
  const d = reach(M, m, A);
  const again = bisect((x) => seen(M, x, A) - m, 1e-5, 1e4, 120);
  return { M, m, A, d, clear, dust: A * d, left: 10 ** (-0.4 * A * d), ly: d * 3261.56, share: d / clear, gap: apart(d, again) };
}

/** Globular clusters: numbers fall as r^-3.5 from 2 to 40 kpc. Each has a partner opposite, so the middle is exact. */
const [NEAR, FAR] = [2, 40];
const P = 0.5;
const norm = (NEAR ** -P - FAR ** -P);
/** Share of clusters closer to the center than r. */
export const within = (r) => (r <= NEAR ? 0 : r >= FAR ? 1 : (NEAR ** -P - r ** -P) / norm);
export const CLUSTERS = (() => {
  const out = [];
  const n = 75;
  for (let i = 0; i < n; i++) {
    const r = (NEAR ** -P - norm * ((i * 29) % n + 0.5) / n) ** (-1 / P);
    const z = 1 - (2 * i + 1) / n;
    const a = i * PI * (3 - sqrt(5));
    const s = sqrt(1 - z * z);
    out.push([r * s * cos(a), r * s * sin(a), r * z], [-r * s * cos(a), -r * s * sin(a), -r * z]);
  }
  return out;
})();
/** Share of the clusters on the center's side of a Sun at distance d: a closed form for the smooth cloud. */
export function towardShare(d) {
  if (d <= NEAR) return 0.5 + 0.5 * d * (P / (P + 1)) * (NEAR ** (-P - 1) - FAR ** (-P - 1)) / norm;
  // Shells inside d are wholly on the far side. A shell of radius r > d has (1 + d/r)/2 of itself there.
  return within(d) + 0.5 * (1 - within(d)) + 0.5 * d * (P / (P + 1)) * (d ** (-P - 1) - FAR ** (-P - 1)) / norm;
}
/** The Sun sits at (d, 0). Longitude 0 points at the center. */
export function census({ d }) {
  const bins = Array(12).fill(0);
  let [toward, sx, sy] = [0, 0, 0];
  for (const [x, y] of CLUSTERS) {
    const [ahead, side] = [d - x, -y];
    sx += ahead; sy += side;
    if (ahead > 0) toward++;
    const l = atan2(side, ahead) * 180 / PI;
    bins[Math.min(11, Math.floor((l + 195) % 360 / 30))]++;
  }
  const n = CLUSTERS.length;
  const mean = hypot(sx, sy) / n;
  return { d, bins, toward, away: n - toward, n, mean, share: toward / n, smooth: towardShare(d), ly: d * 3261.56, gap: apart(mean, d) < 1e-9 || d === 0 ? 0 : apart(mean, d) };
}

/** km/s for one arcsecond a year at one parsec. */
export const KAPPA = AU_KM / YEAR_S;
/** Where a star at d pc, moving at vt across and vr away (km/s), is seen after t years, in arcseconds. */
export function track({ d, vt, vr }, t) {
  const move = YEAR_S / PC_KM;
  const line = d + vr * t * move;
  const wob = (AU_KM / PC_KM);
  return [((vt * t * move - wob * sin(2 * PI * t)) / line) * ARCSEC, ((-wob * 0.5 * cos(2 * PI * t)) / line) * ARCSEC];
}
export function motion({ d, vt, vr }) {
  const mu = vt / (KAPPA * d);
  const p = 1 / d;
  const v = hypot(vt, vr);
  // Watch the sky for a year, and for half a year at the widest sideways swing.
  const drift = Math.abs(track({ d, vt, vr }, 1)[0] - track({ d, vt, vr }, 0)[0]);
  const swing = Math.abs(track({ d, vt: 0, vr: 0 }, 0.25)[0] - track({ d, vt: 0, vr: 0 }, 0.75)[0]) / 2;
  return { d, vt, vr, mu, p, v, ly: d * 3.26156, moon: mu > 0 ? 1800 / mu : Infinity, shift: (656.28 * vr) / 299792.458, gap: Math.max(Math.abs(mu - drift) / Math.max(mu, 1e-3), apart(p, swing)) };
}

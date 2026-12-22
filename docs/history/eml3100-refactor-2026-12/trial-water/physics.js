/**
 * Water as one surface: pressure over specific volume and temperature, from ice-cold liquid to steam
 * at 600 °C, through the critical point. Units: K, MPa, m³/kg, kJ/kg, kJ/(kg·K).
 *
 * The course library covers IF97 regions 1, 2 and 4. Region 3, around the critical point, is here:
 * IAPWS R7-97(2012), Eq. 28 and Table 30. The tests check it against the release's own table, against
 * regions 1, 2 and 4 where they meet, and by equal areas.
 */
import { P_13, P_CRIT, R_WATER, T_13, T_B23_MAX, T_CRIT, pB23, psat, region1Raw, region2Raw, tsat } from '@flux/subjects/thermo/if97.js';

export { P_CRIT, T_CRIT };
export const V_CRIT = 1 / 322;
export const C0 = 273.15;

const N1 = 1.0658070028513;
const R3 = [
  [0, 0, -15.732845290239], [0, 1, 20.944396974307], [0, 2, -7.6867707878716], [0, 7, 2.6185947787954], [0, 10, -2.808078114862],
  [0, 12, 1.2053369696517], [0, 23, -0.0084566812812502], [1, 2, -1.2654315477714], [1, 6, -1.1524407806681], [1, 15, 0.88521043984318],
  [1, 17, -0.64207765181607], [2, 0, 0.38493460186671], [2, 2, -0.85214708824206], [2, 6, 4.8972281541877], [2, 7, -3.0502617256965],
  [2, 22, 0.039420536879154], [2, 26, 0.12558408424308], [3, 0, -0.2799932969871], [3, 2, 1.389979956946], [3, 4, -2.018991502357],
  [3, 16, -0.0082147637173963], [3, 26, -0.47596035734923], [4, 0, 0.0439840744735], [4, 2, -0.44476435428739], [4, 4, 0.90572070719733],
  [4, 26, 0.70522450087967], [5, 1, 0.10770512626332], [5, 3, -0.32913623258954], [5, 26, -0.50871062041158], [6, 0, -0.022175400873096],
  [6, 2, 0.094260751665092], [6, 26, 0.16436278447961], [7, 2, -0.013503372241348], [8, 26, -0.014834345352472], [9, 2, 0.00057922953628084],
  [9, 26, 0.0032308904703711], [10, 0, 0.000080964802996215], [10, 1, -0.00016557679795037], [11, 26, -0.000044923899061815],
];

/** Region 3 at temperature T and density rho, with no range check. */
export function region3(T, rho) {
  const d = rho / 322;
  const t = T_CRIT / T;
  let f = N1 * Math.log(d);
  let fd = N1 / d;
  let ft = 0;
  for (const [i, j, n] of R3) {
    const a = n * d ** i * t ** j;
    f += a;
    fd += (i * a) / d;
    ft += (j * a) / t;
  }
  const RT = R_WATER * T;
  return { T, p: (d * fd * RT * rho) / 1000, v: 1 / rho, u: RT * t * ft, h: RT * (t * ft + d * fd), s: R_WATER * (t * ft - f) };
}

const pick = ({ T, p, v, u, h, s }) => ({ T, p, v, u, h, s });
/** The rho in [lo, hi] with region 3 pressure p, where the pressure rises with density. */
function density(T, p, lo, hi) {
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (region3(T, mid).p < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const kept = new Map();
/** Saturated liquid f and vapour g at T, up to the critical point. */
export function sat(T) {
  if (kept.has(T)) return kept.get(T);
  const p = psat(Math.min(T, T_CRIT));
  let f;
  let g;
  if (T <= T_13) {
    f = pick(region1Raw(T, p));
    g = pick(region2Raw(T, p));
  } else {
    // Walk in from each side until the pressure passes the boiling pressure, then close in.
    let a = 640;
    while (a > 322 && region3(T, a).p > p) a -= 1;
    let b = 90;
    while (b < 322 && region3(T, b).p < p) b += 1;
    f = { ...region3(T, a > 322 ? density(T, p, a, a + 1) : 322), p };
    g = { ...region3(T, b < 322 ? density(T, p, b - 1, b) : 322), p };
  }
  const out = { T, p, f, g };
  if (kept.size > 4000) kept.clear();
  kept.set(T, out);
  return out;
}

const blend = (r, x) => ({ T: r.T, p: r.p, x, ...Object.fromEntries(['v', 'u', 'h', 's'].map((k) => [k, r.f[k] + x * (r.g[k] - r.f[k])])) });

/** One phase at temperature T and pressure p. `side` settles which phase on the boiling line itself. */
export function atTP(T, p, side = null) {
  const ps = T < T_CRIT ? psat(T) : Infinity;
  const liquid = T < T_CRIT && (side ? side === 'f' : p >= ps);
  if (T <= T_13) return pick(liquid ? region1Raw(T, p) : region2Raw(T, p));
  if (T > T_B23_MAX || p < pB23(T)) return pick(region2Raw(T, p));
  if (T >= T_CRIT) return region3(T, density(T, p, 60, 900));
  const r = sat(T);
  return region3(T, liquid ? density(T, p, 1 / r.f.v, 900) : density(T, p, 60, 1 / r.g.v));
}

/** The state at temperature T and specific volume v. Two phases inside the dome. */
export function atTv(T, v) {
  if (T < T_CRIT) {
    const r = sat(T);
    if (v >= r.f.v && v <= r.g.v) return blend(r, (v - r.f.v) / (r.g.v - r.f.v));
  }
  if (T > T_13 && T <= T_B23_MAX && v < region2Raw(T, pB23(T)).v) return region3(T, 1 / v);
  const liquid = T <= T_13 && v < sat(T).f.v;
  const raw = liquid ? region1Raw : region2Raw;
  let lo = liquid ? psat(T) : 1e-6;
  let hi = liquid ? 100 : T <= T_13 ? psat(T) : Math.min(100, pB23(Math.min(T, T_B23_MAX)));
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (raw(T, mid).v > v) lo = mid;
    else hi = mid;
  }
  return pick(raw(T, (lo + hi) / 2));
}

export const phase = (r) => (r.x > 0 && r.x < 1 ? 'mixture' : r.T >= T_CRIT && r.p >= P_CRIT ? 'supercritical' : r.T < T_CRIT && r.p >= psat(r.T) * (1 - 1e-9) && r.v < V_CRIT ? 'liquid' : 'vapour');

const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** Heat one kilogram at constant pressure from T0 to T1. `q` is the heat so far, which is the rise in h. */
export function isobar(p, T0, T1, n = 160) {
  let list;
  if (p < P_CRIT) {
    const Ts = tsat(p);
    const r = sat(Ts);
    list = [
      ...span(T0, Ts, n).slice(0, -1).map((T) => atTP(T, p, 'f')),
      ...span(0, 1, n).map((x) => ({ ...blend(r, x), p })),
      ...span(Ts, T1, n).slice(1).map((T) => atTP(T, p, 'g')),
    ];
  } else list = span(T0, T1, 3 * n).map((T) => atTP(T, p));
  return list.map((r) => ({ ...r, q: r.h - list[0].h }));
}

/** Heat one kilogram in a rigid tank of volume v. `q` is the rise in u. Stops at T1 or at pressure top. */
export function isochore(v, T0, T1, top = 50, n = 480) {
  const list = [];
  for (const T of span(T0, T1, n)) {
    const r = atTv(T, v);
    if (r.p > top) break;
    list.push(r);
  }
  return list.map((r) => ({ ...r, q: r.u - list[0].u }));
}

/** The state on a path after heat q, between the two nearest computed states. */
export function along(path, q) {
  let lo = 0;
  let hi = path.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid].q <= q) lo = mid;
    else hi = mid;
  }
  const [a, b] = [path[lo], path[hi]];
  const f = Math.min(1, Math.max(0, (q - a.q) / (b.q - a.q)));
  const mix = (k) => a[k] + f * (b[k] - a[k]);
  const two = (a.x ?? -1) >= 0 && (b.x ?? -1) >= 0;
  return { i: lo + f, T: mix('T'), p: mix('p'), v: mix('v'), u: mix('u'), h: mix('h'), s: mix('s'), q: mix('q'), ...(two ? { x: mix('x') } : {}) };
}

export { P_13, T_13, psat, tsat };

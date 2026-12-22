/**
 * Whole fluids: liquid, mixture, vapour and past the critical point, with one interface.
 *
 *   WATER   IAPWS-IF97 regions 1, 2, 3 and 4      273.15 K to 1073.15 K, to 100 MPa
 *   R134A   the Tillner-Roth and Baehr equation   200 K to 455 K, to 70 MPa
 *   AIR_REAL  gas only: `tp` gives v, for the compressibility factor
 *
 *   psat(T) tsat(p) sat(T)   sat gives { T, p, f, g }, each with v, u, h, s
 *   tp(T, p, side)           one phase. `side` 'f' or 'g' settles it on the boiling line itself
 *   tv(T, v)  ph(p, h)       two phases inside the dome, with their quality x
 *
 * SI base units throughout. Paths for heating, a rigid tank and an isotherm are at the end.
 */
import {
  P_13, P_CRIT, P_MAX, R_WATER, T_13, T_25, T_B23_MAX, T_CRIT, T_MIN, pB23, psat as psatMPa, region1Raw, region2Raw, tsat as tsatMPa,
} from './if97.js';
import { airReal, r134aRaw } from './helmholtz.js';
import { region3 } from './region3.js';

const KEYS = ['v', 'u', 'h', 's'];
const blend = (r, x) => ({ T: r.T, p: r.p, x, ...Object.fromEntries(KEYS.map((k) => [k, r.f[k] + x * (r.g[k] - r.f[k])])) });

/** Where an increasing f reaches `want`: false position, with a bisection whenever that stalls. */
function rise(f, want, lo, hi) {
  let [a, b] = [lo, hi];
  let [fa, fb] = [f(a) - want, f(b) - want];
  if (fa >= 0) return a;
  if (fb <= 0) return b;
  for (let i = 0; i < 120 && b - a > 4e-15 * Math.abs(b); i++) {
    const width = b - a;
    for (const m of [b - (fb * (b - a)) / (fb - fa), b - (fb * (b - a)) / (fb - fa) + 1e-12 * width]) {
      if (!(m > a && m < b)) continue;
      const fm = f(m) - want;
      if (fm === 0) return m;
      if (fm < 0) [a, fa] = [m, fm];
      else [b, fb] = [m, fm];
    }
    if (b - a > width / 2) {
      const m = (a + b) / 2;
      const fm = f(m) - want;
      if (fm < 0) [a, fa] = [m, fm];
      else [b, fb] = [m, fm];
    }
  }
  return (a + b) / 2;
}
const remember = (f) => {
  const kept = new Map();
  return (T) => {
    if (kept.has(T)) return kept.get(T);
    if (kept.size > 4000) kept.clear();
    const r = f(T);
    kept.set(T, r);
    return r;
  };
};

/** What every fluid gets once it can give `psat`, `tsat`, `sat`, `tp` and one-phase `tv1`. */
function complete(fl) {
  fl.tv = (T, v) => {
    if (T < fl.Tc) {
      const r = fl.sat(T);
      if (v >= r.f.v && v <= r.g.v) return blend(r, (v - r.f.v) / (r.g.v - r.f.v));
    }
    return fl.tv1(T, v);
  };
  fl.mix = (T, x) => blend(fl.sat(T), x);
  fl.ph = (p, h) => {
    if (p < fl.pc) {
      const r = fl.sat(fl.tsat(p));
      if (h >= r.f.h && h <= r.g.h) return { ...blend(r, (h - r.f.h) / (r.g.h - r.f.h)), p };
      return h < r.f.h ? fl.tp(rise((T) => fl.tp(T, p, 'f').h, h, fl.Tmin, r.T), p, 'f') : fl.tp(rise((T) => fl.tp(T, p, 'g').h, h, r.T, fl.Tmax), p, 'g');
    }
    return fl.tp(rise((T) => fl.tp(T, p).h, h, fl.Tmin, fl.Tmax), p);
  };
  return Object.freeze(fl);
}

// ---------------------------------------------------------------------------------------- water

const si = ({ T, p, v, u, h, s }) => ({ T, p: p * 1e6, v, u: u * 1e3, h: h * 1e3, s: s * 1e3 });
/** The density in [lo, hi] with region 3 pressure p, in MPa. */
const dense = (T, p, lo, hi) => rise((rho) => region3(T, rho).p, p, lo, hi);
const satWater = remember((T) => {
  const p = psatMPa(Math.min(T, T_CRIT));
  if (T <= T_13) return { T, p: p * 1e6, f: si(region1Raw(T, p)), g: si(region2Raw(T, p)) };
  // Walk in from each side until the pressure passes the boiling pressure, then close in.
  let a = 640;
  while (a > 322 && region3(T, a).p > p) a -= 1;
  let b = 90;
  while (b < 322 && region3(T, b).p < p) b += 1;
  return {
    T,
    p: p * 1e6,
    f: { ...si(region3(T, a > 322 ? dense(T, p, a, a + 1) : 322)), p: p * 1e6 },
    g: { ...si(region3(T, b < 322 ? dense(T, p, b - 1, b) : 322)), p: p * 1e6 },
  };
});

export const WATER = complete({
  id: 'water',
  name: 'water',
  R: R_WATER * 1e3,
  Tc: T_CRIT,
  pc: P_CRIT * 1e6,
  vc: 1 / 322,
  Tmin: T_MIN,
  Tmax: T_25,
  psat: (T) => psatMPa(T) * 1e6,
  tsat: (p) => tsatMPa(p / 1e6),
  sat: satWater,
  tp(T, pPa, side = null) {
    const p = pPa / 1e6;
    const liquid = T < T_CRIT && (side ? side === 'f' : p >= psatMPa(T));
    if (T <= T_13) return si(liquid ? region1Raw(T, p) : region2Raw(T, p));
    if (T > T_B23_MAX || p < pB23(T)) return si(region2Raw(T, p));
    if (T >= T_CRIT) return si(region3(T, dense(T, p, 60, 900)));
    const r = satWater(T);
    return si(region3(T, liquid ? dense(T, p, 1 / r.f.v, 900) : dense(T, p, 60, 1 / r.g.v)));
  },
  tv1(T, v) {
    if (T > T_13 && T <= T_B23_MAX && v < region2Raw(T, pB23(T)).v) return si(region3(T, 1 / v));
    const liquid = T <= T_13 && v < satWater(T).f.v;
    const raw = liquid ? region1Raw : region2Raw;
    const top = liquid ? P_MAX : T <= T_13 ? psatMPa(T) : Math.min(P_MAX, pB23(Math.min(T, T_B23_MAX)));
    // v falls as p rises, so search on −v.
    return si(raw(T, rise((p) => -raw(T, p).v, -v, liquid ? psatMPa(T) : 1e-9, top)));
  },
});

// --------------------------------------------------------------------------------------- R-134a

const eos = r134aRaw;
const zero = (() => {
  const { h, s } = eos.full(233.15, eos.boil(233.15)[0]);
  return { h, s };
})();
/** h and s are measured from saturated liquid at −40 °C, as refrigerant tables print them. */
const ref = (r) => ({ ...r, u: r.u - zero.h, h: r.h - zero.h, s: r.s - zero.s });
const satR = remember((T) => {
  if (T >= eos.Tc) {
    const c = { ...ref(eos.full(eos.Tc, 1 / eos.vc)), p: eos.pc };
    return { T: eos.Tc, p: eos.pc, f: c, g: c };
  }
  const [a, b] = eos.boil(T);
  const g = ref(eos.full(T, b));
  // Over the last half kelvin the boiling pressure runs straight to the critical one.
  const p = T <= eos.EDGE ? g.p : eos.pc - ((eos.Tc - T) / (eos.Tc - eos.EDGE)) * (eos.pc - satR(eos.EDGE).p);
  return { T, p, f: { ...ref(eos.full(T, a)), p }, g: { ...g, p } };
});

export const R134A = complete({
  id: 'r134a',
  name: 'R-134a',
  R: eos.R,
  Tc: eos.Tc,
  pc: eos.pc,
  vc: eos.vc,
  Tmin: 200,
  Tmax: 455,
  psat: (T) => satR(T).p,
  tsat: (p) => rise((T) => satR(T).p, p, 200, eos.Tc),
  sat: satR,
  tp(T, p, side = null) {
    if (T >= eos.Tc) return { ...ref(eos.full(T, eos.solve(T, p, 1e-6, 1700))), p };
    const r = satR(T);
    const liquid = side ? side === 'f' : p >= r.p;
    return { ...ref(eos.full(T, liquid ? eos.solve(T, p, 1 / r.f.v, 1700) : eos.solve(T, p, 1e-6, 1 / r.g.v))), p };
  },
  tv1: (T, v) => ref(eos.full(T, 1 / v)),
});

export const AIR_REAL = Object.freeze({ id: 'air', name: 'air', Tmin: 140, Tmax: 1000, ...airReal });

// ---------------------------------------------------------------------------------------- phases and paths

export const phaseOf = (fl, r) => {
  if (r.x > 0 && r.x < 1) return 'mixture';
  if (r.T >= fl.Tc && r.p >= fl.pc) return 'supercritical';
  return r.T < fl.Tc && r.v < fl.vc ? 'liquid' : 'vapour';
};

const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const from = (list, key) => list.map((r) => ({ ...r, q: r[key] - list[0][key] }));

/** Heat one kilogram at constant pressure. `q` is the heat so far: the rise in h. */
export function isobar(fl, p, T0, T1, n = 160) {
  if (p >= fl.pc) return from(span(T0, T1, 3 * n).map((T) => fl.tp(T, p)), 'h');
  const Ts = fl.tsat(p);
  if (Ts <= T0 || Ts >= T1) return from(span(T0, T1, 3 * n).map((T) => fl.tp(T, p)), 'h');
  const r = fl.sat(Ts);
  return from([
    ...span(T0, Ts, n).slice(0, -1).map((T) => fl.tp(T, p, 'f')),
    ...span(0, 1, n).map((x) => ({ ...blend(r, x), p })),
    ...span(Ts, T1, n).slice(1).map((T) => fl.tp(T, p, 'g')),
  ], 'h');
}

/** Heat one kilogram in a rigid tank of volume v. `q` is the rise in u. It stops at T1 or at `top` Pa. */
export function isochore(fl, v, T0, T1, { top = 5e7, n = 480 } = {}) {
  const list = [];
  for (const T of span(T0, T1, n)) {
    const r = fl.tv(T, v);
    const was = list.at(-1);
    // The step that leaves the dome does not land on its edge. Find the edge and put it in.
    if (was?.x !== undefined && r.x === undefined) {
      const side = was.x > 0.5 ? 'g' : 'f';
      let [a, b] = [was.T, Math.min(T, fl.Tc)];
      for (let i = 0; i < 60; i++) {
        const m = (a + b) / 2;
        if (side === 'g' ? fl.sat(m).g.v > v : fl.sat(m).f.v < v) a = m;
        else b = m;
      }
      const edge = { ...blend(fl.sat(a), side === 'g' ? 1 : 0), v };
      if (edge.T > was.T && edge.T < T) list.push(edge);
    }
    if (r.p > top) break;
    list.push(r);
  }
  return from(list, 'u');
}

/** Hold one kilogram at temperature T from pressure p0 to p1. `q` counts along the path, from 0 to 1. */
export function isotherm(fl, T, p0, p1, n = 160) {
  const logs = (a, b) => span(Math.log(a), Math.log(b), n).map(Math.exp);
  let list;
  const ps = T < fl.Tc ? fl.psat(T) : null;
  if (ps && (p0 - ps) * (p1 - ps) < 0) {
    const [first, last] = p0 < ps ? ['g', 'f'] : ['f', 'g'];
    const r = fl.sat(T);
    const v = logs(r[first].v, r[last].v);
    list = [
      ...logs(p0, ps).slice(0, -1).map((p) => fl.tp(T, p, first)),
      ...v.map((w) => blend(r, Math.min(1, Math.max(0, (w - r.f.v) / (r.g.v - r.f.v))))),
      ...logs(ps, p1).slice(1).map((p) => fl.tp(T, p, last)),
    ];
  } else list = logs(p0, p1).map((p) => fl.tp(T, p));
  return list.map((r, i) => ({ ...r, q: i / (list.length - 1) }));
}

/** The state where `key` reaches `value` on a path along which it only rises or only falls. */
export function along(path, key, value) {
  const up = path.at(-1)[key] >= path[0][key] ? 1 : -1;
  let lo = 0;
  let hi = path.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (up * path[mid][key] <= up * value) lo = mid;
    else hi = mid;
  }
  const [a, b] = [path[lo], path[hi]];
  const f = Math.min(1, Math.max(0, (value - a[key]) / (b[key] - a[key] || 1)));
  const at = (k) => a[k] + f * (b[k] - a[k]);
  const two = a.x !== undefined && b.x !== undefined;
  return { i: lo + f, T: at('T'), p: at('p'), v: at('v'), u: at('u'), h: at('h'), s: at('s'), q: at('q'), ...(two ? { x: at('x') } : {}) };
}

export { P_13 };

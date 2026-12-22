/**
 * Rigid bodies moving on the energy they are given, as runs in time (Hibbeler Ch 18).
 * A rolling body on a slope, a bar on a pin, a rod in two slots, and a machine rocking on one foot.
 * Each run is stepped from the equation of motion, θ'' = −V'(θ)/I, and never uses the energy equation. The
 * energies it reports come from the position and the speed, so their sum is a check on the stepping.
 * Pure functions, SI. Angles go in as degrees where a person gives them, and come out as radians.
 */
import { G } from './constants.js';
import { M_PER_IN } from '../convert.js';

const { PI, abs, acos, atan, atan2, cos, floor, hypot, max, min, sin, sqrt } = Math;
const DEG = PI / 180;
const DT = 1 / 1000;

/** θ'' = f(θ) by RK4 from (a, w) until `done(θ, ω)`, which gives the fraction of the last step to keep. */
export function step(f, a, w, done, most) {
  const list = [[a, w]];
  let last = 1;
  for (let i = 0; i * DT < most; i++) {
    const [k1, l1] = [w, f(a)];
    const [k2, l2] = [w + (DT / 2) * l1, f(a + (DT / 2) * k1)];
    const [k3, l3] = [w + (DT / 2) * l2, f(a + (DT / 2) * k2)];
    const [k4, l4] = [w + DT * l3, f(a + DT * k3)];
    const next = [a + (DT / 6) * (k1 + 2 * k2 + 2 * k3 + k4), w + (DT / 6) * (l1 + 2 * l2 + 2 * l3 + l4)];
    list.push(next);
    const u = done(next, [a, w]);
    [a, w] = next;
    if (u !== false) { last = u; break; }
  }
  const T = (list.length - 2 + last) * DT;
  return {
    T, list,
    /** Between steps, a cubic through both ends keeps the place and the speed smooth. */
    at(t) {
      const x = min(max(t, 0), T) / DT;
      const i = min(list.length - 2, floor(x));
      const u = x - i;
      const [[p, v], [q, z]] = [list[i], list[i + 1]];
      const h = (y0, m0, y1, m1) => (2 * u ** 3 - 3 * u * u + 1) * y0 + (u ** 3 - 2 * u * u + u) * DT * m0 + (3 * u * u - 2 * u ** 3) * y1 + (u ** 3 - u * u) * DT * m1;
      return [h(p, v, q, z), h(v, f(p), z, f(q))];
    },
  };
}
/** Where between two samples a value falls to zero. */
const cross = (a, b) => (a === b ? 1 : a / (a - b));

/** A run that goes out to where it stops and comes back the same way. */
function outAndBack(leg, turns) {
  const T = turns ? 2 * leg.T : leg.T;
  return { T, at: (t) => { const u = min(max(t, 0), T); if (u <= leg.T) return leg.at(u); const [a, w] = leg.at(T - u); return [a, -w]; } };
}
/** The first time a run passes an angle, in radians, on its way out. */
function firstTime(leg, a) {
  const L = leg.list;
  for (let i = 1; i < L.length; i++) {
    if ((L[i - 1][0] - a) * (L[i][0] - a) > 0) continue;
    let [lo, hi] = [(i - 1) * DT, min(i * DT, leg.T)];
    const up = leg.at(hi)[0] > leg.at(lo)[0];
    if ((leg.at(hi)[0] - a) * (leg.at(lo)[0] - a) > 1e-18) return null;
    for (let n = 0; n < 50; n++) { const m = (lo + hi) / 2; if (leg.at(m)[0] > a === up) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }
  return abs(L[0][0] - a) < 1e-9 ? 0 : null;
}

/**
 * A uniform bar let go from rest. `bar`: pinned at one end, θ from hanging, with a torsional spring κ that is
 * slack at `rest`. `slots`: its foot on the floor and its top in a wall slot, θ from the floor, with a spring k
 * from the corner to the foot, as long as the bar when slack. Heights are measured from the lowest place.
 */
export function fallRun({ mode, m, L, from, kappa = 0, rest = 0, k = 0, g = G, most = 14 }) {
  const slots = mode === 'slots';
  // About the pin, and about the instantaneous centre: a third of mL² both times.
  const I = (m * L * L) / 3;
  const a0 = from * DEG;
  const r0 = rest * DEG;
  const Vg = slots ? (a) => (m * g * L * sin(a)) / 2 : (a) => (m * g * L * (1 - cos(a))) / 2;
  const Vs = slots ? (a) => 0.5 * k * (L * (1 - cos(a))) ** 2 : (a) => 0.5 * kappa * (a - r0) ** 2;
  // In the slots the inertia about the moving centre is the same at every angle, so I θ'' = −V' holds there too.
  const f = slots ? (a) => -((m * g * L * cos(a)) / 2 + k * L * L * (1 - cos(a)) * sin(a)) / I : (a) => -((m * g * L * sin(a)) / 2 + kappa * (a - r0)) / I;
  const E = Vg(a0) + Vs(a0);
  const still = abs(f(a0)) < 1e-9;
  const way = Math.sign(f(a0)) || 1;
  const leg = still ? { T: 1, list: [[a0, 0], [a0, 0]], at: () => [a0, 0] } : step(f, a0, 0, ([a, w], [b, v]) => {
    if (slots && a <= 0) return cross(b, a);
    return v * way > 0 && w * way <= 0 ? cross(v, w) : false;
  }, most);
  const run = outAndBack(leg, !slots && !still);
  return {
    I, E, T: run.T, Vg, Vs, still, stop: leg.at(leg.T)[0],
    at(t) { const [theta, omega] = run.at(t); return { theta, omega, alpha: f(theta), Vg: Vg(theta), Vs: Vs(theta), K: 0.5 * I * omega * omega }; },
    timeAt: (deg) => firstTime(leg, deg * DEG),
  };
}

/**
 * A machine bumped on to one foot, by T₁ + V₁ = T₂ + V₂. h is the height of G above the feet, b its distance in from
 * the foot, kG the radius of gyration about G. θ is the tilt from upright, and G is over the foot at φ₀ = atan(b/h).
 */
export function tip({ m = 1, h, b, kG, w0, g = G }) {
  const r = hypot(b, h);
  const phi0 = atan2(b, h);
  const IOm = kG * kG + r * r;
  const dh = r - h;
  const omegaC = sqrt((2 * g * dh) / IOm);
  const tips = w0 > omegaC;
  const T0 = 0.5 * m * IOm * w0 * w0;
  return {
    r, phi0, IO: m * IOm, IOm, dh, omegaC, tips, T0, barrier: m * g * dh, margin: w0 / omegaC,
    // How high the bump's energy could lift G.
    lift: (IOm * w0 * w0) / (2 * g),
    thetaMax: tips ? phi0 : phi0 - acos(min(1, h / r + (IOm * w0 * w0) / (2 * g * r))),
    wTop: tips ? sqrt(w0 * w0 - omegaC * omegaC) : 0,
  };
}

/** The same machine in time: until it is back on both feet, or lies on its side at 90°. */
export function tipRun({ m = 1, h, b, kG, w0, g = G, most = 14 }) {
  const r = hypot(b, h);
  const phi0 = atan2(b, h);
  const IOm = kG * kG + r * r;
  const f = (a) => (-g * r * sin(phi0 - a)) / IOm;
  const leg = step(f, 0, w0, ([a, w], [c, v]) => (a >= PI / 2 ? cross(PI / 2 - c, PI / 2 - a) : w <= 0 ? cross(v, w) : false), most);
  const [end, left] = leg.at(leg.T);
  const tips = left > 1e-3 && end > phi0;
  const run = outAndBack(leg, !tips);
  return {
    phi0, tips, T: run.T, r,
    at(t) { const [theta, omega] = run.at(t); return { theta, omega, rise: r * cos(phi0 - theta) - h, K: 0.5 * m * IOm * omega * omega }; },
    timeAt: (deg) => firstTime(leg, deg * DEG),
  };
}

/** The least ω₀ that tips it, hunted for on the stepped motion alone. */
export function tipCritical(s) {
  let [lo, hi] = [0, 1];
  while (!tipRun({ ...s, w0: hi }).tips) hi *= 2;
  for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (tipRun({ ...s, w0: mid }).tips) hi = mid; else lo = mid; }
  return (lo + hi) / 2;
}

/** A body rolling from rest down a slope of tan θ = `slope`, D along it. k = I/(mR²) in all, and c is rolling resistance. */
export function rollRun({ k, slope, D, c = 0, g = G }) {
  const th = atan(slope);
  const a = max(0, g * (sin(th) - c * cos(th))) / (1 + k);
  const T = a > 0 ? sqrt((2 * D) / a) : Infinity;
  return { a, T, v: sqrt(2 * a * D), th, at(t) { const u = min(max(t, 0), T); return { x: 0.5 * a * u * u, v: a * u }; } };
}

/** A manual wheelchair and its rider, in SI, from a ramp's rise in inches and its run for each unit of rise. */
export const CHAIR = { frame: 15, rear: 12 * M_PER_IN, caster: 3 * M_PER_IN, casterM: 0.3 };
export function chairSpec({ rise, run, rider, mw, c }) {
  return {
    m: CHAIR.frame + rider,
    wheels: [
      // A spoked wheel keeps most of its mass at the rim: k = 0.9 R. A caster is a solid disk: k = R/√2.
      { n: 2, m: mw, R: CHAIR.rear, k: 0.9 * CHAIR.rear, name: 'rear wheels' },
      { n: 2, m: CHAIR.casterM, R: CHAIR.caster, k: CHAIR.caster / Math.SQRT2, name: 'casters' },
    ],
    H: rise * M_PER_IN, slope: 1 / run, c,
  };
}

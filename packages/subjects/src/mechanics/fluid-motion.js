/**
 * Frictionless flow (EML 3015): three kinds of line, a Pitot probe, a venturi, a siphon and a draining
 * tank. Our own derivations, SI units. Each has a second route and returns `gap`.
 */
import { bisect, simpson } from './fluid-rest.js';

const G = 9.81;
const { PI, abs, cos, max, min, sin, sqrt } = Math;
export const RHO_W = 998;
export const P_ATM = 101325;
export const P_VAP = 2340; // water at 20 °C
const area = (D) => (PI * D * D) / 4;

/**
 * Smoke from a chimney in a wind that blows at U along x and swings as V cos(2πt/T) across it. Each puff
 * keeps the speed it has at that moment. The streamlines are straight at every instant. A puff let go
 * at τ is at x = U(t − τ), y = (VT/2π)(sin(2πt/T) − sin(2πτ/T)).
 */
export function smoke({ U, V, T, t }) {
  const w = (2 * PI) / T;
  const at = (tau, when = t) => [U * (when - tau), (V / w) * (sin(w * when) - sin(w * tau))];
  const n = 2000;
  const dt = t / n;
  let [x, y] = [0, 0];
  for (let i = 0; i < n; i++) {
    const s = i * dt;
    x += U * dt;
    y += (V * dt * (cos(w * s) + 4 * cos(w * (s + dt / 2)) + cos(w * (s + dt)))) / 6;
  }
  const end = at(0);
  return { at, slope: (V * cos(w * t)) / U, end, swing: V / w, wave: U * T, gap: (abs(x - end[0]) + abs(y - end[1])) / max(U * t + V / w, 1e-9) };
}

/** Turbulent profile u = u₀(1 − r/R)^{1/n} in a round duct, and the height a Pitot probe shows in water. */
export const DUCT_R = 0.15;
export function pitot({ u0, r, n, rho = 1.2 }) {
  const u = (x) => u0 * max(0, 1 - abs(x) / DUCT_R) ** (1 / n);
  const here = u(r);
  const q = 0.5 * rho * here * here;
  const mean = (2 * n * n * u0) / ((n + 1) * (2 * n + 1));
  // s = (1 − r/R)^{1/n} takes the steep wall out of the integral.
  const sum = simpson((s) => u0 * s * 2 * (1 - s ** n) * n * s ** (n - 1), 0, 1);
  return { u, here, q, h: q / (RHO_W * G), mean, Q: mean * area(2 * DUCT_R), gap: abs(sum - mean) / mean };
}

/** The venturi's wall: radius along its length, x from 0 to 1, with the throat at 0.45. */
export function throat(x, D1, D2) {
  const ease = (s) => s * s * (3 - 2 * s);
  const k = x < 0.2 ? 0 : x < 0.4 ? ease((x - 0.2) / 0.2) : x < 0.5 ? 1 : x < 0.85 ? 1 - ease((x - 0.5) / 0.35) : 0;
  return D1 + (D2 - D1) * k;
}
/** Water in a level venturi. H1 is the height the water stands in a tube at the inlet. */
export function venturi({ Q, D1, D2, H1 }) {
  const V = (x) => Q / area(throat(x, D1, D2));
  const V1 = Q / area(D1);
  const V2 = Q / area(D2);
  const head = (x) => H1 + (V1 * V1 - V(x) ** 2) / (2 * G);
  const H2 = head(0.45);
  // Newton's law on a parcel: dp = −ρu du, summed along the cone.
  let p = H1 * RHO_W * G;
  const n = 4000;
  for (let i = 0; i < n; i++) {
    const [a, b] = [V((0.45 * i) / n), V((0.45 * (i + 1)) / n)];
    p -= (RHO_W * (a + b) * (b - a)) / 2;
  }
  return { V, head, V1, V2, H2, dh: H1 - H2, p2: H2 * RHO_W * G, pAbs: H2 * RHO_W * G + P_ATM, boils: H2 * RHO_W * G + P_ATM < P_VAP, gap: abs(p / (RHO_W * G) - H2) / max(1, H1) };
}

/**
 * A siphon over a tank's wall. The crest stands `up` above the surface and the end hangs `down` below it.
 * The losses are K V²/2g, spread evenly along the tube, with half of them before the crest.
 */
export function siphon({ up, down, K, D }) {
  const V = sqrt((2 * G * down) / (1 + K));
  const q = 0.5 * RHO_W * V * V;
  const crest = P_ATM - RHO_W * G * up - q * (1 + K / 2);
  // March along the tube at a trial speed. The right speed brings the pressure back to the air's at the end.
  const march = (v) => {
    const qq = 0.5 * RHO_W * v * v;
    let p = P_ATM - qq;
    let top = 0;
    const n = 200;
    for (let i = 0; i < n; i++) {
      const dz = i < n / 2 ? up / (n / 2) : -(up + down) / (n / 2);
      p -= RHO_W * G * dz + (qq * K) / n;
      if (i === n / 2 - 1) top = p;
    }
    return { end: p, top };
  };
  const v = bisect((x) => P_ATM - march(x).end, 0, 60);
  const maxUp = (P_ATM - P_VAP - q * (1 + K / 2)) / (RHO_W * G);
  return { V, Q: V * area(D), crest, maxUp, breaks: crest < P_VAP, ideal: sqrt(2 * G * down), gap: abs(v - V) / V + abs(march(v).top - crest) / P_ATM };
}

/**
 * A tank draining through a sharp hole. The jet leaves at √(2gh) and narrows to 0.61 of the hole.
 * h falls as √h = √h₀ − kt. The jet lands 2√(hy) out from a hole y above the floor.
 */
export const CD_HOLE = 0.61;
export function drain({ h0, y, d, D, t }) {
  const k = CD_HOLE * (d / D) ** 2 * sqrt(G / 2);
  const empty = sqrt(h0) / k;
  const level = (s) => max(0, sqrt(h0) - k * s) ** 2;
  const h = level(t);
  const V = sqrt(2 * G * h);
  const stop = min(t, 0.98 * empty);
  const n = 400;
  const dt = stop / n;
  const f = (x) => -CD_HOLE * (d / D) ** 2 * sqrt(2 * G * max(x, 0));
  let z = h0;
  for (let i = 0; i < n; i++) {
    const a = f(z);
    const b = f(z + (dt * a) / 2);
    const c = f(z + (dt * b) / 2);
    z += (dt * (a + 2 * b + 2 * c + f(z + dt * c))) / 6;
  }
  return { level, h, V, Q: CD_HOLE * area(d) * V, range: 2 * sqrt(h * y), fall: sqrt((2 * y) / G), empty, gap: abs(z - level(stop)) / h0 };
}

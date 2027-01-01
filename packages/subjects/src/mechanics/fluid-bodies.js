/**
 * Bodies in a stream (EML 3015): a falling sphere and a wing. Our own derivations, SI units.
 */
import { bisect, simpson } from './fluid-rest.js';
import { cd } from './spheredrag.js';

const G = 9.81;
const { PI, abs, max, min, sqrt } = Math;

export const AROUND = {
  air: { name: 'air', rho: 1.2, nu: 1.5e-5 },
  water: { name: 'water', rho: 998, nu: 1.0e-6 },
  glycerol: { name: 'glycerol', rho: 1260, nu: 1.12e-3 },
};
export const BALL = {
  water: { name: 'water', rho: 998 },
  sand: { name: 'sand', rho: 2650 },
  ice: { name: 'ice', rho: 917 },
  steel: { name: 'steel', rho: 7850 },
  foam: { name: 'foam', rho: 30 },
};
/**
 * A ball let go in a fluid settles at the speed where drag and buoyancy carry its weight. The second
 * route lets it fall from rest, with the fluid it pushes aside counted as half its own volume, until its
 * speed stops changing. Stokes' law is the slow limit.
 */
export function fall({ D, ball, fluid, V = 0 }) {
  const { rho, nu } = AROUND[fluid];
  const rs = BALL[ball].rho;
  const A = (PI * D * D) / 4;
  const vol = (PI * D ** 3) / 6;
  const net = (rs - rho) * G * vol;
  const size = abs(net);
  const drag = (v) => (v > 0 ? 0.5 * cd((v * D) / nu) * rho * v * v * A : 0);
  // Past the drag crisis two speeds can balance. A ball let go from rest stops at the first one.
  let hi = 1e-7;
  while (drag(hi) < size && hi < 1000) hi *= 1.02;
  const Vt = bisect((v) => drag(v) - size, hi / 1.02, hi, 60);
  const m = (rs + rho / 2) * vol;
  const tau = (m * Vt) / size;
  let v = 0;
  const dt = tau / 60;
  const path = [[0, 0]];
  const f = (x) => (size - drag(max(x, 0))) / m;
  for (let i = 1; i <= 1200; i++) {
    const a = f(v);
    const b = f(v + (dt * a) / 2);
    const c = f(v + (dt * b) / 2);
    v += (dt * (a + 2 * b + 2 * c + f(v + dt * c))) / 6;
    if (i <= 300 && i % 5 === 0) path.push([i * dt, v]);
  }
  const Re = (Vt * D) / nu;
  return { Vt, Re, cd: cd(Re), stokes: (abs(rs - rho) * G * D * D) / (18 * rho * nu), weight: rs * G * vol, lift: rho * G * vol, net, drag: drag(V), dragOf: drag, rises: net < 0, tau, path, gap: abs(v - Vt) / Vt };
}

/**
 * A wing of area S and aspect ratio AR. Lift rises with the angle of attack at 2πAR/(AR + 2) per radian,
 * up to a stall that the model rounds off. Drag is a constant part plus C_L²/(πeAR). The second route
 * adds up the lift of an elliptic wing strip by strip, ρVΓ dy.
 */
export function wing({ W, S, AR, alpha, V, rho = 1.2, flaps = false }) {
  const slope = (2 * PI * AR) / (AR + 2);
  const a0 = flaps ? -6 : -2;
  const stall = flaps ? 14 : 16;
  const most = slope * (((stall - a0) * PI) / 180);
  const cl = (al) => {
    if (al <= stall) return slope * (((al - a0) * PI) / 180);
    return max(0.55 * most, most * (1 - 0.09 * (al - stall)));
  };
  const cd0 = flaps ? 0.07 : 0.03;
  const e = 0.8;
  const CL = cl(alpha);
  const CD = cd0 + (CL * CL) / (PI * e * AR) + (alpha > stall ? 0.02 * (alpha - stall) : 0);
  const q = 0.5 * rho * V * V;
  const b = sqrt(AR * S);
  const g0 = (2 * V * S * CL) / (PI * b);
  const strips = simpson((t) => rho * V * g0 * Math.cos(t) * (b / 2) * Math.cos(t), -PI / 2, PI / 2);
  const L = q * S * CL;
  return { CL, CD, L, D: q * S * CD, cl, stall, most, b, stalled: alpha > stall, level: CL > 0 ? sqrt((2 * W) / (rho * S * CL)) : Infinity, slowest: sqrt((2 * W) / (rho * S * most)), glide: CL / CD, up: L / W, gap: abs(strips - L) / max(abs(L), 1e-9) };
}
export const keep = (v, lo, hi) => min(hi, max(lo, v));

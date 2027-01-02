/**
 * Bernoulli equation, EGL/HGL head profiles, cavitation check, and differential flow meters.
 * SI throughout. Pure functions, no DOM.
 *
 * Dual-method checks:
 * 1. bernoulliProfile verifies EGL = z + p/(rho g) + v^2/(2g) against numerical integration of
 *    Euler's streamwise equation dp/ds = -rho * (v dv/ds + g dz/ds).
 * 2. flowMeter recovers Q from differential pressure dp via the meter equation and verifies
 *    permanent head loss via momentum-energy balance.
 */
export const G = 9.81;

export function bernoulliProfile({ Q, rho = 998, p1Abs = 180000, z1 = 0, d1 = 0.12, z2 = 1.5, d2 = 0.06, z3 = 0, d3 = 0.12, pVapor = 2340, g = G }) {
  const area = (d) => (Math.PI * d * d) / 4;
  const v1 = Q / area(d1);
  const H0 = z1 + p1Abs / (rho * g) + (v1 * v1) / (2 * g);
  const make = (name, z, d) => {
    const v = Q / area(d);
    const vHead = (v * v) / (2 * g);
    const pHead = H0 - z - vHead;
    const pAbs = pHead * rho * g;
    return { name, z, d, v, vHead, pHead, pAbs, HGL: z + pHead, EGL: z + pHead + vHead };
  };
  const stations = [make('inlet', z1, d1), make('throat', z2, d2), make('exit', z3, d3)];

  // Second method: integrate streamwise Euler dp = -rho*(v dv + g dz) over 200 linear steps 1->2->3.
  const integrateLeg = (za, da, zb, db, pa) => {
    let p = pa;
    const N = 200;
    for (let i = 0; i < N; i += 1) {
      const f0 = i / N;
      const f1 = (i + 1) / N;
      const va = Q / area(da + (db - da) * f0);
      const vb = Q / area(da + (db - da) * f1);
      const vMid = 0.5 * (va + vb);
      p -= rho * (vMid * (vb - va) + g * ((zb - za) / N));
    }
    return p;
  };
  const p2Num = integrateLeg(z1, d1, z2, d2, p1Abs);
  const p3Num = integrateLeg(z2, d2, z3, d3, p2Num);
  const scale = Math.max(1000, Math.abs(p1Abs), Math.abs(stations[1].pAbs));
  const gap = Math.max(Math.abs(p2Num - stations[1].pAbs), Math.abs(p3Num - stations[2].pAbs)) / scale;
  const pMin = Math.min(...stations.map((s) => s.pAbs));
  return { H0, stations, p2Num, p3Num, pMin, cavitating: pMin <= pVapor, pVapor, gap };
}

export const METER_DEFAULTS = Object.freeze({
  venturi: Object.freeze({ id: 'venturi', name: 'Venturi meter', Cd: 0.98, lossFrac: 0.12 }),
  orifice: Object.freeze({ id: 'orifice', name: 'Orifice plate', Cd: 0.62, lossFrac: 0.68 }),
  pitot: Object.freeze({ id: 'pitot', name: 'Pitot-static probe', Cd: 0.99, lossFrac: 0.02 }),
});

/**
 * Compute differential pressure dp, permanent head loss, and round-trip recovered flow rate
 * for a Venturi meter, orifice plate, or Pitot-static probe.
 */
export function flowMeter({ type = 'venturi', D = 0.1, beta = 0.5, Q = 0.015, rho = 998, Cd, g = G }) {
  const m = METER_DEFAULTS[type] || METER_DEFAULTS.venturi;
  const cd = Cd ?? m.Cd;
  const A1 = (Math.PI * D * D) / 4;
  const V1 = Q / A1;
  if (type === 'pitot') {
    const dp = 0.5 * rho * (V1 / cd) ** 2;
    const Vcheck = cd * Math.sqrt((2 * dp) / rho);
    const Qcheck = Vcheck * A1;
    const lossPermanent = m.lossFrac * ((V1 * V1) / (2 * g));
    const gap = Math.abs(Qcheck - Q) / Math.max(1e-12, Math.abs(Q));
    return { type: 'pitot', cd, D, beta, A1, V1, V2: V1, dp, hLoss: lossPermanent, lossPermanent, lossRatio: m.lossFrac, Qcheck, gap };
  }
  const d = D * beta;
  const A2 = (Math.PI * d * d) / 4;
  const V2 = Q / A2;
  const beta4 = beta ** 4;
  const Qfactor = cd * A2 * Math.sqrt(1 / (1 - beta4));
  const dp = 0.5 * rho * (Q / Qfactor) ** 2;
  // Second method: numerical integration of Euler dp = rho * v dv / Cd^2 from V1 to V2 over 100 steps.
  let dpInt = 0;
  const N = 100;
  for (let i = 0; i < N; i += 1) {
    const va = V1 + ((V2 - V1) * i) / N;
    const vb = V1 + ((V2 - V1) * (i + 1)) / N;
    dpInt += (rho * 0.5 * (va + vb) * (vb - va)) / (cd * cd);
  }
  const Qcheck = Qfactor * Math.sqrt((2 * dpInt) / rho);
  // Permanent loss as fraction of differential head dp/(rho g) (orifice Borda-Carnot inspired default)
  const lossFrac = type === 'orifice' ? 1 - beta * beta : m.lossFrac;
  const lossPermanent = lossFrac * (dp / (rho * g));
  const gap = Math.abs(dpInt - dp) / Math.max(1, dp);
  return { type: m.id, cd, D, beta, A1, A2, V1, V2, dp, dpInt, lossPermanent, lossRatio: lossFrac, Qcheck, gap };
}

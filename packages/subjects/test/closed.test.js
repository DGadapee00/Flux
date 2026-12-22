import assert from 'node:assert/strict';
import test from 'node:test';
import { gas, isentropicT } from '../src/thermo/index.js';
import { equilibrate, isentropicTv, quench, stepPiston, stroke, strokeByEntropy, tankHistory } from '../src/thermo/closed.js';
import { integrate } from '../src/math/ode.js';

const AIR = gas('air');
const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} against ${b}`);
const pump = { g: AIR, p1: 100e3, T1: 293.15, V1: 0.4e-3, V2: 0.13e-3, UA: 0.2, Tw: 293.15 };
const m = (pump.p1 * pump.V1) / (AIR.R * pump.T1);

test('an isentropic change of volume agrees with the same change of pressure', () => {
  for (const [T1, r] of [[300, 18], [900, 0.25], [313.15, 1.01]]) {
    const T2 = isentropicTv(AIR, T1, r);
    near(T2, isentropicT(AIR, T1, 1e5, (1e5 * T2 * r) / T1), 1e-9, `r = ${r}`);
  }
});

test('a fast stroke is adiabatic and a slow one is isothermal', () => {
  const end = (tau) => stroke({ ...pump, m, tau }).at(tau);
  near(end(1e-3).T, isentropicTv(AIR, pump.T1, pump.V1 / pump.V2), 1e-3, 'fast');
  near(end(600).T, pump.T1, 5e-3, 'slow');
  const W = AIR.R * m * pump.T1 * Math.log(pump.V2 / pump.V1);
  near(end(600).W, W, 1e-2, 'slow work');
  assert.ok(end(0.3).W < end(30).W && end(30).W < 0, 'a fast push costs more work');
});

test('a stroke keeps its energy, and the entropy route reaches the same temperature', () => {
  for (const tau of [0.05, 0.3, 3, 30]) for (const t of [0.4 * tau, tau, tau + 2]) {
    const r = stroke({ ...pump, m, tau, hold: 4 }).at(t);
    const dU = m * (AIR.u(r.T) - AIR.u(pump.T1));
    assert.ok(Math.abs(r.Q - r.W - dU) < 1e-6 * Math.abs(r.W), `energy at ${t}: ${r.Q - r.W} against ${dU}`);
    near(strokeByEntropy({ ...pump, m, tau }, t), r.T, 1e-6, `tau ${tau}, t ${t}`);
  }
});

test('a piston let go swings, loses energy to the seal and comes to rest where the pressures balance', () => {
  const par = { g: AIR, m, UA: 0.2, Tw: 293.15, area: 1.2566e-3, mass: 0.5, drag: 12, outside: 100e3, most: 0.6e-3 };
  let y = { V: 0.2e-3, w: 0, T: 293.15, W: 0, Q: 0 };
  for (let i = 0; i < 3000; i++) y = stepPiston(par, y, 0.01);
  near(y.V, 0.4e-3, 1e-3, 'volume at rest');
  near(y.T, 293.15, 1e-3, 'temperature at rest');
  assert.ok(Math.abs(y.Q - y.W - m * (AIR.u(y.T) - AIR.u(293.15))) < 1e-4);
});

test('a tank with a thermostat matches fine steps, and what goes in is stored or lost', () => {
  const day = 86400;
  const tank = { C: 790e3, UA: 6, Ta: 293.15, T0: 288.15, set: 328.15, band: 5, power: 4500 };
  for (const more of [{}, { off: 9 * 3600, T0: 328.15 }, { UA: 0 }]) {
    const p = { ...tank, ...more };
    const h = tankHistory(p, day);
    for (const t of [1800, 20000, 50000, day]) {
      const r = h.at(t);
      assert.ok(Math.abs(r.put - r.lost - p.C * (r.T - p.T0)) < 1e-6 * p.C, 'energy');
    }
    let [T, on, put, lost] = [p.T0, !p.off && p.T0 < p.set, 0, 0];
    const dt = 2;
    for (let t = 0; t < day; t += dt) {
      if (t < (p.off || 0)) on = false;
      else if (T >= p.set) on = false;
      else if (T <= p.set - p.band) on = true;
      const q = p.UA * (T - p.Ta);
      T += ((on ? p.power : 0) - q) * dt / p.C;
      put += on ? p.power * dt : 0;
      lost += q * dt;
    }
    const e = h.at(day);
    near(e.T, T, 2e-3, 'temperature'); 
    near(e.put, put, 5e-3, 'electricity');
    if (p.UA) near(e.lost, lost, 5e-3, 'lost');
  }
});

test('two bodies meet at one temperature, and the exchange matches RK4', () => {
  const p = { C1: 2260, T1: 723.15, C2: 41860, T2: 293.15, G: 100 };
  const r = equilibrate(p, 15);
  const [T1, T2] = integrate((_, [a, b]) => [-p.G * (a - b) / p.C1, p.G * (a - b) / p.C2], 0, [p.T1, p.T2], 15, 2000).end;
  near(r.T1, T1, 1e-9, 'hot');
  near(r.T2, T2, 1e-9, 'cold');
  near(p.C1 * (p.T1 - r.T1), r.Q, 1e-9, 'heat given');
  near(p.C2 * (r.Tf - p.T2), p.C1 * (p.T1 - r.Tf), 1e-9, 'at the end');
});

test('a rebound from a cooled, squeezed state passes below the data without stopping, and keeps its energy', () => {
  const par = { g: AIR, m, UA: 0.2, Tw: 293.15, area: 1.2566e-3, mass: 0.5, drag: 6, outside: 100e3, most: 0.6e-3 };
  let y = { V: 0.09e-3, w: 0, T: 293.15, W: 0, Q: 0 };
  let cold = 300;
  for (let i = 0; i < 1500; i++) { y = stepPiston(par, y, 0.01); cold = Math.min(cold, y.T); }
  assert.ok(cold < 200 && cold > 120, `coldest ${cold} K`);
  assert.ok(Math.abs(y.Q - y.W - m * (AIR.u(y.T) - AIR.u(293.15))) < 1e-3 * Math.abs(y.W));
});

test('a quench that boils its water holds at 100 °C, and the steam carries the rest', () => {
  const p = { C1: 2260, T1: 1073.15, C2: 8372, T2: 293.15, G: 100, Tb: 373.15, latent: 2256.5e3 };
  const r = quench(p, 1e4);
  near(r.Tf, p.Tb, 1e-12, 'final temperature');
  near(r.boiled, (p.C1 * (p.T1 - p.Tb) - p.C2 * (p.Tb - p.T2)) / p.latent, 1e-9, 'steam');
  for (const t of [3, 8, 30, 90]) {
    const q = quench(p, t);
    near(q.Q, p.C1 * (p.T1 - q.T1), 1e-9, 'heat given');
    near(q.Q, p.C2 * (q.T2 - p.T2) + q.boiled * p.latent, 1e-9, 'heat taken');
    let [a, H] = [p.T1, 0];
    const n = 20000;
    for (let i = 0; i < n; i++) { const b = Math.min(p.Tb, p.T2 + H / p.C2); const d = (p.G * (a - b) * t) / n; a -= d / p.C1; H += d; }
    near(q.T1, a, 2e-3, `hot body at ${t} s`);
  }
  const mild = { ...p, T1: 723.15, C2: 41860 };
  assert.deepEqual({ ...quench(mild, 12), boiled: 0 }, { ...equilibrate(mild, 12), boiled: 0, startsAt: Infinity });
});

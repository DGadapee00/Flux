import assert from 'node:assert/strict';
import test from 'node:test';
import { bernoulliProfile, flowMeter } from '../src/mechanics/eml3015-bernoulli.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(a), Math.abs(b)), `${msg}: ${a} vs ${b}`);

test('bernoulliProfile conserves EGL and flags cavitation when pressure drops below vapor pressure', () => {
  const r = bernoulliProfile({ Q: 0.03, rho: 998, p1Abs: 180000, z1: 0, d1: 0.12, z2: 1.5, d2: 0.06, z3: 0, d3: 0.12, pVapor: 2340 });
  assert.ok(r.gap < 1e-6);
  near(r.stations[0].EGL, r.stations[1].EGL, 1e-6, 'EGL constant station 1->2');
  near(r.stations[0].EGL, r.stations[2].EGL, 1e-6, 'EGL constant station 1->3');
  assert.ok(r.stations[1].pAbs < r.stations[0].pAbs);
  assert.equal(r.cavitating, false);

  const cav = bernoulliProfile({ Q: 0.045, rho: 998, p1Abs: 120000, z1: 0, d1: 0.12, z2: 2.0, d2: 0.045, z3: 0, d3: 0.12, pVapor: 2340 });
  assert.equal(cav.cavitating, true);
  assert.ok(Number.isFinite(cav.stations[1].pAbs));
});

test('flowMeter round-trips Q from dp and ranks permanent loss orifice > venturi > pitot', () => {
  const v = flowMeter({ type: 'venturi', D: 0.1, beta: 0.5, Q: 0.015, rho: 998 });
  const o = flowMeter({ type: 'orifice', D: 0.1, beta: 0.5, Q: 0.015, rho: 998 });
  const p = flowMeter({ type: 'pitot', D: 0.1, beta: 0.5, Q: 0.015, rho: 998 });
  assert.ok(v.gap < 1e-5 && o.gap < 1e-5 && p.gap < 1e-5);
  assert.ok(o.lossPermanent > v.lossPermanent && v.lossPermanent > p.lossPermanent);
  assert.ok(o.dp > v.dp, 'orifice produces larger pressure drop than venturi at same beta and Q');
});

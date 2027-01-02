import assert from 'node:assert/strict';
import test from 'node:test';
import { operatingPoint, pumpHead, systemHead } from '../src/mechanics/eml3015-pump.js';

test('operatingPoint matches bisection and Newton solutions and balances pump/system heads', () => {
  const res = operatingPoint({
    H0: 36,
    Kpump: 45000,
    dz: 10,
    L: 120,
    D: 0.08,
    eps: 0.00015,
    KL: 6,
    rho: 998,
    mu: 0.001002,
    pAtm: 101325,
    pVap: 2340,
    zSuction: 2,
    hLossSuction: 0.8,
  });
  assert.equal(res.stalled, false);
  assert.ok(res.Q > 0);
  assert.ok(res.gap < 1e-6, `gap too large: ${res.gap}`);
  const hp = pumpHead(res.Q, 36, 45000);
  const hs = systemHead(res.Q, { dz: 10, L: 120, D: 0.08, eps: 0.00015, KL: 6, rho: 998, mu: 0.001002 });
  assert.ok(Math.abs(hp - hs.total) < 1e-4);
  assert.ok(res.NPSHa > 0);
  assert.ok(res.powerW > 0);
});

test('operatingPoint returns stalled when static head exceeds shutoff head', () => {
  const res = operatingPoint({
    H0: 15,
    Kpump: 45000,
    dz: 20,
    L: 50,
    D: 0.08,
    eps: 0.00015,
    KL: 4,
    rho: 998,
    mu: 0.001002,
  });
  assert.equal(res.stalled, true);
  assert.equal(res.Q, 0);
  assert.equal(res.gap, 0);
});

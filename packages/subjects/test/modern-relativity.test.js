import assert from 'node:assert/strict';
import test from 'node:test';
import { REST, addSpeeds, doppler, gammaOf, lightClock, merge, push, transform, trip } from '../src/physics/modern-relativity.js';

const near = (a, b, tol = 1e-3) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${a} against ${b}`);

test('every model agrees with its second method over its range', () => {
  for (let b = 0; b < 0.995; b += 0.03) {
    assert.ok(lightClock({ beta: b }).gap < 1e-9);
    for (const x of [-4, 0, 3]) for (const t of [-2, 0, 5]) for (const s of [1, -1]) assert.ok(transform({ beta: s * b, x, t }).gap < 1e-9);
    if (b) assert.ok(trip({ beta: b }).gap < 1e-9);
    for (let u = -0.9; u < 1; u += 0.3) assert.ok(addSpeeds({ v: b, u }).gap < 1e-8);
    assert.ok(doppler({ beta: b }).gap < 1e-9 && doppler({ beta: -b }).gap < 1e-9);
  }
  for (const E0 of Object.values(REST)) for (const K of [0.01, 1, 100, 1e5]) assert.ok(push({ E0, K }).gap < 1e-3, `${E0} ${K}`);
  for (const p1 of [0, 1, 5]) for (const p2 of [-5, 0, 2]) assert.ok(merge({ m1: 1, m2: 0.5, p1, p2 }).gap < 1e-9);
});
test('known values', () => {
  near(gammaOf(0.8), 5 / 3);
  // Wikipedia's twin example: four light-years at 0.8c, ten years against six.
  const t = trip({ beta: 0.8, dist: 4 }); near(t.home, 10); near(t.away, 6); near(t.near, 2.4);
  // Bertozzi's electrons: 0.5, 1 and 4.5 MeV. His calorimeter runs quoted 1, 2 and 9 in units of mc², with speeds squared 0.752, 0.828, 0.974, all to about 10%.
  for (const [K, b2] of [[0.5, 0.752], [1, 0.828], [1.5, 0.922], [4.5, 0.974], [15, 1]]) assert.ok(Math.abs(push({ K }).beta ** 2 - b2) < 0.07);
  // A proton beam on protons at rest makes an antiproton from a kinetic energy of six proton masses.
  const m = merge({ m1: 1, m2: 1, p1: Math.sqrt(48), p2: 0 }); near(m.M, 4);
});

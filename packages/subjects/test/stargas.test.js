import assert from 'node:assert/strict';
import test from 'node:test';
import { equivalentWidth, escapeWalk, fog, growth, voigt, voigtBySum, walkTime } from '../src/physics/stargas.js';

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * Math.abs(want), `${what}: ${got}, expected ${want}`);

test('a beam fades the same way by the rule and slice by slice', () => {
  for (const L of [1e3, 1e5, 1e6]) assert.ok(fog({ rho: 2e-4, kappa: 0.03, L }).gap < 1e-3);
  near(fog({ rho: 2e-4, kappa: 0.03, L: 1 }).free, 166667, 1e-4, 'mean free path');
});
test('getting out takes about the square of the radius in steps', () => {
  for (const n of [3, 8, 20, 30]) assert.ok(escapeWalk({ n }).gap < 0.12, `${n}: ${escapeWalk({ n }).gap}`);
  near(walkTime(6.957e8, 0.01) / 3.15576e7, 5120, 0.01, 'the Sun, years');
});
test('the Voigt shape agrees with its integral, and the line grows in three ways', () => {
  for (const a of [0.001, 0.01, 0.1]) for (const u of [0, 0.5, 1, 2, 3, 5, 12]) near(voigt(a, u), voigtBySum(a, u), 2e-3, `H(${a}, ${u})`);
  // Weak lines: W = √π τ(1 − τ/2√2). Damped: W = 2√(√π τ a).
  near(equivalentWidth(0.05, 0.001), Math.sqrt(Math.PI) * 0.05 * (1 - 0.05 / 2 / Math.SQRT2), 2e-3, 'weak');
  near(equivalentWidth(1e6, 0.01), 2 * Math.sqrt(Math.sqrt(Math.PI) * 1e4), 0.01, 'damped');
  for (let t = -1.5; t <= 5; t += 0.5) for (const logA of [-3, -2, -1]) assert.ok(growth({ logTau: t, logA }).gap < 0.01, `${t} ${logA} ${growth({ logTau: t, logA }).gap}`);
  near(growth({ logTau: -1.5, logA: -2 }).slope, 1, 0.03, 'linear');
  near(growth({ logTau: 5, logA: -2 }).slope, 0.5, 0.03, 'square root');
  assert.ok(growth({ logTau: 1.5, logA: -3 }).slope < 0.25, 'flat');
});

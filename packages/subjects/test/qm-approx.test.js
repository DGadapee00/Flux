import assert from 'node:assert/strict';
import test from 'node:test';
import { KE, boundStates, simpson } from '../src/physics/qm-core.js';
import { boxState } from '../src/physics/qm-wells.js';
import { alphaDecay, bestCharge, exactLevel, fieldExponent, fine, fineByDirac, firstByIntegral, firstOrder, gaussTrial, link, mixTwo, pairByIntegral, pairTrial, secondOrder, slices, thin, touching } from '../src/physics/qm-approx.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-30, Math.abs(b)), `${what}: ${a} against ${b}`);

test('two electrons: the three parts against integrals, and the least energy', () => {
  for (const [Z, z] of [[2, 27 / 16], [3, 2.5], [2, 2]]) { const [a, b] = [pairTrial(Z, z), pairByIntegral(Z, z)]; for (const k of ['motion', 'pull', 'push', 'E']) near(a[k], b[k], 1e-3, k); }
  near(pairTrial(2, bestCharge(2)).E, -77.49, 1e-3, 'helium');
  for (const d of [-0.1, 0.1]) assert.ok(pairTrial(2, bestCharge(2) + d).E > pairTrial(2, bestCharge(2)).E);
  let best = Infinity;
  for (let s = 0.05; s < 1; s += 0.0005) best = Math.min(best, gaussTrial(s, 0.5));
  near(best, 0.25, 1e-4, 'a Gaussian finds the spring exactly');
});
test('a bump in a box: exact level against the grid, and the orders of the series', () => {
  const grid = (n, p) => { const run = (N) => boundStates((x) => { const d = Math.abs(x - p.c) - p.w / 2; const h = p.L / (N + 1); return p.h * Math.min(1, Math.max(0, 0.5 - d / h)); }, 0, p.L, { n: N, count: n }).levels[n - 1].E; return (4 * run(999) - run(499)) / 3; };
  for (const [n, h] of [[1, 2], [2, 2], [3, -2], [1, -3], [1, 0.4]]) { const p = { h, c: 0.5, w: 0.2, L: 1 }; near(exactLevel(n, p), grid(n, p), 2e-4, `level ${n} ${h}`); near(firstOrder(n, p), firstByIntegral(n, p), 1e-9, 'first'); }
  const p = { h: 1.3, c: 0.3, w: 0.25, L: 1 };
  near(link(1, 2, p), p.h * simpson((x) => boxState(1, 1)(x) * boxState(2, 1)(x), 0.175, 0.425, 400), 1e-9, 'link');
  const q = { ...p, h: 0.02 };
  near(exactLevel(2, q) - 4 * KE * Math.PI ** 2 - firstOrder(2, q), secondOrder(2, q), 0.02, 'second order from what is left');
  const m = mixTwo(1, 2, 0.4);
  near(m.lo + m.hi, 3, 1e-12, 'sum'); near(m.lo * m.hi, 2 - 0.16, 1e-12, 'product');
});
test('thin slices: alpha decay and a sloping wall', () => {
  for (const [Q, Zd, A] of [[8.954, 82, 208], [4.27, 90, 234]]) near(slices({ Q, Zd, A, R: touching(A) }), alphaDecay({ Q, Zd, A, R: touching(A) }).G, 1e-3, 'exponent');
  const T = (Q, Zd, A) => alphaDecay({ Q, Zd, A, R: touching(A) }).logT;
  assert.ok(Math.abs(T(4.27, 90, 234) - Math.log10(4.463e9 * 3.15576e7)) < 1, 'uranium-238');
  assert.ok(Math.abs(T(8.954, 82, 208) - Math.log10(294.4e-9)) < 1, 'polonium-212');
  near(fieldExponent(4.5, 5), thin((x) => 4.5 - 5 * x, 0, 0, 0.9), 1e-4, 'sloping wall');
});
test('fine structure against the exact energies of Dirac', () => {
  for (const [n, j, Z] of [[1, 0.5, 1], [2, 0.5, 1], [2, 1.5, 1], [3, 2.5, 2]]) near(fine(n, j, Z), fineByDirac(n, j, Z), 1e-3, `n ${n} j ${j}`);
  near(fine(2, 1.5) - fine(2, 0.5), 4.53e-5, 2e-3, 'the split of n = 2');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { simpson } from '../src/physics/qm-core.js';
import { apart, bestPlan, chsh, closer, closerByApart, fermi, fermiByCount, fill, fillByList, match, matchByAmplitudes, pairDensity, planned, sameChance, typicalGap } from '../src/physics/qm-many.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} against ${b}`);
const STATES = [[1, 2, 1], [1, 2, 0], [1, 2, -1], [2, 4, -1], [1, 4, 1], [3, 3, 1]];
test('two particles in a box: norm, closeness and separation by two routes', () => {
  for (const [a, b, sign] of STATES) {
    const p = { a, b, sign, L: 1.3 };
    near(closerByApart(p, 1.3), 1, 1e-6, 'norm');
    near(closer(p, 1.3), 1, 1e-9, 'norm, exact inside');
    for (const d of [0.1, 0.4, 0.9]) near(closer(p, d), closerByApart(p, d), 1e-5, `closer ${a}${b} ${sign}`);
    near(typicalGap(p), Math.sqrt(simpson((s) => s * s * apart(p, s), 0, 1.3, 300)), 1e-6, 'gap');
  }
  assert.equal(pairDensity({ a: 1, b: 2, L: 1, sign: -1 })(0.4, 0.4), 0);
});
test('filling: the sum formula against a list, and a metal against a count', () => {
  for (const N of [1, 2, 7, 22]) near(fill(N, 2).total, fillByList(N, 2), 1e-9 * fillByList(N, 2), 'sum');
  near(fermi(85), 7.05, 0.02, 'copper'); near(fermiByCount(85), fermi(85), 0.25, 'count');
});
test('Bell: amplitudes against the cosine, and the limit of any plan', () => {
  for (const [a, b] of [[0, 0.3], [1, 2.5], [0.2, 3]]) { near(match(a, b), matchByAmplitudes(a, b), 1e-12, 'match'); near((1 + match(a, b)) / 2, sameChance(Math.abs(a - b)), 1e-12, 'same'); }
  const q = { a: 0, a2: Math.PI / 2, b: Math.PI / 4, b2: (3 * Math.PI) / 4 };
  near(chsh(match, q), 2 * Math.SQRT2, 1e-12, 'quantum'); near(chsh(planned, q), 2, 1e-12, 'line'); assert.equal(bestPlan(), 2);
  let top = 0;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) for (let k = 0; k < 24; k++) { const [a2, b, b2] = [i, j, k].map((x) => (x * Math.PI) / 12); top = Math.max(top, chsh(match, { a: 0, a2, b, b2 })); assert.ok(chsh(planned, { a: 0, a2, b, b2 }) < 2 + 1e-9); }
  near(top, 2 * Math.SQRT2, 1e-9, 'no setting does better');
});

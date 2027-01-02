import assert from 'node:assert/strict';
import test from 'node:test';
import { BOHR, KE, RYDBERG, boundStates, simpson } from '../src/physics/qm-core.js';
import { bohrEnergy, box3, box3BySum, box3Levels, inside, meanRadius, peak, radial, radialByIntegral, theta, turnByIntegral } from '../src/physics/qm-three.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b)), `${what}: ${a} against ${b}`);

test('box: three one-dimensional problems add up, and a cube has shared levels', () => {
  near(box3([2, 1, 3], 1, 1.7), box3BySum([2, 1, 3], 1, 1.7), 1e-6, 'sum');
  assert.deepEqual(box3Levels(1, 1).slice(0, 6).map((x) => x.states.length), [1, 3, 3, 3, 1, 6]);
  assert.deepEqual(box3Levels(1, 1.2).slice(0, 3).map((x) => x.states.length), [1, 1, 2]);
});
test('angular states: norm 1, L² = l(l+1), and different l at right angles', () => {
  for (let l = 0; l < 5; l++) for (let m = -l; m <= l; m++) { const c = turnByIntegral(l, m); near(c.norm, 1, 1e-7, 'norm'); if (l) near(c.L2, l * (l + 1), 1e-5, `L² ${l} ${m}`); }
  for (const [a, b] of [[1, 3], [0, 2], [2, 3]]) assert.ok(Math.abs(simpson((t) => theta(a, 0)(t) * theta(b, 0)(t) * Math.sin(t), 0, Math.PI, 600)) < 1e-8);
});
test('hydrogen: closed forms against integrals, and against the grid solver', () => {
  for (const [n, l, Z] of [[1, 0, 1], [2, 0, 1], [2, 1, 2], [3, 1, 1], [4, 3, 1], [5, 0, 1]]) {
    const c = radialByIntegral(n, l, Z);
    near(c.norm, 1, 1e-5, 'norm'); near(c.mean, meanRadius(n, l, Z), 1e-5, 'mean'); near(c.E, bohrEnergy(n, Z), 2e-4, 'energy'); near(c.V, 2 * c.E, 4e-4, 'virial');
  }
  for (const l of [0, 1]) {
    const run = (n) => boundStates((r) => (-2 * RYDBERG * BOHR) / r + (KE * l * (l + 1)) / r ** 2, 0, 40 * BOHR, { n, count: 2 }).levels.map((x) => x.E);
    const [a, b] = [run(1999), run(3999)];
    a.forEach((x, i) => near((4 * b[i] - x) / 3, bohrEnergy(i + 1 + l), 1.5e-3, `grid ${l} ${i}`));
  }
  near(inside(1, 0, 1, BOHR), 1 - 5 * Math.exp(-2), 1e-8, 'within one Bohr radius');
  near(peak(1, 0), BOHR, 1e-6, 'peak of 1s'); near(peak(3, 2), 9 * BOHR, 1e-6, 'peak of 3d');
  assert.ok(Math.abs(simpson((r) => r * r * radial(1, 0)(r) * radial(2, 0)(r), 0, 3, 3000)) < 1e-7);
});

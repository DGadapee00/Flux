import assert from 'node:assert/strict';
import test from 'node:test';
import { franckHertz, jump, moseley, pathOf, rutherford } from '../src/physics/modern-atoms.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} against ${b}`);
test('atom models agree with their second methods', () => {
  for (const K of [4, 7.7]) for (const b of [0, 1, 20, 150]) for (const foil of ['gold', 'aluminum']) assert.ok(rutherford({ K, b, foil }).gap < 1e-3, `${K} ${b} ${rutherford({ K, b, foil }).gap}`);
  for (const Z of [1, 2, 3]) for (const a of [1, 3, 7]) assert.ok(jump({ Z, a, b: 2 }).gap < 1e-5, `${jump({ Z, a, b: 2 }).gap}`);
  for (let V = 0; V <= 60; V += 0.37) assert.ok(franckHertz({ V }).gap < 0.05, `${V} ${franckHertz({ V }).gap}`);
});
test('known cases', () => {
  near(rutherford({ K: 5.5, b: 0 }).near, 41.37, 1e-3);
  near(jump({ a: 3, b: 2 }).nm, 656.47, 1e-4);
  near(jump({ a: 2, b: 1 }).nm, 121.57, 1e-3);
  near(moseley(29), 8.0, 1e-3);
  // The path ends turned by the angle the formula gives.
  const c = rutherford({ K: 5.5, b: 20 });
  const p = pathOf({ D: c.D, b: 20, far: 20000 });
  const a = (Math.atan2(p.at(-1)[1] - p.at(-2)[1], p.at(-1)[0] - p.at(-2)[0]) * 180) / Math.PI;
  const a0 = (Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) * 180) / Math.PI;
  near(Math.abs(a - a0), c.deg, 0.01);
  assert.ok(Math.abs(a0) < 1, `${a0}`);
});

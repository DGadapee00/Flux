import assert from 'node:assert/strict';
import test from 'node:test';
import * as c from '../src/physics/cosmos.js';

const near = (a, b, tol, what = '') => assert.ok(c.off(a, b) <= tol, `${what} ${a} against ${b}`);

test('Hubble time and speed', () => {
  near(c.hubbleTime(70), 13.968, 1e-3);
  for (const d of [1, 40, 900]) near(c.recession(70, d), c.recessionByGrowth(70, d), 1e-5);
});
test('cover by rings', () => { for (const R of [1, 30, 900]) near(c.cover(0.01, 0.5, R), c.coverByRings(0.01, 0.5, R), 1e-5); });
test('triangles: law of cosines against area', () => {
  for (const K of [-1, -0.4, -1e-3, 1e-3, 0.3, 1]) for (const s of [0.2, 0.9, 1.5]) {
    const t = c.triangle(K, s);
    const u = c.triangleCheck(K, s);
    near(t.sum, u.sum, 1e-7, `${K} ${s}`);
    near(t.area, u.area, 2e-4, `${K} ${s}`);
    const { corner, side } = c.triangleReach(K, s);
    near(c.triangleEdge(K, side, Math.PI / 3), corner, 1e-6);
  }
  // An eighth of a ball has three right angles.
  near(c.triangle(1, Math.PI / 2).sum, 1.5 * Math.PI, 1e-9);
});
test('critical density and ages', () => {
  near(c.criticalDensity(67.7), c.criticalByEscape(67.7), 1e-12);
  near(c.criticalDensity(67.7), 8.61e-27, 2e-3);
  near(c.ageAt(1, c.STANDARD), 13.8, 0.005);
  for (const a of [1e-6, 1e-3, 0.3, 1, 3]) near(c.ageAt(a, c.STANDARD), c.ageCheck(a, c.STANDARD), 1e-4, `${a}`);
  near(c.ageFlat(70, 0.3), c.ageAt(1, { H: 70, m: 0.3, r: 0, L: 0.7 }), 1e-6);
  near(c.ageFlat(70, 0.3), 13.467, 1e-3);
});
test('distances by two roads, and with no matter at all', () => {
  for (const M of [c.STANDARD, { H: 70, m: 1, r: 0, L: 0 }, { H: 70, m: 0.3, r: 0, L: 0 }]) for (const z of [0.1, 1, 8, 1089]) near(c.comoving(z, M), c.comovingCheck(z, M), 1e-5);
  near(c.comoving(3, { H: 70, m: 1, r: 0, L: 0 }), (2 * c.C_KMS) / 70 / 2, 1e-6);
  // Empty space: luminosity distance cz(1+z/2)/H.
  near(c.luminosityDistance(2, { H: 70, m: 1e-12, r: 0, L: 0 }), (c.C_KMS / 70) * 4, 1e-5);
});
test('destinies', () => {
  const d = c.destiny({ H: 70, m: 2, r: 0, L: 0 });
  near(d.turn, 2, 1e-6);
  near(c.ball({ omega: 2 }).top, 2, 1e-12);
  for (const omega of [0.2, 0.7, 1, 1.5, 3]) assert.ok(c.ball({ omega }).gap < 1e-5, `${omega}`);
  near(c.ageByHistory({ H: 70, m: 0.3, r: 0, L: 0.7 }), c.ageFlat(70, 0.3), 1e-3);
  assert.ok(c.destiny({ H: 70, m: 0.1, r: 0, L: 2 }).bounce > 0);
  const e = c.equality();
  near(1 / e.light, 3407, 2e-3);
});

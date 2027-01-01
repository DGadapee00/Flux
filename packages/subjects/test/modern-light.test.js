import assert from 'node:assert/strict';
import test from 'node:test';
import { HC, LC, SIGMA, blackbody, compton, photoelectric, tubeEdge } from '../src/physics/modern-light.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} against ${b}`);
test('constants agree with their published values', () => { near(HC, 1239.842, 1e-6); near(SIGMA, 5.670374e-8, 1e-6); near(LC, 2.42631, 1e-5); near(tubeEdge(50), 24.797, 1e-4); });
test('light models agree with their second methods', () => {
  for (const T of [300, 2700, 5772, 12000]) for (const um of [0.2, 1, 10]) assert.ok(blackbody({ T, um }).gap < 1e-4, `${T} ${blackbody({ T, um }).gap}`);
  for (const nm of [200, 400, 540, 700]) for (const phi of [1.95, 2.29, 4.5]) assert.ok(photoelectric({ nm, phi, V: -0.5 }).gap < 1e-9);
  for (const keV of [1, 17.5, 511, 2000]) for (const deg of [0, 30, 90, 180]) assert.ok(compton({ keV, deg }).gap < 1e-9);
});
test('known cases', () => {
  near(blackbody({ T: 5772 }).total, 6.294e7, 1e-3);
  near(blackbody({ T: 5772 }).peak, 0.50204, 1e-4);
  near(photoelectric({ nm: 400, phi: 2.29 }).K, 0.8096, 1e-3);
  near(compton({ keV: 511, deg: 180 }).E1, 170.33, 1e-3);
});

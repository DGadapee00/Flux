import assert from 'node:assert/strict';
import test from 'node:test';
import { MASS, packet, rings, twoSlits, waveOf } from '../src/physics/modern-waves.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} against ${b}`);
test('wave models agree with their second methods', () => {
  for (const kV of [1, 5, 10]) assert.ok(rings({ kV }).gap < 1e-6);
  for (const pm of [1, 5, 50]) for (const watched of [false, true]) assert.ok(twoSlits({ pm, d: 400, a: 100, watched }).gap < 2e-3, `${twoSlits({ pm, watched }).gap}`);
  for (const n of [0, 1, 4]) for (const sx of [1e-6, 0.1, 5]) assert.ok(packet({ n, sx }).gap < 2e-3, `${n} ${packet({ n, sx }).gap}`);
});
test('known cases', () => {
  near(waveOf(54), 0.1669, 1e-3);
  near(waveOf(150.4), 0.1, 1e-3);
  near(waveOf(100000), 0.0037014, 1e-3);
  near(waveOf(0.0253, MASS.neutron), 0.1798, 1e-3);
  near(packet({ sx: 0.1 }).product, 0.5, 1e-9);
});

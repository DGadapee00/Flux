import assert from 'node:assert/strict';
import { test } from 'node:test';
import { afterTransfer, balancePoint, chirp, eclipse, edge, lobe, lobeByVolume, overlap, overlapByStrips, pitch, pot, roche, separation, timeBySteps, transferBySteps } from '../src/physics/binaries.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} against ${b}`);

test('eclipses: shared area by formula and by strips, and Algol', () => {
  for (const [a, b, z] of [[1, 1, 0.5], [2, 1, 1.5], [3, 1, 1], [1, 3, 2.5]]) near(overlap(a, b, z), overlapByStrips(a, b, z), 1e-3, `${a} ${b} ${z}`);
  const c = eclipse({ R1: 2.73, R2: 3.48, T1: 13000, T2: 4500, a: separation(3.87, 2.867), tilt: 81.3, phase: 0 });
  const mag = -2.5 * Math.log10(1 - c.first);
  assert.ok(mag > 1 && mag < 1.6, `Algol fades by ${mag} magnitudes. It was measured at 1.3.`);
  assert.ok(c.second < 0.04 && c.gap < 1e-3);
});
test('a star’s own ground, by formula and by the volume inside the surface', () => {
  for (const q of [0.22, 0.7, 1, 2, 5]) near(lobe(q), lobeByVolume(q), 0.012, `q ${q}`);
  for (const m of [0.18, 0.5, 0.8]) { const x = balancePoint(m); const h = 1e-4; assert.ok(Math.abs(pot(m, x + h, 0) - pot(m, x - h, 0)) / (2 * h) < 1e-2); assert.ok(edge(m, 1, 0) <= x + 1e-6); }
  near(roche({ M1: 0.7, M2: 3.17, a: separation(3.87, 2.867), R: 3.48 }).fill, 1, 0.03, 'Algol’s giant fills its lobe');
  near(afterTransfer(3, 1.5, 20, 1), transferBySteps(3, 1.5, 20, 1), 1e-4, 'transfer');
});
test('the chirp, by formula and by adding up the shrinking', () => {
  for (const [M1, M2] of [[36, 30], [1.46, 1.27], [10, 1.4]]) for (const logLeft of [-0.7, 0.5, 2]) assert.ok(chirp({ M1, M2, logLeft }).gap < 1e-3);
  near(pitch(1.46, 1.27, 100), 24, 0.06, 'GW170817, 100 s before the end');
  near(timeBySteps(1.44, 1.39, 1950100) / 3.15576e7, 1.65e9, 0.05, 'a round orbit as wide as the Hulse–Taylor pair');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { off } from '../src/physics/cosmos.js';
import * as h from '../src/physics/cosmos-hot.js';
import * as g from '../src/physics/cosmos-growth.js';

const near = (a, b, tol, what = '') => assert.ok(off(a, b) <= tol, `${what} ${a} against ${b}`);

test('light: photons by a sum and in closed form', () => {
  for (const T of [2.7255, 3000, 1e9]) near(h.photons(T), h.photonsCheck(T), 1e-6);
  near(h.photons(2.7255), 4.11e8, 2e-3);
  near(h.ETA, 6.1e-10, 0.01);
});
test('the fog', () => {
  for (const T of [2500, 3000, 3600, 4200, 6000]) near(h.freeShare(T), h.freeShareCheck(T), 1e-9, `${T}`);
  near(h.freezeT(0.5), 3736, 2e-3);
});
test('sound and patches', () => {
  near(h.soundReach(), h.soundReachCheck(), 1e-5);
  for (const k of [-0.2, 0, 0.3]) near(h.patch(k).degrees, h.patchCheck(k).degrees, 1e-5);
});
test('the first minutes', () => {
  const rows = h.firstMinutes();
  for (const T of [5, 1, 0.3, 0.07]) near(h.atHeat(rows, T).X, h.atHeat(rows, T).Y, 3e-3, `${T}`);
  // Fine steps give the same answer as coarse ones.
  near(h.atHeat(h.firstMinutes({ steps: 700 }), 0.07).X, h.atHeat(rows, 0.07).X, 2e-3);
  // Hot: the two rates hold the balance that energy alone demands.
  near(h.atHeat(rows, 8).X, h.equalShare(8), 2e-3);
  // 1 MeV at about 0.74 s: t = 1.32 s (1 MeV/T)² later, once the electron pairs have gone.
  near(h.atHeat(rows, 0.05).t, 1.32 / 0.05 ** 2, 0.02);
  near(h.helium().Y, 0.247, 0.01);
  near(h.splitters(0.07, h.ETA), h.splittersCheck(0.07, h.ETA), 1e-4);
});
test('bent light', () => {
  near(g.bend(1, 6.957e8), 1.75, 2e-3);
  for (const b of [0.05, 0.4, 2]) assert.ok(g.images(b, 1).gap < 1e-4, `${b} ${g.images(b, 1).gap}`);
  near(g.massOfRing(g.ringOf(3e14, 900, 1700, 1200), 900, 1700, 1200), 3e14, 1e-9);
});
test('ripples', () => {
  for (const a of [g.A_CLEAR, 0.01, 0.2, 1]) near(g.grow(a), g.growCheck(a), 0.01, `${a}`);
});
test('pressure against gravity', () => {
  for (const size of [10, 40, 400]) assert.ok(g.rings({ T: 20, n: 1e9, size }).gap < 1e-6);
});
test('horizons and flatness', () => {
  const r = g.reaches();
  near(r.early, r.closed, 1e-3);
  near(r.since, r.sinceCheck, 1e-4);
  for (const d of [1e-3, -1e-4]) near(g.drift(d, 1e-5, 2e-4), g.driftCheck(d, 1e-5, 2e-4), 1e-6);
  assert.ok(g.flatten({ start: 0.5, N: 62 }).gap < 1e-9);
});

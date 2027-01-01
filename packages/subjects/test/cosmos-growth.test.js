import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../src/physics/cosmos-growth.js';
import { ARCSEC, STANDARD, comoving } from '../src/physics/cosmos.js';

const near = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)), `${what} ${a} against ${b}`);

test('light bends by 1.75 arcseconds at the edge of the Sun', () => near(G.bend(1, 6.957e8), 1.751, 1e-3));

test('a ring gives back the mass that made it, and its bend closes the triangle', () => {
  for (const M of [1e11, 1e13, 1e15]) {
    const E = G.ringOf(M, 900, 1700, 1100);
    near(G.massOfRing(E, 900, 1700, 1100), M, 1e-9);
    // On the ring the bend, seen across Dls/Ds, equals the ring's own angle.
    near((G.bend(M, (E / ARCSEC) * 900 * 3.0856775814913673e22) * 1100) / 1700, E, 1e-9);
  }
});

test('two images solve the lens equation by two routes', () => {
  for (const beta of [0.05, 0.4, 1, 2.5]) { const r = G.images(beta, 1.3); assert.ok(r.gap < 1e-4, `${beta} ${r.gap}`); near(-r.far * r.near, 1.3 ** 2, 1e-9); }
});

test('ripples grow as the stepped equation says', () => {
  for (const a of [G.A_CLEAR, 0.01, 0.1, 0.5, 1]) near(G.grow(a), G.growCheck(a), 2e-3, a);
  const r = G.ripple({ logD: -2.5 });
  near(r.at(r.done), G.CRITICAL, 1e-6);
  assert.equal(G.ripple({ logD: -5 }).done, null);
});

test('pressure wins on small scales and gravity on large ones', () => {
  const J = G.jeans({ T: 2970, n: 3.26e8 });
  for (const k of [0.3, 0.8, 1.3, 4]) { const r = G.rings({ T: 2970, n: 3.26e8, size: k * J.length }); assert.equal(r.grows, k > 1); assert.ok(r.gap < 1e-6); }
});

test('reach, meeting and the e-folds needed agree', () => {
  const r = G.reaches();
  near(r.early, r.closed, 1e-3);
  near(r.since, comoving(1089, STANDARD), 1e-6);
  const m = G.meeting({ angle: 60, N: 0 });
  assert.equal(m.met, false);
  assert.equal(G.meeting({ angle: 60, N: m.need + 0.01 }).met, true);
  assert.equal(G.meeting({ angle: 60, N: m.need - 0.01 }).met, false);
});

test('inflation flattens and ordinary growth does the opposite', () => {
  for (const N of [0, 20, 60, 70]) assert.ok(G.flatten({ start: 0.5, N }).gap < 1e-6);
  assert.ok(Math.abs(G.flatten({ start: 0.5, N: 70 }).now) < 1e-3);
  near(G.laterCheck(), G.LATER, 0.02);
  const f = G.flatten({ start: 0.5, N: 60 });
  near(10 ** G.flatTrack({ start: 0.5, N: 60 }).at(-1)[1], f.now, 1e-6);
  for (const dev of [1e-6, -1e-6]) near(G.drift(dev, 1e-3, 0.5), G.driftCheck(dev, 1e-3, 0.5), 1e-3);
});

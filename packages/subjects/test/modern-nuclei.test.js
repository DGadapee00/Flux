import assert from 'node:assert/strict';
import test from 'node:test';
import { AMU, BARYON, ISO, MESON, MU, bestZ, bindingOf, decay, hadron, nucleus } from '../src/physics/modern-nuclei.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} against ${b}`);
test('nuclei, decays and quarks agree with their second methods', () => {
  for (const [A, Z] of [[4, 2], [56, 26], [57, 26], [120, 50], [238, 92]]) assert.ok(nucleus({ A, Z }).gap < 1e-5);
  for (const iso of Object.keys(ISO)) for (const n of [0, 1, 5]) assert.ok(decay({ iso, n }).gap < 1e-5);
  for (const key of Object.keys(BARYON)) assert.ok(hadron({ kind: 'baryon', a: key[0], b: key[1], c: key[2] }).gap < 1e-9);
  for (const key of Object.keys(MESON)) assert.ok(hadron({ kind: 'meson', a: key[0], b: key[1] }).gap < 1e-9);
});
test('known cases', () => {
  // The formula against the masses of iron-56, and of uranium-235.
  near(nucleus({ A: 56, Z: 26 }).each, ((26 * MU.H1 + 30 * MU.n - MU.Fe56) * AMU) / 56, 0.02);
  near(nucleus({ A: 235, Z: 92 }).B, (92 * MU.H1 + 143 * MU.n - MU.U235) * AMU, 0.01);
  // The best number of protons, by trying them all.
  for (const A of [41, 125, 209]) { let z = 1; for (let Z = 1; Z < A; Z++) if (bindingOf(A, Z) > bindingOf(A, z)) z = Z; assert.ok(Math.abs(z - bestZ(A)) <= 0.6, `${A} ${z} ${bestZ(A)}`); }
  near((4 * MU.H1 - MU.He4) * AMU, 26.73, 1e-3);
  near(decay({ iso: 'c14', n: 2 }).left, 0.25, 1e-9);
  assert.equal(hadron({ a: 'u', b: 'd', c: 'd' }).Q, 0);
  assert.equal(hadron({ a: 's', b: 's', c: 's' }).S, -3);
});

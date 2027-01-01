import assert from 'node:assert/strict';
import test from 'node:test';
import { erfc, fermiOf, gas, laser, occupancy, semi } from '../src/physics/modern-many.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} against ${b}`);
test('gases, levels, lasers and semiconductors agree with their second methods', () => {
  for (const kind of ['hydrogen', 'nitrogen']) for (const T of [150, 1000]) for (const v of [50, 500, 2500]) assert.ok(gas({ gas: kind, T, v }).gap < 1e-4, `gas ${kind} ${T} ${v} ${gas({ gas: kind, T, v }).gap}`);
  for (const kind of ['fermi', 'bose', 'classic']) for (const E of [-0.1, 0.005, 0.1, 0.3]) for (const T of [100, 300, 1500]) assert.ok(occupancy({ kind, E, T }).gap < 1e-4, `${kind} ${E} ${T} ${occupancy({ kind, E, T }).gap}`);
  for (const up of [0, 50, 80, 100]) assert.ok(laser({ up }).gap < 1e-4, `laser ${laser({ up }).gap}`);
  for (const what of ['germanium', 'silicon', 'gallium']) for (const T of [250, 300, 500]) for (const logN of [0, 14, 16]) assert.ok(semi({ what, T, logN }).gap < 0.02, `${what} ${T} ${logN} ${semi({ what, T, logN }).gap}`);
});
test('known cases', () => {
  near(erfc(1), 0.157299, 1e-5);
  near(erfc(3), 2.20905e-5, 1e-4);
  near(gas({ gas: 'nitrogen', T: 300 }).ave, 476, 2e-3);
  near(occupancy({ kind: 'fermi', E: 0, T: 300 }).n, 0.5, 1e-9);
  near(fermiOf(8.47e22), 7.03, 5e-3);
  const t = laser({ up: 50 }); near(t.pass, 1, 1e-9);
  near(laser({ up: laser({}).need }).round, 1, 1e-9);
  // Within a factor of two of the measured 9.65e9 for silicon.
  const r = semi({}).ni / 9.65e9; assert.ok(r > 0.5 && r < 2, `${r}`);
});

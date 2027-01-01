import assert from 'node:assert/strict';
import test from 'node:test';
import { A0 } from '../src/physics/modern-atoms.js';
import { atom, barrier, box, radial, stm, well, wellWave } from '../src/physics/modern-wells.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${a} against ${b}`);
test('boxes, wells, barriers and shells agree with their second methods', () => {
  for (const L of [0.2, 1, 5]) for (const n of [1, 2, 5]) assert.ok(box({ L, n, to: 0.3 }).gap < 1e-5, `box ${box({ L, n }).gap}`);
  for (const U of [1, 5, 20]) for (const L of [0.3, 1, 2]) for (const E of [0.1, 0.5, 0.9]) assert.ok(well({ U, L, E: E * U }).gap < 2e-4, `well ${U} ${L} ${E} ${well({ U, L, E: E * U }).gap}`);
  for (const phi of [1, 4.5, 8]) for (const d of [0.1, 0.5, 1.5]) assert.ok(barrier({ phi, d }).gap < 1e-4, `barrier ${barrier({ phi, d }).gap}`);
  for (let Z = 1; Z <= 36; Z++) { assert.equal(atom({ Z }).gap, 0); assert.equal(atom({ Z }).sum, Z); }
});
test('known cases', () => {
  near(box({ L: 1, n: 1 }).E, 0.376, 1e-3);
  near(box({ L: 1, n: 1, to: 0.25 }).share, 0.25 - 1 / (2 * Math.PI), 1e-6);
  near(stm({ z: 0.8, x: 50 }).tenfold, 0.106, 0.01);
  // A very deep well comes close to the box.
  near(well({ U: 5000, L: 1, E: 0.3 }).level, 0.376, 0.03);
  assert.deepEqual(atom({ Z: 26 }).shell, [2, 8, 14, 2]);
  // At a level the wave fades on the far side too.
  const w = well({ U: 5, L: 1, E: 1 });
  const p = wellWave({ U: 5, L: 1, E: w.level }, 0.3);
  assert.ok(Math.abs(p.at(-1)[1]) < 0.2, `${p.at(-1)[1]}`);
  for (const f of Object.values(radial)) { let s = 0; for (let r = 0; r < 2; r += 1e-4) s += f(r, A0) * 1e-4; near(s, 1, 1e-3); }
  // The tails hold the share that adding up the wave gives.
  const q = wellWave({ U: 5, L: 1, E: w.level }, 0.6, 2000); let [o, all] = [0, 0];
  for (let i = 1; i < q.length; i++) { const a = ((q[i][1] ** 2 + q[i - 1][1] ** 2) / 2) * (q[i][0] - q[i - 1][0]); all += a; if (q[i][0] <= 1e-9) o += 2 * a; }
  near(w.outside, o / all, 0.05);
});

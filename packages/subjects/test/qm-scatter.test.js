import assert from 'node:assert/strict';
import test from 'node:test';
import { KE } from '../src/physics/qm-core.js';
import { barrierWave, collide, deltaPass, passBySum, step, thick, tipCurrent, transmission, transmissionByShot, waveNumber, workKappa } from '../src/physics/qm-scatter.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(a), Math.abs(b)), `${what}: ${a} against ${b}`);

test('a step keeps the current, and is the edge of a smooth ramp', () => {
  for (const s of [{ E: 5, V: 3 }, { E: 5, V: -20 }, { E: 1, V: 0.9 }]) { const r = step(s); near(r.R + r.T, 1, 1e-12, 'sum'); near(r.T, (r.q / r.k) * r.amp ** 2, 1e-12, 'flux'); }
  assert.equal(step({ E: 2, V: 3 }).R, 1);
});
test('barrier: closed form, shot and drawn wave agree', () => {
  for (const s of [{ E: 5, V: 6, w: 0.2 }, { E: 5, V: 10, w: 1 }, { E: 12, V: 6, w: 0.5 }, { E: 3, V: -8, w: 0.4 }, { E: 4, V: 4, w: 0.3 }, { E: 0.5, V: 9, w: 0.1 }]) {
    const T = transmission(s);
    const shot = transmissionByShot(s);
    near(T, shot.T, 1e-5, JSON.stringify(s));
    near(shot.R + shot.T, 1, 1e-9, 'current');
    const psi = barrierWave(s);
    const [a, b] = psi(s.w + 0.1);
    near(a * a + b * b, T, 1e-6, 'drawn');
    for (const x of [0, s.w]) { const [l, r] = [psi(x - 1e-7), psi(x + 1e-7)]; assert.ok(Math.hypot(l[0] - r[0], l[1] - r[1]) < 1e-5); }
  }
});
test('limits: thick barrier, full passage, narrow spike', () => {
  const s = { E: 2, V: 5, w: 1 };
  near(thick(s), transmission(s), 1e-4, 'thick');
  const q = Math.PI / 0.5;
  near(transmission({ E: 6 + KE * q * q, V: 6, w: 0.5 }), 1, 1e-12, 'one half wave fits');
  const d = deltaPass({ E: 3, alpha: 0.4 });
  near(d.T, transmission({ E: 3, V: 0.4 / 1e-5, w: 1e-5 }), 1e-3, 'delta');
  near(waveNumber(5, 9), Math.sqrt(4 / KE), 1e-12, 'kappa');
});
test('a packet keeps its norm, and its share past the barrier is the average over its waves', () => {
  for (const s of [{ E: 5, V: 6, w: 0.15 }, { E: 7, V: 4, w: 0.5 }, { E: 3, V: 9, w: 0.1, sigma: 0.7 }]) {
    const c = collide(s);
    assert.ok(Math.abs(c.norm - 1) < 1e-6 && c.lost < 1e-6, `norm ${c.norm}`);
    assert.ok(Math.abs(c.past - passBySum(s)) < 0.01, `${c.past} against ${passBySum(s)}`);
  }
});
test('tip current falls e-fold per 1/2κ', () => {
  const kappa = workKappa(4.5);
  const at = (z) => tipCurrent({ x: 0, z, atoms: [[0, 0]], kappa, z0: 0.5 });
  near(at(0.5), 1, 1e-12, 'reference'); near(at(0.5) / at(0.6), Math.exp(0.2 * kappa), 1e-9, 'per ångström');
  near(transmission({ E: 5, V: 9.5, w: 0.9 }) / transmission({ E: 5, V: 9.5, w: 1 }), Math.exp(0.2 * kappa), 1e-6, 'barrier');
});

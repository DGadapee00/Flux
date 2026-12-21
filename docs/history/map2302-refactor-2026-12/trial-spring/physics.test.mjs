import assert from 'node:assert/strict';
import test from 'node:test';
import { accel, critical, energy, exact, regime, step } from './physics.js';

const sets = [0, 0.8, 3, 8, 8 * (1 + 1e-6), 12, 20].flatMap((c) => [[1, 16], [0.5, 8], [2, 32]].map(([m, k]) => ({ m, c, k })));

test('the stepped motion and the exact solution agree for every kind of damping', () => {
  for (const p of sets) {
    let [x, v] = [0.25, -0.6];
    for (let n = 1; n <= 480 * 5; n++) {
      [x, v] = step(p, x, v, 1 / 480);
      if (n % 240) continue;
      const [ex, ev] = exact(p, 0.25, -0.6, n / 480);
      assert.ok(Math.abs(x - ex) < 1e-6 && Math.abs(v - ev) < 1e-5, `${JSON.stringify(p)} n=${n}: ${x} vs ${ex}`);
    }
  }
});
test('the exact solution satisfies the equation', () => {
  for (const p of sets) {
    const h = 1e-4;
    const at = (t) => exact(p, 0.2, 0.5, t)[0];
    const second = (at(0.7 + h) - 2 * at(0.7) + at(0.7 - h)) / h ** 2;
    assert.ok(Math.abs(second - accel(p, ...exact(p, 0.2, 0.5, 0.7))) < 1e-4);
  }
});
test('energy is kept without damping and only falls with it', () => {
  for (const p of sets) {
    let last = energy(p, 0.25, 0);
    for (let t = 0.1; t < 5; t += 0.1) {
      const e = energy(p, ...exact(p, 0.25, 0, t));
      if (p.c === 0) assert.ok(Math.abs(e - last) < 1e-12);
      else assert.ok(e <= last + 1e-12);
      last = e;
    }
  }
});
test('the regime changes at c = 2√(km)', () => {
  assert.equal(critical({ m: 1, k: 16 }), 8);
  assert.deepEqual([0, 7.9, 8, 8.1].map((c) => regime({ m: 1, k: 16, c })), ['none', 'under', 'critical', 'over']);
});

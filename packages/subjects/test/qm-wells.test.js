import assert from 'node:assert/strict';
import test from 'node:test';
import { boundStates, moments, simpson, stepper } from '../src/physics/qm-core.js';
import { boxEnergy, boxEnergyBySlope, deltaWell, doubleByShot, doubleWell, finiteWell, hermite, missByShot, oscillator, outside, pastTurning, trial } from '../src/physics/qm-wells.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(a), Math.abs(b)), `${what}: ${a} against ${b}`);

test('box energies', () => {
  near(boxEnergy(1, 1), 0.37603, 1e-4, 'electron in 1 nm');
  for (const n of [1, 3]) near(boxEnergy(n, 0.7), boxEnergyBySlope(n, 0.7), 1e-9, `slope ${n}`);
});
test('finite well levels agree with the matrix solver and make the shot die away', () => {
  for (const s of [{ V0: 10, L: 0.6 }, { V0: 2, L: 1 }, { V0: 0.5, L: 0.3 }, { V0: 20, L: 1.2 }]) {
    const { levels, count } = finiteWell(s);
    const pad = 12 / levels[0].kappa;
    const edge = s.L / 2 + Math.min(pad, 6);
    const grid = boundStates((x) => (Math.abs(x) < s.L / 2 ? 0 : s.V0), -edge, edge, { n: 6000, count });
    levels.forEach((l, i) => {
      if (l.kappa * 5 > 8) near(grid.levels[i].E, l.E, 6e-3, `level ${l.n} of ${JSON.stringify(s)}`);
      assert.ok(Math.abs(trial({ ...s, E: l.E }).a) < 1e-8 && Math.abs(missByShot({ ...s, E: l.E })) < 1e-6);
      const t = trial({ ...s, E: l.E });
      const total = simpson((x) => t.psi(x) ** 2, -s.L / 2, s.L / 2, 2000);
      const out = (1 + t.b * t.b) / (2 * t.kap);
      near(outside(s, l.n), out / (out + total), 1e-6, 'outside');
    });
  }
  near(trial({ V0: 10, L: 0.6, E: 3 }).a, missByShot({ V0: 10, L: 0.6, E: 3 }), 1e-7, 'miss');
});
test('a deep narrow well becomes the delta well', () => {
  const d = deltaWell(0.5);
  const L = 1e-4;
  near(d.E, finiteWell({ V0: 0.5 / L, L }).levels[0].E - 0.5 / L, 2e-3, 'energy');
});
test('oscillator states', () => {
  for (const n of [0, 1, 5, 20]) {
    near(simpson((u) => hermite(n, u) ** 2, -12, 12, 4000), 1, 1e-9, 'norm');
    near(Math.sqrt(simpson((u) => u * u * hermite(n, u) ** 2, -12, 12, 4000)), Math.sqrt(n + 0.5), 1e-9, 'spread');
  }
  const o = oscillator({ quantum: 0.5 });
  const g = boundStates(o.V, -7 * o.b, 7 * o.b, { n: 3000, count: 4 });
  g.levels.forEach((l, i) => near(l.E, (i + 0.5) * 0.5, 1e-4, `level ${i}`));
  near(pastTurning(0), 0.1573, 1e-3, 'past the turning points');
});
test('double well: energies by a shot, and the sloshing by Crank–Nicolson', () => {
  for (const s of [{ a: 0.8, w: 0.2, Vb: 4 }, { a: 0.6, w: 0.05, Vb: 1.3 }, { a: 1.2, w: 0.5, Vb: 3 }]) {
    const d = doubleWell(s);
    const [x, y] = doubleByShot(s, d);
    near(x, d.lo.E, 1e-7, 'lower'); near(y - x, d.gap, 1e-5, 'gap');
  }
  const s = { a: 0.8, w: 0.1, Vb: 3 };
  const d = doubleWell(s);
  const n = 1699;
  const dx = d.full / (n + 1);
  const re = Float64Array.from({ length: n }, (_, i) => (d.lo.psi((i + 1) * dx) + d.hi.psi((i + 1) * dx)) / Math.sqrt(2));
  const im = new Float64Array(n);
  const edge = (x) => { const [p, q] = [s.a, s.a + s.w]; const part = Math.max(0, Math.min(x + dx / 2, q) - Math.max(x - dx / 2, p)) / dx; return s.Vb * part; };
  const t = d.period * 0.3;
  const go = stepper({ V: edge, x0: dx, dx, n, dt: t / 800 });
  const before = moments(re, im, dx, dx).norm;
  go(re, im, 800);
  assert.ok(Math.abs(moments(re, im, dx, dx).norm - before) < 1e-9);
  let left = 0;
  for (let i = 0; i < n; i++) if ((i + 1) * dx < d.mid) left += (re[i] ** 2 + im[i] ** 2) * dx;
  near(left, d.left(t), 5e-3, 'chance on the left');
});

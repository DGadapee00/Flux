import assert from 'node:assert/strict';
import test from 'node:test';
import { PI_CASES, collapseData, verifyDimensionless } from '../src/mechanics/eml3015-pi.js';

test('every Pi group in PI_CASES has exact zero [M, L, T] dimension residual', () => {
  for (const [id, c] of Object.entries(PI_CASES)) {
    assert.equal(c.piGroups.length, c.n - c.r, `${id}: expected n - r groups`);
    for (const g of c.piGroups) {
      const check = verifyDimensionless(g.exponents, c.dims);
      assert.equal(check.gap, 0, `${id}/${g.name}: residual ${check.residual}`);
    }
  }
});

test('collapseData maps different fluids and sizes onto the same dimensionless master curve', () => {
  const a = collapseData({ caseId: 'sphere-drag', fluid: 'water', D: 0.05 });
  const b = collapseData({ caseId: 'sphere-drag', fluid: 'air', D: 0.25 });
  assert.ok(a.gap < 1e-6 && b.gap < 1e-6);
  // Raw drag forces differ wildly at the same speed, while dimensionless C_D(Re) matches exactly at equal Re.
  const sameRe = 10000;
  const cdA = a.master(sameRe);
  const cdB = b.master(sameRe);
  assert.ok(Math.abs(cdA - cdB) < 1e-9);

  const pipe = collapseData({ caseId: 'pipe-drop', fluid: 'water', D: 0.05 });
  const wave = collapseData({ caseId: 'wave-hull', fluid: 'water', D: 0.05 });
  assert.ok(pipe.gap < 1e-6 && wave.gap < 1e-6);
  assert.notEqual(pipe.master(sameRe), cdA, 'pipe-drop must use friction factor f(Re), not sphere C_D');
  assert.notEqual(wave.master(0.5), cdA, 'wave-hull must use wave coefficient C_w(Fr), not sphere C_D');
});

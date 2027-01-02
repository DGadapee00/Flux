import assert from 'node:assert/strict';
import test from 'node:test';
import { isentropicRatios, normalShock, nozzleFlow } from '../src/mechanics/eml3015-compressible.js';

test('isentropicRatios matches critical throat ratios at M = 1 for air (gamma = 1.4)', () => {
  const r = isentropicRatios(1, 1.4);
  assert.ok(Math.abs(r.AoverAstar - 1) < 1e-9);
  assert.ok(Math.abs(r.pOverP0 - 0.52828) < 1e-4);
  assert.ok(Math.abs(r.TOverT0 - 0.83333) < 1e-4);
});

test('normalShock agrees with Rankine-Hugoniot pressure-density check', () => {
  const s = normalShock(2.0, 1.4);
  assert.ok(s.M2 < 1);
  assert.ok(s.p2OverP1 > 4);
  assert.ok(s.gap < 1e-9, `shock gap too large: ${s.gap}`);

  const sub = normalShock(0.7, 1.4);
  assert.equal(sub.valid, false);
});

test('nozzleFlow resolves choked, subsonic, and shock-in-nozzle back-pressure regimes', () => {
  const sub = nozzleFlow({ backRatio: 0.96, areaExitRatio: 2.0, gamma: 1.4 });
  assert.equal(sub.choked, false);
  assert.equal(sub.regime, 'subsonic');
  assert.ok(sub.Mthroat > sub.Mexit + 0.2, `expected Mthroat > Mexit, got ${sub.Mthroat} vs ${sub.Mexit}`);
  assert.ok(sub.gap < 1e-6);

  const s1 = nozzleFlow({ backRatio: 0.90, areaExitRatio: 2.0, gamma: 1.4 });
  const s2 = nozzleFlow({ backRatio: 0.60, areaExitRatio: 2.0, gamma: 1.4 });
  assert.equal(s1.choked, true);
  assert.equal(s1.regime, 'shock-inside');
  assert.equal(s2.regime, 'shock-inside');
  assert.ok(s2.Mexit > s1.Mexit, 'lower back pressure pushes shock downstream and raises exit Mach');
  assert.ok(s2.p0Loss < s1.p0Loss, 'stronger shock causes larger stagnation pressure drop');
  assert.ok(s1.gap < 1e-6 && s2.gap < 1e-6);
});

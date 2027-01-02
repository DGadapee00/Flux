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

  const choked = nozzleFlow({ backRatio: 0.45, areaExitRatio: 2.0, gamma: 1.4 });
  assert.equal(choked.choked, true);
  assert.ok(choked.gap < 1e-5, `nozzle gap: ${choked.gap}`);
});

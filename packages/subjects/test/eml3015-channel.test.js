import assert from 'node:assert/strict';
import test from 'node:test';
import { channelFlow, hydraulicJump } from '../src/mechanics/eml3015-channel.js';

test('channelFlow finds critical depth, Froude number, and Manning slope agreement', () => {
  const r = channelFlow({ q: 2.5, y: 0.6, b: 3, n: 0.014, slope: 0.002 });
  assert.ok(r.yc > 0);
  assert.ok(r.E > r.Ec - 1e-9);
  assert.ok(r.Fr > 1, '0.6 m at q = 2.5 m²/s should be supercritical');
  assert.equal(r.regime, 'supercritical');
  assert.ok(r.gap < 1e-9, `gap too large: ${r.gap}`);
  assert.ok(r.Qmanning > 0);
});

test('hydraulicJump matches Belanger equation against specific force M1 = M2 and handles subcritical input', () => {
  const sup = hydraulicJump({ q: 2.5, y1: 0.4 });
  assert.equal(sup.possible, true);
  assert.ok(sup.Fr1 > 1);
  assert.ok(sup.y2 > sup.y1);
  assert.ok(sup.dE > 0);
  assert.ok(sup.gap < 1e-6, `jump gap too large: ${sup.gap}`);

  const sub = hydraulicJump({ q: 2.5, y1: 1.5 });
  assert.equal(sub.possible, false);
  assert.equal(sub.y2, 1.5);
  assert.equal(sub.dE, 0);
});

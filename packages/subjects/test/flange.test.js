import assert from 'node:assert/strict';
import test from 'node:test';
import { FLANGE, flangeChecks, flangeNumbers } from '../src/design/flange.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} against ${b}`);
const n = flangeNumbers();

test('every number of the flange agrees with a second method', () => {
  const rows = flangeChecks();
  assert.ok(rows.length >= 10);
  for (const [what, a, b, tol = 1e-6] of rows) near(a, b, tol * Math.max(1, Math.abs(b)), what);
});

test('the bolts: hand values', () => {
  near(n.bolt.separation, 500 * Math.PI * 2.25 ** 2 / 4, 1e-9, 'separating force');
  near(n.bolt.each, 331.3, 0.1, 'each bolt');
  near(n.bolt.margin, 11.5, 0.1, 'margin');
  assert.ok(n.joint.clampAtProof > 0, 'the joint stays shut at proof');
  assert.equal(n.proof.psi, 750);
});

test('the seal is squeezed enough for any good parts, and too little by the bad groove', () => {
  const { squeeze } = n;
  assert.ok(squeeze.nominal - squeeze.rss > squeeze.min);
  assert.ok(squeeze.nominal - squeeze.worst < squeeze.min, 'the worst case alone would fail');
  assert.ok(n.rework.squeezeBefore < squeeze.min);
  near(n.rework.grooveAfter, FLANGE.groove.depth, 1e-12, 'groove after the skim');
  assert.ok(n.rework.thicknessAfter >= FLANGE.thickness - FLANGE.thicknessTol);
  assert.ok(n.rework.lengthAfter >= FLANGE.length - FLANGE.lengthTol);
});

test('a bolt still passes the hole at its worst size and place', () => {
  assert.ok(n.hole.gapWorst > 0);
  near(n.hole.allowed, 0.016, 1e-9, 'floating fastener allowance');
});

test('the drawing agrees with itself', () => {
  const f = FLANGE;
  assert.ok(f.groove.id >= f.bore && f.groove.od < f.boltCircle - f.hole);
  assert.ok(f.boltCircle + f.hole < f.od);
  assert.ok(f.seal.height > f.groove.depth);
});

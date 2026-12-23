import assert from 'node:assert/strict';
import test from 'node:test';
import { FLANGE, flangeChecks, flangeNumbers, jointAt, partingPsi, skimmed, turnedFinish } from '../src/design/flange.js';
import { boltedJointNetwork } from '../src/design/joints.js';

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

test('the joint at any pressure: the formula against the spring network, up to and past parting', () => {
  for (let psi = 0; psi <= 3000; psi += 50) {
    const at = jointAt(psi);
    const net = boltedJointNetwork({ Fi: n.joint.low, P: at.each, ratio: n.joint.ratio });
    near(at.clamp, net.Fm, 0.01, `clamp at ${psi} psi`);
    near(at.bolt, net.Fb, 0.01, `bolt at ${psi} psi`);
    assert.equal(at.open, psi > partingPsi());
    assert.ok(at.open ? at.gap > 0 && at.gap < 0.001 : at.gap === 0);
  }
  near(jointAt(n.proof.psi).clamp, n.joint.clampAtProof, 1e-9, 'clamp at proof');
});

test('a turned finish: the roughness of the cups, added up along the profile, is the Ra asked for', () => {
  for (const ra of [32e-6, 63e-6]) {
    const { height, feed, nose } = turnedFinish(ra);
    const m = 20000;
    const y = Array.from({ length: m }, (_, i) => ((((i + 0.5) / m - 0.5) * feed) ** 2) / (2 * nose));
    const mean = y.reduce((s, v) => s + v, 0) / m;
    near(y.reduce((s, v) => s + Math.abs(v - mean), 0) / m, ra, ra * 1e-4, 'Ra');
    near(nose - Math.sqrt(nose ** 2 - (feed / 2) ** 2), height, height * 0.01, 'height, against a true circle');
  }
});

test('skimming the face: the reported cut mends every size, and there is a cut that is too much', () => {
  const at = skimmed(n.rework.skim);
  near(at.groove, FLANGE.groove.depth, 1e-12, 'groove');
  near(at.squeeze, n.squeeze.nominal, 1e-12, 'squeeze');
  near(at.thickness, n.rework.thicknessAfter, 1e-12, 'thickness');
  near(at.length, n.rework.lengthAfter, 1e-12, 'length');
  assert.ok(skimmed(0.012).groove < FLANGE.groove.depth - FLANGE.groove.tol);
});

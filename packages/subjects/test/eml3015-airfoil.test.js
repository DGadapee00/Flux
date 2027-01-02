import assert from 'node:assert/strict';
import test from 'node:test';
import { airfoilPerformance } from '../src/mechanics/eml3015-airfoil.js';

test('airfoilPerformance matches Kutta-Joukowski circulation check before stall and shows finite lift drop post-stall', () => {
  const pre = airfoilPerformance({ profile: 'cambered', alphaDeg: 6, V: 40, chord: 1.2, span: 10, rho: 1.225 });
  assert.equal(pre.stalled, false);
  assert.ok(pre.CL > 0.5 && pre.CL < 1.8);
  assert.ok(pre.CD > pre.CD0);
  assert.ok(pre.gap < 1e-9, `gap too large: ${pre.gap}`);
  assert.ok(pre.LoverD > 5);

  const atStall = airfoilPerformance({ profile: 'cambered', alphaDeg: 15.5, V: 40, chord: 1.2, span: 10, rho: 1.225 });
  const justPast = airfoilPerformance({ profile: 'cambered', alphaDeg: 15.6, V: 40, chord: 1.2, span: 10, rho: 1.225 });
  assert.ok(justPast.CL <= atStall.CL, `expected CL drop past stall: ${atStall.CL} -> ${justPast.CL}`);
  const post = airfoilPerformance({ profile: 'cambered', alphaDeg: 22, V: 40, chord: 1.2, span: 10, rho: 1.225 });
  assert.equal(post.stalled, true);
  assert.ok(post.CL < pre.CL || post.CD > 3 * pre.CD);
  assert.ok(post.gap < 1e-9);
});

test('symmetric airfoil has zero lift at zero angle of attack', () => {
  const r = airfoilPerformance({ profile: 'symmetric', alphaDeg: 0, V: 30, chord: 1, span: 8, rho: 1.225 });
  assert.equal(r.stalled, false);
  assert.ok(Math.abs(r.CL) < 1e-12);
  assert.ok(Math.abs(r.lift) < 1e-9);
  assert.ok(r.CDi < 1e-12);
});

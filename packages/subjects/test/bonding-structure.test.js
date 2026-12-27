import assert from 'node:assert/strict';
import test from 'node:test';
import { mie, strongest, strongestNumeric } from '../src/matsci/bonding.js';
import { STRUCTURES, cutCell, plane, planeByVectors } from '../src/matsci/crystal.js';
import { FAMILY, LAMBDA, allowed, between, extraPath, extraPathByRays, heights, pattern, structureFactor, xrdChecked } from '../src/matsci/xrd.js';

const near = (a, b, rel = 1e-6) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} vs ${b}`);
const SETS = [];
for (let h = 0; h <= 3; h++) for (let k = 0; k <= 3; k++) for (let l = 0; l <= 3; l++) if (h + k + l) SETS.push([h, k, l]);

test('the largest pull: the formula and a walk agree', () => {
  for (const [n, m] of [[1, 9], [6, 12], [1, 3], [2, 6]]) {
    const w = mie({ E0: 3, r0: 2.4, n, m });
    const [a, b] = [strongest(w), strongestNumeric(w)];
    near(b.r, a.r, 1e-5);
    near(b.F, a.F, 1e-9);
  }
});

test('planes: spacing and atoms per area agree with vectors, for every index up to 3', () => {
  for (const structure of ['sc', 'bcc', 'fcc']) for (const [h, k, l] of SETS) {
    const [a, b] = [plane({ structure, a: 0.36, h, k, l }), planeByVectors({ structure, a: 0.36, h, k, l })];
    near(b.d, a.d);
    near(b.perArea, a.perArea);
  }
});

test('the closest-packed planes are (111) in FCC and (110) in BCC', () => {
  const best = (structure) => SETS.map((s) => [s, plane({ structure, a: 1, h: s[0], k: s[1], l: s[2] }).perArea]).sort((p, q) => q[1] - p[1])[0][0];
  assert.deepEqual(best('fcc').map((v) => v / best('fcc')[0]), [1, 1, 1]);
  assert.deepEqual([...best('bcc')].sort(), [0, 1, 1]);
  // Touching spheres on FCC (111) cover π/√12 of it, the most circles can.
  const R = 1 / STRUCTURES.fcc.aOfR(1);
  near(plane({ structure: 'fcc', a: 1, h: 1, k: 1, l: 1 }).perArea * Math.PI * R * R, Math.PI / Math.sqrt(12));
});

test('the cut through the cell lies on the plane and on the cell', () => {
  assert.equal(cutCell(1, 1, 1, 1).length, 3);
  assert.equal(cutCell(1, 1, 1, 1.5).length, 6);
  assert.equal(cutCell(1, 0, 0, 0.5).length, 4);
  for (const [h, k, l] of SETS) for (const p of cutCell(h, k, l, 1)) {
    assert.ok(Math.abs(p[0] * h + p[1] * k + p[2] * l - 1) < 1e-9);
    assert.ok(p.every((v) => v > -1e-9 && v < 1 + 1e-9));
  }
});

test('X-ray: heights match the structure factor, and the extra path matches the rays', () => {
  for (const [struct, a] of [['fcc', 0.3615], ['bcc', 0.2866], ['sc', 0.3359]]) {
    const [one, two] = [heights({ struct, a }), xrdChecked({ struct, a }).peaks];
    assert.equal(one.length, two.length);
    one.forEach((p, i) => near(p.rel, two[i].rel, 1e-9));
    near(pattern(one, one[0].tt), one[0].rel, 1e-3);
  }
  for (const theta of [0.1, 0.4, 1.1]) near(extraPathByRays(0.2, theta), extraPath(0.2, theta), 1e-4);
  assert.ok(LAMBDA > 0.154);
});

test('a plane set is missing exactly when half the atoms fall half way between its planes', () => {
  for (const struct of ['sc', 'bcc', 'fcc']) for (const f of Object.values(FAMILY)) {
    const missing = structureFactor(struct, ...f) < 1e-9;
    assert.equal(missing, !allowed(struct, ...f));
    assert.equal(missing, between(struct, f) > 0.4, `${struct} ${f}`);
  }
});

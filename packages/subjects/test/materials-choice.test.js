import assert from 'node:assert/strict';
import test from 'node:test';
import { KINDS, compositeClosed, compositeTurned, layers, ply } from '../src/matsci/composite.js';
import { F, METAL, mmPerYear } from '../src/matsci/galvanic.js';
import { SODA, YEAR, log10eta, sunkAfter, thicker } from '../src/matsci/glass.js';
import { STRIP, droop, loadOf } from '../src/matsci/polymer.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b)), `${a} against ${b}`);

test('a strip that bends a little follows FL³/3EI, and a strip that bends a lot keeps its first integral', () => {
  near(droop(0.01).sag, 0.01 / 3, 1e-3);
  for (const k of [0.1, 1, 5, 20, 60]) { const d = droop(k); near(d.m0 ** 2, 2 * k * Math.sin(d.tip), 2e-3); assert.ok(d.sag < 1); }
  near(loadOf(3e9), (STRIP.F * 0.01) / (3e9 * 2.25e-11));
  assert.equal(loadOf(1), 60);
});
test('a pane keeps its volume as it sinks', () => {
  const n = 1000;
  let wide = 0;
  for (let i = 0; i < n; i++) wide += thicker(560, (i + 0.5) / n) / n;
  near(wide, sunkAfter(560) / SODA.H);
  near(thicker(560, 1), (SODA.rho * SODA.g * SODA.H * YEAR) / (3 * 10 ** log10eta(560)), 1e-3);
});
test('a composite at any angle agrees with turning the stress', () => {
  for (const kind of Object.keys(KINDS)) for (const f of [0, 0.3, 0.6]) for (let deg = 0; deg <= 90; deg += 7.5) {
    const [a, b] = [compositeClosed({ kind, f, deg }), compositeTurned({ kind, f, deg })];
    for (const k of ['ex', 'ey', 'gxy']) assert.ok(Math.abs(a[k] - b[k]) < 1e-12, `${kind} ${f} ${deg} ${k}: ${a[k]} ${b[k]}`);
  }
});
test('the bounds are what thin layers add up to, and bare matrix is the same at every angle', () => {
  for (const kind of Object.keys(KINDS)) { const [p, l] = [ply({ kind, f: 0.4 }), layers({ kind, f: 0.4 })]; near(p.E1, l.E1); near(p.E2, l.E2); }
  for (const deg of [0, 30, 45, 90]) near(compositeClosed({ kind: 'glass', f: 0, deg }).E, 3.5);
});
test('Faraday: a year of current, counted atom by atom', () => {
  for (const [id, { M, n, rho }] of Object.entries(METAL)) {
    const atoms = YEAR / 1.602177e-19 / n;
    near(mmPerYear(id), ((atoms / 6.02214e23) * M) / (rho * 1e6) * 1000, 1e-4);
  }
  near(mmPerYear('iron'), 1.16, 2e-3);
  assert.equal(F, 96485);
});

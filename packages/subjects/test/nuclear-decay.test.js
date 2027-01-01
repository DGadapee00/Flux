import assert from 'node:assert/strict';
import test from 'node:test';
import { ALPHAS, BETAS, HALF, YEAR, ageFrom, ages, alphaDecay, betaDecay, decayOf, twoStep, twoStepNumeric } from '../src/physics/nuclear-decay.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${what}: ${a} against ${b}`);

test('the decay law agrees with small steps and with a crowd of random nuclei', () => {
  for (const x of [0, 0.3, 1, 3.7, 6]) assert.ok(decayOf({ half: HALF['I-131'], x, N0: 1e12 }).gap < 1e-9, `${x}`);
  const list = ages(20000, 11);
  for (const x of [0.5, 1, 2, 4]) { const want = 2 ** -x; assert.ok(Math.abs(list.filter((a) => a > x).length / 20000 - want) < 4 * Math.sqrt((want * (1 - want)) / 20000), `${x}`); }
});

test('a chain of two agrees with small steps, settles, and peaks where the activities are equal', () => {
  for (const q of [{ T1: 65.93, T2: 6.007, t: 24 }, { T1: 65.93, T2: 6.007, t: 40, since: 24 }, { T1: 1, T2: 10, t: 12 }]) { const [a, b] = [twoStep(q), twoStepNumeric(q)]; near(a.N1, b.N1, 1e-8, 'parent'); near(a.N2, b.N2, 1e-8, 'daughter'); }
  const g = twoStep({ T1: 65.93, T2: 6.007, t: 0 });
  const top = twoStep({ T1: 65.93, T2: 6.007, t: g.peak });
  near(top.A2, top.A1, 1e-9, 'at the peak');
  const late = twoStep({ T1: 65.93, T2: 6.007, t: 120 });
  near(late.A2 / late.A1, 65.93 / (65.93 - 6.007), 1e-5, 'late ratio');
});

test('tunneling follows the measured half-lives over 24 powers of ten', () => {
  for (const o of ALPHAS) {
    const r = alphaDecay(o);
    assert.ok(r.gap < 1e-9, o.key);
    const off = Math.abs(Math.log10(r.half / o.measured));
    assert.ok(off < (o.key === 'Po-210' ? 2.5 : 1.3), `${o.key} is off by 10^${off}`);
  }
  near(ALPHAS.find((o) => o.key === 'Ra-226').Q, 4.871, 1e-3, 'radium');
});

test('beta spectra are normalized two ways and give the electron under half', () => {
  for (const [key, Q] of Object.entries(BETAS)) { const r = betaDecay({ Q, T: Q * 0.4 }); assert.ok(r.gap < 1e-4, `${key} ${r.gap}`); assert.ok(r.mean / Q > 0.3 && r.mean / Q < 0.45, key); near(betaDecay({ Q, T: Q }).below, 1, 1e-9, key); }
});

test('ages invert the decay law', () => {
  for (const t of [1e8, 2.6e9]) { const left = 2 ** (-t / (HALF['U-238'] / YEAR)); near(ageFrom((1 - left) / left, HALF['U-238'] / YEAR), t, 1e-9, 'uranium'); }
});

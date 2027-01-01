import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BARE, PLANETS, bareByBalance, beat, cepheid, giant, orbitBySteps, path, pathBySteps, shell } from '../src/physics/giants.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a / b - 1) < tol, `${what}: ${a} against ${b}`);

test('the Sun as a giant, with its planets', () => {
  near(giant({ at: 2 }).R, 165, 0.02, 'first giant, against OpenStax Table 22.4');
  near(giant({ at: 3 }).R, 10, 0.05, 'helium, against the same table');
  for (let at = 0; at <= 4; at += 0.25) for (const lost of [0, 0.2, 0.4]) {
    const c = giant({ at, lost });
    assert.ok(c.gap < 1e-4);
    near(c.orbits.earth, orbitBySteps(PLANETS.earth, lost), 1e-4, 'orbit');
    near(c.earth, bareByBalance(c.L, c.orbits.earth / PLANETS.earth), 2e-3, 'warmth');
  }
  near(BARE, bareByBalance(1, 1), 2e-3, 'bare Earth');
});
test('a Cepheid gives its distance by magnitudes and by light', () => {
  for (const logP of [0.5, 0.73, 1.5]) for (const m of [4, 19, 26]) for (const dust of [0, 1]) assert.ok(cepheid({ logP, m, dust }).gap < 1e-9);
  near(cepheid({ logP: Math.log10(5.366), m: 3.95 }).d, 273, 0.1, 'Delta Cephei');
  near(Math.max(...Array.from({ length: 101 }, (_, i) => beat(i / 100))) - Math.min(...Array.from({ length: 101 }, (_, i) => beat(i / 100))), 0.9, 1e-3, 'swing of 0.9 magnitudes');
});
test('the light of a shell, by formula and by steps along the line of sight', () => {
  for (const q of [0, 0.5, 0.9]) for (const b of [0, 0.3, 0.7, 0.95]) near(path(b, q) || 1, pathBySteps(b, q) || 1, 2e-3, `b ${b} q ${q}`);
  for (const q of [0, 0.6, 0.9]) assert.ok(shell({ b: 0, q }).gap < 1e-9);
});

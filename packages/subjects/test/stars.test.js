import assert from 'node:assert/strict';
import test from 'node:test';
import { dwarf, escape, horizon, limitMass, spun, squeeze } from '../src/physics/remnants.js';
import { brightnessRatio, lines, orbit, parsecs, parsecsByTriangle, weigh } from '../src/physics/spectra.js';
import { balance, cluster, coreByStructure, lifetime, lifetimeByCount, turnoff } from '../src/physics/stellar.js';

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * Math.abs(want), `${what}: ${got}, expected ${want}`);

test('hydrogen lines are strongest near 10,000 K, and the Sun has more calcium ready than hydrogen', () => {
  let best = [0, 0];
  for (let T = 3000; T <= 30000; T += 50) {
    const c = lines({ T });
    assert.ok(c.gap < 1e-6, `${T}`);
    if (c.hydrogen > best[1]) best = [T, c.hydrogen];
  }
  assert.ok(best[0] > 9000 && best[0] < 11000, `${best}`);
  const sun = lines({ T: 5772 });
  assert.ok(sun.calcium > 100 * sun.hydrogen);
});

test('orbits give the measured speeds of Cygnus X-1 and of the Sun and Jupiter', () => {
  const put = (m1, m2, P, tilt) => orbit({ logM1: Math.log10(m1), logM2: Math.log10(m2), logP: Math.log10(P), tilt, phase: 0.2 });
  near(put(39.1, 19.5, 5.599829, 28.8).seen, 74.77, 0.005, 'Cygnus X-1');
  near(put(1, 0.000955, 4333, 90).seen * 1000, 12.5, 0.01, 'Jupiter');
  const c = put(4, 1.5, 20, 90);
  const w = weigh({ v1: c.speed, v2: c.other, days: 20 });
  near(w.m1, 4, 1e-6, 'm1'); near(w.m2, 1.5, 1e-6, 'm2');
});

test('distance and magnitudes', () => {
  near(parsecsByTriangle(0.1), parsecs(0.1), 1e-6, 'parallax');
  near(brightnessRatio(5), 100, 1e-9, 'five magnitudes');
});

test('the balance puts the Sun at one radius, and the core goes as M/R', () => {
  near(balance({ logM: 0, logR: 0 }).rest, 1, 1e-6, 'rest');
  const base = coreByStructure(1, 1);
  assert.ok(base > 1e7 && base < 2e7, `${base} K`);
  near(coreByStructure(3, 1.7) / base, 3 / 1.7, 0.01, 'M/R');
});

test('lifetimes are near the published ones, and the turn-off undoes them', () => {
  for (const [M, t] of [[3.3, 5e8], [1.7, 2.7e9], [1.1, 9e9]]) near(lifetime(M), t, 0.12, `${M} Suns`);
  for (const M of [0.4, 1, 6, 30]) { near(turnoff(lifetime(M)), M, 1e-6, 'turn-off'); near(lifetimeByCount(M), lifetime(M), 0.002, 'count'); }
  near(cluster({ logAge: 2 }).M, 6.43, 0.002, 'M41');
});

test('white dwarfs match 40 Eridani B and shrink to nothing at the limit', () => {
  near(dwarf({ M: 0.558 }).R, 0.01308, 0.02, '40 Eridani B');
  let last = Infinity;
  for (let M = 0.2; M <= 1.43; M += 0.1) { const c = dwarf({ M }); assert.ok(c.gap < 1e-3 && c.km < last, `${M}`); last = c.km; }
  near(limitMass(), 1.44, 0.02, 'limit');
});

test('escape speed, the horizon and spin', () => {
  near(escape(1, 695700) * 299792.458, 617.7, 0.001, 'the Sun');
  near(horizon(1), 2.953, 0.001, 'one Sun');
  near(horizon(4e6), 1.18e7, 0.005, 'the galaxy’s centre');
  assert.equal(squeeze({ logM: Math.log10(19.5), logR: 1.7 }).trapped, true);
  near(spun(1800, 3000, 12), 0.0288, 1e-9, 'spin');
});

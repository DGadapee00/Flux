import assert from 'node:assert/strict';
import test from 'node:test';
import { MARS_YEAR, days, mars, miss, path, transfer } from '../src/physics/planets/orbits.js';
import { LIQUID, MU_MOST, STIFF, balancePoint, hillRadius, leash, meetings, resonance, tide } from '../src/physics/planets/tides.js';

const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * Math.abs(want), `${what}: ${got}, expected ${want}`);

test('orbits: the published years, speeds and distances come out', () => {
  near(MARS_YEAR, 686.98, 1e-4, 'Mars year');
  near(days(5.2038), 4332.6, 1e-3, 'Jupiter');
  for (let day = 0; day < 687; day += 23) { const c = mars({ day, guess: MARS_YEAR }); near(c.r, Math.hypot(...c.truth), 1e-3, `sight lines on day ${day}`); }
  for (const g of [670, 680, 684, 690, 700]) assert.ok(miss(g) > 50 * miss(MARS_YEAR), `${g} days`);
  const m = path({ a: 0.3871, e: 0.2056, phase: 0 });
  near(m.fast, 58.98, 2e-3, 'Mercury, closest'); near(m.slow, 38.86, 2e-3, 'Mercury, farthest');
  const t = transfer({ r2: 1.5237 });
  near(t.dv1, 2.945, 2e-3, 'first burn'); near(t.wait, 779.9, 1e-3, 'wait');
});

test('tides: the last liquid shape, the lift-off of a stone, and the balance point', () => {
  // Chandrasekhar's table gives 0.090093 for the Roche limit.
  near(MU_MOST, 0.090093, 1e-4);
  near(LIQUID, 2.4552, 1e-3);
  near(tide({ d: STIFF, dense: 1 }).ratio, 1, 1e-9);
  const [a, b, c] = tide({ d: 2.6, dense: 1 }).axes;
  near(a * b * c, 1, 1e-9);
  assert.ok(a > b && b > c);
  // The Hill radius is the small-planet limit of the true balance point.
  near(balancePoint(3e-9), hillRadius(1, 3e-9, 1), 2e-3);
});

test('leash: the kept quantity is kept, and a tighter step gives the same fate', () => {
  for (const [f, way, stays] of [[0.257, 1, true], [0.514, 1, false], [0.514, -1, true], [1.1, -1, false]]) {
    const r = leash(f, way);
    assert.equal(r.out === null, stays, `${f} ${way}`);
    assert.ok(r.drift < 1e-3, `${f} ${way} ${r.drift}`);
  }
});

test('meetings: simple ratios give fixed places', () => {
  for (const [p, q] of [[3, 1], [2, 1], [5, 2], [3, 2]]) near(meetings({ a: resonance(p, q) }).widest, 360 / (p - q), 1e-6);
  near(resonance(3, 1), 2.502, 1e-3);
});

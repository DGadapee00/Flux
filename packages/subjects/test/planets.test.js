import assert from 'node:assert/strict';
import test from 'node:test';
import { MARS_YEAR, days, mars, miss, path, transfer } from '../src/physics/planets/orbits.js';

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

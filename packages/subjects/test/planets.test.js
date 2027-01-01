import assert from 'node:assert/strict';
import test from 'node:test';
import { MARS_YEAR, days, mars, miss, path, transfer } from '../src/physics/planets/orbits.js';
import { hidden, sniff, transit, wobble } from '../src/physics/planets/others.js';
import { alHeat, feeding, gather, snowLine } from '../src/physics/planets/making.js';
import { comet, fall, kneaded, warmIce } from '../src/physics/planets/small.js';
import { SKIES, blanket, column, keeping, scaleHeight } from '../src/physics/planets/air.js';
import { WORLDS, ball, core, heatAt } from '../src/physics/planets/inside.js';
import { clock, craters, isochron, lumpy, mountain, plain } from '../src/physics/planets/surface.js';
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

test('surfaces: craters, isochrons and mountains agree by two routes', () => {
  for (const T of [0.5, 2, 3.6, 4.1]) { const c = plain({ T, D: 2 }); assert.ok(c.gap < 1e-4); assert.ok(Math.abs(c.seen - c.count) < 2 + Math.sqrt(c.count), `${T}`); }
  near(1e4 * craters(1), 8.38, 1e-3);
  assert.ok(isochron({ T: 4.55, start: 0.699, rich: 1.5 }).gap < 1e-9);
  near(mountain({ h: 8.85, g: 9.81, strength: 250, rho: 2700 }).most, 9.439, 1e-3);
  near(clock(1, 4.47), 4.47, 1e-9);
  // A ball of the lumpy radius holds a mountain as high as itself.
  const R = lumpy(250, 3000);
  near(mountain({ h: 1, g: (4 / 3) * Math.PI * 6.674e-11 * 3000 * R * 1000, strength: 250, rho: 3000 }).most, R, 1e-9);
});

test('inside: shells add up, and the series matches the steps', () => {
  for (const [id, x, dense, tol] of [['earth', 0.597, 11, 1e-3], ['moon', 0.258, 7, 1e-3], ['ganymede', 0.521, 5.5, 1e-3]]) { const w = WORLDS[id]; const c = core({ x, dense, mean: w.mean, k: w.k }); near(c.k, w.k, tol); assert.ok(c.gap < 1e-5); }
  near(heatAt(4.5), 7.385e-12, 1e-3);
  for (const a of [[100, 0.05, 1500], [500, 2, 1500], [1737, 4.5, 1500], [1000, 4.5, 300]]) assert.ok(ball({ R: a[0], t: a[1], T0: a[2] }).gap < 2e-3, `${a}`);
});

test('air: blankets, tails and columns agree by two routes', () => {
  near(blanket({ d: 1, A: 0.3, n: 0 }).T, 254.58, 1e-4);
  for (const n of [0, 0.6, 5, 111]) assert.ok(blanket({ d: 0.7, A: 0.5, n }).gap < 1e-9);
  for (const a of [[1, 1000, 10.8], [2, 250, 4.9], [18, 390, 2.38], [28, 1000, 10.8]]) assert.ok(keeping({ m: a[0], T: a[1], vesc: a[2] }).gap < 2e-3, `${a}`);
  for (const id of Object.keys(SKIES)) for (const z of [1, 20, 60]) assert.ok(column(SKIES[id], z).gap < 1e-5, `${id} ${z}`);
  near(scaleHeight(288, 9.81, 28.97), 8.43, 1e-3);
});

test('small worlds: kneaded moons, comets and falling rocks agree by two routes', () => {
  const io = kneaded({ M: 1.898e27, a: 421.8, e: 0.0041, R: 1821.6, soft: 0.015 });
  near(io.heat, 9.31e13, 2e-3);
  assert.ok(io.gap < 2e-3);
  near(io.days, 1.77, 1e-3);
  for (const r of [0.4, 1, 2.5, 6]) { const w = warmIce(r); near(5.67e-8 * w.T ** 4 + 2.84e6 * w.Z, w.inn, 1e-6); }
  assert.ok(comet({ q: 0.587, e: 0.967, nu: 1, R: 5, f: 0.2 }).gap < 1e-6);
  const rock = fall({ L: 20, v: 18, angle: 45, rho: 2600, strength: 2 });
  assert.ok(rock.burst > 18 && rock.burst < 26, 'the published table has 22.4 km');
  for (const L of [1, 30, 300, 9000]) assert.ok(fall({ L, v: 20, angle: 30, rho: 3000, strength: 3 }).gap < 0.02, `${L} m`);
});

test('making planets: the eaten ring and the bent path agree by two routes', () => {
  near(snowLine(), 2.713, 1e-3);
  for (const r of [0.4, 1, 5.2, 30]) assert.ok(feeding({ r, rich: 2 }).gap < 1e-9);
  near(feeding({ r: 1 }).mass, 0.0394, 3e-3);
  for (const v of [0.05, 0.2, 1, 5]) assert.ok(gather({ R: 500, v }).gap < 1e-4, `${v} km/s`);
  near(alHeat(0) / alHeat(0.717), 2, 1e-9);
});

test('other worlds: dips, wobbles and thick air agree by two routes', () => {
  near(hidden(0.1, 0), 0.01, 1e-9);
  for (const x of [0, 0.5, 0.95, 1.05]) assert.ok(transit({ Rs: 1, M: 1, Rp: 11, a: 1, b: 0.3, x }).gap < 1e-4, `${x}`);
  near(transit({ Rs: 0.1191, M: 0.0898, Rp: 0.92, a: 0.02925, b: 0, x: 0 }).P, 6.1, 5e-3);
  for (const e of [0, 0.3, 0.7]) assert.ok(wobble({ m: 2, M: 1, P: 300, tilt: 60, e, w: 40 }).gap < 1e-4, `${e}`);
  near(wobble({ m: 1, M: 1, P: 4333, tilt: 90, e: 0 }).K, 12.46, 2e-3);
  assert.ok(sniff({ Rs: 1, Rp: 10, T: 900, M: 2.3, g: 8, lam: 4.3, gases: ['carbon'] }).gap < 1e-6);
});

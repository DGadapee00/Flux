/** Vacancies, diffusion, slip, cold work, annealing and grain size (src/matsci/): known values, and each closed form by a second route. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { fraction, lowestCount, minimumByHand } from '../src/matsci/vacancies.js';
import { carburize, carburizeNumeric, diffusivity, surfaceFlux, temperatureFor, uptake, uptakeNumeric, walkSpread } from '../src/matsci/diffusion.js';
import { FCC_SYSTEMS, idealShear, idealShearNumeric, pullIn, schmidAll, schmidAllByTensor } from '../src/matsci/slip.js';
import { grainFor, pileup, yieldAt, yieldBySearch } from '../src/matsci/hallpetch.js';
import { COPPER, addedBy, flow, halfTime, headStart, leftToNeck, softYield, strainFor, tangle, worked, workedByRates } from '../src/matsci/coldwork.js';
import { createGrains, grainAt } from '../src/matsci/grains.js';

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const close = (a, b, rel, what) => near(a, b, rel * Math.abs(b), what);

test('counting arrangements on a sheet gives the same number of empty sites as the formula', () => {
  for (const T of [400, 600, 800, 1000, 1300]) near(lowestCount(4000, 0.25, T), 4000 * fraction(0.25, T), 1, `4000 sites at ${T} K`);
  assert.equal(lowestCount(400, 1, 1000), 0, 'a real metal: none on a sheet this small');
  for (const T of [400, 1300]) close(minimumByHand(0.25, T), fraction(0.25, T), 1e-6, 'the lowest point of the curve');
});

test('diffusion: the flux, the uptake and the temperature that a depth needs', () => {
  const s = { TC: 930, hours: 5 };
  const D = diffusivity(s.TC);
  const t = 18000;
  close(uptakeNumeric(s), uptake(D, t, 1), 2e-3, 'what went in, from the grid');
  close((uptake(D, t * 1.0001, 1) - uptake(D, t * 0.9999, 1)) / (t * 0.0002), surfaceFlux(D, t, 1), 1e-6, 'the flux is the rate of uptake');
  const { depth } = carburize(s);
  close(temperatureFor({ depth, hours: 5 }), 930, 1e-9, 'back to the temperature');
  close(carburizeNumeric({ TC: temperatureFor({ depth: 1e-3, hours: 8 }), hours: 8 }).depth, 1e-3, 1e-3, 'a 1 mm case in 8 h');
  for (const n of [1, 4, 25, 400]) close(walkSpread(n), Math.sqrt(n), 1e-9, `${n} hops`);
});

test('twelve slip systems, and the pulls whose Schmid factors are known', () => {
  assert.equal(FCC_SYSTEMS.length, 12);
  close(schmidAll([0, 0, 1]).best.m, 1 / Math.sqrt(6), 1e-12, '[0 0 1]');
  assert.equal(schmidAll([0, 0, 1]).shared, 8);
  close(schmidAll([1, 1, 1]).best.m, Math.sqrt(6) * 2 / 18, 1e-12, '[1 1 1]');
  assert.equal(schmidAll([1, 1, 1]).shared, 6);
  assert.equal(schmidAll([1, 1, 0]).shared, 4);
  assert.equal(schmidAll([1, 2, 3]).shared, 1);
  for (let tilt = 0; tilt <= 55; tilt += 5) for (let turn = 0; turn <= 90; turn += 7) {
    const p = pullIn(tilt, turn);
    close(schmidAllByTensor(p), schmidAll(p).best.m, 1e-9, `${tilt}, ${turn}`);
    assert.ok(schmidAll(p).best.m <= 0.5 + 1e-12 && schmidAll(p).best.m > 0.27);
  }
  close(idealShearNumeric(48e3), idealShear(48e3), 1e-6, 'the ideal shear strength');
});

test('grain size: both ways, and a pile-up whose push grows in step with its length', () => {
  for (const metal of ['steel', 'copper', 'titanium']) for (const dum of [5, 40, 250]) {
    close(yieldBySearch({ metal, dum }), yieldAt({ metal, dum }), 1e-9, `${metal} ${dum}`);
    close(grainFor({ metal, sy: yieldAt({ metal, dum }) }), dum, 1e-9, 'back to the size');
  }
  for (const n of [3, 8, 20]) near(pileup(n).push, n + 1, 1e-6, `${n} dislocations and the locked one`);
  // Length tends to 2n in units of A/τ.
  assert.ok(Math.abs(pileup(30).length / 60 - 1) < 0.12 && Math.abs(pileup(30).length / 60 - 1) < Math.abs(pileup(8).length / 16 - 1));
});

test('cold work: the curve, what is left before necking, and the tangle', () => {
  close(flow(0), softYield(), 1e-12, 'starts at the soft yield');
  for (const e of [0.05, 0.3, 0.7, 1.2]) {
    close(workedByRates({ e }).cold, flow(e), 1e-8, `strain ${e}`);
    close(strainFor(flow(e)), e, 1e-9, 'back to the strain');
    close(addedBy(tangle(flow(e) - softYield())), flow(e) - softYield(), 1e-9, 'strength from the tangle');
  }
  const u = COPPER.n - headStart();
  close((flow(u + 1e-6) - flow(u - 1e-6)) / 2e-6, flow(u), 1e-6, 'at necking the slope is the stress');
  near(leftToNeck(flow(u)), 0, 1e-12, 'nothing left there');
});

test('annealing: rates give the same end, and the trends are the known ones', () => {
  for (const e of [0.1, 0.4, 0.7, 1.2]) for (const TC of [20, 200, 250, 300, 450, 700]) {
    const [a, b] = [worked({ e, TC }), workedByRates({ e, TC })];
    near(b.X, a.X, 1e-5, `share, ${e} at ${TC}`);
    close(b.sy, a.sy, 1e-4, `yield, ${e} at ${TC}`);
  }
  near(worked({ e: 0.7, TC: 250 }).X, 0.5, 1e-9, 'half in an hour at 250 °C');
  assert.ok(halfTime(0.2, 250) > halfTime(0.7, 250), 'more cold work, sooner');
  assert.ok(worked({ e: 0.7, TC: 700 }).d > 5 * worked({ e: 0.7, TC: 350 }).d, 'hotter, coarser');
});

test('the drawn sections: areas are the computed shares, and grains have the size they claim', () => {
  const s = createGrains(240, 90, 240);
  for (const X of [0, 0.13, 0.5, 0.88, 1]) {
    s.worked({ old: 50, e: 0.5, step: 8, X, d: 12 });
    near(s.fresh.reduce((a, b) => a + b, 0) / s.fresh.length, X, 2e-3, `new share ${X}`);
  }
  const ids = new Set();
  for (let x = -10; x < 10; x += 0.1) for (let y = -10; y < 10; y += 0.1) { const g = grainAt(x, y); ids.add(`${g.i},${g.j}`); }
  near(ids.size, 420, 45, 'one grain in each square of side d');
});

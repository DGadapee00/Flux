import assert from 'node:assert/strict';
import test from 'node:test';
import { ALLOYS, crackClosed, crackEnergy, freedByClosing, kNumeric, openingStress, pileUp, westergaard } from '../src/matsci/fracture.js';
import { aboutZero, cyclesTo, depthBySteps, lifeAt, parisClosed, SMOOTH } from '../src/matsci/fatigue.js';
import { ALLOY, creepClosed, hoursAt, larsonMiller, strainBySteps } from '../src/matsci/creep.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-300, Math.abs(b)), `${a} is not ${b}`);

test('the stress round a crack: its line, its faces, far away, and force balance', () => {
  for (const x of [1.01, 1.5, 4]) near(openingStress(x, 0, 1, 100), westergaard(100, 1, x - 1), 1e-9);
  assert.ok(Math.abs(openingStress(0.4, 1e-9, 1, 100)) < 1e-4, 'the open face carries nothing');
  near(openingStress(300, 200, 1, 100), 100, 1e-4);
  // Any line across the plate carries the same pull. What is lost over the crack is made up beside it.
  for (const y of [0.3, 1]) {
    let extra = 0;
    const [W, n] = [2000, 400000];
    for (let i = 0; i < n; i++) extra += (openingStress(((i + 0.5) * W) / n, y, 1, 1) - 1) * (W / n);
    assert.ok(Math.abs(extra) < 2e-3, `y = ${y}: ${extra}`);
  }
});

test('Griffith: the energy let go is the work to close the crack, and the peak is where the crack runs', () => {
  const g = { sigma: 20e6, a: 2e-3, E: 70e9, gamma: 4 };
  const w = crackEnergy(g);
  near(freedByClosing(g), w.freed, 1e-6);
  const net = (a) => crackEnergy({ ...g, a }).net;
  assert.ok(net(w.ac) > net(w.ac * 0.99) && net(w.ac) > net(w.ac * 1.01));
  // With 2γE = K_Ic² the energy and the toughness give one length.
  const K = Math.sqrt(2 * g.E * g.gamma) / 1e6;
  near(w.ac, (K / 20) ** 2 / Math.PI, 1e-9);
  assert.equal(pileUp(1, 1), 3);
});

test('glass has no yield strength, and the alloys keep their numbers', () => {
  const c = crackClosed({ alloy: 'glass', amm: 1, sigma: 10 });
  assert.equal(c.rp, null);
  assert.equal(c.yields, false);
  near(c.sc, 0.75 / Math.sqrt(Math.PI * 1e-3));
  near(kNumeric({ amm: 1, sigma: 10 }), c.K, 1e-6);
  assert.deepEqual(Object.keys(ALLOYS), ['steel', 'aluminium', 'titanium', 'glass']);
});

test('a growing crack: the depth after n cycles two ways, and the cycles to a depth', () => {
  for (const s of [{ ds: 100, a0mm: 1 }, { ds: 300, a0mm: 5 }, { ds: 50, a0mm: 0.5 }]) {
    const c = parisClosed(s);
    for (const u of [0.1, 0.6, 0.95]) {
      near(depthBySteps(s, u * c.N), c.aAt(u * c.N), 1e-4);
      near(cyclesTo(s, 1000 * c.aAt(u * c.N)), u * c.N, 1e-9);
    }
    assert.equal(cyclesTo(s, 0.1), 0);
    near(cyclesTo(s, 1e4), c.N, 1e-9);
  }
});

test('smooth parts: the life at a stress, the limit, and a mean stress', () => {
  near(SMOOTH.steel.A * lifeAt('steel', 500) ** -SMOOTH.steel.b, 500);
  assert.equal(lifeAt('steel', 349), Infinity);
  assert.ok(Number.isFinite(lifeAt('aluminium', 60)));
  near(aboutZero(200, 400, 800), 400);
});

test('creep: the strain by steps, and one parameter for a hot test and a cool part', () => {
  for (const s of [{ TC: 850, sigma: 200 }, { TC: 950, sigma: 100 }, { TC: 750, sigma: 300 }]) {
    const c = creepClosed(s);
    for (const u of [0.02, 0.5, 1]) near(strainBySteps(s, u * c.lifeH), c.eps(u * c.life), 1e-5);
    near(c.eps(c.life), ALLOY.limit, 1e-9);
  }
  near(hoursAt(larsonMiller(1250, 100), 1250), 100, 1e-9);
});

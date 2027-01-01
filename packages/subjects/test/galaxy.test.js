/** The galaxy library of AST 3303: known cases, and each formula against a slower route. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { CLUSTERS, KAPPA, census, lambert, motion, reach, seen, sight, towardShare } from '../src/physics/galaxy-inside.js';
import { G_KPC, MYR_PER, bisect, simpson } from '../src/physics/galaxy-units.js';

const near = (a, b, tol = 1e-3, what = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)), `${what} ${a} against ${b}`);

test('units: G, the crossing time and the root finder', () => {
  near(G_KPC, 4.3009e-6, 1e-4);
  near(MYR_PER, 977.79, 1e-4);
  near(simpson((x) => x * x, 0, 3, 20), 9, 1e-12);
  near(bisect((x) => x * x - 2, 0, 2), Math.SQRT2, 1e-12);
});

test('inside: the reach solves its own equation, and dust only shortens it', () => {
  near(lambert(Math.E), 1, 1e-12);
  for (const [M, m, A] of [[0, 13.2, 1], [-3, 26, 1], [4.8, 20, 0.3], [0.6, 15, 2]]) {
    near(seen(M, reach(M, m, A), A), m, 1e-10);
    assert.ok(sight({ M, m, A }).share < 1);
  }
  near(reach(0, 5, 0), 0.1, 1e-12);
});

test('inside: the clusters are centered, and the count matches the smooth cloud', () => {
  for (const axis of [0, 1, 2]) assert.ok(Math.abs(CLUSTERS.reduce((t, c) => t + c[axis], 0)) < 1e-9);
  for (const d of [0, 3, 8.2, 15, 25]) assert.ok(Math.abs(census({ d }).share - towardShare(d)) < 0.03, String(d));
});

test('inside: proper motion, parallax and the track on the sky agree', () => {
  near(KAPPA, 4.7405, 1e-4);
  const c = motion({ d: 1.828, vt: 90, vr: -110.5 });
  near(c.mu, 10.39, 1e-3);
  assert.ok(c.gap < 3e-3);
});

test('gas: the dust law gives 3.1, and a cloud dims most through its middle', async () => {
  const g = await import('../src/physics/galaxy-gas.js');
  near(1 / (g.dustLaw(440) - 1), 3.1, 1e-9);
  // Near 2.2 µm the dust takes about a ninth of what it takes in V, as measured.
  assert.ok(g.dustLaw(2200) > 0.1 && g.dustLaw(2200) < 0.13);
  for (const off of [0, 0.5, 0.9, 1.3]) assert.ok(g.through({ T: 9000, off, thick: 5, lam: 550 }).gap < 1e-9);
  assert.ok(g.through({ T: 9000, off: 0, thick: 5, lam: 550 }).looks < 9000);
});

test('gas: the glow, the Jeans mass and the fall agree with shells, search and quadrature', async () => {
  const g = await import('../src/physics/galaxy-gas.js');
  near(g.stromgren(1e49, 100), 3.15, 1e-3);
  near(g.jeansMass(10, 1000), 17, 1e-3);
  near(g.fallTime(1000), 1.066, 1e-3);
  near(g.LINE_CM, 21.106, 1e-4);
  near(g.LINE_WAIT, 1.09e7, 0.01);
  near(g.shrunk(0), 1, 1e-9);
  assert.ok(g.shrunk(0.999) < 0.02);
  for (const s of [[1, 10, 3], [3, 40, 5], [-1, 5, 6]]) assert.ok(g.collapse({ logM: s[0], T: s[1], logn: s[2] }).gap < 1e-5);
  for (const s of [[49, 2, 6], [47.5, 4, 0.2]]) assert.ok(g.bubble({ logQ: s[0], logn: s[1], age: s[2] }).gap < 1e-6);
});

test('disc: the model gives 230 km/s here, a flat curve outside, and the shells add up', async () => {
  const g = await import('../src/physics/galaxy-disc.js');
  near(g.speedAt(8.2), 230, 1e-12);
  for (let R = 6; R <= 20; R += 2) near(g.speedAt(R), 230, 0.02);
  for (const [R, stars, halo] of [[1, 1, 1], [8, 0.3, 2], [20, 2, 0]]) assert.ok(g.spin({ R, stars, halo }).gap < 1e-6);
});

test('disc: the speed along a line agrees with velocities on the map, near and far alike', async () => {
  const g = await import('../src/physics/galaxy-disc.js');
  for (const l of [-150, -40, 20, 70, 130]) for (const d of [1, 6, 15]) assert.ok(g.sightline({ l, d }).gap < 1e-9);
  const c = g.sightline({ l: 30, d: 4 });
  near(g.along(30, c.other), c.v, 1e-9);
});

test('disc: painted arms wind by the slope of their own shape', async () => {
  const g = await import('../src/physics/galaxy-disc.js');
  for (const t of [0, 300, 3000]) assert.ok(g.arms({ t, op: 30, i0: 25 }).gap < 1e-5);
  near(g.arms({ t: 1000, op: 25, i0: 20 }).pitch, 1.82, 2e-3);
});

test('center: an orbit weighs the same by Kepler and by the bend of its path', async () => {
  const g = await import('../src/physics/galaxy-center.js');
  for (const s of [[1030, 0.885, 16.05, 0], [1030, 0.885, 16.05, 8], [500, 0, 9, 3], [900, 0.95, 20, 1]]) assert.ok(g.orbit({ a: s[0], e: s[1], P: s[2], t: s[3] }).gap < 1e-4);
  near(g.horizon(1), 2.953, 1e-3);
});

test('center: light turns alike by steps and by a sum, and the edge is at 2.598', async () => {
  const g = await import('../src/physics/galaxy-center.js');
  for (const b of [2.65, 3.5, 7, 40]) near(g.ray(b).turn, g.turnBySum(b).turn, 1e-4);
  near(g.turnBySum(2000).turn, 2 / 2000, 2e-3); // far off it is twice the horizon radius over the aim
  near(bisect((b) => (g.ray(b, 0.01, 0).falls ? -1 : 1), 2, 4, 40), g.EDGE, 1e-3);
});

test('center: a star is torn where the tide matches its gravity', async () => {
  const g = await import('../src/physics/galaxy-center.js');
  for (const s of [[5, -1], [6.6, 0], [9, 1]]) assert.ok(g.torn({ logM: s[0], logm: s[1], x: 1 }).gap < 2e-3);
  near(g.torn({ logM: 6, logm: 0, x: 1 }).limit, g.largest(1), 1e-6);
});

test('kinds: the light inside a ring by a series and by adding rings', async () => {
  const g = await import('../src/physics/galaxy-kinds.js');
  for (const n of [0.6, 1, 2.5, 4, 6]) for (const r of [0.2, 5, 30]) assert.ok(g.light({ n, Re: 5, r }).gap < 1e-3, `${n} ${r}`);
  near(g.shareIn(1, 2), 1 - (1 + 2 * g.bOf(1)) * Math.exp(-2 * g.bOf(1)), 1e-7);
  near(g.bOf(4), 7.669, 1e-3);
});

test('kinds: a line width and a beat lead back to the distance', async () => {
  const g = await import('../src/physics/galaxy-kinds.js');
  for (const i of [10, 60, 90]) assert.ok(g.width({ V: 180, i, logD: 1.5 }).gap < 1e-4);
  const c = g.cepheid({ logP: 1, m: 21, A: 0 });
  near(c.d, 1e6, 1e-9);
  assert.ok(c.gap < 1e-9);
});

test('groups: light bent past a mass lands where the lens rule says, and is as bright', async () => {
  const g = await import('../src/physics/galaxy-groups.js');
  for (const [logM, u] of [[11, 0], [12, 0.1], [14.6, 0.5], [15.5, 1.8]]) assert.ok(g.lens({ logM, u, DL: 700, DS: 2500 }).gap < 1e-5);
  near(g.ringOf(10 ** 11.09, 1000, 1e12), 1, 3e-3); // a source at endless distance
});

test('groups: the small galaxy’s grip is where the pulls balance, and the fall is the drag added up', async () => {
  const g = await import('../src/physics/galaxy-groups.js');
  for (const [logm, R] of [[7, 10], [8.6, 20], [10.5, 100]]) assert.ok(g.strip({ logm, R, a: 2 }).gap < 1e-3);
  near(g.grip(4e8, g.safe(4e8, 2.5)), 2.5, 1e-9);
  for (const [logm, r, t] of [[10.3, 50, 1], [9, 20, 8], [8, 100, 14]]) assert.ok(g.sink({ logm, r, t }).gap < 1e-3);
});

test('active: the rings of the disc add up to a tenth of mc², and the limit is the known one', async () => {
  const g = await import('../src/physics/galaxy-active.js');
  for (const [logM, logD] of [[6, -5], [8, 0], [10, 2]]) assert.ok(g.feed({ logM, logD }).gap < 2e-3);
  near(g.LIMIT, 1.26e31, 3e-3);
  near(g.folding(1), 5e7, 3e-3);
});

test('active: a blob timed by two flashes, and an echo off a shell', async () => {
  const g = await import('../src/physics/galaxy-active.js');
  for (const [b, th] of [[0.3, 80], [0.9, 30], [0.995, 2]]) assert.ok(g.jet({ b, th }).gap < 1e-4);
  near(g.across(0.9, Math.acos(0.9) * 180 / Math.PI), 0.9 / Math.sqrt(1 - 0.81), 1e-9);
  for (const lag of [2, 20, 120]) assert.ok(g.echo({ lag, v: 3000 }).gap < 1e-4);
});

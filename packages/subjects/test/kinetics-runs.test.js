/** Rigid-body kinetics runs: each closed form or stepped run against a second route. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { G } from '../src/mechanics/constants.js';
import { tipOrSlip } from '../src/mechanics/friction.js';
import { rollOrSlip } from '../src/mechanics/inertia.js';
import { bodyOf, inertiaAt, inertiaBySum, pushRun, slopeRun, swingRun } from '../src/mechanics/kinetics-runs.js';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${what} ${a} vs ${b}`);

test('inertia about any axis: parts and parallel axes against a sum over small masses', () => {
  const bodies = [
    { kind: 'rod', mass: 6, length: 2 }, { kind: 'hoop', mass: 2, radius: 0.5 }, { kind: 'disk', mass: 2, radius: 0.5 }, { kind: 'sphere', mass: 2, radius: 0.5 },
    { kind: 'plate', plateM: 5, plateW: 0.6, plateH: 0.4, diskM: 2, diskR: 0.1, diskX: 0.2 },
    { kind: 'hole', mass: 12, radius: 0.3, holeR: 0.1, holeX: 0.12 },
  ];
  for (const s of bodies) for (const p of [[0, 0], [0.3, 0], [-0.2, 0.25]]) near(inertiaAt(bodyOf(s), p).I, inertiaBySum(bodyOf(s), p), 2e-4, s.kind);
  near(inertiaAt(bodyOf(bodies[0]), [1, 0]).I, 8);
  near(inertiaAt(bodyOf(bodies[4]), [0, 0]).I, 0.30666666666666667);
  near(inertiaAt(bodyOf(bodies[5]), [0, 0]).I, 0.5141333333333332);
  // The mass centre is the lowest point of the bowl.
  const b = bodyOf(bodies[4]);
  const low = inertiaAt(b, b.G).I;
  for (const [dx, dy] of [[0.01, 0], [-0.01, 0], [0, 0.01]]) assert.ok(inertiaAt(b, [b.G[0] + dx, b.G[1] + dy]).I > low);
  near(low, b.IG); near(b.G[0], (2 * 0.2) / 7);
});

test('a pushed crate: it lets go where statics says, then obeys work and energy', () => {
  for (const s of [{ m: 40, b: 0.5, h: 0.5, hp: 0.5, mu: 0.25 }, { m: 20, b: 0.4, h: 0.8, hp: 0.8, mu: 0.5 }, { m: 20, b: 0.4, h: 0.8, hp: 0.3, mu: 0.4 }, { m: 30, b: 0.5, h: 1, hp: 0.95, mu: 0.27 }, { m: 20, b: 0.4, h: 0.8, mu: 0.6, truck: true }]) {
    const run = pushRun(s);
    const W = s.m * G;
    const stat = tipOrSlip({ W, b: s.b, hp: s.truck ? s.h / 2 : s.hp, mus: s.mu });
    near(run.Pslide, stat.Pslip); near(run.Ptip, stat.Ptip);
    assert.equal(run.first, stat.first === 'slip' ? 'slide' : 'tip');
    near(run.pushAt(run.tGo), stat.Pcrit, 1e-9);
    // Up to there friction is the push, and the floor's push has moved P hp / W toward the corner.
    const q = run.at(0.6 * run.tGo);
    near(q.f, q.P); near(q.xN, (q.P * (s.truck ? s.h / 2 : s.hp)) / W); near(q.N, W);
    // After it: the work of the push and of friction is the energy gained.
    const e = run.energy(run.T);
    near(e.kinetic + e.lifted, e.work, 2e-3, `energy ${JSON.stringify(s)}`);
    assert.ok(e.work > 0);
    const end = run.at(run.T);
    if (run.first === 'tip') assert.ok(end.tilt > 0.5); else assert.ok(end.x > 0.1);
  }
  // Pushed high with the two limits close: it slides, and as the push grows it tips as well.
  const both = pushRun({ m: 30, b: 0.5, h: 1, hp: 0.95, mu: 0.25 });
  assert.equal(both.first, 'slide');
  assert.ok(both.at(both.tGo + 0.3).x > 0); assert.ok(both.at(both.T).tilt > 0.3);
});

test('a round body on a slope: rolls or slips as the old closed form says', () => {
  for (const [k, mu, theta] of [[0.5, 0.3, 30], [1, 0.15, 30], [0.4, 0.3, 30], [0.5, 0.3, 50]]) {
    const run = slopeRun({ m: 2, R: 0.25, k, theta, mu, D: 3 });
    const old = rollOrSlip({ mass: 2, radius: 0.25, I: k * 2 * 0.0625, thetaDeg: theta, mu });
    const q = run.at(0.5 * run.T);
    near(q.a, old.a); near(-q.f, old.f); near(q.alpha, old.alpha); assert.equal(q.mode, old.mode); near(run.at(run.T).x, 3);
  }
});

test('a ball thrown sliding ends rolling at 5/7 of its speed', () => {
  const run = slopeRun({ m: 6, R: 0.108, k: 0.4, theta: 0, mu: 0.08, v0: 7, D: 18 });
  near(run.tRoll, (2 * 7) / (7 * 0.08 * G)); near(run.at(run.tRoll).v, 5); near(run.at(run.tRoll + 0.2).v, 5); near(run.at(run.T).f, 0);
  // About a point of the lane friction has no moment, so mvR + Iω never changes, slipping or not.
  const H = (t) => { const q = run.at(t); return 6 * q.v * 0.108 + 0.4 * 6 * 0.108 ** 2 * q.w; };
  near(H(0.3 * run.tRoll), H(run.T)); near(H(0), 6 * 7 * 0.108);
});

test('a wheel pulled at its centre or over its top', () => {
  const centre = slopeRun({ m: 2, R: 0.25, k: 0.5, theta: 0, mu: 0.4, P: 6, e: 0, D: 3 }).at(0.2);
  near(centre.a, 2); near(centre.f, -2);
  const top = slopeRun({ m: 2, R: 0.25, k: 0.5, theta: 0, mu: 0.4, P: 6, e: 0.25, D: 3 }).at(0.2);
  near(top.a, 4); near(top.f, 2);
});

test('a swing: its period, its turning points and its energy', () => {
  // Small swings of a rod about its end take 2π√(2L/3g).
  const L = 1.2;
  const rod = (deg, omega0 = 0) => { const a = (deg * Math.PI) / 180; return swingRun({ mass: 3, IO: L * L, r0: [(L / 2) * Math.sin(a), (-L / 2) * Math.cos(a)], omega0 }); };
  near(rod(2).T, 2 * Math.PI * Math.sqrt((2 * L) / (3 * G)), 2e-4);
  const run = rod(90);
  near(run.at(run.T).phi, 0, 1e-4); near(Math.abs(run.at(run.T / 4).r[0]), 0, 2e-3); near(run.at(run.T / 4).omega ** 2, (3 * G) / L, 2e-3);
  // Spun hard it goes right over, and a turn is a turn.
  const over = rod(0, 9);
  near(over.at(over.T).phi, 2 * Math.PI, 1e-4);
  assert.ok(rod(0).T > 0); assert.ok(Number.isFinite(rod(180).T));
});

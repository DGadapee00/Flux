import assert from 'node:assert/strict';
import test from 'node:test';
import { G } from '../src/mechanics/constants.js';
import { impactLoss, rocketDeltaV } from '../src/mechanics/momentum.js';
import { bestSplit, burnByMarch, rocketRun } from '../src/mechanics/staging.js';
import { byMassCentre, puckRun } from '../src/mechanics/pucks.js';
import { hitRun, hitTime, march, pushRun, squash } from '../src/mechanics/pulse-run.js';

const near = (a, b, tol = 1e-9, what = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${what} ${a} against ${b}`);

test('a push: the speed is the start plus the area so far over the mass', () => {
  const q = pushRun({ m: 2, v0: 0, f1: 100, s1: 0, t1: 0.4, f2: 40, t2: 1 });
  near(q.J1, 40); near(q.J2, 40); near(q.T, 1.4);
  near(q.at(0.4).v, 20); near(q.at(1.4).v, 40); near(q.at(9).v, 40);
  near(q.at(0.2).F, 100); near(q.at(1).F, 40);
  near(q.at(0).x, 0);
  const n = march((t) => q.at(t).F / 2, { v0: 0, t1: 0.9, cuts: [0.4] });
  near(n.v, q.at(0.9).v, 1e-9, 'speed'); near(n.x, q.at(0.9).x, 1e-9, 'place');
});

test('a rising push', () => {
  const q = pushRun({ m: 4, v0: 1, f1: 10, s1: 30, t1: 2, f2: 0, t2: 0 });
  near(q.J, 80); near(q.at(2).v, 21);
  const n = march((t) => q.at(t).F / 4, { v0: 1, t1: 1.3 });
  near(n.v, q.at(1.3).v); near(n.x, q.at(1.3).x);
});

test('squashing a push keeps every area and scales its height', () => {
  const s = { m: 2, v0: 3, f1: 10, s1: 30, t1: 2, f2: 5, t2: 1 };
  const w = { ...s, ...squash(s, 2.5) };
  const [a, b] = [pushRun(s), pushRun(w)];
  near(b.J1, a.J1); near(b.J2, a.J2); near(b.T, a.T / 2.5);
  near(b.at(b.T).v, a.at(a.T).v);
  near(b.at(b.T * 0.3).F, 2.5 * a.at(a.T * 0.3).F);
});

test('a ball off a wall: 5.25 N·s, whatever the shape or the time', () => {
  for (const shape of ['half-sine', 'square']) for (const tau of [0.002, 0.005, 0.02]) {
    const q = hitRun({ m: 0.15, v0: 20, e: 0.75, tau, shape, g: 0 });
    near(q.J, 5.25); near(q.mean, 5.25 / tau);
    near(q.at(tau).v, 15); near(q.at(-1).v, -20); near(q.at(1).v, 15);
    near(q.at(0).x, 0); assert.ok(q.crush > 0);
    const n = march((t) => q.at(t).F / 0.15, { v0: -20, t1: tau });
    near(n.v, 15, 1e-6); near(n.x, q.at(tau).x, 1e-6);
  }
});

test('hitTime undoes the peak, with the weight counted', () => {
  const s = { m: 5, v0: 6.2, e: 0.1, shape: 'half-sine', g: G };
  const q = hitRun({ ...s, tau: 0.006 });
  near(hitTime(s, q.peak), 0.006, 1e-9);
  near(hitTime({ ...s, g: 0 }, 9000), (5 * 1.1 * 6.2) / ((2 / Math.PI) * 9000));
});

test('pucks: the notes’ glancing hit', () => {
  const q = puckRun({ m1: 1, m2: 1, u1: 3, u2: 0, e: 0.5, theta: 45, r1: 0.3, r2: 0.3 });
  near(q.a[0], 0.53033, 1e-4); near(q.b[0], 1.59099, 1e-4); near(q.a[1], 2.12132, 1e-4); near(q.b[1], 0);
  near(q.loss, impactLoss(1, 1, 3 * Math.cos(Math.PI / 4), 0, 0.5));
});

test('pucks: they touch at t = 0 only, and the mass centre never bends', () => {
  const s = { m1: 1, m2: 3, u1: 5, u2: -1, e: 0.7, theta: -35, r1: 0.25, r2: 0.36 };
  const q = puckRun(s);
  const gap = (t) => { const p = q.at(t); return Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) - s.r1 - s.r2; };
  near(gap(0), 0);
  for (const t of [-1, -0.2, 0.2, 1]) assert.ok(gap(t) > 0, `apart at ${t}`);
  const [c0, c1, c2] = [-1, 0, 1].map((t) => q.at(t).c);
  for (const i of [0, 1]) near(c1[i] - c0[i], c2[i] - c1[i]);
});

test('pucks: turned round and shrunk by e in the frame of the mass centre', () => {
  for (const e of [0, 0.4, 1]) for (const theta of [0, 30, -50]) {
    const s = { m1: 2, m2: 0.7, u1: 4, u2: -1.5, e, theta, r1: 0.3, r2: 0.2 };
    const [p, q] = [puckRun(s), byMassCentre(s)];
    for (const k of ['a', 'b']) for (const i of [0, 1]) near(q[k][i], p[k][i]);
  }
});

test('a rocket on one tank is the rocket equation', () => {
  const s = { m0: 200, mf: 80, ve: 1500, mdot: 40, g: G };
  const q = rocketRun(s);
  near(q.dv, rocketDeltaV(s).dv); near(q.T, 3); assert.equal(q.stages.length, 1);
  near(q.at(60).m, 140); near(q.at(120).v, q.dv);
});

test('dropping a tank: the hand value, and a march that knows no logarithm', () => {
  const s = { m0: 200, mf: 80, load: 20, split: 0.7, ve: 1500, mdot: 40, g: 0 };
  const q = rocketRun(s);
  near(q.dv, 1500 * (Math.log(200 / 116) + Math.log(74 / 38)));
  near(q.dropped, 42); assert.equal(q.stages.length, 2);
  near(burnByMarch(s), q.dv, 1e-6);
  near(burnByMarch({ ...s, g: G }), rocketRun({ ...s, g: G }).dv, 1e-6);
  // Speed is continuous where the tank goes. Mass is not.
  near(q.at(84 - 1e-9).v, q.at(84 + 1e-9).v, 1e-6);
  near(q.at(84 - 1e-9).m - q.at(84 + 1e-9).m, 42, 1e-6);
});

test('the best place to drop it beats its neighbours, and one tank', () => {
  const s = { m0: 200, mf: 80, load: 20, ve: 1500, mdot: 40, g: 0 };
  const f = bestSplit(s);
  const dv = (split) => rocketRun({ ...s, split }).dv;
  assert.ok(f > 0.3 && f < 0.95);
  assert.ok(dv(f) > dv(f - 0.02) && dv(f) > dv(f + 0.02));
  assert.ok(dv(f) > rocketRun({ ...s, split: null }).dv);
  // At the best split of equal engines the two mass ratios agree.
  const [a, b] = rocketRun({ ...s, split: f }).stages;
  near(a.from / a.to, b.from / b.to, 1e-3);
});

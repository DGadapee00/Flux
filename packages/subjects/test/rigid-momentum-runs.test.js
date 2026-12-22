import test from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/mechanics/constants.js';
import { batHit, spinChange, strikeBarByImpulses } from '../src/mechanics/rigid-momentum.js';
import { blow, blowRun, pullRun } from '../src/mechanics/rigid-momentum-runs.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const DEG = Math.PI / 180;
const TABLE = { I0: 2, m: 2, r1: 0.8, r2: 0.4, w1: 3 };
const BAR = { kind: 'pin', M: 3, L: 1.2, m: 0.5, u: 6, d: 1.2, e: 0.4 };
const ICE = { kind: 'ice', M: 2, L: 1, m: 0.3, u: 5, d: 1, e: 0.6 };
const BAT = { kind: 'bat', M: 0.88, L: 0.84, m: 0.145, u: 40.2, d: 0.56, e: 0.5, w0: 55 };

test('weights pulled in by a force alone end at the rate that keeps the angular momentum', () => {
  for (const s of [TABLE, { ...TABLE, r1: 0.3, r2: 0.9 }, { I0: 0.001, m: 1, r1: 0.8, r2: 0.4, w1: 2 }]) {
    const run = pullRun(s);
    const ref = spinChange(s);
    near(run.at(run.T).w, ref.w2, 1e-7);
    near(run.at(run.T).work, ref.work, 1e-7);
    near(run.at(run.T).r, s.r2, 1e-12);
    near(run.at(0).w, s.w1, 1e-12);
  }
});

test('half way through the pull the work done is already the energy gained, and H has not moved', () => {
  const run = pullRun(TABLE);
  const { H, T1 } = spinChange(TABLE);
  for (let i = 0; i <= 20; i++) {
    const q = run.at(run.lead + (run.pull * i) / 20);
    near(q.K - T1, q.work, 1e-6);
    near((TABLE.I0 + 2 * TABLE.m * q.r ** 2) * q.w, H, 1e-7);
  }
});

test('the hand holds each weight with m ω² r once the pull is over, and the table keeps turning', () => {
  const run = pullRun(TABLE);
  const q = run.at(run.T);
  near(q.F, 2 * q.w ** 2 * 0.4, 1e-9);
  near(q.turn - run.at(run.T - 0.5).turn, 0.5 * q.w, 1e-7);
  near(run.at(0.5).turn, 1.5, 1e-9);
});

test('a blow on a hanging bar matches the impulse equations with the pin unknown', () => {
  for (const d of [0.3, 0.8, 1.2]) {
    const b = blow({ ...BAR, d });
    const k = strikeBarByImpulses({ ...BAR, d });
    for (const key of ['w', 'v', 'J', 'P']) near(b[key], k[key], 1e-10);
  }
  near(blow({ ...BAR, d: 0.8 }).J, 0, 1e-12);
});

test('a bar on ice keeps its momentum and its angular momentum', () => {
  for (const d of [0, 0.5, 0.8, 1]) {
    const b = blow({ ...ICE, d });
    near(ICE.m * b.v + ICE.M * b.vG, ICE.m * ICE.u, 1e-12);
    near(ICE.m * b.v * (d - 0.5) + (ICE.M / 12) * b.w, ICE.m * ICE.u * (d - 0.5), 1e-12);
    near(b.P, ICE.m * (ICE.u - b.v), 1e-12);
    assert.equal(b.J, 0);
  }
});

test('a swung bat is a pinned bar that comes to meet the ball', () => {
  const I = (0.88 * 0.84 ** 2) / 3;
  for (const d of [0.4, 0.56, 0.84]) {
    const b = blow({ ...BAT, d });
    const ref = batHit({ I, M: 0.88, xbar: 0.42, m: 0.145, u: 40.2, w0: 55, d, e: 0.5 });
    near(-b.v, ref.v, 1e-10);
    near(-b.w, ref.w1, 1e-10);
    near(-b.J, ref.J, 1e-10);
  }
});

test('after the blow the bar swings as high as its energy takes it, with a bullet in it or without', () => {
  const b = blow(BAR);
  const run = blowRun(BAR);
  near(run.swing, Math.acos(1 - (0.5 * 1.44 * b.w ** 2) / (3 * G * 0.6)), 1e-6);
  near(run.at(run.T).omega, 0, 1e-6);
  const shot = { kind: 'pin', M: 5, L: 1.2, m: 0.03, u: 200, d: 1.2, e: 0 };
  const stuck = blowRun(shot);
  near(stuck.swing / DEG, 49.93, 1e-3);
  const q = stuck.at(stuck.T);
  near(q.ball[0], 1.2 * Math.sin(stuck.swing), 1e-6);
  near(q.ball[1], -1.2 * Math.cos(stuck.swing), 1e-6);
});

test('a bar hit hard enough goes over the top, and the run ends there', () => {
  const run = blowRun({ ...BAR, u: 30 });
  assert.equal(run.over, true);
  near(run.at(run.T).theta, Math.PI, 1e-6);
});

test('before the blow the ball flies in, and it meets the bar as the bar hangs straight', () => {
  for (const s of [BAR, ICE, BAT]) {
    const run = blowRun(s);
    const q = run.at(run.lead);
    near(q.ball[0], 0, 1e-9);
    near(q.theta, 0, 1e-9);
    near(run.at(run.lead - 0.001).ball[0], -0.001 * s.u, 1e-9);
    assert.ok(run.at(0).ball[0] < 0);
  }
  assert.ok(blowRun(BAT).at(0).theta > 0.3, 'the bat starts behind and swings to meet the ball');
  near(blowRun(BAR).at(0).theta, 0, 1e-12);
});

test('a slow swing makes a fast ball wait, so that the clock runs at one speed', () => {
  const run = blowRun({ kind: 'pin', M: 5, L: 1.2, m: 0.03, u: 200, d: 1.2, e: 0 });
  assert.ok(run.lead > 0.15 * run.T);
  near(run.at(0).ball[0], run.at(0.2 * run.lead).ball[0], 1e-12);
});

test('the free bar moves off in a straight line and turns at a steady rate', () => {
  const run = blowRun(ICE);
  const b = blow(ICE);
  const q = run.at(run.T);
  near(q.G[0], b.vG * (run.T - run.lead), 1e-9);
  near(q.theta, b.w * (run.T - run.lead), 1e-9);
  assert.ok(q.theta < 2.7);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/mechanics/constants.js';
import { pinnedRelease, raceDown, slotRelease } from '../src/mechanics/rigid-energy.js';
import { rollDown } from '../src/mechanics/wheelchair.js';
import { chairSpec, fallRun, rollRun, tip, tipCritical, tipRun } from '../src/mechanics/energy-runs.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const DEG = Math.PI / 180;

test('a bar let go level passes the bottom at √(3g/L) and stops level on the other side', () => {
  const r = fallRun({ mode: 'bar', m: 4, L: 2, from: 90 });
  near(Math.abs(r.at(r.timeAt(0)).omega), Math.sqrt((3 * G) / 2), 1e-7);
  near(r.at(r.T / 2).theta / DEG, -90, 1e-6);
  near(r.at(r.T).theta / DEG, 90, 1e-6);
  assert.ok(Math.abs(r.at(r.T / 2).omega) < 1e-6);
});

test('a small swing of the bar takes 2π√(2L/3g)', () => {
  near(fallRun({ mode: 'bar', m: 4, L: 2, from: 2 }).T, 2 * Math.PI * Math.sqrt(4 / (3 * G)), 1e-4);
});

test('a torsional spring adds or takes the work of ½κθ²', () => {
  for (const rest of [0, 90]) {
    const r = fallRun({ mode: 'bar', m: 4, L: 2, from: 90, kappa: 15, rest });
    const ref = pinnedRelease({ mass: 4, length: 2, theta1Deg: 90, theta2Deg: 0, kappa: 15, restDeg: rest });
    near(Math.abs(r.at(r.timeAt(0)).omega), ref.omega, 1e-6);
  }
  // Strong enough, the spring stops the bar before the bottom.
  const r = fallRun({ mode: 'bar', m: 2, L: 1, from: 90, kappa: 40, rest: 90 });
  assert.ok(r.stop > 0 && r.timeAt(0) === null);
});

test('a rod in two slots, bare and with a spring at its foot, matches the release at each angle and ends on the floor', () => {
  for (const k of [0, 40]) {
    const r = fallRun({ mode: 'slots', m: 3, L: 1.5, from: 60, k });
    for (const to of [45, 30, 10]) near(Math.abs(r.at(r.timeAt(to)).omega), slotRelease({ mass: 3, length: 1.5, theta1Deg: 60, theta2Deg: to, k, rest: 1.5 }).omega, 1e-6);
    near(r.at(r.T).theta, 0, 1e-6);
  }
});

test('the total energy of a fall never changes', () => {
  for (const s of [{ mode: 'bar', from: 150, kappa: 10, rest: 0 }, { mode: 'slots', from: 80, k: 60 }]) {
    const r = fallRun({ m: 4, L: 1.8, ...s });
    for (let i = 0; i <= 40; i++) { const q = r.at((i / 40) * r.T); near(q.K + q.Vg + q.Vs, r.E, 1e-6); }
  }
});

test('a machine rocks back or goes over, on either side of the critical speed', () => {
  const s = { m: 600, h: 1.5, b: 2, kG: 1.5 };
  const wc = tip({ ...s, w0: 1 }).omegaC;
  near(wc, Math.sqrt((2 * G) / 8.5), 1e-9);
  near(tipCritical(s), wc, 1e-5);
  const back = tipRun({ ...s, w0: 0.98 * wc });
  assert.equal(back.tips, false);
  near(back.at(back.T / 2).theta, tip({ ...s, w0: 0.98 * wc }).thetaMax, 1e-5);
  assert.ok(Math.abs(back.at(back.T).theta) < 1e-6);
  const over = tipRun({ ...s, w0: 1.02 * wc });
  assert.equal(over.tips, true);
  near(over.at(over.T).theta, Math.PI / 2, 1e-6);
  near(over.at(over.timeAt(over.phi0 / DEG)).omega, tip({ ...s, w0: 1.02 * wc }).wTop, 1e-4);
});

test('a roll keeps the times and speeds of the race, and rolling resistance matches the wheelchair', () => {
  const ref = raceDown({ thetaDeg: 30, distance: 2 });
  for (const [name, k] of [['sphere', 0.4], ['disk', 0.5], ['hoop', 1]]) {
    const r = rollRun({ k, slope: Math.tan(30 * DEG), D: 2 });
    near(r.v, ref[name].v, 1e-9);
    near(r.T, ref[name].t, 1e-9);
    near(r.at(r.T / 2).x, 0.5, 1e-9);
  }
  const spec = chairSpec({ rise: 30, run: 12, rider: 80, mw: 1.2, c: 0.012 });
  const chair = rollDown(spec);
  const r = rollRun({ k: chair.mEff / spec.m - 1, slope: 1 / 12, D: chair.L, c: 0.012 });
  near(r.v, chair.v, 1e-9);
  near(r.T, chair.t, 1e-9);
  assert.equal(rollRun({ k: 0.4, slope: 0.01, D: 2, c: 0.02 }).v, 0);
});

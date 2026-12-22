import test from 'node:test';
import assert from 'node:assert/strict';
import { coulombRun } from '../src/mechanics/friction-run.js';
import { createTrack, hillRide, loopRide, ride } from '../src/mechanics/track.js';
import { verticalLoop } from '../src/mechanics/dynamics.js';
import { fallTime, quadraticFall, throwUp } from '../src/mechanics/drag.js';
import { G } from '../src/mechanics/constants.js';

const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ''} got ${a}, want ${b}`);

test('friction holds a body whose drive is under the limit', () => {
  const r = coulombRun({ drive: 1.7, hold: 2, slide: 1.5 });
  assert.equal(r.holds, true);
  assert.deepEqual([r.state(3).s, r.state(3).v, r.state(3).a], [0, 0, 0]);
  near(r.state(3).f, -1.7, 1e-12, 'friction matches the drive');
});

test('past the limit it slides under kinetic friction', () => {
  const r = coulombRun({ drive: 5, hold: 2, slide: 1.5 });
  near(r.state(2).v, 7, 1e-12);
  near(r.state(2).s, 7, 1e-12);
  near(r.state(2).f, -1.5, 1e-12);
});

test('shoved against the drive it stops, then slides back more slowly than it went', () => {
  // Up a 30 degree slope at 4 m/s, μk 0.15, μs 0.2: 6.18 m/s² up, 3.63 m/s² down.
  const [sin, cos] = [0.5, Math.cos(Math.PI / 6)];
  const r = coulombRun({ drive: G * sin, hold: 0.2 * G * cos, slide: 0.15 * G * cos, v0: -4 });
  near(r.tStop, 0.6473, 1e-4);
  near(r.state(r.tStop).s, -1.2946, 1e-4);
  near(r.state(0.3).a, 6.179, 1e-3);
  near(r.state(1).a, 3.631, 1e-3);
  near(r.state(1).v, 3.6306 * (1 - r.tStop), 1e-4);
  assert.equal(r.rests, false);
});

test('shoved up a gentle slope it stops and stays', () => {
  const r = coulombRun({ drive: 1, hold: 2, slide: 1.5, v0: -3 });
  assert.equal(r.rests, true);
  near(r.state(9).s, -9 / 5, 1e-12);
  assert.equal(r.state(9).v, 0);
  near(r.state(9).f, -1, 1e-12);
});

test('moving with the drive exactly balanced by friction it never stops', () => {
  const r = coulombRun({ drive: 1.5, hold: 2, slide: 1.5, v0: 2 });
  near(r.state(4).s, 8, 1e-12);
});

const loop = (R, H) => createTrack({ x: 0, y: H, psi: 0 }, [{ L: 0.0001, k: 0 }, { L: 2 * Math.PI * R, k: 1 / R }, { L: 1, k: 0 }]);

test('a track closes a circle and gives its slope and bend', () => {
  const t = loop(0.4, 0);
  const top = t.at(0.0001 + Math.PI * 0.4);
  near(top.y, 0.8, 1e-9);
  near(top.x, 0.0001, 1e-9);
  near(top.k, 2.5, 1e-12);
  near(t.at(0.0001 + 2 * Math.PI * 0.4).y, 0, 1e-9);
});

test('a loop entered at 5 m/s: 3.05 m/s and 6.73 N at the top', () => {
  const r = ride(loop(0.4, 0), { v0: 5 });
  const top = r.at(0.0001 + Math.PI * 0.4);
  near(top.v, 3.0502, 1e-4);
  near(0.5 * top.push, 6.725, 1e-3);
  assert.equal(r.leaves, null);
  // The clock and the energy agree.
  const t = r.timeAt(0.0001 + Math.PI * 0.4);
  near(r.state(t).v, top.v, 1e-5);
  near(r.state(t).s, 0.0001 + Math.PI * 0.4, 1e-5);
});

test('entered at 4 m/s it leaves at 134 degrees', () => {
  const r = ride(loop(0.4, 0), { v0: 4 });
  near(((r.leaves.s - 0.0001) / 0.4) * (180 / Math.PI), 133.8, 0.1);
  const after = r.state(r.leaves.t + 0.05);
  assert.equal(after.on, false);
  near(after.vx, r.state(r.leaves.t).vx, 1e-9, 'no force across once it is off');
});

test('entered too slowly to reach the side it rolls back', () => {
  const r = ride(loop(0.4, 0), { v0: 2 });
  assert.equal(r.leaves, null);
  const s = [0.1, 0.2, 0.3, 0.4, 0.5].map((t) => r.state(t).v);
  assert.ok(s[0] > 0 && s[4] < 0, 'the speed along the track changes sign');
});

test('over a crest too fast it leaves at once', () => {
  const crest = createTrack({ x: 0, y: 0, psi: 0 }, [{ L: 1, k: 0 }, { L: 5, k: -1 / 10 }]);
  assert.ok(Math.abs(ride(crest, { v0: 10.5 }).leaves.s - 1) < 1e-6);
  assert.equal(ride(crest, { v0: 5, T: 0.5 }).leaves, null);
});

test('released from rest on a slope it moves off', () => {
  const slope = createTrack({ x: 0, y: 5, psi: -0.5 }, [{ L: 8, k: 0 }]);
  const r = ride(slope, { v0: 0 });
  near(r.state(1).s, 0.5 * G * Math.sin(0.5), 1e-6);
});

test('a ball thrown up through air: 36.2 m, and it lands slower than it left', () => {
  const k = 0.5 * 1.225 * 0.0015;
  const r = throwUp({ m: 0.145, k, v0: 30 });
  near(r.h, 36.2, 0.05);
  near(r.state(r.tTop).y, r.h, 1e-9);
  near(r.state(0).a, -(G + (k * 900) / 0.145), 1e-9);
  near(r.state(r.tLand).y, 0, 1e-9);
  assert.ok(-r.state(r.tLand).v < 30);
  // RK4 on dv/dt = −g − (k/m) v|v|.
  let [y, v] = [0, 30];
  const n = 4000;
  const h = r.tLand / n;
  const f = (u) => -G - (k / 0.145) * u * Math.abs(u);
  for (let i = 0; i < n; i++) {
    const a = f(v); const b = f(v + (h / 2) * a); const c = f(v + (h / 2) * b); const d = f(v + h * c);
    y += h * (v + (h / 6) * (a + b + c));
    v += (h / 6) * (a + 2 * b + 2 * c + d);
  }
  near(y, 0, 1e-6);
  near(v, r.state(r.tLand).v, 1e-6);
});

test('a loop entered down a ramp has the speed and push of the closed form', () => {
  const q = loopRide({ radius: 0.4, vb: 5 });
  for (const phi of [60, 120, 180]) {
    const p = q.state(q.timeAt(phi));
    const want = verticalLoop({ mass: 1, radius: 0.4, speedBottom: 5, phiDeg: phi });
    near(p.v, want.speed, 1e-6);
    near(p.push, want.N, 1e-5);
  }
  assert.equal(q.how, 'round');
});

test('the time up the loop is the sum of R dφ / v', () => {
  const [R, vb] = [0.4, 5];
  const q = loopRide({ radius: R, vb });
  const n = 2000;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += (R * Math.PI) / n / Math.sqrt(vb * vb - 2 * G * R * (1 - Math.cos(((i + 0.5) * Math.PI) / n)));
  near(q.timeAt(180) - q.timeAt(0), sum, 1e-6);
});

test('2.5 radii is the least height for a loop', () => {
  const at = (h, R = 0.4) => loopRide({ radius: R, vb: Math.sqrt(2 * G * h * R) });
  assert.equal(at(2.51).how, 'round');
  assert.equal(at(2.49).how, 'leaves');
  assert.equal(at(1.2).how, 'leaves');
  assert.equal(at(0.95).how, 'back');
  // It leaves where the weight's part across the track is all the turn needs: cos φ = −(2/3)(h − 1).
  const q = at(2);
  near(Math.cos(q.phiLeaves), -2 / 3, 1e-6);
  // Rolling back, it is at the start again when the run ends.
  const b = at(0.8);
  near(b.state(b.tEnd).y, 0.8 * 0.4, 1e-4);
});

test('over a hill the road pushes less than the weight, in the dip more', () => {
  const [rho, v] = [50, 18];
  const q = hillRide({ rho, v });
  near(q.state(0).push, G - (v * v) / rho, 1e-9);
  const dip = hillRide({ rho, v, from: 'dip' });
  near(dip.state(0).push, G + (v * v) / rho, 1e-9);
  assert.equal(q.leaves, null);
  // At v² = gρ the road is left at once.
  assert.ok(hillRide({ rho, v: Math.sqrt(G * rho) * 1.01 }).leaves.t < 0.01);
  // It lands on the road, not under it.
  const f = hillRide({ rho, v: 21.5 });
  assert.ok(f.leaves);
  near(f.state(f.tEnd).y, f.roadAt(f.state(f.tEnd).x), 1e-2);
});

test('a light body thrown fast still lands at a finite time', () => {
  const q = throwUp({ m: 1e-4, k: 0.3, v0: 40 });
  assert.ok(Number.isFinite(q.tLand));
  assert.ok(Number.isFinite(fallTime({ m: 0.05, k: 0.3, y: 500 })));
  near(quadraticFall({ m: 80, k: 0.306, t: fallTime({ m: 80, k: 0.306, y: 500 }) }).y, 500, 1e-6);
});

test('a car too fast for the crest has already left it at the start, with no push', () => {
  const q = hillRide({ rho: 50, v: 25 });
  assert.equal(q.leaves.t, 0);
  assert.equal(q.state(0).push, 0);
  assert.equal(q.state(0).on, false);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { jacobi, kickedPendulum, steadyKick, swingFromRest } from '../src/math/clockwork.js';
import { integrate } from '../src/math/ode.js';
import { pendulumSeries } from '../src/math/pendulum-series.js';

/** Step the pendulum by RK4, find each pass through the bottom by bisection, and push it there. */
function stepped(w0, beta, J, x0, v0, T) {
  const f = (t, [x, v]) => [v, -2 * beta * v - w0 * w0 * x];
  const go = (z, h) => integrate(f, 0, z, h, 4).end;
  let [t, z, kicks] = [0, [x0, v0], 0];
  const h = 0.01 / w0;
  while (t < T - 1e-13) {
    const d = Math.min(h, T - t);
    const next = go(z, d);
    if (z[0] !== 0 && z[0] * next[0] < 0) {
      let [lo, hi] = [0, d];
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (go(z, m)[0] * z[0] > 0) lo = m; else hi = m; }
      const v = go(z, hi)[1];
      z = [0, v + Math.sign(v) * J];
      t += hi;
      kicks++;
    } else { z = next; t += d; }
  }
  return { x: z[0], v: z[1], kicks };
}
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) < tol, `${what}: ${a} and ${b}`);

test('a pushed pendulum matches RK4 with the pushes found as events', () => {
  for (const [x0, v0] of [[0.03, 0], [0.2, 0], [0, 0.05], [-0.05, 0.1], [0.05, 0.02]]) for (const T of [0.3, 1.1, 7.7, 23.4]) {
    const a = kickedPendulum(1.5, 0.1, 0.03, x0, v0, T);
    const b = stepped(1.5, 0.1, 0.03, x0, v0, T);
    near(a.x, b.x, 1e-8, `x from ${x0}, ${v0} at ${T}`);
    near(a.v, b.v, 1e-8, `v from ${x0}, ${v0} at ${T}`);
    assert.equal(a.kicks, b.kicks);
  }
});
test('from rest at the bottom nothing starts, and without friction each push adds the same speed', () => {
  assert.deepEqual(kickedPendulum(1.5, 0.1, 0.03, 0, 0, 9), { x: 0, v: 0, kicks: 0, at: 0 });
  near(kickedPendulum(2, 0, 0.1, 0, 0.5, 20 * Math.PI / 2).v, 0.5 + 20 * 0.1, 1e-9, 'speed after 20 pushes');
});
test('every start ends on the steady swing', () => {
  const s = steadyKick(1.5, 0.1, 0.03);
  for (const x0 of [0.01, 0.3]) {
    let most = 0;
    for (let i = 0; i <= 4000; i++) most = Math.max(most, Math.abs(kickedPendulum(1.5, 0.1, 0.03, x0, 0, 300 + i * 0.002).x));
    near(most, s.amplitude, 1e-6, `swing from ${x0}`);
  }
  near(s.speed * s.keep + 0.03, s.speed, 1e-12, 'a beat and a push');
});
test('the elliptic functions keep their identities', () => {
  for (const m of [0, 0.3, 0.9, 0.999]) for (const u of [0.2, 1.7, 6]) {
    const { sn, cn, dn } = jacobi(u, m);
    near(sn * sn + cn * cn, 1, 1e-12, 'sn² + cn²');
    near(dn * dn + m * sn * sn, 1, 1e-12, 'dn² + m sn²');
  }
  near(jacobi(1.2, 0).sn, Math.sin(1.2), 1e-14, 'sn at m = 0');
});
test('a wide swing matches RK4, and comes back after the period of the series', () => {
  for (const A of [0.1, 1.2, 2.9]) {
    for (const t of [0.4, 2.3, 7]) {
      const [x, v] = integrate((s, [q, p]) => [p, -2.5 * Math.sin(q)], 0, [A, 0], t, 8000).end;
      const r = swingFromRest(2.5, A, t);
      near(r.x, x, 1e-8, `angle ${A} at ${t}`);
      near(r.v, v, 1e-8, `speed ${A} at ${t}`);
    }
    near(swingFromRest(2.5, A, pendulumSeries(9.80665 / 2.5, A, 4, 9.80665).period).x, A, 1e-9, 'one period');
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { fall, wing } from '../src/mechanics/fluid-bodies.js';
import { collapse, elbow, plant } from '../src/mechanics/fluid-control.js';
import { drain, pitot, siphon, smoke, venturi } from '../src/mechanics/fluid-motion.js';
import { pumpSystem, slotFlow, vapor } from '../src/mechanics/fluid-pipes.js';
import { FLOW_CURVES, manometer, roundWall, viscometer } from '../src/mechanics/fluid-rest.js';

const near = (a, b, tol, what = '') => assert.ok(Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-12), `${what} ${a} against ${b}`);
const each = (lists, f) => lists.reduce((rows, list) => rows.flatMap((r) => list.map((v) => [...r, v])), [[]]).forEach((r) => f(...r));
const ok = (r, tol, what) => assert.ok(r.gap < tol, `${what}: ${r.gap}`);

test('fluids at rest agree with their second routes', () => {
  each([Object.keys(FLOW_CURVES), [1, 30, 300], [1, 4, 10]], (liquid, rpm, gapMm) => ok(viscometer({ liquid, rpm, gapMm }), 1e-6, `viscometer ${liquid} ${rpm} ${gapMm}`));
  each([[-5000, 0, 3000, 40000], ['water', 'air', 'oil'], ['mercury'], [0.1, 0.5]], (p, pipe, gauge, a0) => ok(manometer({ p, pipe, gauge, a0 }), 1e-6, 'manometer'));
  each([[0, 1, 5], [0.5, 2], [1, 4]], (d, R, b) => ok(roundWall({ rho: 998, d, R, b }), 1e-8, 'round wall'));
});

test('a narrow gap tends to the flat layer, and the wall load points through the centre', () => {
  const r = viscometer({ liquid: 'oil', rpm: 60, gapMm: 0.02 });
  near(r.T, r.flat.T, 0.003);
  const w = roundWall({ rho: 1000, d: 0, R: 1, b: 1 });
  near(w.FV / w.FH, Math.PI / 2, 1e-12);
});

test('frictionless flows agree with their second routes', () => {
  each([[0.5, 5], [0.2, 2], [2, 8], [0.5, 9]], (U, V, T, t) => ok(smoke({ U, V, T, t }), 1e-8, 'smoke'));
  each([[3, 30], [0, 0.1], [5, 7, 10]], (u0, r, n) => ok(pitot({ u0, r, n }), 1e-6, 'pitot'));
  each([[0.002, 0.02], [0.08, 0.12], [0.04, 0.07], [1, 5]], (Q, D1, D2, H1) => ok(venturi({ Q, D1, D2, H1 }), 1e-9, 'venturi'));
  each([[0.5, 6], [0.5, 9], [0, 3]], (up, down, K) => ok(siphon({ up, down, K, D: 0.02 }), 1e-9, 'siphon'));
  each([[0.3, 2], [0.01, 0.05], [0.3, 1], [1, 100, 1e5]], (h0, d, D, t) => ok(drain({ h0, y: 0.5, d, D, t }), 1e-8, 'drain'));
});

test('Torricelli: a full tank takes twice as long to drain as one kept full would take to pass the same water', () => {
  const r = drain({ h0: 1.3, y: 1, d: 0.02, D: 0.6, t: 0 });
  near(r.empty, (2 * 1.3 * Math.PI * 0.09) / r.Q, 1e-12);
});

test('control volumes agree with their second routes', () => {
  each([[0.02, 0.15], [0.15, 0.3], [0.1, 0.25], [0, 45, 90, 180], [0, 3e5]], (Q, D1, D2, theta, p1) => ok(elbow({ Q, D1, D2, theta, p1 }), 1e-6, 'elbow'));
  each([['pump', 'turbine'], [5, 80], [0.01, 0.2], [0.1, 0.4]], (mode, z, Q, D) => ok(plant({ mode, z, Q, D }), 1e-9, 'plant'));
  each([[0, 1, 2, 3], [0, 1, 2, 3]], (a, b) => ok(collapse({ a, b }), 1e-9, 'collapse'));
  assert.ok(collapse({ a: 2, b: 2 }).spread < 1.0001);
  assert.ok(collapse({ a: 2, b: 1 }).spread > 2);
});

test('a turbine earns most when friction takes a third of the height', () => {
  const at = (Q) => plant({ mode: 'turbine', z: 60, Q, D: 0.25 });
  const q = at(0.1).best;
  near(at(q).hL, 20, 1e-9);
  assert.ok(at(q).shaft > at(q * 0.95).shaft && at(q).shaft > at(q * 1.05).shaft);
});

test('pipes, pumps and vapor pressure', () => {
  each([[0.001, 0.01], [1e-3, 1], [-5000, 0, 5000], [-0.5, 0, 0.5]], (h, mu, grad, U) => ok(slotFlow({ h, mu, grad, U }), 1e-9, 'slot'));
  each([[0, 10, 30], [0, 20], [0.7, 1, 1.2], [0, 5], [20, 80]], (z, K, N, zs, T) => ok(pumpSystem({ z, K, N, zs, T }), 1e-5, `pump ${z} ${K} ${N}`));
  near(vapor(100), 101325, 0.002);
});

test('falling balls and wings', () => {
  each([[1e-4, 2e-3, 0.05], ['water', 'sand', 'ice', 'steel', 'foam'], ['air', 'water', 'glycerol']], (D, ball, fluid) => { if (ball !== fluid) ok(fall({ D, ball, fluid }), 1e-3, `${D} ${ball} ${fluid}`); });
  const small = fall({ D: 2e-5, ball: 'sand', fluid: 'water' });
  near(small.Vt, small.stokes, 0.01);
  each([[-2, 0, 8, 16, 20], [20, 80], [5, 12], [false, true]], (alpha, V, AR, flaps) => ok(wing({ W: 1e4, S: 16, AR, alpha, V, flaps }), 1e-9, 'wing'));
});

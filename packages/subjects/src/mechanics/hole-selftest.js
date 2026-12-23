/** The stress around a hole, checked against Kirsch, Inglis, the measured curve for a strip, and equilibrium. */
import { ellipseHole, stripHole } from './hole.js';
import { kirsch, ktEllipse, ktStrip } from './deformation.js';

let passed = 0;
let failed = 0;
const ok = (cond, what) => { if (cond) passed++; else { failed++; console.error(`FAIL ${what}`); } };
const near = (x, y, tol, what) => ok(Math.abs(x - y) <= tol * Math.max(1, Math.abs(y)), `${what}: ${x} against ${y}`);

{
  const f = ellipseHole(1, 1);
  for (const x of [1, 1.2, 1.5, 2, 3, 8]) near(f.middle(x), kirsch(1, 1, x, 90).st, 1e-7, `a circle is Kirsch's hole at ${x}`);
}
for (const [a, b] of [[1, 1], [1, 0.2], [0.2, 1], [1, 0.0316], [0.03, 0.02]]) {
  const f = ellipseHole(a, b);
  near(f.middle(a) / ktEllipse(a, b), 1, 1e-6, `Inglis at the tip, ${a} by ${b}`);
  // Nothing pulls on the edge of the hole, so no force has gathered there.
  for (let i = 0; i <= 12; i++) { const t = (i * Math.PI) / 24; near(f.flow(1.0000001 * a * Math.cos(t), 1.0000001 * b * Math.sin(t)) / a, 0, 1e-5, 'the edge is free'); }
  near(f.flow(300 * a, 0) / (300 * a), 1, 1e-4, 'far away the stress is the far stress');
  // The stress added up along the middle line is the force the field says has crossed it.
  const n = 40000;
  const [u0, u1] = [Math.log(1e-6), Math.log(4)];
  let sum = f.middle(a) * 1e-6 * a;
  for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; const d = Math.exp(u) * a; sum += (f.middle(a + d) * d * (u1 - u0)) / n; }
  near(sum / f.flow(5 * a, 0), 1, 1e-4, `the middle line carries the whole force, ${a} by ${b}`);
}
for (const r of [0.1, 0.2, 0.3, 0.4, 0.5]) {
  const f = stripHole(r, 1);
  near((f.middle(r / 2) * (1 - r)) / ktStrip(r, 1), 1, 0.025, `a strip follows the measured curve at d/w = ${r}`);
  for (const y of [0, 0.2, 0.5, 1]) near(f.flow(0.5, y), 0.5, 2e-3, `nothing crosses the side of the strip, d/w = ${r}`);
  const n = 4000;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += f.middle(r / 2 + ((0.5 - r / 2) * (i + 0.5)) / n);
  near((sum * (0.5 - r / 2)) / n, 0.5, 2e-3, `the net section carries the load, d/w = ${r}`);
}
near(stripHole(0.02, 1).middle(0.01), 3, 0.01, 'a pinhole in a strip is a hole in a wide plate');

if (failed) { console.error(`hole-selftest: ${failed} failed, ${passed} passed`); process.exit(1); }
console.log(`hole-selftest: ${passed} passed`);

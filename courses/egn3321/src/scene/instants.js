/** The clock of a Unit 7 lab, set to the instant a question asks about. No drawing here: problems use it. */
import { fallRun, rollRun, tipRun } from '@flux/subjects/mechanics/energy-runs.js';

const { PI, tan } = Math;
/** Until the falling rod first passes `deg`. One that never gets there is shown where it stops. */
export function fallTo(s, deg) {
  const run = fallRun({ mode: s.mode, m: s.mass, L: s.length, from: s.from, kappa: s.kappa, rest: s.rest, k: s.mode === 'slots' ? s.k : 0 });
  s.t = run.timeAt(deg) ?? run.T / (s.mode === 'slots' ? 1 : 2);
}
/** Until the machine has tilted as far as `deg`, or as far as it goes. */
export function tiltTo(s, deg) {
  const run = tipRun({ m: s.m, h: s.h, b: s.b, kG: s.kG, w0: s.w0 });
  s.t = run.timeAt(deg) ?? (run.tips ? run.T : run.T / 2);
}
/** Until a body of this k is at the post. */
export function rollTo(s, k) { s.t = rollRun({ k, slope: tan((s.theta * PI) / 180), D: s.distance }).T; }

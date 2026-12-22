/**
 * One coordinate with Coulomb friction (Hibbeler §13.4): a block on a slope, a block tied to a hanging
 * load, a load on a tackle. Everything is an acceleration of the whole moving mass:
 *
 *   drive  what the other forces would give with no friction, with its sign
 *   hold   the most static friction can give, μs N / m
 *   slide  what kinetic friction gives, μk N / m, always against the motion
 *
 * At rest friction matches the drive up to `hold`. Moving, it is `slide`. A body shoved against the drive
 * stops, and is tested again there: it stays, or it goes back the other way. Pure functions, SI.
 */
export function coulombRun({ drive, hold, slide, v0 = 0 }) {
  const kin = Math.min(slide, hold);
  const holds = Math.abs(drive) <= hold + 1e-12;
  const go = Math.sign(drive) || 1;
  const phases = [];
  let from = { t0: 0, s0: 0 };
  let tStop = null;
  if (v0) {
    const a = drive - Math.sign(v0) * kin;
    phases.push({ ...from, v0, a, f: -Math.sign(v0) * kin, regime: 'kinetic' });
    if (a * v0 < 0) {
      tStop = -v0 / a;
      from = { t0: tStop, s0: (v0 * tStop) / 2 };
    }
  }
  if (!v0 || tStop !== null) {
    phases.push(holds
      ? { ...from, v0: 0, a: 0, f: -drive, regime: 'static' }
      : { ...from, v0: 0, a: drive - go * kin, f: -go * kin, regime: 'kinetic' });
  }
  return {
    phases,
    tStop,
    /** From rest it does not start. */
    holds: !v0 && holds,
    /** It was moving, stopped, and stays there. */
    rests: tStop !== null && holds,
    state(t) {
      const p = phases.findLast((q) => t >= q.t0) || phases[0];
      const u = t - p.t0;
      return { s: p.s0 + p.v0 * u + 0.5 * p.a * u * u, v: p.v0 + p.a * u, a: p.a, f: p.f, regime: p.regime };
    },
  };
}

/**
 * A rocket that burns, may drop an empty tank, and burns again (Hibbeler §15.9). The propellant m0 − mf sits in
 * two tanks, `split` of it in the first. The empty metal, mf − load, is shared the same way, so the first tank
 * takes split × (mf − load) with it. With no split it is one tank.
 *
 * Pure functions, SI. `b` is the propellant burned so far. The second method, `burnByMarch`, steps
 * m dv = (ṁ v_e − m g) dt and never uses a logarithm.
 */
export function rocketRun({ m0, mf, load = 0, split = null, ve, mdot, g = 0 }) {
  const fuel = m0 - mf;
  const two = split != null;
  const first = two ? split * fuel : fuel;
  const dropped = two ? split * (mf - load) : 0;
  const stages = [{ from: m0, to: m0 - first }];
  if (two) stages.push({ from: m0 - first - dropped, to: mf - dropped });
  for (const s of stages) s.gain = ve * Math.log(s.from / s.to);
  const ideal = stages.reduce((v, s) => v + s.gain, 0);
  const T = fuel / mdot;
  return {
    fuel, first, dropped, stages, T, ideal, lost: g * T, dv: ideal - g * T,
    at(b) {
      const k = two && b > first ? 1 : 0;
      const m = k ? stages[1].from - (b - first) : m0 - b;
      return { m, stage: k, v: (k ? stages[0].gain : 0) + ve * Math.log(stages[k].from / m) - (g * b) / mdot, t: b / mdot };
    },
  };
}

/** The share of propellant in the first tank that gives the most speed, by golden section. */
export function bestSplit(spec) {
  const dv = (split) => rocketRun({ ...spec, split }).dv;
  const R = (Math.sqrt(5) - 1) / 2;
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 60; i++) {
    const [a, b] = [hi - R * (hi - lo), lo + R * (hi - lo)];
    if (dv(a) > dv(b)) hi = b; else lo = a;
  }
  return (lo + hi) / 2;
}

export function burnByMarch({ m0, mf, load = 0, split = null, ve, mdot, g = 0, steps = 4000 }) {
  const { first, dropped, fuel } = rocketRun({ m0, mf, load, split, ve, mdot, g });
  let [m, v] = [m0, 0];
  for (const [burn, drop] of split == null ? [[fuel, 0]] : [[first, dropped], [fuel - first, 0]]) {
    const dt = burn / mdot / steps;
    for (let i = 0; i < steps; i++) {
      v += ((mdot * ve) / (m - 0.5 * mdot * dt) - g) * dt;
      m -= mdot * dt;
    }
    m -= drop;
  }
  return v;
}

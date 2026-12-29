// Ideal air cycle. Integrate P = mRT/V along each isotherm. A constant-volume
// leg transfers m cv ΔT. The regenerator returns a fraction of that energy.
// Air constants match the constant specific heat model in the Unit 6 notes.
const mass = 0.0001; // kg
const mR = mass * 287;
const mCv = mass * 718;
export const minVolume = 50; // cm³
export const pressure = (T, volume) => mR * T * 1000 / volume; // kPa

export function cycle({ hot, cold, ratio, recovery, hz, progress }) {
  const expansion = mR * hot * Math.log(ratio);
  const compression = mR * cold * Math.log(ratio);
  const work = expansion - compression;
  const makeup = (1 - recovery / 100) * mCv * (hot - cold);
  const heat = expansion + makeup;
  const leg = Math.min(3, Math.floor(progress / 25));
  const f = progress / 25 - leg;
  const volume = minVolume * [ratio ** f, ratio, ratio ** (1 - f), 1][leg];
  const T = [hot, hot - f * (hot - cold), cold, cold + f * (hot - cold)][leg];
  return { work, heat, rejected: compression + makeup, power: hz * work,
    efficiency: work / heat, limit: 1 - cold / hot, leg, volume, T, p: pressure(T, volume) };
}

// Simpson quadrature of the pressure difference in kPa over cm³.
// Independently recover external heats from entropy changes and both heat capacities.
export function verifyCycle(s, c) {
  const n = 128;
  const step = minVolume * (s.ratio - 1) / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const v = minVolume + i * step;
    const weight = i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
    sum += weight * (pressure(s.hot, v) - pressure(s.cold, v));
  }
  const area = sum * step / 3000;
  const ds = area / (s.hot - s.cold);
  const loss = mass * (1005 - 287) * (s.hot - s.cold) * (100 - s.recovery) / 100;
  const input = s.hot * ds + loss;
  const output = s.cold * ds + loss;
  return Math.max(Math.abs(area - c.work), Math.abs(c.heat - input),
    Math.abs(c.rejected - output), Math.abs(1 - output / input - c.efficiency),
    Math.abs(c.power / s.hz - area), Math.abs(c.p * c.volume / 1000 - mR * c.T));
}

/**
 * The Stirling engine, two ways, with 0.10 g of air and 50 cm³ at the smallest.
 *
 * `cycle` is the ideal one: two isotherms and two constant-volume legs. `crank` is the same air in the
 * same two cylinders with their pistons on one shaft, a quarter turn apart, so that each volume follows
 * a cosine. The gas in the hot cylinder is at the hot temperature, the gas in the cold one at the cold
 * temperature, and the gas in the regenerator at the logarithmic mean of the two.
 *
 * Volumes are in cm³, pressures in kPa and energies in J. Air's R and c_v match the notes of Unit 6.
 */
const { PI, SQRT2, SQRT1_2, abs, atan2, cos, hypot, log, max, min, sin, sqrt } = Math;
const mass = 0.0001; // kg
const R = 287;
const cv = 718;
const mR = mass * R;
const mCv = mass * cv;
export const minVolume = 50;
export const pressure = (T, volume) => (mR * T * 1000) / volume;

const result = ({ hot, cold, hz }, work, expansion, load, recovery) => {
  const makeup = (1 - recovery / 100) * load;
  const heat = expansion + makeup;
  return { work, expansion, load, makeup, heat, rejected: heat - work, power: hz * work, efficiency: work / heat, limit: 1 - cold / hot };
};

/** One ideal cycle. The regenerator hands back a share of what the gas gives up on 2 → 3. */
export function cycle(s) {
  const { hot, cold, ratio, recovery } = s;
  const expansion = mR * hot * log(ratio);
  return result(s, expansion - mR * cold * log(ratio), expansion, mCv * (hot - cold), recovery);
}

/** The ideal cycle a share u of the way round, a quarter for each leg: the state, and the volume in each cylinder. */
export function idealAt({ hot, cold, ratio }, u) {
  const k = min(3, Math.floor(4 * u));
  const f = 4 * u - k;
  const V = minVolume * [ratio ** f, ratio, ratio ** (1 - f), 1][k];
  const T = [hot, hot - f * (hot - cold), cold, cold + f * (hot - cold)][k];
  // Part of the gas is hot and the rest cold. The share of the volume that is hot gives this mean.
  const x = [1, (1 / T - 1 / cold) / (1 / hot - 1 / cold), 0, (1 / T - 1 / cold) / (1 / hot - 1 / cold)][k];
  return { leg: k, f, V, T, p: pressure(T, V), Vh: x * V, Vc: V - x * V };
}

/** What the crank sets: the volume each piston sweeps, and the dead volume that no piston reaches. */
export function crankSizes({ ratio }) {
  const swept = (minVolume * (ratio - 1)) / SQRT2;
  return { swept, dead: minVolume - swept * (1 - SQRT1_2) };
}
const meanT = ({ hot, cold }) => (hot - cold) / log(hot / cold);

/** The crank a share u of a turn on. The hot piston leads the cold one by a quarter turn. */
export function crankAt(s, u) {
  const { swept, dead } = crankSizes(s);
  const a = 2 * PI * u;
  const Vh = (swept / 2) * (1 + cos(a));
  const Vc = (swept / 2) * (1 + sin(a));
  const V = Vh + Vc + dead;
  const p = (mR * 1000) / (Vh / s.hot + dead / meanT(s) + Vc / s.cold);
  // What the regenerator has given the gas, from the energy in its own space and the flow at each end.
  const given = (p * (cv * dead + (cv + R) * (Vh + Vc))) / R / 1000;
  return { a, V, Vh, Vc, dead, p, T: (p * V) / (mR * 1000), given };
}

/** The height of a peak that falls between samples, from the three around it. */
function peak(list) {
  const n = list.length;
  const i = list.indexOf(max(...list));
  const [l, m, r] = [list[(i + n - 1) % n], list[i], list[(i + 1) % n]];
  return m - (l - r) ** 2 / (8 * (l - 2 * m + r));
}
const swing = (list) => peak(list) + peak(list.map((v) => -v));

/** One turn of the crank. The two works are closed forms: the integral of sin or cos over a + b cos. */
export function crank(s) {
  const { swept, dead } = crankSizes(s);
  const half = swept / 2;
  const a = half * (1 / s.hot + 1 / s.cold) + dead / meanT(s);
  const b = half * hypot(1 / s.hot, 1 / s.cold);
  const lead = atan2(1 / s.cold, 1 / s.hot);
  const whole = ((2 * PI) / b) * (a / sqrt(a * a - b * b) - 1);
  const expansion = mR * half * sin(lead) * whole;
  const compression = mR * half * cos(lead) * whole;
  const given = Array.from({ length: 1440 }, (_, i) => crankAt(s, i / 1440).given);
  return { ...result(s, expansion - compression, expansion, swing(given), s.recovery), swept, dead, most: peak(given) };
}

/** Simpson along the isotherms, then the heats again from the entropy that crosses and from c_p − R. */
export function verifyCycle(s, c) {
  const n = 128;
  const step = (minVolume * (s.ratio - 1)) / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const v = minVolume + i * step;
    sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * (pressure(s.hot, v) - pressure(s.cold, v));
  }
  const area = (sum * step) / 3000;
  const ds = area / (s.hot - s.cold);
  const loss = (mass * (1005 - 287) * (s.hot - s.cold) * (100 - s.recovery)) / 100;
  const input = s.hot * ds + loss;
  const output = s.cold * ds + loss;
  return max(abs(area - c.work), abs(c.heat - input), abs(c.rejected - output), abs(1 - output / input - c.efficiency), abs(c.power / s.hz - area));
}

/** The loop's area by quadrature, and the regenerator from a balance on all of the gas, step by step. */
export function verifyCrank(s, c) {
  const n = 11520;
  const lap = Array.from({ length: n }, (_, i) => crankAt(s, i / n));
  let [area, hot, q] = [0, 0, 0];
  const store = lap.map((x, i) => {
    const y = lap[(i + 1) % n];
    const p = (x.p + y.p) / 2;
    const [dV, dp] = [y.V - x.V, y.p - x.p];
    const was = q;
    area += (p * dV) / 1000;
    hot += (p * (y.Vh - x.Vh)) / 1000;
    // Heat to all of the gas is ΔU + P dV. The hot and cold spaces take in −V dP each. The rest is the regenerator's.
    q += ((cv / R) * (y.p * y.V - x.p * x.V) + p * dV + ((x.Vh + x.Vc + y.Vh + y.Vc) / 2) * dp) / 1000;
    return was;
  });
  const load = swing(store);
  const heat = hot + (1 - s.recovery / 100) * load;
  return max(abs(area - c.work), abs(hot - c.expansion), abs(load - c.load), abs(heat - c.heat), abs(area / heat - c.efficiency), abs(q));
}

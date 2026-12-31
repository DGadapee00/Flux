/**
 * What a spectrum tells (AST 3204 unit 2).
 *
 * Lines. An atom absorbs a line only when its electron starts from the right level. Visible hydrogen lines
 * start from level 2. The violet pair of calcium starts from the ground level of Ca⁺. Two balances
 * set how many atoms qualify:
 *   Boltzmann, the share in a level:   n₂/n₁ = (g₂/g₁) e^{−E/kT}
 *   Saha, the share that lost an electron:   n₊/n₀ = (2/nₑ)(Z₊/Z₀)(2πmₑkT/h²)^{3/2} e^{−χ/kT}
 * The electron pressure is held at 20 Pa, a round figure for a star's visible layer, so nₑ = 20 Pa/kT. Calcium counts by its
 * ground levels only.
 *
 * Motion. A line shifts by Δλ = λv/c. Two stars on circular orbits obey a³ = (m₁ + m₂)P² in AU, Suns
 * and years, and share the speed in inverse proportion to their masses.
 *
 * Second routes: the electron's (2πmₑkT/h²)^{3/2} by Simpson's rule over momentum, and the orbit by stepping Newton's law.
 */
const K = 1.380649e-23;
const H = 6.62607015e-34;
const ME = 9.1093837e-31;
const EV = 1.602176634e-19;
export const C_KM = 299792.458;
export const G_SI = 6.6743e-11;
export const M_SUN = 1.98841e30;
const AU = 1.495978707e11;
const DAY = 86400;
export const YEAR_DAYS = 365.25;
const ELECTRON_PRESSURE = 20;
/** Calcium atoms for each hydrogen atom in the Sun. */
export const CALCIUM = 2.2e-6;

const off = (a, b) => Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300);
function simpson(f, a, b, n = 400) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

/** Quantum states open to a free electron in a cubic metre at T, for one spin. */
const states = (T) => ((2 * Math.PI * ME * K * T) / H ** 2) ** 1.5;
export function statesBySum(T) {
  const p = Math.sqrt(2 * ME * K * T);
  return (simpson((x) => x * x * Math.exp(-x * x), 0, 9) * 4 * Math.PI * p ** 3) / H ** 3;
}
/** Ions for each atom one step less ionized. */
const saha = (T, volts, weight, count) => ((2 * weight * count(T) * K * T) / ELECTRON_PRESSURE) * Math.exp((-volts * EV) / (K * T));

/** Share of hydrogen that is neutral with its electron in level 2. */
export function hydrogenReady(T, count = states) {
  const up = 8 * Math.exp((-10.199 * EV) / (K * T));
  const ions = saha(T, 13.598, 1 / (2 + up), count);
  return up / (2 + up) / (1 + ions);
}
/** Share of calcium that has lost exactly one electron. */
export function calciumReady(T, count = states) {
  const one = saha(T, 6.113, 2, count);
  const two = saha(T, 11.872, 0.5, count);
  return one / (1 + one + one * two);
}

/** Atoms ready to absorb, for each billion hydrogen atoms. */
export function lines({ T }) {
  const hydrogen = 1e9 * hydrogenReady(T);
  const calcium = 1e9 * CALCIUM * calciumReady(T);
  const gap = Math.max(off(hydrogen, 1e9 * hydrogenReady(T, statesBySum)), off(calcium, 1e9 * CALCIUM * calciumReady(T, statesBySum)));
  return { T, hydrogen, calcium, gap };
}

export const shiftNm = (nm, v) => (nm * v) / C_KM;
/** Separation in AU from the total mass in Suns and the period in days. */
export const separation = (mass, days) => Math.cbrt(mass * (days / YEAR_DAYS) ** 2);
/** Speed round a circle of this radius (AU) in this time (days), in km/s. */
export const orbitSpeed = (au, days) => (2 * Math.PI * au * AU) / (days * DAY) / 1000;
export const auFromSpeed = (kms, days) => (kms * 1000 * days * DAY) / (2 * Math.PI) / AU;

/** Step Newton's law through one period from the start of a circular orbit. Returns the star's mean speed (km/s) and how far it misses its start. */
export function stepOrbit({ m1, m2, days }) {
  const gm = G_SI * M_SUN * (m1 + m2);
  const a = separation(m1 + m2, days) * AU;
  let [x, y, vx, vy] = [a, 0, 0, Math.sqrt(gm / a)];
  const n = 2000;
  const dt = (days * DAY) / n;
  let path = 0;
  const pull = () => { const k = -gm / Math.hypot(x, y) ** 3; return [k * x, k * y]; };
  let [ax, ay] = pull();
  for (let i = 0; i < n; i++) {
    vx += (ax * dt) / 2; vy += (ay * dt) / 2;
    const [x0, y0] = [x, y];
    x += vx * dt; y += vy * dt;
    path += Math.hypot(x - x0, y - y0);
    [ax, ay] = pull();
    vx += (ax * dt) / 2; vy += (ay * dt) / 2;
  }
  return { speed: ((path / (days * DAY)) * (m2 / (m1 + m2))) / 1000, miss: Math.hypot(x - a, y) / a };
}

/** Two bodies round one centre. `logP` is the period in days as a power of ten, `tilt` 90° for an orbit seen edge-on, `phase` in turns. */
export function orbit({ logM1, logM2, logP, tilt, phase }) {
  const [m1, m2, days] = [10 ** logM1, 10 ** logM2, 10 ** logP];
  const a = separation(m1 + m2, days);
  const a1 = (a * m2) / (m1 + m2);
  const speed = orbitSpeed(a1, days);
  const seen = speed * Math.sin((tilt * Math.PI) / 180);
  const now = seen * Math.sin(2 * Math.PI * phase);
  const other = (seen * m1) / m2;
  const step = stepOrbit({ m1, m2, days });
  return { m1, m2, days, a, a1, a2: a - a1, speed, seen, now, other, shift: shiftNm(656.3, now), gap: Math.max(off(speed, step.speed), step.miss) };
}

/** Both masses from both speeds (km/s) and the period, for an orbit seen edge-on. */
export function weigh({ v1, v2, days }) {
  const a = auFromSpeed(v1 + v2, days);
  const total = a ** 3 / (days / YEAR_DAYS) ** 2;
  return { a, total, m1: (total * v2) / (v1 + v2), m2: (total * v1) / (v1 + v2) };
}

/** Light-years from a parallax in arcseconds. */
export const LY_PER_PC = 3.2616;
export const parsecs = (p) => 1 / p;
/** The same by the triangle itself. */
export const parsecsByTriangle = (p) => 1 / Math.tan((p / 3600) * (Math.PI / 180)) / 206264.806;
export const brightnessRatio = (dm) => 10 ** (0.4 * dm);

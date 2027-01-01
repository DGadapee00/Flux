/**
 * Gas and dust (AST 3303, unit 2): starlight through a cloud, the glow round a hot star, and a cloud held up by its
 * own warmth. Each result carries `gap`, its distance from a second route.
 */
import { G_SI, K_B, M_H, M_SUN, PC_KM, YEAR_S, apart, bisect, simpson } from './galaxy-units.js';
import { eye, planck, screenColor } from './starlight.js';

const { PI, sqrt, log, exp, cos, max, abs } = Math;
const PC_CM = PC_KM * 1e5;
const PC_M = PC_KM * 1e3;

/** A(V) / E(B−V) for the dust near the Sun. */
export const RV = 3.1;
const STEEP = log(1 + 1 / RV) / log(550 / 440);
/** Past this wavelength, in nm, dust fades faster: as the power 1.61, the usual fit in the near infrared. */
const RED = 700;
/** Dust at wavelength `nm` against dust at 550 nm. Two power laws: the first gives R_V at 440 nm. */
export const dustLaw = (nm) => (550 / Math.min(nm, RED)) ** STEEP * (RED / max(nm, RED)) ** 1.61;
/** Light of a star at T (K) at `nm` after A magnitudes of dust at 550 nm. */
export const behind = (nm, T, A) => planck(nm / 1000, T) * 10 ** (-0.4 * A * dustLaw(nm));
const ratio = (T, A) => behind(440, T, A) / behind(550, T, A);

export function seenColor(T, A) {
  const sum = [0, 0, 0];
  for (let nm = 380; nm <= 780; nm += 10) { const p = behind(nm, T, A); eye(nm).forEach((v, i) => { sum[i] += v * p; }); }
  return screenColor(sum);
}
/** A round cloud takes `thick` magnitudes through its middle. Our line of sight passes `off` radii from there. */
export function through({ T, off, thick, lam }) {
  const A = thick * sqrt(max(0, 1 - off * off));
  const E = A / RV;
  const here = A * dustLaw(lam);
  // Again: add up the grains along the line, and measure the color from the light itself.
  const walked = simpson((u) => ((thick / 2) * sqrt(max(0, 1 - off * off))) * (1 - u * u) * 1.5, -1, 1, 200);
  const color = -2.5 * Math.log10(ratio(T, A) / ratio(T, 0));
  const looks = bisect((t) => ratio(t, 0) - ratio(T, A), 300, 60000, 90);
  return { T, off, thick, lam, A, E, here, left: 10 ** (-0.4 * here), leftV: 10 ** (-0.4 * A), looks, far: 10 ** (A / 5), gap: max(abs(A - walked), abs(E - color)) / max(1, A) };
}

/** Rate at which a proton catches an electron at 10,000 K, cm³/s, leaving out catches straight to the ground state. */
export const ALPHA_B = 2.6e-13;
/** Radius in pc of the glowing ball round a star that gives Q ionizing photons a second in n atoms per cm³. */
export const stromgren = (Q, n) => ((3 * Q) / (4 * PI * n * n * ALPHA_B)) ** (1 / 3) / PC_CM;
/** Time in years for a free electron to be caught. */
export const recombine = (n) => 1 / (n * ALPHA_B) / YEAR_S;
export function bubble({ logQ, logn, age }) {
  const [Q, n] = [10 ** logQ, 10 ** logn];
  const full = stromgren(Q, n);
  const trec = recombine(n);
  const R = full * (1 - exp(-age)) ** (1 / 3);
  const mass = ((4 / 3) * PI * (R * PC_CM) ** 3 * n * M_H) / M_SUN;
  // Again: shells of gas use up the photons one by one, and the front moves with what is left over.
  const used = bisect((r) => simpson((x) => 4 * PI * (x * PC_CM) ** 2 * PC_CM * n * n * ALPHA_B, 0, r, 20) - Q, 0, full * 10, 80);
  let y = 0;
  const steps = 200;
  for (let i = 0; i < steps; i++) { const h = age / steps; const a = 1 - y; const b = 1 - (y + (h / 2) * a); const c = 1 - (y + (h / 2) * b); const d = 1 - (y + h * c); y += (h / 6) * (a + 2 * b + 2 * c + d); }
  return { Q, n, full, trec, R, mass, years: age * trec, share: R / full, gap: max(apart(full, used), abs((1 - exp(-age)) - y)) };
}

/** Mean mass of a particle in cold molecular gas, in hydrogen atoms. */
export const MU = 2.33;
const density = (n) => MU * M_H * n * 1e6;
/** Heaviest cloud, in Suns, that warmth can hold up: T in K, n particles per cm³. */
export const jeansMass = (T, n) => (((5 * K_B * T) / (G_SI * MU * M_H)) ** 1.5 * (3 / (4 * PI * density(n))) ** 0.5) / M_SUN;
/** Radius in pc of M Suns at n particles per cm³. */
export const cloudRadius = (M, n) => ((3 * M * M_SUN) / (4 * PI * density(n))) ** (1 / 3) / PC_M;
/** Free-fall time, in millions of years. */
export const fallTime = (n) => sqrt((3 * PI) / (32 * G_SI * density(n))) / YEAR_S / 1e6;
/** How far a falling cloud has shrunk after `t` free-fall times: its radius against the start. */
export function shrunk(t) {
  const b = bisect((x) => (x + 0.5 * Math.sin(2 * x)) * (2 / PI) - t, 0, PI / 2, 50);
  return cos(b) ** 2;
}
export function collapse({ logM, T, logn }) {
  const [M, n] = [10 ** logM, 10 ** logn];
  const R = cloudRadius(M, n);
  const MJ = jeansMass(T, n);
  const fall = fallTime(n);
  const r = R * PC_M;
  const kg = M * M_SUN;
  const pull = (0.6 * G_SI * kg * kg) / r;
  const push = (3 * kg * K_B * T) / (MU * M_H);
  // Again: build the cloud shell by shell, find the balance by search, and time the fall of its rim.
  const built = (m) => { const rr = cloudRadius(m, n) * PC_M; const mm = m * M_SUN; return simpson((x) => (G_SI * mm * (x / rr) ** 3 * 4 * PI * x * x * density(n)) / (x || 1), 0, rr, 40); };
  const limit = bisect((lm) => built(10 ** lm) - (3 * 10 ** lm * M_SUN * K_B * T) / (MU * M_H), -6, 9, 80);
  const timed = (r ** 1.5 / sqrt(2 * G_SI * kg)) * simpson((b) => 2 * cos(b) ** 2, 0, PI / 2, 60) / YEAR_S / 1e6;
  return { M, n, T, R, MJ, RJ: cloudRadius(MJ, n), fall, pull, push, ratio: pull / push, falls: M > MJ, cores: M / MJ, gap: max(apart(pull, built(M)), apart(MJ, 10 ** limit), apart(fall, timed)) };
}

/** The radio line of cold hydrogen. */
export const LINE_MHZ = 1420.40575;
export const LINE_CM = (299792.458 * 1e5) / (LINE_MHZ * 1e6);
/** Mean wait in years before a lone atom lets go of the line. */
export const LINE_WAIT = 1 / 2.9e-15 / YEAR_S;

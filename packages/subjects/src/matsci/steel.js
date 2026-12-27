/**
 * Steel with 0.76% carbon, cooled from red heat: which of pearlite, bainite and martensite it becomes, and a
 * drawn section of it (EMA 3010). Temperatures °C, times s, counted from when the steel passes 727 °C.
 *
 * Above 727 °C the steel is one solid, austenite. Below, it can change two ways.
 *
 * With time, by carbon moving. At a steady temperature the changed share is 1 − exp(−β(t/t₁)ⁿ), where t₁ is the
 * time to the first 1%:
 *   t₁(T) = K exp(Q/RT) / (727 − T)³.
 * Near 727 °C there is little to gain by changing, and far below it atoms move slowly, so t₁ is shortest between:
 * the nose. K, Q and n are chosen so that the nose is 1 s at 550 °C and the last 1% takes about 8 times as long
 * as the first. They are not a measured diagram. A hold at 550 °C or above makes pearlite, a hold below it bainite.
 * What changes on the way down counts as pearlite: once started it keeps growing, which is why a plain carbon steel
 * cooled steadily shows almost no bainite.
 * en.wikipedia.org/wiki/Isothermal_transformation_diagram gives the reason for the nose, /Bainite the 550 °C.
 *
 * Without time, by shear. Below 230 °C what is left turns to martensite, a share 1 − exp(−0.011(230 − T)) of it.
 * 230 °C is chosen so that about 10% of the austenite is left at 20 °C; en.wikipedia.org/wiki/Martensite gives 6 to 10%.
 *
 * As the steel cools, the fractions of t₁ spent at each temperature add up: x = ∫dt/t₁(T). `steelAt` takes the
 * integral from a table over temperature. The second method, `steppedSteel`, takes many short steps, each at one
 * temperature, and asks at each how long the share so far would have taken there.
 */
import { dice } from './eutectic.js';

export const A1 = 727;
export const NOSE = 550;
export const MS = 230;
export const COLD = 20;
export const CARBON = { ferrite: 0.02, eutectoid: 0.76, cementite: 6.67 };
/** The quench that ends every path, K/s. */
export const QUENCH = 500;
const N = 3;
const BETA = -Math.log(0.99);
const KM = 0.011;
const R = 8.314;
const K0 = NOSE + 273.15;
const Q = (3 * R * K0 * K0) / (A1 - NOSE);
const K = (A1 - NOSE) ** 3 / Math.exp(Q / (R * K0));

/** Time to the first 1% at a steady temperature. */
export const firstTime = (T) => (T >= A1 ? Infinity : (K * Math.exp(Q / (R * (T + 273.15)))) / (A1 - T) ** 3);
/** Time to any share f at a steady temperature. */
export const timeTo = (T, f) => firstTime(T) * (-Math.log1p(-f) / BETA) ** (1 / N);
/** The share changed after x lots of t₁. */
export const changed = (x) => -Math.expm1(-BETA * x ** N);
/** The share of the austenite left at MS that is martensite at T. */
export const sheared = (T) => (T >= MS ? 0 : 1 - Math.exp(-KM * (MS - T)));

// G(T) = ∫ dT′/t₁(T′) from T to 727 °C, by Simpson's rule on each half degree.
const STEP = 0.5;
const TABLE = [0];
for (let i = 1; i <= (A1 - MS) / STEP; i++) {
  const T = A1 - i * STEP;
  const g = (u) => 1 / firstTime(u);
  TABLE.push(TABLE.at(-1) + (STEP / 6) * (g(T + STEP) + 4 * g(T + STEP / 2) + g(T)));
}
/** The lots of t₁ spent cooling at 1 K/s from 727 °C to T. Nothing changes by diffusion below MS. */
export function spent(T) {
  const u = (A1 - Math.max(MS, Math.min(A1, T))) / STEP;
  const i = Math.min(TABLE.length - 2, Math.floor(u));
  return TABLE[i] + (u - i) * (TABLE[i + 1] - TABLE[i]);
}
/** The slowest steady cooling that keeps the changed share under 1%. */
export const CRITICAL = spent(MS);

/** A path: cool to `hold` °C in `cool` s, wait `wait` s, then quench. */
export const rateOf = (p) => (A1 - p.hold) / p.cool;
export const endOf = (p) => p.cool + (p.hold > COLD ? p.wait + (p.hold - COLD) / QUENCH : 0);
export function temperatureOn(p, t) {
  if (t <= p.cool) return A1 - rateOf(p) * Math.max(0, t);
  if (p.hold <= COLD || t <= p.cool + p.wait) return p.hold;
  return Math.max(COLD, p.hold - QUENCH * (t - p.cool - p.wait));
}

/** Hardness of each part, HRC. Chosen values: finer layers form at lower temperatures and are harder. */
const HARD = { pearlite: (T) => 42 - 0.18 * (Math.max(T, 500) - NOSE), bainite: (T) => 42 + 0.05 * (NOSE - T), rest: 65 };

/** The steel at time t on a path. */
export function steelAt(p, t) {
  const T = temperatureOn(p, t);
  const held = p.hold > MS ? Math.min(Math.max(0, t - p.cool), p.wait) / firstTime(p.hold) : 0;
  // How many lots of t₁ have gone by when the steel first reaches u on this path.
  const lots = (u) => spent(u) / rateOf(p);
  const first = Math.max(T, p.hold);
  let x = lots(first) + held;
  if (T < p.hold) x += (spent(T) - spent(p.hold)) / QUENCH;
  const f = changed(x);
  const cold = p.hold < NOSE && p.hold > MS;
  const pearlite = cold && t > p.cool ? changed(lots(p.hold)) : f;
  const bainite = Math.max(0, f - pearlite);
  const martensite = (1 - f) * sheared(T);
  // Mean temperature each formed at, for its hardness and the width of its layers.
  const mean = [[0, 0], [0, 0]];
  const M = 120;
  let was = 0;
  const add = (u, to, i = 0) => { const g = changed(to); const m = mean[i]; m[0] += g - was; m[1] += (g - was) * u; was = g; };
  const down = (a, b, start, rate, k = 0) => { for (let i = 1; i <= M; i++) { const u = a + ((b - a) * i) / M; add(u - (b - a) / (2 * M), start + (spent(u) - spent(a)) / rate, k); } };
  down(A1, first, 0, rateOf(p));
  if (held) add(p.hold, lots(first) + held, cold ? 1 : 0);
  if (T < p.hold) down(p.hold, T, lots(p.hold) + held, QUENCH, cold ? 1 : 0);
  const at = mean.map(([w, s], i) => (w > 1e-12 ? s / w : i ? 400 : 650));
  const hardness = pearlite * HARD.pearlite(at[0]) + bainite * HARD.bainite(at[1]) + (1 - f) * HARD.rest;
  return { t, T, x, austenite: 1 - f - martensite, pearlite, bainite, martensite, Tp: at[0], Tb: at[1], hardness, rate: rateOf(p) };
}

/** Second method: `n` short steps in each leg of the path, each at one temperature. */
export function steppedSteel(p, t, n = 3000) {
  let f = 0;
  let pearlite = 0;
  const step = (T, dt, soft) => {
    if (T <= MS || T >= A1) return;
    const t1 = firstTime(T);
    const so = t1 * (-Math.log1p(-f) / BETA) ** (1 / N); // how long the share so far would have taken here
    const g = -Math.expm1(-BETA * ((so + dt) / t1) ** N);
    if (soft) pearlite += g - f;
    f = Math.min(g, 1 - 1e-15);
  };
  const leg = (from, to, soft) => {
    const h = (Math.min(t, to) - from) / n;
    if (h > 0) for (let i = 0; i < n; i++) step(temperatureOn(p, from + (i + 0.5) * h), h, soft);
  };
  leg(0, p.cool, true);
  if (p.hold > COLD) { const soft = p.hold >= NOSE || p.hold <= MS; leg(p.cool, p.cool + p.wait, soft); leg(p.cool + p.wait, endOf(p), soft); }
  const T = temperatureOn(p, t);
  const martensite = (1 - f) * sheared(T);
  return { pearlite, bainite: f - pearlite, martensite, austenite: 1 - f - martensite };
}

export const AUSTENITE = 0;
export const PEARLITE = 1;
export const BAINITE = 2;
export const MARTENSITE = 3;

/**
 * A section of the steel, `nx` by `ny` cells. A schematic: the places and shapes are chosen, the areas are the
 * computed shares. `draw(state)` fills `phase`, one of the four above, and `ink`, 0 to 1, the texture inside each:
 * layers in pearlite, fine needles in bainite, plates in martensite.
 */
export function createSteelSection(nx, ny, { grains = 9, seed = 11 } = {}) {
  const size = nx * ny;
  const roll = dice(seed);
  const wide = nx / ny;
  const spread = (count) => {
    const list = [];
    while (list.length < count) {
      let best = null;
      for (let k = 0; k < 40; k++) {
        const q = { x: roll() * wide, y: roll(), turn: roll() * Math.PI };
        const d = Math.min(9, ...list.map((o) => Math.hypot(q.x - o.x, q.y - o.y)));
        if (!best || d > best.d) best = { ...q, d };
      }
      list.push(best);
    }
    return list;
  };
  const homes = spread(grains);
  const grainAt = (x, y) => {
    let [a, b, k] = [Infinity, Infinity, 0];
    homes.forEach((h, i) => { const d = Math.hypot(x - h.x, y - h.y); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; });
    return [k, b - a];
  };
  // New grains start on the old boundaries.
  const starts = [];
  for (let k = 0; starts.length < 46 && k < 40000; k++) {
    const q = { x: roll() * wide, y: roll(), turn: roll() * Math.PI, late: 0.05 * roll() };
    if (grainAt(q.x, q.y)[1] < 0.02 && starts.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > 0.11)) starts.push(q);
  }
  // Plates of martensite, longest first, each inside one old grain.
  const plates = Array.from({ length: 420 }, (_, i) => {
    const q = { x: roll() * wide, y: roll(), turn: roll() * Math.PI, half: 0.34 * (1 - i / 420) ** 1.5 + 0.05, shade: roll() };
    return { ...q, grain: grainAt(q.x, q.y)[0], cos: Math.cos(q.turn), sin: Math.sin(q.turn) };
  });
  const grain = new Uint8Array(size);
  const edge = new Float32Array(size);
  const early = new Float32Array(size);
  const late = new Float32Array(size);
  const along = new Float32Array(size);
  const plate = new Float32Array(size);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [x, y, k] = [((i + 0.5) / nx) * wide, (j + 0.5) / ny, j * nx + i];
    [grain[k], edge[k]] = grainAt(x, y);
    let [d, s] = [Infinity, starts[0]];
    for (const q of starts) { const r = Math.hypot(x - q.x, y - q.y) + q.late; if (r < d) { d = r; s = q; } }
    early[k] = d;
    along[k] = (x - s.x) * Math.cos(s.turn) + (y - s.y) * Math.sin(s.turn);
    let n = 0;
    for (; n < plates.length; n++) {
      const q = plates[n];
      if (q.grain !== grain[k]) continue;
      const u = ((x - q.x) * q.cos + (y - q.y) * q.sin) / q.half;
      const v = ((y - q.y) * q.cos - (x - q.x) * q.sin) / q.half;
      if (Math.abs(u) < 1 && Math.abs(v) < 0.13 * (1 - u * u)) { late[k] = n + Math.abs(u); plate[k] = q.shade; break; }
    }
    if (n === plates.length) { late[k] = n + roll(); plate[k] = 0.5; }
  }
  const order = Float32Array.from(early).sort();
  const cut = (sorted, share) => (share <= 0 ? -Infinity : share >= 1 ? Infinity : sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]);
  const phase = new Uint8Array(size);
  const ink = new Float32Array(size);
  let held = null;
  return {
    nx, ny, phase, ink,
    draw(c) {
      const [a, b] = [cut(order, c.pearlite), cut(order, c.pearlite + c.bainite)];
      const left = 1 - c.pearlite - c.bainite;
      if (c.martensite > 0 && held?.b !== b) {
        const rest = [];
        for (let k = 0; k < size; k++) if (early[k] >= b) rest.push(late[k]);
        held = { b, late: Float32Array.from(rest).sort() };
      }
      const m = c.martensite > 0 && held.late.length ? cut(held.late, c.martensite / left) : -Infinity;
      // Layers grow finer as pearlite forms colder. Their width here is chosen, not to scale.
      const layer = Math.min(0.13, Math.max(0.034, (0.034 * (A1 - NOSE)) / (A1 - c.Tp)));
      for (let k = 0; k < size; k++) {
        if (early[k] < a) {
          phase[k] = PEARLITE;
          ink[k] = Math.cos((2 * Math.PI * along[k]) / layer) > 0.45 ? 1 : 0;
        } else if (early[k] < b) {
          phase[k] = BAINITE;
          ink[k] = Math.cos((2 * Math.PI * along[k]) / 0.021 + 5 * Math.sin(24 * early[k])) > 0.1 ? 1 : 0;
        } else if (late[k] < m) {
          phase[k] = MARTENSITE;
          ink[k] = plate[k];
        } else {
          phase[k] = AUSTENITE;
          ink[k] = edge[k] < 0.014 ? 1 : 0;
        }
      }
      return phase;
    },
  };
}

/**
 * Lead and tin: a eutectic diagram, the shares of its phases, and a drawn section of the metal (EMA 3010).
 * Compositions are mass percent tin, temperatures °C.
 *
 * The points. Melting points: en.wikipedia.org/wiki/Lead (327.46) and /Tin (231.93). The eutectic, 61.9% tin at
 * 183 °C: /Tin and /Solder. The rest are read to about 1% from NIST's calculated lead–tin diagram,
 * www.metallurgy.nist.gov/phase/solder/pbsn-w.jpg. Between points the boundaries are straight lines.
 *
 * In a two-phase field the shares follow the lever rule, W_L = (w₀ − w_S)/(w_L − w_S). At 183 °C the last liquid
 * freezes at one temperature into two solids at once: the stripes. Below that, the shares are held at their
 * 183 °C values, so tin that later leaves the lead-rich solid is not shown.
 *
 * The second method never uses the lever rule. Cool by a little dT: the tin given up by freezing goes into the
 * rest, d(W_L w_L + (1 − W_L) w_S) = 0, and add up the steps from the first grain (`marchedLiquid`).
 */

export const LIQUID = 0;
export const ALPHA = 1; // lead-rich solid
export const BETA = 2; // tin-rich solid

export const EUTECTIC = { T: 183, w: 61.9, alpha: 19, beta: 97 };
export const MELTS = { lead: 327.46, tin: 231.93 };
/** Each boundary as [T, % tin], hottest first. */
export const LINES = {
  alphaLiquid: [[MELTS.lead, 0], [300, 10.4], [280, 18.3], [260, 27.4], [240, 37.4], [220, 47.2], [200, 55.8], [183, 61.9]],
  alphaSolid: [[MELTS.lead, 0], [300, 6.4], [280, 9.6], [260, 12], [240, 14.1], [220, 15.8], [200, 17.5], [183, 19]],
  betaLiquid: [[MELTS.tin, 100], [225, 95.1], [210, 84.4], [200, 77.2], [190, 68.9], [183, 61.9]],
  betaSolid: [[MELTS.tin, 100], [210, 98], [183, 97]],
  alphaLimit: [[183, 19], [175, 17.2], [160, 14], [150, 12]],
  betaLimit: [[183, 97], [150, 97.7]],
};
export const TOP = 340;
export const FLOOR = 165;
/** How long the clock waits at 183 °C, in degrees of cooling. A real pause depends on the heat drawn out. */
export const HOLD = 45;

/** Composition on a boundary at T. */
export function along(line, T) {
  if (T >= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) {
    const [Ta, a] = line[i - 1];
    const [Tb, b] = line[i];
    if (T >= Tb) return a + ((Ta - T) / (Ta - Tb)) * (b - a);
  }
  return line.at(-1)[1];
}
/** Temperature at which a boundary passes a composition. */
function heightAt(line, w) {
  for (let i = 1; i < line.length; i++) {
    const [Ta, a] = line[i - 1];
    const [Tb, b] = line[i];
    if ((w - a) * (w - b) <= 0) return Ta + ((w - a) / (b - a)) * (Tb - Ta);
  }
  return line.at(-1)[0];
}

const leadSide = (w0) => w0 <= EUTECTIC.w;
export const startOfFreezing = (w0) => heightAt(leadSide(w0) ? LINES.alphaLiquid : LINES.betaLiquid, w0);
/** Whether any liquid is left at 183 °C to freeze into stripes. */
export const hasEutectic = (w0) => w0 > EUTECTIC.alpha && w0 < EUTECTIC.beta;

/** The clock counts degrees cooled from TOP, and waits HOLD at 183 °C when there is liquid left to freeze. */
export const cooledTo = (w0, T) => TOP - T + (T < EUTECTIC.T && hasEutectic(w0) ? HOLD : 0);
export function temperatureAt(w0, t) {
  const T = TOP - t;
  if (T >= EUTECTIC.T) return { T, done: 0 };
  if (!hasEutectic(w0)) return { T, done: 1 };
  if (T + HOLD >= EUTECTIC.T) return { T: EUTECTIC.T, done: (EUTECTIC.T - T) / HOLD };
  return { T: T + HOLD, done: 1 };
}

/**
 * The alloy at T. `done` is the share of the last liquid that has turned into stripes at 183 °C.
 * `W` and `w` are each phase's share and its % tin, indexed LIQUID, ALPHA, BETA.
 * `first` is the share of grains that froze on their own, `stripes` the share of stripes.
 */
export function eutecticState({ w0, T, done = 0 }) {
  const lead = leadSide(w0);
  const firstPhase = lead ? ALPHA : BETA;
  const hot = Math.max(T, EUTECTIC.T);
  const wL = along(lead ? LINES.alphaLiquid : LINES.betaLiquid, hot);
  const wS = along(lead ? LINES.alphaSolid : LINES.betaSolid, hot);
  // All liquid above the liquidus, all solid past the solidus, the lever rule between.
  const melt = T >= startOfFreezing(w0) ? 1 : lead ? (w0 <= wS ? 0 : (w0 - wS) / (wL - wS)) : w0 >= wS ? 0 : (wS - w0) / (wS - wL);
  const stripes = melt * done;
  const { w, alpha, beta } = EUTECTIC;
  const inStripes = (beta - w) / (beta - alpha); // α's share of the stripes
  const W = [melt - stripes, stripes * inStripes, stripes * (1 - inStripes)];
  W[firstPhase] += 1 - melt;
  const one = melt === 0; // one solid: it holds the alloy's own composition
  const comp = [melt === 1 && !done ? w0 : wL, alpha, beta];
  comp[firstPhase] = one ? w0 : wS;
  return { w0, T, done, W, w: comp, firstPhase, first: 1 - melt, melt, stripes, inStripes, starts: startOfFreezing(w0) };
}

/** Second method for the liquid's share at T, from a mass balance over `n` small steps of cooling. */
export function marchedLiquid(w0, T, n = 4000) {
  const lead = leadSide(w0);
  const L = lead ? LINES.alphaLiquid : LINES.betaLiquid;
  const S = lead ? LINES.alphaSolid : LINES.betaSolid;
  const from = startOfFreezing(w0);
  const to = Math.max(T, EUTECTIC.T);
  if (to >= from) return 1;
  let melt = 1;
  const h = (from - to) / n;
  for (let i = 0; i < n; i++) {
    const [a, b] = [from - i * h, from - (i + 1) * h];
    const [La, Lb, Sa, Sb] = [along(L, a), along(L, b), along(S, a), along(S, b)];
    // Midpoint of W_L dw_L + (1 − W_L) dw_S + (w_L − w_S) dW_L = 0, solved for the new W_L.
    const [dL, dS, gap] = [Lb - La, Sb - Sa, (La + Lb - Sa - Sb) / 2];
    const p = (dL - dS) / 2;
    melt = (melt * (gap - p) - dS) / (gap + p);
    if (melt <= 0) return 0;
  }
  return melt;
}

/** Repeatable random numbers, so that the section looks the same each time. */
export function dice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A section cut through the metal, `nx` by `ny` cells. A schematic: the places and shapes are chosen, and the
 * shares are not. Every cell has a place in the order of freezing, so a share W of grains is the first W of them.
 * `draw(state)` returns the phase of each cell. Equal areas stand for equal mass.
 */
export function createSection(nx, ny, { grains = 13, colonies = 20, stripe = 0.074, seed = 7 } = {}) {
  const N = nx * ny;
  const roll = dice(seed);
  const wide = nx / ny;
  // Seeds spread out: of several tries, keep the one farthest from the rest.
  const spread = (count) => {
    const list = [];
    while (list.length < count) {
      let best = null;
      for (let k = 0; k < 60; k++) {
        const p = { x: roll() * wide, y: roll(), turn: roll() * Math.PI };
        const d = Math.min(9, ...list.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
        if (!best || d > best.d) best = { ...p, d };
      }
      list.push(best);
    }
    return list;
  };
  const seeds = spread(grains);
  const homes = spread(colonies);
  const early = new Float32Array(N);
  const late = new Float32Array(N);
  const wave = new Float32Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const [x, y, k] = [((i + 0.5) / nx) * wide, (j + 0.5) / ny, j * nx + i];
    // A grain grows fastest along four arms, as a metal crystal does when it freezes in a liquid.
    let d = Infinity;
    for (const s of seeds) {
      const [dx, dy] = [x - s.x, y - s.y];
      const u = Math.abs(dx * Math.cos(s.turn) + dy * Math.sin(s.turn));
      const v = Math.abs(dy * Math.cos(s.turn) - dx * Math.sin(s.turn));
      const [out, side] = [Math.max(u, v), Math.min(u, v)];
      d = Math.min(d, Math.hypot(out, 2.2 * side) + 0.35 * side);
    }
    early[k] = d;
    let home = homes[0];
    let c = Infinity;
    for (const s of homes) { const r = Math.hypot(x - s.x, y - s.y); if (r < c) { c = r; home = s; } }
    late[k] = c;
    wave[k] = Math.cos((2 * Math.PI * ((x - home.x) * Math.cos(home.turn) + (y - home.y) * Math.sin(home.turn))) / stripe);
  }
  const order = Float32Array.from(early).sort();
  const cut = (sorted, share) => (share <= 0 ? -Infinity : share >= 1 ? Infinity : sorted[Math.floor(share * sorted.length)]);

  const phase = new Uint8Array(N);
  let held = null; // the stripes' two cuts, for the alloy they were last sorted for
  return {
    nx, ny,
    draw(c) {
      const grain = cut(order, c.first);
      if (c.stripes > 0 && held?.first !== c.first) {
        const rest = [];
        for (let k = 0; k < N; k++) if (early[k] >= grain) rest.push(k);
        held = { first: c.first, late: Float32Array.from(rest, (k) => late[k]).sort(), alpha: cut(Float32Array.from(rest, (k) => wave[k]).sort(), c.inStripes) };
      }
      const front = c.stripes > 0 ? cut(held.late, c.done) : -Infinity;
      for (let k = 0; k < N; k++) phase[k] = early[k] < grain ? c.firstPhase : late[k] < front ? (wave[k] < held.alpha ? ALPHA : BETA) : LIQUID;
      return phase;
    },
  };
}

/**
 * Chain lengths in a polymer, and what they do to its glass transition (EMA 3010, polymers).
 *
 * If a growing chain adds one more repeat unit with probability p, and stops otherwise, the chains
 * follow the most probable (Flory) distribution: a fraction x_i = (1 − p)p^{i−1} of them have i units.
 * With repeat-unit mass m₀,
 *   M̄_n = Σ x_i M_i = m₀/(1 − p),   M̄_w = m₀(1 + p)/(1 − p),   M̄_w/M̄_n = 1 + p.
 * Short chains have more ends, and ends loosen the packing, so the glass transition falls with
 * M̄_n (Flory–Fox): T_g = T_g,∞ − K/M̄_n. Through T_g an amorphous polymer's stiffness drops by about
 * a thousandfold over a few tens of degrees; it has no sharp melting point.
 *
 * The constants are polystyrene's: m₀ = 104 g/mol, T_g,∞ = 100 °C, K = 1.0 × 10⁵ K·g/mol. The second
 * method sums the distribution term by term for M̄_n and M̄_w.
 */

export const PS = { m0: 104, TgInf: 100, K: 1e5, Mc: 35000, Eg: 3e9, Er: 1e6, Eflow: 1e3, w: 5 };

export function chainsClosed({ lx }) {
  const q = 10 ** -lx;
  const p = 1 - q;
  const Mn = PS.m0 / q;
  const Mw = (PS.m0 * (1 + p)) / q;
  const Tg = PS.TgInf - PS.K / Mn;
  return { p, Mn, Mw, PDI: Mw / Mn, DP: Mn / PS.m0, Tg, entangled: Mw > PS.Mc };
}

export function chainsNumeric({ lx }) {
  const q = 10 ** -lx;
  const p = 1 - q;
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  let x = q;
  for (let i = 1; i < 5e7; i++) {
    const M = i * PS.m0;
    s0 += x;
    s1 += x * M;
    s2 += x * M * M;
    if (x < 1e-22 * q && i > 10) break;
    x *= p;
  }
  return { Mn: s1 / s0, Mw: s2 / s1 };
}

/** Young's modulus (Pa) at T °C: glassy, then a rubbery plateau if entangled, or flow if not. */
export function modulus(T, c) {
  const low = c.entangled ? PS.Er : PS.Eflow;
  const f = 1 / (1 + Math.exp(-(T - c.Tg) / PS.w));
  return 10 ** (Math.log10(PS.Eg) + f * (Math.log10(low) - Math.log10(PS.Eg)));
}

export function chainsChecked(state) {
  const cf = chainsClosed(state);
  const nu = chainsNumeric(state);
  return { ...cf, E80: modulus(80, cf), E120: modulus(120, cf), MnNum: nu.Mn, MwNum: nu.Mw, gap: Math.max(Math.abs(nu.Mn - cf.Mn) / cf.Mn, Math.abs(nu.Mw - cf.Mw) / cf.Mw) };
}

/** A strip of the plastic, clamped at one end with a weight at the other: 100 mm long, 10 mm wide, 3 mm thick, 10 g. */
export const STRIP = { L: 0.1, I: (0.01 * 0.003 ** 3) / 12, F: 0.0981 };
/** The load in the strip's own terms, FL²/EI. Past 60 the strip hangs straight down, near enough. */
export const loadOf = (E) => Math.min(60, (STRIP.F * STRIP.L ** 2) / (E * STRIP.I));

/**
 * The shape of the bent strip, however far it bends: θ″ = −k cos θ along its length, flat at the clamp and with no
 * moment at the tip. Returns points as shares of the length. `sag` is how far the tip has dropped.
 * The starting bend is found by halving, in steps of Runge and Kutta.
 */
export function droop(k, n = 200) {
  const h = 1 / n;
  const run = (m0) => {
    const pts = [[0, 0]];
    let [t, m, x, y] = [0, m0, 0, 0];
    for (let i = 0; i < n; i++) {
      const f = (a, b) => [b, -k * Math.cos(a)];
      const [a1, b1] = f(t, m);
      const [a2, b2] = f(t + (h / 2) * a1, m + (h / 2) * b1);
      const [a3, b3] = f(t + (h / 2) * a2, m + (h / 2) * b2);
      const [a4, b4] = f(t + h * a3, m + h * b3);
      const mid = t + (h / 2) * a2;
      const next = t + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
      x += (h / 6) * (Math.cos(t) + 4 * Math.cos(mid) + Math.cos(next));
      y += (h / 6) * (Math.sin(t) + 4 * Math.sin(mid) + Math.sin(next));
      m += (h / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
      t = next;
      pts.push([x, y]);
      if (t > Math.PI / 2 || t < 0) return { m: t < 0 ? -1 : 1, pts, t };
    }
    return { m, pts, t };
  };
  let [lo, hi] = [0, Math.sqrt(2 * k) + 1e-9];
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (run(mid).m > 0) hi = mid; else lo = mid; }
  const end = run(lo);
  return { pts: end.pts, sag: end.pts.at(-1)[1], tip: end.t, m0: lo };
}

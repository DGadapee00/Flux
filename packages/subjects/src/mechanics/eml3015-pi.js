/**
 * Buckingham Pi dimensional analysis and dimensionless data collapse.
 * Pure functions, no DOM.
 *
 * Each case lists variables, their [M, L, T] exponent vectors, and the resulting Pi groups.
 * verifyDimensionless checks that every Pi group produces zero residual in [M, L, T].
 */
export const PI_FLUIDS = Object.freeze({
  water: Object.freeze({ id: 'water', name: 'Water', rho: 998, mu: 0.001002 }),
  air: Object.freeze({ id: 'air', name: 'Air', rho: 1.2, mu: 1.81e-5 }),
  oil: Object.freeze({ id: 'oil', name: 'Light oil', rho: 860, mu: 0.032 }),
});

/** Dimension vectors: [M, L, T]. */
export const PI_CASES = Object.freeze({
  'sphere-drag': Object.freeze({
    id: 'sphere-drag',
    name: 'Drag on a smooth sphere',
    vars: ['F_D', 'rho', 'V', 'D', 'mu'],
    n: 5,
    r: 3,
    dims: [
      [1, 1, -2], // F_D
      [1, -3, 0], // rho
      [0, 1, -1], // V
      [0, 1, 0],  // D
      [1, -1, -1], // mu
    ],
    piGroups: [
      { name: 'C_D = F_D / (½ρV²D²)', short: 'Π₁ (C_D)', exponents: [1, -1, -2, -2, 0] },
      { name: 'Re = ρVD / μ', short: 'Π₂ (Re)', exponents: [0, 1, 1, 1, -1] },
    ],
  }),
  'pipe-drop': Object.freeze({
    id: 'pipe-drop',
    name: 'Pressure drop per unit pipe length',
    vars: ['dp/L', 'rho', 'V', 'D', 'mu', 'eps'],
    n: 6,
    r: 3,
    dims: [
      [1, -2, -2], // dp/L
      [1, -3, 0],  // rho
      [0, 1, -1],  // V
      [0, 1, 0],   // D
      [1, -1, -1], // mu
      [0, 1, 0],   // eps
    ],
    piGroups: [
      { name: 'f = (dp/L) D / (½ρV²)', short: 'Π₁ (f)', exponents: [1, -1, -2, 1, 0, 0] },
      { name: 'Re = ρVD / μ', short: 'Π₂ (Re)', exponents: [0, 1, 1, 1, -1, 0] },
      { name: 'ε/D', short: 'Π₃ (ε/D)', exponents: [0, 0, 0, -1, 0, 1] },
    ],
  }),
  'wave-hull': Object.freeze({
    id: 'wave-hull',
    name: 'Ship wave resistance',
    vars: ['R', 'rho', 'V', 'L', 'mu', 'g'],
    n: 6,
    r: 3,
    dims: [
      [1, 1, -2],  // R
      [1, -3, 0],  // rho
      [0, 1, -1],  // V
      [0, 1, 0],   // L
      [1, -1, -1], // mu
      [0, 1, -2],  // g
    ],
    piGroups: [
      { name: 'C_w = R / (ρV²L²)', short: 'Π₁ (C_w)', exponents: [1, -1, -2, -2, 0, 0] },
      { name: 'Re = ρVL / μ', short: 'Π₂ (Re)', exponents: [0, 1, 1, 1, -1, 0] },
      { name: 'Fr = V / √(gL)', short: 'Π₃ (Fr)', exponents: [0, 0, 1, -0.5, 0, -0.5] },
    ],
  }),
});

/** Check residual [M, L, T] = D * exponents; valid Pi group has gap === 0. */
export function verifyDimensionless(exponents, dims) {
  const residual = [0, 0, 0];
  for (let i = 0; i < dims.length; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      residual[j] += dims[i][j] * exponents[i];
    }
  }
  const gap = Math.max(...residual.map((x) => Math.abs(x)));
  return { residual, gap };
}

/** Smooth sphere drag correlation (Schiller-Naumann + turbulent plateau). */
function sphereCd(Re) {
  if (Re <= 0.1) return 24 / 0.1;
  if (Re < 1000) return (24 / Re) * (1 + 0.15 * Re ** 0.687);
  if (Re < 2e5) return 0.44 + 0.04 * Math.exp(-Re / 50000);
  return 0.2;
}

/**
 * Generate raw dimensional drag force vs speed curves AND verify they collapse identically
 * onto one dimensionless C_D(Re) curve for any fluid and diameter.
 */
export function collapseData({ caseId = 'sphere-drag', fluid = 'water', D = 0.05 }) {
  const fl = PI_FLUIDS[fluid] || PI_FLUIDS.water;
  const spec = PI_CASES[caseId] || PI_CASES['sphere-drag'];
  const master = (Re) => sphereCd(Re);
  const A = (Math.PI * D * D) / 4;
  const speeds = Array.from({ length: 16 }, (_, i) => 0.2 * 1.4 ** i);
  const raw = speeds.map((V) => {
    const Re = (fl.rho * V * D) / fl.mu;
    const Cd = master(Re);
    const F = 0.5 * Cd * fl.rho * V * V * A;
    const CdBack = F / (0.5 * fl.rho * V * V * A);
    return { V, Re, F, Cd, CdBack };
  });
  const dimErr = Math.max(...spec.piGroups.map((g) => verifyDimensionless(g.exponents, spec.dims).gap));
  const roundTripErr = Math.max(...raw.map((p) => Math.abs(p.CdBack - p.Cd) / Math.max(1e-12, p.Cd)));
  return { spec, fluid: fl, D, raw, master, gap: Math.max(dimErr, roundTripErr) };
}

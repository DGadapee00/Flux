/**
 * Straight fibres in a softer matrix, pulled at any angle to them (EMA 3010, composites).
 *
 * Pulled along the fibres, both parts stretch by the same amount, so their stiffnesses add by volume (Voigt):
 *   E₁ = f E_f + (1 − f) E_m.
 * Pulled across, both carry the same stress, so their stretches add (Reuss): 1/E₂ = f/E_f + (1 − f)/E_m.
 * Shear between fibres is taken by the matrix in the same way: 1/G = f/G_f + (1 − f)/G_m.
 * At an angle θ, with c = cos θ and s = sin θ,
 *   1/E = c⁴/E₁ + s⁴/E₂ + (1/G − 2ν/E₁) c²s²,
 * and the block also shears, because its fibres turn toward the pull. Near 65° the matrix shears so easily that E dips a
 * little below E₂.
 *
 * The across and shear lines are the simple model. Real ones are somewhat stiffer. Carbon fibre is stiff only along its
 * length, which the model also leaves out. The second method turns the stress into the fibres' own axes, strains the
 * block there, and turns the strain back. The mixtures are checked by adding up thin layers.
 */
export const KINDS = {
  glass: { name: 'Glass in epoxy', Ef: 72, Em: 3.5, nuf: 0.22, num: 0.35, rhof: 2.55, rhom: 1.2 },
  carbon: { name: 'Carbon in epoxy', Ef: 230, Em: 3.5, nuf: 0.2, num: 0.35, rhof: 1.8, rhom: 1.2 },
};
const RAD = Math.PI / 180;
const shear = (E, nu) => E / (2 * (1 + nu));

export function ply({ kind, f }) {
  const { Ef, Em, nuf, num, rhof, rhom } = KINDS[kind];
  const mix = (a, b) => f * a + (1 - f) * b;
  const E1 = mix(Ef, Em);
  return { E1, E2: 1 / mix(1 / Ef, 1 / Em), G: 1 / mix(1 / shear(Ef, nuf), 1 / shear(Em, num)), nu: mix(nuf, num), rho: mix(rhof, rhom), share: (f * Ef) / E1 };
}

/** f is a share from 0 to 1 and `deg` the angle between the fibres and the pull. Strains are for a pull of 1 GPa. */
export function compositeClosed({ kind, f, deg }) {
  const p = ply({ kind, f });
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  const both = 1 / p.G - (2 * p.nu) / p.E1;
  const ex = c ** 4 / p.E1 + s ** 4 / p.E2 + both * c * c * s * s;
  const ey = (c * c * s * s) * (1 / p.E1 + 1 / p.E2 - 1 / p.G) - (p.nu / p.E1) * (c ** 4 + s ** 4);
  const gxy = ((2 + 2 * p.nu) / p.E1 - 1 / p.G) * s * c ** 3 - ((2 + 0) / p.E2 + (2 * p.nu) / p.E1 - 1 / p.G) * s ** 3 * c;
  return { ...p, E: 1 / ex, ex, ey, gxy };
}

export function compositeTurned({ kind, f, deg }) {
  const p = ply({ kind, f });
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  const [s1, s2, t] = [c * c, s * s, -s * c];
  const e1 = s1 / p.E1 - (p.nu * s2) / p.E1;
  const e2 = s2 / p.E2 - (p.nu * s1) / p.E1;
  const g = t / p.G;
  return { ex: c * c * e1 + s * s * e2 - s * c * g, ey: s * s * e1 + c * c * e2 + s * c * g, gxy: 2 * s * c * (e1 - e2) + (c * c - s * s) * g };
}

/** The two bounds from `n` thin layers, a share f of them fibre: side by side, then one after another. */
export function layers({ kind, f }, n = 1000) {
  const { Ef, Em } = KINDS[kind];
  let [along, across] = [0, 0];
  for (let i = 0; i < n; i++) { const E = i < Math.round(f * n) ? Ef : Em; along += E / n; across += 1 / (E * n); }
  return { E1: along, E2: 1 / across };
}

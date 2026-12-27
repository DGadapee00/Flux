/**
 * Crystal structures and packing (EMA 3010 unit 1).
 *
 * Metal atoms are modelled as hard spheres of radius R that touch along a close-packed direction.
 * Where they touch fixes the cell size a:
 *   simple cubic (SC)   along an edge:            a = 2R,       N = 1 atom per cell
 *   body-centred (BCC)  along the body diagonal:  a = 4R/√3,    N = 2
 *   face-centred (FCC)  along a face diagonal:    a = 2√2 R,    N = 4
 *   hexagonal (HCP)     in the basal plane:       a = 2R, c = √(8/3) a, 6 atoms per hexagonal prism
 * The atomic packing factor is APF = N (4/3)πR³ / V_cell, and the density ρ = N A / (V_cell N_A).
 * FCC and ideal HCP fill 74% of space, BCC 68% and SC 52%.
 *
 * The second method (packingByGrid) counts the points of a fine grid in the cell that lie inside
 * any atom, wrapping round the cell's faces, with none of the closed forms.
 */

export const NA = 6.022e23;

/** Fractional positions of the atoms in a rectangular cell (a × b × c), and that cell's shape. */
const BASIS = {
  sc: { cell: (a) => [a, a, a], atoms: [[0, 0, 0]] },
  bcc: { cell: (a) => [a, a, a], atoms: [[0, 0, 0], [0.5, 0.5, 0.5]] },
  fcc: { cell: (a) => [a, a, a], atoms: [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]] },
  // HCP in its orthorhombic cell, a × √3 a × c, which holds four atoms.
  hcp: { cell: (a) => [a, Math.sqrt(3) * a, Math.sqrt(8 / 3) * a], atoms: [[0, 0, 0], [0.5, 0.5, 0], [0.5, 5 / 6, 0.5], [0, 1 / 3, 0.5]] },
};

export const STRUCTURES = {
  sc: { name: 'Simple cubic', N: 1, coordination: 6, aOfR: (R) => 2 * R, touch: 'along a cube edge' },
  bcc: { name: 'Body-centred cubic', N: 2, coordination: 8, aOfR: (R) => (4 * R) / Math.sqrt(3), touch: 'along the body diagonal' },
  fcc: { name: 'Face-centred cubic', N: 4, coordination: 12, aOfR: (R) => 2 * Math.SQRT2 * R, touch: 'along a face diagonal' },
  hcp: { name: 'Hexagonal close-packed', N: 6, coordination: 12, aOfR: (R) => 2 * R, touch: 'in the basal plane' },
};

/** The cell's volume for lattice parameter a: a³ for the cubics, the hexagonal prism (3√3/2)a²c for HCP. */
export function cellVolume(structure, a) {
  if (structure === 'hcp') return ((3 * Math.sqrt(3)) / 2) * a * a * Math.sqrt(8 / 3) * a;
  return a ** 3;
}

/**
 * Closed forms. R in nm, A in g/mol; `grow` is the atoms' radius as a share of the touching radius
 * (1 = touching). Returns a (nm), the cell volume (nm³), APF and density (g/cm³).
 */
export function crystal({ structure, R, A, grow = 1 }) {
  const st = STRUCTURES[structure];
  const a = st.aOfR(R);
  const V = cellVolume(structure, a);
  const r = grow * R;
  const apf = (st.N * (4 / 3) * Math.PI * r ** 3) / V;
  const density = (st.N * A) / (V * 1e-21 * NA);
  return { ...st, structure, a, c: structure === 'hcp' ? Math.sqrt(8 / 3) * a : a, V, r, apf, density };
}

/** The packing fraction by counting n³ grid points in the rectangular cell that lie inside an atom. */
export function packingByGrid(structure, R, grow = 1, n = 90) {
  const a = STRUCTURES[structure].aOfR(R);
  const [Lx, Ly, Lz] = BASIS[structure].cell(a);
  const atoms = BASIS[structure].atoms.map(([x, y, z]) => [x * Lx, y * Ly, z * Lz]);
  const r2 = (grow * R) ** 2;
  const wrap = (d, L) => d - L * Math.round(d / L);
  let inside = 0;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * Lx;
    for (let j = 0; j < n; j++) {
      const y = ((j + 0.5) / n) * Ly;
      for (let k = 0; k < n; k++) {
        const z = ((k + 0.5) / n) * Lz;
        for (const [ax, ay, az] of atoms) {
          const dx = wrap(x - ax, Lx);
          const dy = wrap(y - ay, Ly);
          const dz = wrap(z - az, Lz);
          if (dx * dx + dy * dy + dz * dz <= r2) {
            inside++;
            break;
          }
        }
      }
    }
  }
  return inside / n ** 3;
}

/**
 * Planes in a cubic cell. A plane with Miller indices (hkl) meets the three cell edges at a/h, a/k and a/l, so
 * hx + ky + lz = 1 in units of the edge. An index of 0 means it never meets that edge.
 */
export const CENTRES = { sc: [[0, 0, 0]], bcc: [[0, 0, 0], [0.5, 0.5, 0.5]], fcc: [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]] };
const gcd = (p, q) => (q ? gcd(q, p % q) : Math.abs(p));

/**
 * The spacing d = a/√(h² + k² + l²), and how many atoms lie on each nm² of the plane: the atoms in each nm³ times
 * the distance between layers of atoms. Layers are d apart, or half that where the cell's other atoms fall half way.
 */
export function plane({ structure, a, h, k, l }) {
  const N = h * h + k * k + l * l;
  const g = gcd(gcd(h, k), l);
  const [p, q, r] = [h / g, k / g, l / g];
  const half = structure === 'bcc' ? (p + q + r) % 2 !== 0 : structure === 'fcc' ? !(p % 2 && q % 2 && r % 2) : false;
  const layer = a / Math.sqrt(p * p + q * q + r * r) / (half ? 2 : 1);
  return { N, d: a / Math.sqrt(N), layer, perArea: (STRUCTURES[structure].N / a ** 3) * layer };
}

const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const size = (v) => Math.hypot(...v);
/**
 * The same two numbers with vectors. The spacing is the distance from the origin to a plane through three of its
 * points. The atoms: list those on the plane, take the two shortest independent steps, and divide one by their area.
 */
export function planeByVectors({ structure, a, h, k, l }) {
  const n = [h, k, l];
  const i = n.findIndex((v) => v);
  const at = [0, 0, 0];
  at[i] = a / n[i];
  // Two directions that stay in the plane.
  const inside = [[k, -h, 0], [l, 0, -h], [0, l, -k]].filter((w) => size(w) > 0);
  const c = cross(inside[0], inside.find((w) => size(cross(inside[0], w)) > 0));
  const d = Math.abs(at[0] * c[0] + at[1] * c[1] + at[2] * c[2]) / size(c);
  const steps = [];
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) for (const b of CENTRES[structure]) {
    const w = [x + b[0], y + b[1], z + b[2]];
    if (size(w) > 0 && Math.abs(w[0] * h + w[1] * k + w[2] * l) < 1e-9) steps.push(w);
  }
  steps.sort((p, q) => size(p) - size(q));
  const second = steps.find((w) => size(cross(steps[0], w)) > 1e-9);
  return { d, perArea: 1 / (size(cross(steps[0], second)) * a * a) };
}

/** The corners of the piece of the plane hx + ky + lz = t that lies inside the unit cell, in order round it. */
export function cutCell(h, k, l, t) {
  const n = [h, k, l];
  const out = [];
  for (let i = 0; i < 3; i++) for (const p of [0, 1]) for (const q of [0, 1]) {
    if (!n[i]) continue;
    const [j, m] = [(i + 1) % 3, (i + 2) % 3];
    const s = (t - n[j] * p - n[m] * q) / n[i];
    if (s < -1e-9 || s > 1 + 1e-9) continue;
    const w = [0, 0, 0];
    w[i] = s;
    w[j] = p;
    w[m] = q;
    if (!out.some((o) => size(o.map((v, e) => v - w[e])) < 1e-6)) out.push(w);
  }
  if (out.length < 3) return [];
  const mid = [0, 1, 2].map((e) => out.reduce((s, o) => s + o[e], 0) / out.length);
  const u = out[0].map((v, e) => v - mid[e]);
  const v = cross(n, u);
  const angle = (o) => { const w = o.map((x, e) => x - mid[e]); return Math.atan2((w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / size(v), (w[0] * u[0] + w[1] * u[1] + w[2] * u[2]) / size(u)); };
  return out.sort((p, q) => angle(p) - angle(q));
}

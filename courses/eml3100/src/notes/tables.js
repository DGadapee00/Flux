/**
 * The property tables the notes print. Every cell comes from the property library when the notes open,
 * so a printed table cannot drift from what the labs and the practice use. Nothing is copied from a book.
 *
 * Water runs on the grids in `thermo/tables.js`, which the practice also interpolates on, with three
 * more rows up to the critical point. R-134a's enthalpy and entropy are zero for liquid at −40 °C.
 */
import { J_PER_BTU, KG_PER_LBM, K_PER_R, M_PER_FT, PA_PER_PSI } from '@flux/subjects/convert.js';
import {
  SAT_F_GRID, SAT_PSIA_GRID, SAT_P_GRID, SAT_T_GRID, SUPERHEAT_F_GRID, SUPERHEAT_PSIA_GRID, compressedTable, superheatTable, toC, toF,
} from '@flux/subjects/thermo';
import { R134A, WATER } from '@flux/subjects/thermo/fluids.js';
import { gas, R_UNIVERSAL } from '@flux/subjects/thermo/idealgas.js';
import { AIR_ROWS } from '../data/air-table.js';

const C0 = 273.15;
const KJ = 1e-3;
const sig = (n) => (v) => {
  const s = Number(v.toPrecision(n));
  const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(s) || 1)));
  return s.toFixed(Math.min(d, 7));
};
const fix = (n) => (v) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n).replace('-', '−');
const temp = (T) => { const t = toC(T); return (Math.abs(t - Math.round(t)) < 1e-6 ? String(Math.round(t)) : fix(Math.abs(t) < 0.1 ? 2 : 1)(t)).replace('-', '−'); };
const kPa = (p) => String(Number((p / 1e3).toPrecision(4)));

const table = (heads, rows) => `<div class="pt-scroll" tabindex="0"><table class="pt"><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows
  .map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const fold = (title, inner, open = false) => `<details class="pt-fold"${open ? ' open' : ''}><summary>${title}</summary>${inner}</details>`;

const SAT = ['v<sub>f</sub>', 'v<sub>g</sub>', 'u<sub>f</sub>', 'u<sub>g</sub>', 'h<sub>f</sub>', 'h<sub>fg</sub>', 'h<sub>g</sub>', 's<sub>f</sub>', 's<sub>g</sub>'];
const satCells = ({ f, g }) => [sig(4)(f.v), sig(4)(g.v), fix(1)(f.u * KJ), fix(1)(g.u * KJ), fix(1)(f.h * KJ), fix(1)((g.h - f.h) * KJ), fix(1)(g.h * KJ), fix(4)(f.s * KJ), fix(4)(g.s * KJ)];
const byT = (fl, temps) => table(['T, °C', 'P, kPa', ...SAT], temps.map((T) => [temp(T), kPa(fl.psat(T)), ...satCells(fl.sat(T))]));
const byP = (fl, ps) => table(['P, kPa', 'T, °C', ...SAT], ps.map((p) => { const T = fl.tsat(p); return [kPa(p), fix(1)(toC(T)), ...satCells(fl.sat(T))]; }));

const ONE = ['T, °C', 'v', 'u', 'h', 's'];
const one = (r) => [sig(4)(r.v), fix(1)(r.u * KJ), fix(1)(r.h * KJ), fix(4)(r.s * KJ)];
const block = ({ p, Tsat, sat, rows }, satLast = false) => {
  const edge = sat ? [[`${fix(1)(toC(Tsat))} sat.`, ...one(sat)]] : [];
  const body = rows.filter((r) => !r.skip).map((r) => [temp(r.T), ...one(r)]);
  return fold(`${p < 1e6 ? `${kPa(p)} kPa` : `${Number((p / 1e6).toPrecision(4))} MPa`}${Tsat ? ` · boils at ${fix(1)(toC(Tsat))} °C` : ''}`, table(ONE, satLast ? [...body, ...edge] : [...edge, ...body]));
};

const steps = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d);
const R_PRESSURES = [60, 100, 140, 200, 300, 400, 500, 600, 800, 1000, 1200, 1600].map((k) => k * 1e3);
const rGas = (p) => {
  const Tsat = R134A.tsat(p);
  const { g } = R134A.sat(Tsat);
  return { p, Tsat, sat: g, rows: steps(-30, 140, 10).map((t) => t + C0).filter((T) => T > Tsat + 1).map((T) => ({ ...R134A.tp(T, p, 'g'), T })) };
};

// The English tables: the same library values, turned into ft³/lbm, Btu/lbm and Btu/(lbm·R).
const FT3_LBM = M_PER_FT ** 3 / KG_PER_LBM;
const BTU_LBM = J_PER_BTU / KG_PER_LBM;
const BTU_LBM_R = BTU_LBM / K_PER_R;
const tidy = (n) => (x) => { const r = Math.round(x); return Math.abs(x - r) < 1e-6 ? String(r) : fix(n)(x); };
const degF = (T) => tidy(3)(toF(T));
const psia = (p) => String(Number((p / PA_PER_PSI).toPrecision(5)));
const satCellsF = ({ f, g }) => [
  sig(4)(f.v / FT3_LBM), sig(4)(g.v / FT3_LBM), ...[f.u, g.u, f.h, g.h - f.h, g.h].map((x) => fix(1)(x / BTU_LBM)), ...[f.s, g.s].map((x) => fix(4)(x / BTU_LBM_R)),
];
const oneF = (r) => [sig(4)(r.v / FT3_LBM), fix(1)(r.u / BTU_LBM), fix(1)(r.h / BTU_LBM), fix(4)(r.s / BTU_LBM_R)];
const blockF = ({ p, Tsat, sat, rows }) => fold(
  `${psia(p)} psia · boils at ${fix(1)(toF(Tsat))} °F`,
  table(['T, °F', 'v', 'u', 'h', 's'], [[`${fix(1)(toF(Tsat))} sat.`, ...oneF(sat)], ...rows.filter((r) => !r.skip).map((r) => [degF(r.T), ...oneF(r)])]),
);

/** Gases at 300 K. Helium has one atom, so its c_p is 5R/2. The rest are the property library's. */
const GASES = [
  ...[['Air', 'air'], ['Nitrogen', 'glenn:N2'], ['Oxygen', 'glenn:O2'], ['Carbon dioxide', 'CO2'], ['Methane', 'glenn:CH4'], ['Hydrogen', 'H2'], ['Argon', 'AR']].map(([name, id]) => {
    const g = gas(id);
    return { name, M: g.W * 1e3, R: g.R, cp: g.cp(300) };
  }),
  ...[4.0026].map((M) => ({ name: 'Helium', M, R: (R_UNIVERSAL * 1e3) / M, cp: (2.5 * R_UNIVERSAL * 1e3) / M })),
];

export const TABLES = {
  'water-sat-t': () => byT(WATER, [...SAT_T_GRID, 360 + C0, 370 + C0, 373 + C0]),
  'water-sat-p': () => byP(WATER, SAT_P_GRID),
  'water-vapour': () => superheatTable().filter((b) => b.p <= 3e7).map((b) => block(b)).join(''),
  'water-liquid': () => compressedTable().map((b) => block(b, true)).join(''),
  'water-sat-f': () => table(['T, °F', 'P, psia', ...SAT], SAT_F_GRID.map((T) => [degF(T), sig(4)(WATER.psat(T) / PA_PER_PSI), ...satCellsF(WATER.sat(T))])),
  'water-sat-psia': () => table(['P, psia', 'T, °F', ...SAT], SAT_PSIA_GRID.map((p) => { const T = WATER.tsat(p); return [psia(p), fix(1)(toF(T)), ...satCellsF(WATER.sat(T))]; })),
  'water-vapour-psia': () => superheatTable(SUPERHEAT_PSIA_GRID, SUPERHEAT_F_GRID).map(blockF).join(''),
  'r134a-sat-t': () => byT(R134A, steps(-40, 100, 4).map((t) => t + C0)),
  'r134a-vapour': () => R_PRESSURES.map((p) => block(rGas(p))).join(''),
  'gases': () => table(['Gas', 'M, kg/kmol', 'R', 'c<sub>p</sub>', 'c<sub>v</sub>', 'k'], GASES.map(({ name, M, R, cp }) => [name, sig(4)(M), sig(4)(R * KJ), sig(4)(cp * KJ), sig(4)((cp - R) * KJ), sig(4)(cp / (cp - R))])),
  'air': () => table(['T, K', 'T, °C', 'h', 'u', 'p<sub>r</sub>'], AIR_ROWS.map(({ T, h, u, pr }) => [String(T), fix(1)(T - C0), fix(1)(h), fix(1)(u), sig(4)(pr)])),
};

/** Put each table where the notes ask for it: `<div data-table="water-sat-t"></div>`. */
export const fillTables = (html) => html.replace(/<div data-table="([^"]+)"><\/div>/g, (_, id) => TABLES[id]());

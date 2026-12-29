/**
 * Air as an ideal gas whose specific heat grows with temperature: the table in the notes of Units 4 and 6, and
 * the readings a student takes from it. Every cell comes from the property library.
 *
 * h is zero at 0 °C, and u = h − RT, so a line's h and a tank's u can be compared. p_r is the relative pressure: between two states of equal entropy, p_r changes
 * in the same ratio as the pressure. It is 1 at 0 °C.
 */
import { gas } from '@flux/subjects/thermo';

const AIR = gas('air');
const T0 = 273.15;
const steps = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => a + i * d);

export const AIR_ROWS = [...steps(260, 800, 20), ...steps(850, 1900, 50)].map((T) => ({
  T,
  h: Number(((AIR.h(T) - AIR.h(T0)) / 1e3).toFixed(1)), // kJ/kg, as printed
  u: Number(((AIR.h(T) - AIR.h(T0) - AIR.R * T) / 1e3).toFixed(1)),
  pr: Number(Math.exp((AIR.s0(T) - AIR.s0(T0)) / AIR.R).toPrecision(4)),
}));

/** Read one column of the table at a value of another, on a straight line between two rows. */
export function readAir(from, value, to) {
  const i = Math.min(AIR_ROWS.length - 2, Math.max(0, AIR_ROWS.findIndex((r) => r[from] > value) - 1));
  const [a, b] = [AIR_ROWS[i], AIR_ROWS[i + 1]];
  return a[to] + ((value - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
}

/** An ideal Brayton cycle worked from the table alone. Temperatures in K, energies in kJ/kg. */
export function braytonByTable(T1, rp, T3) {
  const h1 = readAir('T', T1, 'h');
  const h3 = readAir('T', T3, 'h');
  const [pr2, pr4] = [rp * readAir('T', T1, 'pr'), readAir('T', T3, 'pr') / rp];
  const [h2, h4] = [readAir('pr', pr2, 'h'), readAir('pr', pr4, 'h')];
  const [qin, qout] = [h3 - h2, h4 - h1];
  return { h1, h2, h3, h4, pr2, pr4, T2: readAir('pr', pr2, 'T'), T4: readAir('pr', pr4, 'T'), qin, qout, w: qin - qout, eta: 1 - qout / qin };
}

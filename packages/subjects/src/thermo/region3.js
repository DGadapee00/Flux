/**
 * IAPWS-IF97 region 3: water near the critical point, above 623.15 K and above the B23 line.
 *
 * Source: IAPWS R7-97(2012), Eq. 28 and Table 30. It gives the Helmholtz energy, so the state goes in
 * as temperature and density. `test/fluids.test.js` checks the release's own values in Table 33.
 * Units are the release's: K, kg/m³, MPa, kJ/kg, kJ/(kg·K). fluids.js converts to SI.
 *
 * index.js still leaves region 3 out on purpose: the problem banks draw their versions from the states
 * it covers. Use WATER in fluids.js where a state may be near the critical point.
 */
import { R_WATER, T_CRIT } from './if97.js';

const N1 = 1.0658070028513;
const R3 = [
  [0, 0, -15.732845290239], [0, 1, 20.944396974307], [0, 2, -7.6867707878716], [0, 7, 2.6185947787954], [0, 10, -2.808078114862],
  [0, 12, 1.2053369696517], [0, 23, -0.0084566812812502], [1, 2, -1.2654315477714], [1, 6, -1.1524407806681], [1, 15, 0.88521043984318],
  [1, 17, -0.64207765181607], [2, 0, 0.38493460186671], [2, 2, -0.85214708824206], [2, 6, 4.8972281541877], [2, 7, -3.0502617256965],
  [2, 22, 0.039420536879154], [2, 26, 0.12558408424308], [3, 0, -0.2799932969871], [3, 2, 1.389979956946], [3, 4, -2.018991502357],
  [3, 16, -0.0082147637173963], [3, 26, -0.47596035734923], [4, 0, 0.0439840744735], [4, 2, -0.44476435428739], [4, 4, 0.90572070719733],
  [4, 26, 0.70522450087967], [5, 1, 0.10770512626332], [5, 3, -0.32913623258954], [5, 26, -0.50871062041158], [6, 0, -0.022175400873096],
  [6, 2, 0.094260751665092], [6, 26, 0.16436278447961], [7, 2, -0.013503372241348], [8, 26, -0.014834345352472], [9, 2, 0.00057922953628084],
  [9, 26, 0.0032308904703711], [10, 0, 0.000080964802996215], [10, 1, -0.00016557679795037], [11, 26, -0.000044923899061815],
];

/** Region 3 at temperature T and density rho, with no range check. */
export function region3(T, rho) {
  const d = rho / 322;
  const t = T_CRIT / T;
  let f = N1 * Math.log(d);
  let fd = N1 / d;
  let ft = 0;
  for (const [i, j, n] of R3) {
    const a = n * d ** i * t ** j;
    f += a;
    fd += (i * a) / d;
    ft += (j * a) / t;
  }
  const RT = R_WATER * T;
  return { T, p: (d * fd * RT * rho) / 1000, v: 1 / rho, u: RT * t * ft, h: RT * (t * ft + d * fd), s: R_WATER * (t * ft - f) };
}

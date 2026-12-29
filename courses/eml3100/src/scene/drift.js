/**
 * Where the i-th of many specks is: a share of the way along, and a share of the way across. Both come from
 * a fixed scramble of i, so the specks look loose and every redraw puts them in the same place.
 */
const loose = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const drift = (i, go) => [(((loose(i, 1) + go) % 1) + 1) % 1, loose(i, 2)];

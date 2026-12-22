/** Numbers as a scene prints them. */

/** Three significant figures, four when the first digit is 1. */
export function fig(x) {
  if (!Number.isFinite(x)) return '—';
  // Roundoff at a dead centre or an intersection is not a speed a student should read.
  if (Math.abs(x) < 1e-8) return '0';
  const ax = Math.abs(x);
  const exp = Math.floor(Math.log10(ax) + 1e-12);
  const lead = Math.floor(ax / 10 ** exp + 1e-9);
  const n = lead === 1 ? 4 : 3;
  if (ax >= 0.01 && ax < 1e5) return String(Number(x.toPrecision(n)));
  return x.toExponential(n - 1);
}

/** A signed number for a label, with a true minus sign. */
export const signed = (x) => fig(Math.abs(x) < 1e-12 ? 0 : x).replace('-', '−');

/** A live number with as many decimals as `step` deserves, so it does not jitter as it moves. */
export const steady = (x, step) => {
  const t = x.toFixed(Math.max(0, Math.min(6, 1 - Math.floor(Math.log10(step / 3) + 1e-9))));
  return Number(t) === 0 ? t.replace('-', '') : t.replace('-', '−');
};

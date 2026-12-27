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
  return sci(x, n - 1);
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const raised = (n) => `${n < 0 ? '⁻' : ''}${[...String(Math.abs(n))].map((d) => SUP[d]).join('')}`;

/** `digits` figures after the point times a power of ten, as 5.9 × 10⁻¹². */
export function sci(x, digits = 2) {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const [m, e] = x.toExponential(digits).split('e');
  return Number(e) === 0 ? m : `${m} × 10${raised(Number(e))}`;
}

/** 10 to the power x, to the nearest whole power. For numbers too large or small for figures to matter. */
export const ten = (x) => `10${raised(Math.round(x))}`;

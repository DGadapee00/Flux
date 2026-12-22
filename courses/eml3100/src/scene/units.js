/** Numbers with units, as the scenes and panels print them. Three figures unless told otherwise. */
export function num(v, d = 3) {
  if (!Number.isFinite(v)) return '–';
  const digits = Math.max(0, d - 1 - Math.floor(Math.log10(Math.abs(Number(v.toPrecision(d))) || 1) + 1e-9));
  const [a, b] = Number(v.toPrecision(d)).toFixed(Math.min(6, digits)).split('.');
  const whole = a.replace('-', '−');
  return (whole.replace('−', '').length > 4 ? whole.replace(/\B(?=(\d{3})+$)/g, ',') : whole) + (b ? `.${b}` : '');
}
export const pressure = (pa) => (Math.abs(pa) < 999.5 ? `${num(pa)} Pa` : Math.abs(pa) < 999.5e3 ? `${num(pa / 1e3)} kPa` : `${num(pa / 1e6)} MPa`);
export const celsius = (T) => `${(T - 273.15).toFixed(1).replace('-', '−')} °C`;
export const litres = (v) => (v < 1 ? `${num(v * 1e3)} L` : `${num(v)} m³`);
/** Joules as kilojoules, to four figures, which is what a table prints. */
export const kilo = (J) => num(J / 1e3, 4);

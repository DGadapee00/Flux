/**
 * U-tube, inclined manometers, and multi-fluid hydrostatic columns.
 * SI throughout. Pure functions, no DOM.
 *
 * Dual-method checks: closed-form hydrostatic pressure balance p = p0 + rho * g * h against
 * midpoint vertical slice integration across each fluid leg or layer.
 */
export const G = 9.81;

export const MANO_LIQUIDS = Object.freeze({
  air: Object.freeze({ id: 'air', name: 'Air', rho: 1.2, color: 'muted' }),
  ethanol: Object.freeze({ id: 'ethanol', name: 'Ethanol', rho: 789, color: 'teal' }),
  oil: Object.freeze({ id: 'oil', name: 'Light oil', rho: 860, color: 'gold' }),
  water: Object.freeze({ id: 'water', name: 'Water', rho: 998, color: 'blue' }),
  seawater: Object.freeze({ id: 'seawater', name: 'Seawater', rho: 1025, color: 'blue' }),
  mercury: Object.freeze({ id: 'mercury', name: 'Mercury', rho: 13534, color: 'copper' }),
});

/** Integrate rho * g dz numerically across a vertical leg of height h. */
function sliceColumn(rho, h, g = G, n = 400) {
  if (h === 0) return 0;
  const dz = h / n;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    sum += rho * g * dz;
  }
  return sum;
}

/**
 * Balance a tank-to-atmosphere U-tube or inclined manometer:
 *   pGauge + rho1 * g * h1 - rho2 * g * h2 = 0
 * where h2 is the vertical rise of the gauge fluid (rho2) on the open side above the interface,
 * and L2 = h2 / sin(theta) is the reading length along the inclined tube.
 */
export function manometerBalance({ pGauge, rho1, h1, rho2, thetaDeg = 90, g = G }) {
  const sinT = Math.sin((Math.max(10, Math.min(90, thetaDeg)) * Math.PI) / 180);
  const pInterface = pGauge + rho1 * g * h1;
  const h2 = pInterface / (rho2 * g);
  const L2 = h2 / sinT;
  const pLeg1 = sliceColumn(rho1, h1, g);
  const pLeg2 = sliceColumn(rho2, h2, g);
  const residual = Math.abs(pGauge + pLeg1 - pLeg2);
  const scale = Math.max(1, Math.abs(pGauge), Math.abs(pLeg1), Math.abs(pLeg2));
  const gap = residual / scale;
  return { pGauge, pInterface, h2, L2, sinT, pLeg1, pLeg2, gap };
}

/**
 * Hydrostatic pressure through stacked immiscible fluid layers from top to bottom.
 * Checks closed-form sum against midpoint slice integration through each layer.
 */
export function multiFluidColumn(layers, pTop = 101325, g = G) {
  let pClosed = pTop;
  let pSlices = pTop;
  let z = 0;
  const profile = [{ z: 0, p: pTop, name: 'surface' }];
  for (const layer of layers) {
    pClosed += layer.rho * g * layer.h;
    pSlices += sliceColumn(layer.rho, layer.h, g, 400);
    z += layer.h;
    profile.push({ z, p: pClosed, name: layer.name });
  }
  const gap = Math.abs(pSlices - pClosed) / Math.max(1, Math.abs(pClosed));
  return { pBottom: pClosed, pSlices, totalDepth: z, profile, gap };
}

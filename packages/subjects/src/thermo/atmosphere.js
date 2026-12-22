/**
 * The international standard atmosphere below 11 km: 101325 Pa and 288.15 K at sea level, cooling by
 * 6.5 K for each kilometre. `test/fluids.test.js` integrates dp/p = −g dz/(RT) and must agree.
 */
import { G_STANDARD, M_PER_FT } from '../convert.js';

export const ISA = { p0: 101325, T0: 288.15, lapse: 0.0065, R: 287.05287 };
export const isaTemperature = (z) => ISA.T0 - ISA.lapse * z;
/** Pressure in pascals at height z in metres. */
export const isaPressureAt = (z) => ISA.p0 * (isaTemperature(z) / ISA.T0) ** (G_STANDARD / (ISA.R * ISA.lapse));
/** The same, with the height in feet. */
export const isaPressure = (ft) => isaPressureAt(Math.max(0, ft) * M_PER_FT);

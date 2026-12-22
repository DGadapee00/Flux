/**
 * How a typical single-speed air-source heat pump performs as the weather changes.
 *
 * The rated COPs and the two fits come from OCHRE 0.9.0, the National Renewable Energy Laboratory's
 * open house model (BSD 3-Clause, © 2020 Alliance for Sustainable Energy, LLC): the files
 * "HVAC Multispeed Parameters.csv" and "Biquadratic ASHP Heater.csv" / "… Cooler.csv", column Single_1.
 * https://github.com/NREL/OCHRE  Read 22 December 2026.
 *
 * Each fit gives the energy input for one unit of heat moved, relative to the rated point, from the
 * indoor temperature a and the outdoor temperature b in °C. When cooling, a is the indoor wet bulb.
 * The indoor fan is left out of the COP, as it is in the source.
 */
const FIT = {
  heat: { cop: 3.922475188, inside: 21.11, a: 21.11, k: [0.716518071, 0.010275901, 0.000460734, -0.006480365, 0.000456354, -0.00069764] },
  cool: { cop: 4.295682561, inside: 26.67, a: 19.44, k: [-0.350448, 0.11681, -0.0034, -0.001226, 0.000601, -0.000467] },
};

/** Outdoor temperatures, °C, over which each fit is used here. */
export const SPAN = { heat: [-25, 15], cool: [28, 46] };
/** The air a house is held at in the standard tests, °C: 70 °F for heating and 80 °F for cooling. */
export const INSIDE = { heat: FIT.heat.inside, cool: FIT.cool.inside };
/** The outdoor test points, °C: 47 °F and 17 °F for heating, 95 °F and 82 °F for cooling. */
export const TESTS = { heat: [8.33, -8.33], cool: [35, 27.78] };

/** The machine's COP with the outdoor air at b °C. */
export function machineCop(mode, b) {
  const { cop, a, k } = FIT[mode];
  return cop / (k[0] + k[1] * a + k[2] * a * a + k[3] * b + k[4] * b * b + k[5] * a * b);
}

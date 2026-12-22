# Thermo library: data provenance

Every number this library produces comes from one of the sources below. Nothing is copied from a
textbook. Flux generates its own property tables from these equations (`tables.js`).

| Data | Source | Licence | Pinned by |
|---|---|---|---|
| Water and steam, `if97.js` | IAPWS-IF97, Revised Release R7-97 (2012), regions 1, 2 and 4. Coefficients typed from the release. | public standard | the release's verification tables, in `selftest.js` |
| Ideal gases, `nasa7-data.js` | GRI-Mech 3.0, `thermo30.dat` (Smith et al.), read from Cantera 2.4's `gri30.inp`. The seven species the engine repo carries are identical to its `Sim/data/thermo_nasa7.json`. | GRI-Mech, free use with citation | SHA-256 `0bfc72f5…ddf774`, checked by `scripts/nasa7-gri.mjs` |
| Ideal gases, `glenn-data.js` | NASA Glenn coefficients: McBride, Zehe and Gordon, NASA/TP-2002-211556 (2002), from NASA's CEA `data/thermo.inp`, github.com/nasa/cea at `2f79a64`. N₂, O₂, Ar and CH₄. | Apache 2.0 | SHA-256 `fa774657…884363`, checked by `scripts/nasa9-glenn.mjs` |
| Engine fixtures, `test/fixtures/engine/` | 25lbf-methalox-engine at `76be31a`: `thermo_nasa7.json` and the CEA design point. | MIT | SHA-256 of each file, in `test/thermo.test.js` |
| Air composition | U.S. Standard Atmosphere (1976): N₂, O₂, Ar, CO₂ by mole, scaled to sum to one. | public | — |
| Reference values in the checks | NIST-JANAF Thermochemical Tables, 4th ed. (Chase, 1998); NACA Report 1135 (1953). | public | quoted in `selftest.js` |

## Which polynomial a gas uses

- **Bare names** (`N2`, `CO2`, `CH4`, …) are GRI-Mech 3.0, so a calculation here matches the engine
  repo's.
- **`glenn:` names** are NASA Glenn. Air uses `glenn:N2`, `glenn:O2` and `glenn:AR`, with GRI's
  CO₂, so it works from 200 K. GRI fits N₂ only from 300 K, and below that its cp falls 1.1% under
  JANAF by 200 K. NASA Glenn's N₂, O₂ and Ar match JANAF within 0.03% at 200, 250 and 300 K.

## Methane's specific heat: three references, two answers

GRI-Mech 3.0's CH₄ (the engine repo's data) runs above NIST-JANAF as the temperature rises:

| T, K | GRI-Mech 3.0 | NASA Glenn | NIST-JANAF | GRI against JANAF |
|---|---|---|---|---|
| 600 | 52.730 | 52.690 | 52.221 | +0.98% |
| 1000 | 73.617 | 73.676 | 71.795 | +2.54% |

cp in J/(mol·K). GRI agrees with NASA Glenn, CEA's own database (Gurvich 1991), within 0.25% from
300 K to 1000 K. JANAF's values match a rigid-rotor harmonic-oscillator calculation to 0.01%
(`selftest.js`), so they leave out the anharmonic terms the Gurvich data carries. The difference is
between the references, not an error in GRI's fit. Flux keeps GRI's CH₄ identical to the engine
repo's. The text for a note to the engine repo is in `docs/history/engine-issue-ch4-cp.md`.

## Methane's heat of formation in engine-page calculations

GRI-Mech 3.0 and NASA Glenn both give ΔfH°(CH₄) = −74.600 kJ/mol. The engine repo's committed CEA
design point was run with the reactant enthalpy written into its input, −17895 cal/mol, which is
−74.873 kJ/mol (JANAF's older value). Engine-page calculations use −74.873 kJ/mol, so they
reproduce the design point. The 0.273 kJ/mol difference is the whole 1.08 cal/g gap between the two
reactant enthalpies (`test/thermo.test.js`). Course problems use the library's −74.600 kJ/mol.

## Whole fluids (`region3.js`, `helmholtz.js`, `fluids.js`)

- **Water near the critical point** is IF97 region 3, from the IAPWS release (R7-97, Eq. 28 and Table 30).
  The test reads the release's own check values in Table 33 to nine figures.
- **R-134a** is the equation of Tillner-Roth and Baehr (1994). **Air** is the pure-substance equation of
  Lemmon and others (2000). The papers are behind a paywall and were not opened. The coefficients were read
  from CoolProp 8.1, an open-source program (MIT licence) that cites them.
- The check values in `test/fluids.test.js` for R-134a and air are CoolProp's own output, so they test our
  code against another program for the same equation. The other tests need no outside number: Clapeyron's
  slope, equal areas, heat as the area under the T–s path, and the first law on an isotherm.
- In the last 0.5 K below R-134a's critical point the two densities follow a cube root and the pressure a
  straight line. No problem uses a state there.
- `index.js` still refuses region 3. The problem banks draw their versions from the states it covers, and
  widening it would change versions that students have already saved.
- **The generalized chart** (`lee-kesler.js`) is the simple fluid of Lee and Kesler, AIChE J. 21, 510 (1975),
  with the vapour-pressure line from the same paper. The test holds it to argon from CoolProp within 3%.
- **The standard atmosphere** (`atmosphere.js`) is the layer below 11 km. The test integrates
  dp/p = −g dz/(RT) and must agree.

## Closed systems moving in time (`closed.js`)

- The strokes, the tank and the quench are our own sums from the first law. `test/closed.test.js` checks
  each by a second route.
- A piston let go quickly can rebound and cool its air below 200 K, where the NASA polynomial starts.
  There \(c_v\) keeps its value at 200 K. For air that is \(5R/2\) within half a percent.

## Open systems in steady flow (`open.js`)

- The passage, the device path and the two streams are our own sums from the mass and energy balances.
  `test/open.test.js` checks each by a second route: ∫v dp for the speed, the speed of sound at the
  narrowest place, the Joule–Thomson slope for a throttle and a stepped integration for two streams.
- A fast nozzle cools air below 200 K, where the NASA polynomial starts. There \(c_p\) keeps its value at
  200 K. For air that is \(7R/2\) within half a percent.
- The path inside a turbine or a compressor is a choice: every small step has the same efficiency. The
  balance fixes only the two ends.

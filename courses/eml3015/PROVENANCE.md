# Provenance

EML 3015 Fluids lives in this folder. All 8 units (`u1` through `u8`), 25 labs, 152 problem
templates, and 8 unit note sets are original Flux prose, diagrams, derivations, and code.

## Sources cited (opened and verified HTTP 200)

| Source | License / Access | Used for |
|---|---|---|
| Olivier Cleynen, *Fluid Dynamics for Engineers*, 2021 ([fluidmech.ninja](https://fluidmech.ninja/)) | CC BY-SA, stated on site | Course sequence and chapter citations (`src/data/textbook.js`) |
| NASA Glenn, [Beginner's Guide to Aeronautics: What is Lift?](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/what-is-lift/) | US public domain | Airfoil lift and induced drag concepts (Unit 7) |
| NASA Glenn, [Isentropic Flow & Normal Shocks](https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html) | US public domain | Gas dynamics relations and choking concepts (Unit 8) |

No prose, figures, tables, worked examples, or problem statements are copied from any textbook or
website. Prior versions of `catalog.js`, `u1-viscosity.html`, `u2-pressure.html`, `u3-flow.html`,
`bank/u3.js`, `coaching/u3.js`, `setups/u3.js`, `README.md`, and `PROVENANCE.md` are archived in
`docs/history/eml3015-2027-01/`.

## Property data and verification

Standard liquid and gas properties (water, mercury, glycerol, olive oil, air) come from
`packages/subjects/src/mechanics/couette.js` and round handbook constants documented inside each
module. Every new model module under `packages/subjects/src/mechanics/eml3015-*.js` is tested by an
independent second method in `packages/subjects/test/eml3015-*.test.js`.

No UNF syllabus, student data, or course pack was used.

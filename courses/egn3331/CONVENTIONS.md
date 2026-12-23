# EGN 3331 conventions

- **Citations.** Every citation goes through `src/data/textbook.js`: problems use `cite(topic)`,
  and notes write the same strings, which notes-check verifies. The "Ch" numbers in the practice
  list are the usual chapters of the subject, not Roylance's.
- **Units.** Values inside a problem are SI base units. English problems go through
  `subjects/src/convert.js`. Unit 1 has two in kip and inches, and the shackle pin in pounds and
  inches. The shackle takes 2200 lbf for each catalog tonne. Unit 11 works the adjustable column
  in kip and inches (problems-check requires one per unit with problems).
- **Figures.** Three significant figures, four when the leading digit is 1, as in Dynamics.
  Grading accepts 2%.
- **Signs.** Tension is positive. On an inclined plane, θ is the angle between the bar's axis and
  the plane's normal. A bar at a hanging joint is measured from the vertical. Internal loads: N positive in tension, V positive when it acts downward on
  the left piece's face, M positive when the beam sags.
- **Colours.** A load is yellow, tension red, compression blue, shear green, and what you hold to
  change the picture white. A stress takes the colour of its sign. Stretch that
  springs back is teal and stretch that stays is purple. Units not rebuilt yet still use
  the old set: force pink, normal stress gold, shear stress teal.
- **Second methods.** Every answer has one: the stress transformation against the inclined-plane
  formulas, the method of joints against the method of sections, a pin's segments against
  V = P/n, bisection on an allowable, and English problems worked in English units.
- **Rebuilt labs** (Units 1 to 3 so far) are scenes: `src/scene/lab.js` holds what they share, `src/scene/solid.js`
  the plates, stresses and loads, and `packages/shells/scene/` the stage. The answer is the picture. You act
  on the part itself, it moves when it opens, and what is under it lines up with it. `compute` is pure
  and `verify` is the second method. In practice nothing on the picture may give an answer away:
  `scripts/scene-checks.mjs` looks. A state must not use `t`, `t0`, `run`, `anim` or `dirty` for its own
  values: they belong to the clock.
- **Labs not rebuilt yet** are plot2d. `compute` is pure; `draw` paints the member (bar, beam, shaft, element or
  column, to scale where the geometry allows, with its loads and supports) and a chart inside the
  space the panels leave (`labs/diagram.js`). Each lab declares `sweep(state)`, and labs-check
  moves that slider end to end. The drawing and the chart share the space through `panes`
  (`long` members stack over their chart on a phone). Labs that move (the shear and moment cut,
  Mohr's element, the axial load, the tension coupon, the torque, the crane rope's catch) keep
  their clock in the state and take Play and Space from the engineering shell's `motion.js`.
- **Problems.** Every template carries principle tags from `src/problems/principles.js` (tags
  only), a second method by another route, and steps that show the working, not just the
  results. Every numeric template has traps, and problems-check requires each trap to catch its
  own mistake in three versions of four. Every choice option has a `why`. Core results also ask
  for a symbolic answer (`sym` in `kit.js`), checked by value, units and grading. Each unit has at
  least three level-3 templates. Loads are realistic for the material: the built-up beam is three
  dressed 2×6 boards at 3 kN, not a stress no timber carries.
- **Order.** Stress, strain, axial load, torsion, bending, transverse shear, vessels, transformation
  and failure, deflection, buckling, energy: the owner's order of 22 December 2026. Nothing uses a
  formula before its unit. Ids kept their old numbers, so `u9` is Unit 4. Notes write a unit as
  `<span data-unit="u9">Unit 4</span>`, and notes-check compares the number with the catalog.
- **Strength.** No version of a problem loads its part past yield unless yield is the question.
  `src/problems/limits.js` gives the fraction of strength each problem uses, and why the others have
  none. problems-check fails on a loaded problem that is in neither list.

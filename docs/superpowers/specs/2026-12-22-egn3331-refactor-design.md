# EGN 3331 refactor: stress you can see standing on the cut

Status: agreed 22 Dec 2026. The owner said yes to the new order and to retiring the twelve labs. The
course is for the summer term and there is no syllabus yet, so coverage stays as it is until one
arrives. The mistakes below are fixed and the new order is in. Units are rebuilt one at a time.

## What the review covered

All 44 labs were looked at on a computer, and 15 of them on a phone. One version of each of the 153
practice statements was read, with the solutions of the 43 concept problems. The numeric solutions
were sampled. Six of the eleven notes were read in large part (Units 1, 6, 7, 9, 10 and 11). In the
others the headings and the opening of every worked example were read, and part of Unit 5. The rest is
read when each unit is worked on.

## What it found

**What is good.** The derivations. Coverage is wide: strain rosettes, shear centre, unit loads, the
secant formula. The library is checked two ways. The real parts are cited: a shackle, a propane
cylinder, an adjustable column.

**What falls short of PHY 2049:**

- **Labs.** All 44 are flat, and nearly all are a small sketch above a graph. Seven have a Play
  button. The rest are sliders. The subject is stress spread over a cut, and few labs draw that.
- **Labels run into the drawing** in the nail, combined loading, twist, motor, energy and rail labs.
- **Too many labs.** 23 of the 44 are applications. Many repeat their unit's idea with other numbers.
- **Order.** Unit 5 combines bending and torsion, and sizes a shaft for both. Bending is taught in
  Unit 6 and torsion in Unit 9.
- **Worked examples without the working.** About 46 of 154 state the answer and do not show the step.
  Units 8 to 11 have 28 of them.
- **Practice is thin.** 153 problems against 301 in PHY 2049 and 234 in Dynamics. 35 are at the
  hardest level. 41 have no lab set to their numbers.

**Mistakes to fix first:**

- The fatigue problem's solution always says 120 or 220 MPa against 180 MPa. The question uses other
  numbers in about nine versions of ten.
- The tee-beam problem asks for a formula, has no box for it, and names a rectangle's symbols.
- Nine problems were tested for stress, and all nine can load steel past yield. One deflection problem
  does so in 58% of its versions and reaches 8,437 MPa. The elastic formula does not hold there. The
  notes do it once too: the 3 m beam with its prop removed.
- Unit 1's notes send the reader to Unit 5 for bending and Unit 8 for Mohr's circle. They are in
  Units 6 and 5.
- `PROVENANCE.md` says only Unit 1 exists.
- Some explanations answer a different version of the question. Two statements read badly: "a 8 hp"
  and "carries 1 of that working load".

## Goals

1. Every lab meets the lab standard in `2026-12-21-map2302-refactor-design.md`.
2. You act on the part itself: pull it, twist it, bend it, move the load.
3. No unit uses a formula before the course teaches it.
4. Every worked example shows its working.
5. Practice grows to at least 220 problems, 20 in each unit. Loads keep a part below yield unless the
   problem is about yield. A check enforces it.

**Not goals:** a new practice engine, a finite-element solver, plastic bending, curved beams, or new
topics.

**This fails if** a lab turns in 3D for show, a free-body or shear diagram gets harder to read, or the
notes lose derivations that already work.

## The order

| Before | Now |
|---|---|
| 1 Stress | 1 Stress |
| 2 Strain and material behaviour | 2 Strain and material behaviour |
| 3 Axial load | 3 Axial load |
| 9 Torsion | 4 Torsion |
| 6 Bending | 5 Bending |
| 7 Transverse shear | 6 Transverse shear |
| 4 Multiaxial stress and pressure vessels | 7 Multiaxial stress and pressure vessels |
| 5 Stress transformation and failure | 8 Stress transformation and failure |
| 8 Beam deflection | 9 Beam deflection |
| 11 Buckling of columns | 10 Buckling of columns |
| 10 Energy methods | 11 Energy methods |

This is close to Hibbeler's chapter order. The present order follows MIT 2.001. Unit ids do not change,
as in Dynamics, so saved progress and links keep working.

## The labs: 44 become 32

Nine are 3D, because the third axis carries a quantity. A link to a retired lab opens the lab that
took it over. Numbers below are the new units.

### Units 1 to 3: stress, strain, axial load

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Inclined cut (`cut`) | Rebuild | Turn the cut by hand. The push and the slide on it trade places. | Flat |
| Truss (`truss-stress`) | Rebuild | Slide the load along it. Each member takes the colour of its stress. | Flat |
| Pins (`pins`) | Rebuild. Takes in the shackle. | Pull the joint. The pin shears on one plane or two. | Flat |
| Tension test (`tension-test`) | Rebuild. Takes in the brace rod. | Pull the bar past yield and let go. It keeps a set. | Flat |
| Poisson (`poisson`) | Rebuild | Stretch a block and watch its sides. Then shear it. | Flat |
| Axial bar (`axial`) | Rebuild | Pull at the end and at the step. Each slice moves by the sum so far. | Flat |
| Between walls (`indeterminate`) | Rebuild. Takes in the rail. | Slide the load, or heat the bar. The short side takes more. | Flat |
| Hanging joint (`bridle`) | Rebuild | Spread the legs. The pull in them grows. Add a third. | Flat |
| Hole and crack (`crack`) | Rebuild | Squeeze a round hole into a crack. The stress crowds at its tip. | Flat |

### Units 4 to 6: torsion, bending, transverse shear

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Torsion (`torsion`) | Rebuild. Takes in the motor. | Twist a shaft. Shear stress stands on the cut as a cone. Bore out the middle. | 3D |
| Shafts in series (`twist`) | Rebuild | Turn a stepped or held shaft. The angles add. | Flat |
| Tubes (`tubes`) | Rebuild | Stress in any section, as the slope of a stretched film. Slit the tube and the hill collapses. | 3D |
| Shear and moment (`diagrams`) | Rebuild. Takes in the joist. | Drag loads and supports. Both diagrams follow. | Flat |
| Bending stress (`flexure`) | Rebuild. Takes in the purlin and band saw. | Stress stands on the section as a tilted plane. Lean the load and the neutral axis swings. | 3D |
| Two materials (`flitch`) | Rebuild | Thicken the plate. The stress jumps where the material changes. | Flat |
| Shear stress (`shear`) | Rebuild | Shear stands on the section, tall in the web and low in the flanges. | 3D |
| Nail spacing (`nails`) | Rebuild. Takes in the header. | Push stacked boards. They slip until nails hold them. | Flat |
| Shear centre (`strut`) | Rebuild | Move the load across a channel. At one line it stops twisting. | Flat |

### Units 7 and 8: vessels, transformation and failure

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Three-way Hooke (`strain3`) | Rebuild | Pull a block along each of its three axes. | 3D |
| Pressure vessel (`vessel`) | Rebuild. Takes in the propane cylinder. | Raise the pressure and cut the tank along or across. | 3D |
| Strain gauges (`gauges`) | Rebuild | Turn a rosette on the wall. Its readings ride round the circle. | Flat |
| Mohr's circle (`mohr`) | Rebuild | Turn the element by hand. Its point goes round twice as fast. | Flat |
| Combined loading (`combined`) | Rebuild. Takes in the trailer ball. | Pull, bend and twist one bar. Walk a point round it to find the worst place. | 3D |
| Failure (`fracture`) | Rebuild | Push the stress point out until it meets the limit for iron or for steel. | Flat |

### Units 9 to 11: deflection, buckling, energy

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Elastic curve (`curve`) | Rebuild. Takes in the shelf. | Drag the load. The lowest point is not under it. | Flat |
| Propped beam (`propped`) | Rebuild | Raise the prop by hand until it takes the load. | Flat |
| Moving load (`crossing`) | Rebuild | Sag for every load place and every station. The surface is the same both ways round. | 3D |
| Buckling (`buckling`) | Rebuild. Takes in the steel column. | Press on a strut until it bows. Change its ends. | Flat |
| Real columns (`posts`) | Rebuild | Move the load off centre. It bows from the start. | Flat |
| Castigliano (`castigliano`) | Rebuild | Energy is a bowl over two loads. Its slope is the deflection. | 3D |
| Dropped load (`drop`) | Rebuild | Drop a weight on a rope. A longer rope is kinder. | Flat |
| Unit load (`rooftruss`) | Rebuild | Pick a joint. Each member shows what it adds to the sag. | Flat |

Twelve labs are retired: shackle, brace rod, rail, motor, joist, purlin, band saw, header, propane
cylinder, trailer ball, shelf and steel column. Their cited facts stay in the notes and practice.

## How it is built

- The scene parts in `packages/shells/scene/` and the drag parts made for Dynamics are used as they are.
- The formulas stay in `packages/subjects/src/mechanics/`. Each lab computes its numbers two ways, and
  `labs-check` compares them on every scenario.
- The torsion film needs one new solver, checked against the known series for a rectangle.
- A problem that asks for the same skill keeps its id.
- The practice rules made for Dynamics apply here: plain symbols, right articles, solutions that open
  with the answer.
- Retired labs move to `docs/history/egn3331-refactor-2026-12/`. Nothing is deleted.
- `standard: false` stays. Only the owner changes it.

## Order of work

1. **The mistakes above**, with checks that catch them.
2. **The units**, in the order they are taught, each with its own review stop.
3. **Clean up.** README, provenance and a last pass over the course.

Each stage is pushed to the working branch. Nothing goes to `main` until the owner says so.

## Checks for each stage

The same as Dynamics: the whole test suite and build, `raw.mjs`, the course's browser checks, no
overlapping labels at 390 and 1280 px, no problem that shows its answer before it is solved, and
screenshots that are looked at.

## Calls for the owner

1. **The unit order.** It replaces an order the owner confirmed in October.
2. **Twelve application labs go.** Their facts stay.
3. **Coverage stays as it is.** There is no syllabus for the summer term yet. Check it when one arrives.

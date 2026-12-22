# EML 3100 refactor: water and gas you can handle

Status: proposed. The owner asked on 22 Dec 2026 for Thermodynamics to get what MAP 2302 got. Nothing
in the course has changed yet. The trial lab is in `courses/eml3100/trial/water/`.

## What the review found

Every note was read, one version of all 76 practice problems was read, and all 15 labs were looked at
on a computer and a phone.

**What is good.** The physics is sound. Property values come from the published steam formulation. The
notes explain why each equation holds, warn about real mistakes and say what each model leaves out.

**What falls short of PHY 2049:**

- **Labs.** All 15 are flat. Ten are one graph or a few bars: the manometer lab is a straight line and
  never shows a manometer. The other five draw a cartoon, such as a pot with steam or a cutaway house,
  above a small graph. None can be handled, turned or watched as a process.
- **Examples.** About 15 of the 77 are about a real thing. Most give two states and ask for a number.
  Some only change one figure, such as the four coil examples in Unit 2.
- **Practice.** There are 76 problems. PHY 2049 has 301 and MAP 2302 now has 182. Only 10 of the 76 are
  at the hardest level. Few chain two ideas, which is what exams do.
- **Coverage.** The course pack follows Çengel and Boles, chapters 1 to 7. These are missing or thin:
  refrigerant R-134a, pistons on springs, solids and liquids in energy balances, pump work, entropy
  balances for mixing and heat exchange, and the constant-\(k\) isentropic relations.
- **Wording.** The notes talk about how they were made ("checked by a second method"). A few problems
  read badly: `u5.6.exit`, `u5.6.sign` and `u5.6.reversible` describe cases that the question does not
  use, and `u4.6.fridge` can ask about a refrigerator that uses more work than the heat it moves.

## Goals

1. Every lab meets the standard the trial sets, which is MAP's lab standard.
2. Every section has one real situation, used in its notes, its practice and, where one fits, its lab.
3. Practice grows to at least 150 problems, 30 in each unit, with more that chain two ideas.
4. The course covers Çengel and Boles chapters 1 to 7 as the pack does.

**Not goals:** a new practice engine, Thermo II, or full vapour power and refrigeration cycles, which
EML 3101 teaches.

**This fails if** a lab turns in 3D for show, a real situation is only a name on two states, or the
student gets less practice reading tables. Exams use printed tables, so table problems stay.

## The lab standard

MAP's nine rules in `2026-12-21-map2302-refactor-design.md` apply unchanged. One is added:

- **The substance is real.** A state always comes from the property library. A lab never draws a curve
  that the library did not compute.

## The labs: 15 become 17

"Turn it" names the flat diagrams a 3D lab becomes. A link to a retired lab opens the lab that took over
its topic.

### Unit 1: pure substances and ideal gases

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Heating water (`phase`) | Rebuild: the trial. Takes in the canner. | Water's surface of pressure, volume and temperature, with a cylinder to scale. | P–v, T–v or P–T |
| Manometer (`manometer`) | Rebuild | A glass tube with one or two liquids. Drag the tank pressure or tilt the tube. The pressure is drawn beside every depth. | Flat |
| How ideal is it? (new, `real-gas`) | New | The compressibility factor as a height over pressure and temperature, with the ideal gas as a level plane. | Z chart, or a map of the error |

Retired: `canner`. Its boiling point is the P–T side of the water surface. Its cited example stays.

### Unit 2: closed systems

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Piston (`piston`) | Rebuild | Push the piston by hand and the gas answers. Push fast and it heats. Push slowly and it stays cool. The work fills in under the path. | P–v or T–v |
| Hot-water tank (`balance`) | Rebuild. Takes in the kettle. | Power in, heat leaking out, and the temperature that results over a day. | Flat |
| Quench (new, `quench`) | New | A hot steel part goes into water. Heat leaves one and enters the other until they agree. | Flat |

Retired: `kettle`.

### Unit 3: control volumes

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Nozzle (`nozzle`) | Rebuild | The passage itself, with its true shape. Drag the exit pressure and it narrows or flares. Markers move at the real speed of the gas. | Shape, or speed along it |
| Devices (`devices`) | Rebuild | Enthalpy as a landscape over pressure and temperature. A throttle walks along one level. A turbine goes downhill. | Map with level lines, or the drop |
| Heat exchanger (`heater`) | Rebuild. Keeps the tankless heater as a case. | Both streams' temperatures against the heat passed between them. | Flat |

### Unit 4: cycles and the second law

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Carnot engine (`carnot`) | Rebuild | A gas goes round its loop on its own surface, driving a piston. | P–v or T–v |
| Gas turbine (new, `brayton`) | Split from `carnot` | Net work as a landscape over pressure ratio and turbine temperature. | Efficiency curve, or the map |
| Possible or not (`claims`) | Rebuild | Drag a claimed engine across the Carnot line. | Flat |
| Heat pump (`ac`) | Rebuild. Adds winter heating. | The best possible COP as a surface over the two temperatures, with real rated points under it. | COP against outdoor temperature |

### Unit 5: entropy

| Lab | What happens | The scene | Turn it |
|---|---|---|---|
| Entropy of water (`ts`) | Rebuild | A second surface of water: temperature and enthalpy over entropy. Heat is an area. | T–s or h–s |
| Real machines (`efficiency`) | Rebuild | A turbine, compressor or nozzle on that surface. Drag the efficiency and the exit slides away from the ideal one. | T–s or h–s |
| Heat through a wall (`wall`) | Rebuild | Temperature falls through the wall and the entropy flow grows. | Flat |
| Coming to rest (new, `equilibrium`) | New | The quenched part again. Total entropy is a hill, and the two bodies settle at its top. | Flat |

## One situation per topic

| Unit | Situations |
|---|---|
| 1 | The pressure drop across a dirty air filter. A pressure canner. A can of refrigerant in a hot car. The air in a diving cylinder. |
| 2 | A home water heater. A diesel engine's compression. A quenched steel part. Steam lifting a loaded piston. |
| 3 | A shop air nozzle. A power-station turbine. A refrigerator's expansion valve. A car radiator. A tankless heater in winter. |
| 4 | A power station's waste heat. A heat pump in January. A geothermal plant. A brochure that claims too much. A gas turbine. |
| 5 | The quenched part again. A worn turbine. Why pumping a liquid costs so little. A shop compressor. A house wall. |

Each unit keeps bare method examples for the exam. At least half of its examples are situations, tagged
as in MAP. Any measured number comes from a source that is opened and read first. Any other is labelled as
chosen.

## Practice

- A problem that asks for the same skill keeps its id, so saved progress is kept. New skills get new ids.
- New problems favour choosing the method, chaining two ideas, and reading tables.
- Answers from the tables and from the formulation are both accepted, as now.

## How it is built

- MAP's shared scene parts move from `courses/map2302/src/scene/` to `packages/shells/scene/`, so both
  courses use one copy. MAP must look and test the same afterwards.
- The trial's region 3 moves to `packages/subjects/src/thermo/`. The library then covers water through
  the critical point.
- R-134a is added to the property library from its published equation of state, checked against the
  published values.
- Each lab still computes its numbers two ways, and `labs-check` compares them on every scenario.
- EML 3101 also uses the property library. Its tests must pass at every stage.
- Retired material moves to `docs/history/eml3100-refactor-2026-12/`. Nothing is deleted.
- `standard: false` stays. Only the owner changes it.

## Order

1. **Foundation and Unit 1.** The shared parts, region 3, R-134a, then the unit. Stop for review.
2. **Units 2, 3, 4 and 5**, in that order, each with its own review stop.
3. **Clean up.** README, provenance, licences and a last pass over the whole course.

Unit 1 goes first because the owner takes this course in Spring 2027 and will need it first. Each stage
is pushed to the working branch. Nothing goes to `main` until the owner says so.

## Checks for each stage

The same as MAP: the whole test suite and build, `raw.mjs`, `npm run smoke`, no overlapping labels at 390
and 1280 px, no problem that shows its answer before it is solved, and screenshots that are looked at.

## Calls made here, for the owner to check

1. **Filling and emptying a tank stays out.** The course pack leaves unsteady flow out. If the Spring 2027
   syllabus includes it, it joins Unit 3.
2. **The canner and the kettle lose their labs.** The canner keeps its worked example.
3. **Seven labs stay flat.** A third axis would have no job there.
4. **Nothing here is checked against the Spring 2027 syllabus.** The repo holds only the pack's chapter list.
5. **Yan's textbook cannot be opened from the build machine.** Its site turns away automated readers. The
   sections the course already cites stay. A new topic cites a source that can be read, such as OpenStax,
   a standard or a government page. OpenStax does not cover refrigerant tables or device efficiencies, so
   those need another source.
6. **One licence note is wrong.** OpenStax gives *University Physics Volume 2* as CC BY-NC-SA.
   `textbook.js` says CC BY. Unit 1 corrects it. Nothing is copied from the book either way.

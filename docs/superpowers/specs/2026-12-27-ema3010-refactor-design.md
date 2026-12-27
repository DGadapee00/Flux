# EMA 3010 refactor: see the material, not only its graph

Status: approved by the owner on 27 Dec 2026. Stages 1 to 3 and units 1 to 6 are built. Unit 6 waits for the owner's review. The clean-up follows.

## Why

The owner asked whether the course does the best it can for one person learning from it, with
PHY 2049 and MAP 2302 as the benchmark. It does not. The physics is sound and checked two ways. The
teaching is thin.

## What the review covered

All 15 labs were looked at on a computer, and four on a phone. All five notes units were read. Four
practice problems were opened. The two benchmark courses were sampled and counted.

| | EMA 3010 | MAP 2302 | PHY 2049 |
|---|---|---|---|
| Practice problems | 35 | 182 | 301 |
| At the hardest level | 4 | 42 | 29 |
| With more than one part | 1 | 61 | 195 |
| Worked examples in the notes | 18 | 86 | 252 |

**What is good, and stays.** The checked library in `packages/subjects/src/matsci/`. The named
mistakes in practice. The hints, the spaced review and the "what the model leaves out" lines.

**Mistakes to fix first:**

- **Practice shows its answer.** The panel says the lab's numbers are hidden. The flat labs still draw
  them. The fatigue problem asks for the cycles to failure beside a label that reads "724 thousand
  cycles". `packages/shells/engineering/stage.js` never tells a flat lab that a problem is open.
- **A guided example can give the answer.** The lever example can use the student's own alloy and
  temperature and ask for the other phase. The answer is then one minus the example's.
- **Predictions are given away.** In 8 of 15 labs the hint above "Predict first" tells all or part of
  the first answer.
- **Units and labels.** `MPa·m^½` and `10^65.8` print raw. Labels run into curves. The captions say
  "Left" and "Right" when the graphs are stacked.

**What falls short of the benchmarks:**

- **Labs.** Nearly all are one or two graphs with sliders. Fatigue, creep and grain size draw no part,
  crack or grain. Nothing moves and nothing can be dragged.
- **Notes.** Most topics are two sentences, a derivation, one example and one mistake. No example has
  numbered steps. There are no figures, and the steel section has no iron–carbon diagram.
- **Practice.** Most labs have one calculation and one concept question. Unit 3's practice exam is
  its whole bank. Each unit is one chapter, so solving one topic removes the help from the others.
- **Coverage.** Not taught: eutectics, the tension test, hardness testing, cold work, annealing,
  time–temperature diagrams, composites and choosing a material. Miller indices are used and never
  explained.

## Goals

1. In every lab you act on the material and watch its structure answer.
2. Every idea is used at three sizes where they apply: the atoms, the microstructure and the part.
3. Every worked example shows its working.
4. Practice grows from 35 to at least 132 problems, 22 in each of six units. At least a third have more
   than one part. At least four in each unit are at the hardest level.
5. No open problem or prediction shows its own answer. A test enforces it.
6. The missing topics above are taught.

**Not goals:** a new practice engine, atom-by-atom simulation, electronic, magnetic or optical
properties, or changes to other courses' labs.

**This fails if** a lab turns in 3D for show, a drawn microstructure is taken for a photograph of a
real one, or a phase diagram gets harder to read.

## Approaches

- **A. One unit at a time: labs, notes and practice together (recommended).** Phase diagrams go first,
  because that unit is the thinnest and has the largest gap. One trial lab comes before the rest. The
  course has two looks until the last unit is done.
- B. All notes and practice first, labs later. This closes the study gap sooner. But examples and
  problems open in labs, so both would be wired twice.
- C. New topics first, in the present style. Coverage is fixed soonest. But it adds more labs of the
  kind this plan replaces.

MAP 2302 and EGN 3331 took approach A.

## The order: 5 units become 6

| Now | Becomes |
|---|---|
| 1 Bonding and structure | 1 Bonding and structure |
| 2 Defects | 2 Defects and diffusion |
| | 3 Strength (new, `u6`): slip and grain size move here from Unit 2 |
| 3 Phase diagrams | 4 Phase diagrams and heat treatment |
| 4 Failure | 5 Failure |
| 5 Polymers, glasses and corrosion | 6 Polymers, composites and corrosion |

Unit ids do not change, so `u3` is still phase diagrams. The new unit takes `u6`. Lab ids and problem
ids stay, so saved progress and lab links keep working. Each unit splits into chapters, one topic each,
as MAP's `sequence.js` does.

## The labs: 15 become 18

Every lab meets the lab standard in `2026-12-21-map2302-refactor-design.md`. A 3D lab must have a third
axis that carries something. In this course that is a position in the crystal, a direction, or time.

### Unit 1: bonding and structure

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Bond (`bond`) | Rebuild | Pull two atoms apart by hand. Their energy follows on the curve. | Flat |
| Crystal (`crystal`) | Rebuild. Adds Miller indices. | Turn the cell. Slide a plane through it and read its indices. Swell the atoms until they touch. | 3D |
| X-ray (`xrd`) | Rebuild | Turn the beam on a stack of planes. The waves fall in step and a peak grows. | Flat |

### Unit 2: defects and diffusion

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Vacancy (`vacancy`) | Rebuild | Heat a sheet of atoms. Sites empty until the energy is lowest. | Flat |
| Diffusion (`diffusion`) | Rebuild | Carbon soaks into steel. Its level stands over depth and time. Drag the furnace temperature. | 3D |

### Unit 3: strength

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Slip (`slip`) | Rebuild | Turn a crystal under a pull. It shears along the plane that carries the most. | 3D |
| Cold work (`coldwork`) | New | Pull a bar past yield, let go and pull again. It yields later. Heat it and the strength goes. | Flat |
| Grain size (`grain`) | Rebuild | Shrink the grains in a drawn section. Slip stops at more boundaries and yield climbs. | Flat |

EGN 3331 owns the tension test as a measurement. This unit teaches why the curve has its shape, and
links there.

### Unit 4: phase diagrams and heat treatment

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Lever (`lever`) | Rebuild | Drag the alloy across the lens. The tie line opens beside it, wide enough to read. | Flat |
| Eutectic (`eutectic`) | New. The trial lab. | Drag a lead–tin alloy down the diagram. First grains appear, then the last liquid turns into stripes. | Flat |
| Steel (`steel`) | New | Draw a cooling path over the time–temperature diagram. The section fills with pearlite, bainite or martensite. | Flat |
| End quench (`jominy`) | Rebuild | Spray one end of a bar. Walk along it and see the hardness and the structure. | Flat |

### Unit 5: failure

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Crack (`griffith`) | Rebuild | Drag the crack longer in a loaded plate until it runs. | Flat |
| Fatigue (`paris`) | Rebuild | Run the cycles. The crack creeps, then races. Stop to inspect it. | Flat |
| Creep (`creep`) | Rebuild | A hot blade stretches toward its casing. Raise the heat or the load. | Flat |

### Unit 6: polymers, composites and corrosion

| Lab | What happens | What you do and see | View |
|---|---|---|---|
| Glass transition (`chains`) | Rebuild. Takes in the glass pane. | Warm the chains until they slide. Then warm a window and see how long it takes to sag. | Flat |
| Composite (`composite`) | New | Turn the fibres in a block and change how many there are. Stiffness falls between two bounds. | Flat |
| Galvanic (`couple`) | Rebuild | Join two metals in water and drag their areas. The small one dissolves faster. | Flat |

`pane` is retired. A link to it opens `chains`. Choosing a material is taught in the notes and
practice, with the frying pan from the October plan as its situation.

### Drawn microstructures

The eutectic, steel, quench and grain labs draw a section. It is a schematic, and the page says so. The
area of each phase in the drawing must match the computed fraction. That count is part of the lab's
second method.

## Notes

- Each topic opens with a question the last one left, then the idea in words, then the derivation.
- Each topic has at least two worked examples: one situation and one bare method. Each uses MAP's
  shape: the problem, at least three steps, and a check.
- That is at least 60 examples, up from 18. Each situation opens in a lab.
- Figures are ours, drawn as inline SVG: planes in a cell, an edge dislocation, a labelled eutectic
  diagram, the iron–carbon diagram and a time–temperature diagram. No course uses figures in its notes
  yet, so the first is tried in Unit 4, in light and dark and at 390 px.

| Unit | Situations |
|---|---|
| 1 | Telling two metals apart by their pattern |
| 2 | Carburizing a gear |
| 3 | Drawing copper wire, then softening it |
| 4 | Soldering a joint. Hardening a shaft. |
| 5 | How long until the next inspection. A turbine blade. |
| 6 | A pan, a fishing rod, and a steel rivet in copper sheet |

## Practice

- Each topic gets one direct calculation, one that works backwards, one concept question, one that reads
  a diagram, and one that joins two topics.
- Each unit has at least two derivations, in the formula box the engine already has.
- A problem that asks for the same skill keeps its id. A new skill gets a new id.
- A guided example must differ from the student's problem in a given number, not only in which part it
  asks for.
- The lab's hint says what to try. It never says what will happen.

## How it is built

- The scene parts in `packages/shells/scene/` are used as they are. The wiring follows EGN 3331.
- Formulas stay in `packages/subjects/src/matsci/`. New files: the eutectic diagram, cooling paths, cold
  work and annealing, and composites. Each lab computes its numbers two ways.
- Lead–tin and iron–carbon use straight phase boundaries between known points. The page says so.
- Every measured number comes from a source that is opened and read before it is cited. Other numbers are
  labelled as chosen.
- The blind fix is in the shared stage. The stage passes a flag to each flat lab's `draw`. A lab that
  ignores the flag draws as it does now.
- Retired labs, notes and problems move to `docs/history/ema3010-refactor-2026-12/`. Nothing is deleted.
- `standard: false` stays. Only the owner changes it.

## Order of work

1. **The mistakes above**, with checks that catch them.
2. **The trial.** The eutectic lab alone. Stop for the owner to approve the look.
3. **Unit 4**, phase diagrams and heat treatment. Stop for review.
4. **Unit 1**, then **Unit 2 and Unit 3 together**, because labs move between them. Then **Unit 5**, then
   **Unit 6**. Each has the same stop.
5. **Clean up.** README, provenance, conventions and a last pass over the course.

Each stage leaves the course working and is pushed to the working branch. Nothing goes to `main`, which
publishes the site, until the owner says so.

Stage 1 is worth doing even if the rest waits.

## Checks for each stage

- `npm test`, `npm run build`, `node packages/checks/raw.mjs`, `npm run smoke` and the course's browser
  checks.
- New: with a problem open, no text the lab draws contains the answer.
- New: a guided example never shares all its given numbers with the student's problem.
- New: each drawn phase area matches its computed fraction.
- Labels do not overlap at 390 and 1280 px.
- Screenshots at 390×844 and 1280×800 in light and dark, each one looked at.

## Left to the builder

The wording, the exact numbers, the camera angles, the scenario lists and the predictions.

## Calls for the owner

1. **New topics without a syllabus.** The list is a usual first course. A UNF syllabus would replace it.
2. **A sixth unit on strength**, with slip and grain size moved into it.
3. **Phase diagrams first**, not Unit 1.
4. **The glass pane lab goes.** Its window question stays, in the glass transition lab.
5. **Other courses may leak answers too.** Fourteen other course folders use flat labs like these. Stage 1
   makes the fix available. Checking those courses is a separate task.

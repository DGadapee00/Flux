# MAP 2302 Differential Equations

OCW 18.03SC Fall 2011 sets the four-unit sequence. The owner confirmed Lebl as the book and that order
on 1 Nov 2026. All four units are built. Never set `standard: true`: only the owner may.

Sources and model limits are in the notes and `PROVENANCE.md`. Every textbook citation uses
`src/data/textbook.js`.

Run `npm run dev -w @flux/map2302` (5184), `npm test -w @flux/map2302`,
and the root build. For production browser checks, from this course folder run
`CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/browser-checks.mjs`.
The checks open every page at 380×820 and 1280×800, then every scene lab.
`npm run scorecard -- --course map2302 --units` measures each unit. The hub backup includes the
progress this course keeps.

## Practice

The study path is `src/problems/sequence.js`. It splits the four units into 27 chapters (1.1 to 4.5),
each one topic of 3 to 8 problems, with named stages inside. It is the one place that says which
chapter a problem is in: the Practice list, the notes buttons and the catalog read it. To add a
problem, write it in a bank file, put its id on the path, and tag it in `src/problems/principles.js`
with the principle that decides it.

`npm test` fails when a problem is missing from the path or has no principle, when a solution's last
step does not state the answer, or when a prompt prints a coefficient of 1 or a zero term.

The solution of a concept question opens with the right option and its reason. `problem()` in
`src/problems/kit.js` writes that line, so `steps` holds only what comes after it. The same reason is
shown to a student who picks that option wrongly, so it has to read well in both places.

### Derivations

Every chapter ends with a problem that derives the chapter's formulas. There are 29, in
`src/problems/bank/uN-derivations.js`. Each asks for at least two formulas in the order of the
argument, then for one number. Some also ask for a written argument, marked against a rubric.

The formula box reads typed math: `y0/(1 - k*y0*t)`, `e^(-k*t)`, `omega` or `ω`. The symbols are in
`src/problems/palette.js`. It accepts any equivalent form. A formula that matches a trap gets a reply
about that error.

A problem with a formula box opens without the worked example that a new chapter gives. That example
would print the formula. The hints and the notes link stay.

To add one, use `src/problems/derive-kit.js`. `second()` must find each formula's value by another
route, such as RK4, quadrature or a limit. `npm test` also fails when a formula has no trap, when a
trap equals the answer, when the solution never writes a formula it asks for, or when a line of
algebra in the solution does not hold at the numbers of that version.

## Worked examples in the notes

Each `box ex` has the same shape: a paragraph that poses the problem, an `<ol>` of at least three
steps that each open with a bold action, and a closing paragraph with a check or the lesson. The tag
links the example to its lab setup in `src/notes/setups/`, so keep the tag when you edit the text.

`npm test` fails when an example loses that shape, or no longer prints a number its lab reads. It
also recomputes the printed arithmetic (`scripts/tex-arith.mjs`). An `=` must hold exactly. A rounded
value needs `\approx`.

## The four units

All four units were rebuilt in December 2026, by the design in
`docs/superpowers/specs/2026-12-21-map2302-refactor-design.md`. What they replaced is in
`docs/history/map2302-refactor-2026-12/`.

Unit 1 has six scene labs, 48 templates, fourteen predictions and 24 worked examples. 12 of those are
situations and 12 are bare methods for the exam.

Unit 2 has six scene labs, 52 templates, twelve predictions and 22 worked examples. 14 of those are
situations and 8 are bare methods for the exam. The tag of each example says which. Every situation
opens in a lab.

Unit 3 has four scene labs, 47 templates, eight predictions and 18 worked examples. 10 of those are
situations and 8 are bare methods for the exam. The radio tuner cites NIST for the 60 kHz carrier.

Unit 4 has four scene labs, 35 templates, eight predictions and 22 worked examples. 13 of those are
situations and 9 are bare methods for the exam. The pendulum clock takes its 4 s swing from Parliament's
Great Clock facts. Its friction and push are chosen.

### Scene labs

A scene lab draws its solution as the main picture. The shared parts are in `src/scene/`:

| File | What it does |
|---|---|
| `lab.js` | `defineScene`: the controls, the chips and the live rows |
| `run.js` | Play, pause, quarter speed, hold and let go |
| `stage.js` | Labels that never overlap, planes, curves and force arrows |
| `rig.js`, `grab.js` | The named views and the hand |
| `clock.js` | How long a lab plays, and where it starts and stops |
| `window.js` | Axes in real units, the bright past and the faint future of a curve |
| `strip.js` | A line above the window for a force or a switch, with a level to drag |
| `vessel.js` | A tank with water, salt and a jet |
| `plane.js`, `landscape.js` | A phase plane whose depth is time. A sheet of heights with level lines |
| `phase.js`, `pushes.js` | A curve in time, position and velocity. Any force as a row of pushes |
| `verify.js` | The second method, for the tests only |

`labs-check` fails a scene lab that has no `verify`. `scripts/scene-checks.mjs` opens each one in a
browser: it moves, it pauses, no labels touch, a problem hides its answer, and reduced motion holds.

A retired lab goes in `RETIRED` in `src/data/catalog.js`, with the lab that took over its topic. An
old link then opens that lab.

UNF supplement: the UNF MAP 2302 schedule (Nagle, Saff and Snider, 9th ed.) is mapped section
by section in `src/data/syllabus.js`, and `spine.test.mjs` fails if any section loses its notes, lab
or problems. Its own labs and notes sections fill what the OCW spine leaves out: exact equations,
substitutions, tanks, buildings and drag (Unit 1); variation of parameters, Cauchy–Euler and
reduction of order, higher-order equations and annihilators (Unit 2); and transform rules (Unit 3).

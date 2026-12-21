# MAP 2302 Differential Equations

OCW 18.03SC Fall 2011 sets the four-unit sequence. Dalton confirmed Lebl,
the spine and all four application objects on 1 Nov 2026. All four units are built. `standard: false` until Dalton reviews.

Unit 1 has seven labs (including a drawn, animated HARIO coffee server),
43 original templates, and notes with lab-linked worked examples. Sources and model limits are in
the notes and PROVENANCE.md. All textbook citations use src/data/textbook.js.

Run `npm run dev -w @flux/map2302` (5184), `npm test -w @flux/map2302`,
and the root build. For production browser checks, from this course folder run
`CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/browser-checks.mjs`.
The checks cover 380×820 and 1280×800; the PR includes reviewed screenshots.
`npm run scorecard -- --course map2302 --units` reports built and unbuilt units
honestly. All course progress participates in the hub backup.

## Practice

The study path is `src/problems/sequence.js`. It splits the four units into 27 chapters (1.1 to 4.5),
each one topic of 3 to 8 problems, with named stages inside. It is the one place that says which
chapter a problem is in: the Practice list, the notes buttons and the catalog read it. To add a
problem, write it in a bank file, put its id on the path, and tag it in `src/problems/principles.js`
with the principle that decides it.

`npm test` fails when a problem is missing from the path or has no principle, when a solution's last
step does not state the answer, or when a prompt prints a coefficient of 1 or a zero term.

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

One unit per stacked PR, based on the previous branch. Never set standard true.

Unit 2 adds four drawn/animated labs, including the Eibach-spring quarter-car,
46 templates (33% conceptual), eight predictions and eleven checked notes setups.

Unit 3: four labs, a cited 60 kHz radio-clock tuner, eight predictions, 38 templates
(26% conceptual), and eleven notes examples that open in labs. Owner student review remains.

UNF supplement: the UNF MAP 2302 schedule (Nagle, Saff and Snider, 9th ed.) is mapped section
by section in `src/data/syllabus.js`, and `spine.test.mjs` fails if any section loses its notes, lab
or problems. Six labs and eight notes sections fill what the OCW spine leaves out: exact equations,
substitutions, tanks, buildings and drag (Unit 1); variation of parameters, Cauchy–Euler and
reduction of order, higher-order equations and annihilators (Unit 2); and transform rules (Unit 3).

Unit 4: five labs including the drawn pendulum clock, ten predictions, 31 templates
(29% conceptual), and thirteen lab-linked notes examples. The full measured scorecard passes.

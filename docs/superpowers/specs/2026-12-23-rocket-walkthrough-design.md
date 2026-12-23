# The rocket walkthrough, drawn again

**Status:** built on 23 December 2026 on a branch. It replaces the look and the order of the page in
`2026-12-22-projects-page-design.md`. The part, its numbers, the ten steps and the lab links stay.

## Why

The owner asked for a page that looks far better, flows better, is easier to follow and is closer to
the real thing. The first page showed the part once, at the top, and then ten blocks of text and tables.
A reader could not see the part change, and the documents all looked alike.

## What changed

- **The part is in every step.** One renderer draws seven 3D pictures: the joint, the joint at work, the
  rocket it sits in, three metals, the joint under pressure, the lathe and the test stand. All of them
  use the dimensions in `packages/subjects/src/design/flange.js`.
- **Each picture does the thing the step is about.** Zoom from the rocket to the joint. Turn the
  pressure up until the plates part. Run each operation of the traveler. Take the face down until the
  groove is right. Run the proof test.
- **The words stay while the picture and the document go by**, on a wide screen.
- **Four parts and their reviews.** Define, Design, Build, Prove, with the review that ends each one.
- **A tag on the bar** says what the flange is by now, from "A need" to "Serial 007, accepted".
- **Documents look like documents.** Paper, stamps by role, a title block, a red tag. They stay pale in
  the dark theme. No stamp has a person's name.
- **The file at the end** lists the document each step left.

## Where things are

| File | What it holds |
|---|---|
| `steps.js` | The words, the documents and the order |
| `drawings.js`, `grid.js`, `run.js` | The flat drawings, the N² grid, the test's course |
| `stage/stage.js` | The renderer, labels, and when a picture is drawn |
| `stage/scenes.js` | What each 3D picture shows and what its controls do |
| `stage/joint.js`, `rocket.js`, `lathe.js` | The models |
| `stage/metal.js`, `solids.js` | Materials, light and turned shapes |

## What is drawn larger than life, and says so

The gap in step 5 is drawn 400 times too wide. The groove's ridges in step 7 are drawn about 40 times
too tall. The groove in step 9 is to scale.

## Checks

`packages/subjects/test/flange.test.js` checks the joint at every pressure against a spring network, and
the turned finish against its profile added up. `site/test/rocket.test.js` checks that the 3D flange has
the volume the page's mass comes from, and that the lathe never adds metal.

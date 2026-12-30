# PHY 2048: draw the labs, and tidy the course

Status: approved by the owner on 30 Dec 2026, starting with the fixes and Units 1 to 3.

## Why

The physics is sound: 249 problems and 57 labs pass their checks, and the topics match what Florida
schools list for PHY 2048. The pictures are the weak part.

- Most labs are thin outlines in an empty stage. 49 of 57 do not run on their own, and two can be dragged.
- About 20 have part of a graph or its labels under a side panel at 1280 px.
- Readouts print `1.797e8 Pa`. One prints `-1.11e-16` for zero.
- Labs, notes and hints tell the student what "the book prints". That is a note for the author.
- Five pairs of labs show the same thing twice.
- The notes have no figures. Units 7, 11 and 12 have 13 to 15 problems. No exam covers two units.

## Goals

1. Every lab shows a real object that moves beside its graph, and something in it can be dragged.
2. One way to print a number, in labs, notes and practice.
3. Notes with figures where a picture carries the idea.
4. Enough practice in every unit, two midterms, a final and an FE-style set.

There is no syllabus. The course stays in its present order and leans toward what Statics, Dynamics and
the FE exam build on.

**Not goals:** a new practice engine, new chapters, or changes to other courses' labs.

**This fails if** saved progress is lost, if a picture is decoration that no number drives, or if two
labs still teach the same thing.

## Approaches

- **Improve the flat drawings.** Quicker. They stay static, and the toolkit stays separate from the other courses'.
- **Rebuild on the shared scene toolkit** (`packages/shells/scene`), as five other courses have. Chosen.
- **Import the Dynamics labs.** Courses may not import each other, and those labs teach a later course.

## Stages

1. **Fixes for the whole course**: number format, panels over drawings, the named mistakes, "the book prints".
2. **Units 1 to 3**: twelve labs rebuilt, with Skydiver folded into Drag. Figures in those notes.
3. **Units 4 to 6**, then **7 to 9**, then **10 to 13**, the same way, with the other four merges.
4. **Practice**: thin units, midterms, a final, an FE-style set, and a full section on adding waves.

## Rules

- Problem ids, prediction ids and the names of a lab's state stay, so saved progress and links work.
- A link to a merged lab opens the lab that replaced it.
- Replaced labs go to `docs/history/phy2048-refactor-2026-12/`. Nothing is deleted.
- Every lab keeps its second method, and the scene labs keep the flat labs' check.
- Colours: position blue, velocity white, acceleration pink. Forces: weight blue, normal green, friction and
  drag red, tension gold, net force purple. These are the Dynamics colours, so they carry over.
- Units still to be rebuilt keep working beside the new labs.

# Provenance

EGN 3331 Mechanics of Materials lives in this folder. There is no earlier repo to snapshot. The
course is written here, all eleven units of it.

## Textbook

| Source | Licence | Used for |
|---|---|---|
| David Roylance, *Mechanics of Materials*, MIT OpenCourseWare, course 3.11, Fall 1999 (ocw.mit.edu/courses/3-11-mechanics-of-materials-fall-1999) | CC BY-NC-SA 4.0 | the readings, cited by section |

Nothing is copied from the modules: no prose, figures, tables, worked examples or problems. Flux
writes its own text. The modules appear only as citations: section numbers and titles, all in one
map, `src/data/textbook.js`. OpenCourseWare posts the modules as unnumbered files; the numbers are
the collected Engineering LibreTexts edition's, which keeps the same titles and order.

Topics the modules do not treat (bearing stress, the factor of safety, statically indeterminate
axial members, thermal stress, combined loading, column buckling) are cited by topic only.

The owner takes the course in the summer term and has no syllabus yet. The topics are the ones a first
course covers. Check them against the syllabus when it arrives.

## What course material is here

`src/data/catalog.js` lists the units and their labs. Real parts (a shackle, a brace rod, a propane
cylinder, a steel column and others) keep their cited figures in `src/data/`, each with its source.

All numbers in the problems are generated. Worked cases use numbers computed for this bank and
cite the section their method comes from. No textbook example or problem number is copied or
invented.

## Notes

The notes in `src/notes/content/` are written for Flux. They cite Roylance by section through the
same map; `scripts/notes-check.mjs` fails on a citation the map does not give.

## Instructor material

None. No instructor notes, slides, homework or exams are in this folder.

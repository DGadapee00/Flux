# EML 3100: match the Spring 2027 syllabus

Status: approved by the owner on 29 Dec 2026, starting with Units 1 to 3.

## Why

The owner takes EML 3100 in Spring 2027. The syllabus is out. It follows Çengel, Boles and Kanoğlu, 10th
edition, one chapter to a unit: Intro, Energy, Properties, Closed systems, Control volumes, Second law,
Entropy. A first pass split the old five units into seven and stopped there.

- Units 1 and 2 are stubs: under 400 words of notes each, and 6 and 9 problems. The lessons they need
  are still in Units 3 and 4. `notes-check` skipped both units, so nothing failed.
- Drills is a second practice system in its own window. Nothing done there is kept. Its button pushes
  the problem count out of the header.
- The Stirling lab is a flat graph in the older layout, with no engine in it.
- Learning outcomes 1 and 3 name English units. The notes print no English table.
- The practice exam covers one unit. The course's exams come after chapters 3, 5 and 7.

## Goals

1. Each unit's notes, labs and practice teach the chapter the class is on, in the class's order.
2. One practice system, one look.
3. Every lab shows the real thing beside its graph.
4. A practice exam for each exam in the class.

**Not goals:** a new practice engine, or Thermodynamics II material.

**This fails if** a unit only looks aligned, if saved progress is lost, or if a new picture is
decoration that no number drives.

## Approaches

- **Patch the first pass.** Quicker. Units 1 and 2 stay thin and Drills stays separate.
- **Move each lesson to its chapter, fill the gaps, then redo the weak labs.** Chosen.

## Stages

1. **Units 1 to 3**, in time for Exam I.
   - Unit 1 and Unit 2 get full notes and about 25 problems each.
   - Unit 3 loses the pressure lesson and gains English tables.
   - Drills folds into Practice. The exams for all four blocks are added.
   - The hot-water tank and the manometer's tank are drawn as real objects.
   - Units take the names the class uses.
2. **Units 4 and 5**, for Exam II: an air table with internal energy, a tank-filling lab, the quench.
3. **Units 6 and 7**, for Exam III: the Stirling engine rebuilt, project preparation, the statements of
   the second law, entropy balances, the claims, rest and wall labs, FE-style questions. The gas turbine
   moves to the end of Unit 6 and is marked as beyond the syllabus.

## Rules

- A problem keeps its id, so saved progress is kept.
- Replaced material goes to `docs/history/eml3100-refactor-2026-12/`. Nothing is deleted.
- Labs keep the scene standard in `2026-12-22-eml3100-refactor-design.md`.
- The syllabus file is not committed.
- The syllabus gives chapter titles only. The topic list inside each chapter is our reading of what a
  first course covers. It is checked against Canvas once the class starts.
- The syllabus prints fall 2026 dates, so the course cites session numbers.
- Which chapters an exam covers is read from its place in the schedule. The instructor decides.

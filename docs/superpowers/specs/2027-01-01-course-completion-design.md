# Finish the thin courses

The owner asked on 1 January 2027 for the rest of Stellar Astronomy, the other three astronomy courses,
and every course that is thin, in the old style or half rebuilt, to be brought up to standard.

## Which courses

| Group | Courses | What they lack |
|---|---|---|
| New | AST 3113, AST 3303, AST 3414 | Everything |
| Thin | AST 3204, MOD, QNT, NUC, EML 3015, EML 4140, EML 3101, EEL 3111, EGN 3203 | Units, notes, labs and practice |
| Older style | EGN 3311, MAC 2311, MAC 2313 | Notes, worked examples, labs you can handle, practice |
| Half rebuilt | EGN 3331 | Units 4 to 11, by its own design of 22 December |

Left alone: PHY 2048, PHY 2049, MAP 2302, EGN 3321, EML 3100 and EMA 3010, which are already at the
standard. STA 3032 is left alone too, because the owner no longer needs it. So are the projects. Two open pull requests (177 and 178) decide the future of Satellite and
Tank Dome, and the owner has chosen to leave the rocket page and its workbook as they are.

## The standard

It is the one MAP 2302, EMA 3010 and PHY 2048 were rebuilt to.

1. **Coverage.** The topics a usual one-semester course with that title teaches, in an order where
   nothing is used before it is taught. Five to eight units, unless the course has more already.
2. **Labs.** Two to four in each unit. Each shows one idea. You act on the real thing by hand and watch
   it answer, beside its graph. Two predictions each. A 3D lab needs a third axis that carries something.
   An open problem or prediction never shows its own answer.
3. **Notes.** Each section opens with a question, derives its result, and works at least one example with
   numbered steps about a real thing. It names the usual mistakes. Six or more examples in a unit open in
   a lab. Each unit says what its model leaves out, and lists sources that were opened and read.
4. **Practice.** At least 18 problems in a unit, from one step to several ideas together. At least a
   quarter are conceptual, a third have more than one part, and four are at the hardest level. Each has
   two hints, wrong answers explained, two named numeric mistakes, full steps, and values that are
   physically possible.
5. **Checks.** Every number is found by a second method. Tests run it on every scenario and many versions.

## How

One agent builds each course in its own working copy, one unit at a time. Shared lists are wired first,
so that no two agents touch the same file. A second agent, which did not write the course, then checks
it: facts against sources, answers worked afresh, and every page looked at.

Saved progress keeps working: unit, lab and problem ids do not change. What is replaced goes to
`docs/history/`.

## Approaches

- **A. Every course at once, each finished unit by unit (picked).** A course that stops early still has
  whole units.
- **B. One layer at a time across all courses: notes, then practice, then labs.** Examples and problems
  open in labs, so each would be wired twice.
- **C. One course at a time.** Easier to follow, and many times slower.

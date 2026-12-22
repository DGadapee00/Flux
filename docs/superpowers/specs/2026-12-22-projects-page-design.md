# Projects: one page that follows one part

**Status:** built on 22 December 2026. The page is `site/rocket/`. Its numbers are in
`packages/subjects/src/design/flange.js`, and `site/test/rocket.test.js` opens every lab link. The Fits
lab is not linked, because no size on this part is a fit.

## What it is for

The Projects group is four courses today: Satellite, Tank Dome, Bench and Design. Each has its own
units, notes and practice. Together they hold 48 labs, 114 problems and about 34,000 words. There is
no place that says how the pieces fit.

The owner's page "How a rocket gets built" does that. It takes one flange on a liquid oxygen line and
follows it from requirement to test. Every step has a reason, because the step before made it needed.

The plan is to make that page the front of Projects. A step that needs a number opens the lab that
works it out.

## The page

One part, ten steps, read from top to bottom. Each step has the same four things:

1. What the step decides, in one or two sentences.
2. The document it leaves behind, drawn for this part: the tree, the schematic, the drawing, the
   traveler, the inspection form.
3. One link to a lab, opened with this part's own numbers.
4. What goes wrong when the step is skipped.

| Step | What it leaves | Lab it opens |
|---|---|---|
| 1. What the part must do | Requirement and how it will be verified | Design: Verification |
| 2. Where it sits | Product tree, interface drawing, N² grid | none |
| 3. The fluid system | Schematic (P&ID) | Design: Valve, Orifice meter |
| 4. Pick a design | Trade table | Design: Decision |
| 5. Size it | Stress note, margin of safety | Design: Bolted joint. Tank Dome: Weld land sizing |
| 6. Draw it | Annotated drawing | Design: Fits, Stack-up, Position, Tolerance cost |
| 7. Release and change it | Revision and change order | none |
| 8. Make it and inspect it | Traveler, inspection form | Design: Capability. Tank Dome: Inspection capability |
| 9. When it is wrong | Nonconformance report and disposition | Tank Dome: Repair strength |
| 10. Prove it | Proof and leak test, vibration test, sensors | Tank Dome: Proof test. Satellite: Shake, Random vibration. Design: Strain bridge, Sampling |

The last section is the same path at student scale: what a university team keeps and what it drops.

It uses the courses' own type and colours, in light and dark. It works at 390 px with no table that
scrolls sideways.

## What stays and what goes

| Now | After |
|---|---|
| Design: 19 labs | The labs stay where they are. The page is the way in. Its unit list stays one click behind. |
| Tank Dome: 4 labs | All four labs are used by a step. The course home leaves the hub. |
| Satellite: 16 labs | Stays a course. Orbit, attitude, power and link belong to a satellite and not to a flange. |
| Bench: 9 labs, 5 units with no labs | Moves to `docs/history/`. Circuits I teaches the same ideas with more depth. |

- The hub's Projects group becomes two lines: the new page and Satellite.
- Nothing is deleted. Bench is archived whole, with a note that says how to bring it back.
- Saved progress is kept. The `bench` and `dome` stores stay in `site/src/backup.js`, so an old backup
  file still restores.
- Old links keep working. A link to a Bench page opens the hub.

## What is different from the original page

- Its numbers become a checked model. The bolt load, the margin and the proof pressure are worked out
  in `packages/subjects` and checked by a second method, as every lab is.
- The prompts to ask an assistant next are left out. `AGENTS.md` bars them from projects.
- Each source is opened and read again before it is cited.
- The part stays invented. No company, vehicle or person is named as its maker.

## A rule this changes

`AGENTS.md` says a project uses the normal course structure and that build methods belong in unit
notes. This page is not a unit. The rule needs one new sentence: the Projects front page follows one
part and links to labs, and it holds no practice of its own. The bans on the old project shell, the
brief controls and the option cards stay.

## Open pull requests

- **178** retires Bench and Tank Dome. This plan retires Bench too, and keeps the dome labs. If the
  plan goes ahead, 178 should be closed and not merged.
- **177** adds Satellite Units 7 to 17. It is separate. This plan neither needs it nor blocks it.

Both stay untouched until the owner says.

## Order

1. The checked numbers for the flange, with tests.
2. The page, with the ten steps and their drawings.
3. The hub lines, the redirects and the archive of Bench.
4. Checks: every step's link opens its lab with the part's numbers, an old backup restores, and
   screenshots at 390 and 1280 px in light and dark.

Each stage stops for review.

## Decided by the owner, 22 December 2026

1. Satellite stays as its own line.
2. Bench goes, archived whole as above.
3. The part stays a rocket flange.

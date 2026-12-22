# Electronics on the bench, archived December 2026

A course of nine labs and five units with no labs. Circuit Analysis I teaches the same ideas with
more depth, so the owner retired it on 22 December 2026. The reason is in
`docs/superpowers/specs/2026-12-22-projects-page-design.md`. Nothing here is built or tested.

- `course/` is the whole course as it was.
- Its circuit solver, `packages/subjects/src/em/breadboard.js`, stays in the library with its test.
- Its saved progress stays in the browser and in the backup file. `site/src/backup.js` keeps the store.
- `site/public/bench/index.html` sends an old link to the hub.

## To bring it back

1. Move `course/` to `courses/bench/` and run `npm install`.
2. Follow "Add a course" in `AGENTS.md`. Delete `site/public/bench/` and use the course's own store
   in `site/src/backup.js`.

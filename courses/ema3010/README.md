# EMA 3010 Materials Science

The materials course's app, on the engineering shell. The hub lists it under Mechanics, before
Mechanics of Materials. It has six units, 18 labs, notes with worked examples, and 178 problems.

Unit 1 is bonding and structure: two atoms under their own energy curve (`bond`), a solid cell you can turn and cut
with planes (`crystal`), and a beam turning on layers of atoms (`xrd`).

Unit 2 is defects and diffusion: how many sites a crystal leaves empty (`vacancy`), and carbon soaking into steel
over depth and time (`diffusion`).

Unit 3 is strength: slabs of a crystal sliding (`slip`), copper pulled, drawn and heated (`coldwork`), and grain size
(`grain`). Its id is `u6`, because it was split from unit 2 and the older units kept their ids for saved progress.

Unit 4 is phases and heat treatment: the copper–nickel lens (`lever`), lead and tin (`eutectic`), one steel's
cooling path (`steel`) and the end-quenched bar (`jominy`). Its id is `u3`.

Unit 5 is failure: a crack in a plate and the pull that makes it run (`griffith`), a crack that grows with every load
and the time there is to find it (`paris`), and a hot blade that creeps towards its casing (`creep`). Its id is `u4`.

Unit 6 is polymers, composites and corrosion: chains that slide when warm, and a window that does not (`chains`), a block
of fibres you can turn (`composite`), and steel joined to copper under water (`couple`). It ends with choosing a material,
which has no lab. The old window lab, `pane`, is part of `chains`, and a link to it opens that lab.

All six units were rebuilt in December 2026 to the design in
`docs/superpowers/specs/2026-12-27-ema3010-refactor-design.md`. What they replaced is in
`docs/history/ema3010-refactor-2026-12/`.

## Where things are

| Path | What it holds |
|---|---|
| `packages/subjects/src/matsci/` | The formulas, each with its second method |
| `src/labs/` | One file for each lab. `predictions.js` holds the questions asked before a lab |
| `src/scene/` | What the scene labs share: the lab contract, the crystal cell and the drawn section |
| `src/notes/content/` | The notes, one page for each unit. `setups/` holds the lab setups they link to |
| `src/problems/bank/`, `src/problems/coaching/` | The problems and their named mistakes |
| `src/data/catalog.js` | The units, their order and their labs |

`define.js`, `define2d.js`, `diagram.js` and `widgets.js` in `src/labs/` are what `npm run new-lab` builds on.
No lab uses them now.

## Checks

| Command | What it does |
|---|---|
| `npm test -w @flux/ema3010` | Checks each lab against a second method on every scenario and slider stop, then the problems, notes, figures, links and hidden answers |
| `npm run scenes -w @flux/ema3010` | Opens the labs in a browser, and looks for answers shown too early and labels that overlap |
| `npm run layout -w @flux/ema3010` | Looks at every lab and scenario at two sizes, and for formulas in the notes wider than a phone |
| `npm run figures -w @flux/ema3010` | Draws the notes' figures from the models |

The two browser checks need the dev server: `npm run dev -w @flux/ema3010` (port 5188). Set `LAYOUT_URL` to its
address for `layout`.

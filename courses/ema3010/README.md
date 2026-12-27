# EMA 3010 Materials Science

The materials course's app, on the engineering shell. It was copied from EGN 3203's wiring to give
the map's materials science lane its labs. It is built into the site and listed under Mechanics in
the hub, before Mechanics of Materials.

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

All six units are rebuilt to the design in `docs/superpowers/specs/2026-12-27-ema3010-refactor-design.md`.

The math is in `packages/subjects/src/matsci/`. Each lab checks its closed form against a
second method on every scenario and slider stop (`npm test -w @flux/ema3010`).

Run the dev server with `npm run dev -w @flux/ema3010` (port 5188).

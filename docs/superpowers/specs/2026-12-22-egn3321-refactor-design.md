# EGN 3321 refactor: motion you can take hold of

Status: agreed. The owner asked on 22 Dec 2026 for Dynamics to get the standard of MAP 2302 and
EML 3100. Units 1, 2 and 3 are built. Unit 4 is next.

## What the review covered

All 34 labs were looked at on a computer. All 128 practice statements were read. The notes were checked
by section and by the subject of every worked example, and five sections were read in full. The rest of
each unit's notes is read when that unit is worked on.

## What it found

**What is good.** The notes. Each result is derived, each section has several worked examples, 236 in
all, and the common-mistake boxes put a number on the mistake. The physics library is large and is
checked two ways. This course needs far less rewriting than Thermodynamics did.

**What falls short of PHY 2049:**

- **Labs.** All 34 are flat, and nearly all have one layout: a small sketch above a graph. The moving
  thing is the smaller half. You change it with sliders, not by hand. Several sketches are a few thin
  lines: the inertia lab is one bar.
- **Labels run into the drawing** in the highway, pulley, impact, collar and race labs.
- **Eight labs are applications added at the end of a unit:** train, highway, helmet, stopping, bike,
  elevator, wheelchair and bat. Each repeats its unit's idea with other numbers. The facts are cited and
  useful. A separate lab for each is clutter.
- **Three topics have no lab of their own:** projectiles, the vertical loop (a scenario inside the
  banked curve), and whether a crate slides or tips.
- **Practice.** 128 problems against 301 in PHY 2049. Only 23 are at the hardest level. About 30 are
  about a real thing. The rest are blocks, collars, bars and particles.

## Goals

1. Every lab meets MAP's lab standard, the nine rules in `2026-12-21-map2302-refactor-design.md`.
2. You act on the body itself: throw it, tilt it, push it, turn the crank.
3. The eight applications move to the section whose idea they use, as examples and practice.
4. Practice grows to at least 200 problems, 25 in each unit, with more that chain two ideas.

**Not goals:** a new practice engine, three-dimensional rigid bodies, vibrations (MAP teaches them), or
the two sections `CONVENTIONS.md` leaves out.

**This fails if** a lab turns in 3D for show, a free-body diagram gets harder to read, or the notes lose
derivations or examples that already work.

## The labs: 34 become 29

Eight are 3D, because the third axis carries a quantity. The rest stay flat. A link to a retired lab
opens the lab that took it over.

### Unit 1: particle kinematics

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Motion graphs (`rectilinear`) | Rebuild. Takes in the train. | Pull the velocity curve and the body follows. The area under it is the distance. | Flat |
| Projectile (`projectile`) | New | Throw it by hand. Its path stands in space with time as the third axis. | The path, or height against time |
| Path (`path-nt`) | Rebuild | Drive a road. Its height is the speed. The turning part and the speeding part of the acceleration ride along. | The road, or speed along it |
| Polar (`polar`) | Rebuild | A radar gun follows a car. A collar slides on a turning arm. | Flat |
| Relative motion (`relative`) | Rebuild | Two paths rising through time. Ride with A and its path stands upright. The closest approach shows. | The map, or distance against time |

### Unit 2: force and acceleration

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Block on a slope (`fma`) | Rebuild | Tilt the slope. Friction grows to match, then lets go. | Flat |
| Pulleys (`pulleys`) | Rebuild. Takes in the hanging masses. | Pull a load. The rope keeps its length and shares its tension. | Flat |
| Drag (`drag`) | Rebuild | Two bodies fall side by side, one with air. | Flat |
| Banked curve (`curve`) | Rebuild. Takes in the highway. | Friction needed, as a landscape over speed and bank angle. The safe band is a valley. | Map of safe speeds, or friction against speed |
| Vertical loop (`loop`) | Split from `curve` | Release a car at any height. It stays on, or leaves and falls. | Flat |

### Unit 3: impulse and momentum

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Impulse (`impulse`) | Rebuild. Takes in the helmet. | Squash the force pulse. Its area stays and its peak changes. | Flat |
| Impact (`impact`) | Rebuild | Aim one puck at another on an air table. The mass centre does not notice. | Flat |
| Rocket (`rocket`) | Rebuild | Burn, drop a stage, burn again. | Flat |

### Unit 4: work and energy

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Spring and collar (`collar`) | Rebuild. Takes in stopping distance. | Pull it back and let go. It moves under its energy line. Friction tips the line down. | Flat |
| Paths (`paths`) | Rebuild | Potential energy as a landscape. Draw your own route from A to B. | The map, or energy along the route |

### Unit 5: rigid-body kinematics

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Instantaneous centre (`ic`) | Rebuild | Move a ladder, a wheel or a four-bar. Speed stands above the body as a cone, and its tip is the centre. | The mechanism, or speed along the body |
| Slider-crank (`slider-crank`) | Rebuild | Turn the crank. Its positions stack up along the crank angle. | The mechanism, or piston motion |
| Coriolis (`coriolis`) | Rebuild | Walk on a turntable. Watch from the ground, then from the turntable. | Flat |
| Rolling (`rolling`) | Rebuild | Roll the wheel by hand. Mark any point and see its path. | Flat |
| Gears (`gearbox`) | Rebuild. Takes in the bike. | Turn one gear. The teeth mesh and the rest follow. | Flat |

### Unit 6: rigid-body kinetics

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Moment of inertia (`inertia`) | Rebuild | Move the axis anywhere on the body. The inertia is a bowl whose lowest point is the mass centre. | The body, or the parallel-axis curve |
| Slide or tip (`tip-slide`) | New | Push a crate at any height. | Flat |
| Pinned bar (`pendulum`) | Rebuild | Swing it. The pin force draws its own curve round the pin. | Flat |
| Roll or slip (`roll-slip`) | Rebuild | Tilt the slope until the wheel cannot keep up. | Flat |

Retired: `hoist`. The elevator stays in the notes and practice.

### Unit 7: rigid-body energy

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Race (`race`) | Rebuild. Takes in the wheelchair. | Pick any two shapes and release them. Each shows its share of energy in the spin. | Flat |
| Rod in slots (`linkage`) | Rebuild | Lift it and let go, with or without a spring. | Flat |
| Tipping (`tipover`) | Rebuild | Shove a tall cabinet. It rocks back or goes over. | Flat |

### Unit 8: rigid-body momentum

| Lab | What happens | What you do and see | Turn it |
|---|---|---|---|
| Pull in (`spin`) | Rebuild | Pull the weights in. It spins up, and your arms do the work. | Flat |
| Strike (`strike`) | Rebuild. Takes in the bat. | Hit a hanging bar anywhere. The pin feels it, except at one point. | Flat |

## How it is built

- The scene parts in `packages/shells/scene/` are used as they are. Flat labs share one new canvas part
  for a body you can drag, with free-body and kinetic diagrams drawn beside it.
- The physics stays in `packages/subjects/src/mechanics/`. Each lab still computes its numbers two ways,
  and `labs-check` compares them on every scenario.
- A problem that asks for the same skill keeps its id, so saved progress is kept.
- Unit ids do not change. `u4` is still Unit 3 and `u3` is still Unit 4.
- Retired labs move to `docs/history/egn3321-refactor-2026-12/`. Nothing is deleted.
- `standard: false` stays. Only the owner changes it.

## Order

1. **Unit 1**, with the shared drag part. Stop for review.
2. **Units 2 to 8**, in the order the course teaches them, each with its own review stop.
3. **Clean up.** README, provenance and a last pass over the course.

Each stage is pushed to the working branch. Nothing goes to `main` until the owner says so.

## Checks for each stage

The same as MAP and Thermodynamics: the whole test suite and build, `raw.mjs`, the course's browser
checks, no overlapping labels at 390 and 1280 px, no problem that shows its answer before it is solved,
and screenshots that are looked at.

## Calls made here, for the owner to check

1. **The eight application labs go.** Their cited facts stay in the notes and practice.
2. **The notes are edited, not rewritten.**
3. **Coverage stays as it is.** It has not been checked against a syllabus for the coming term.

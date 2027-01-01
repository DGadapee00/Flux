# Nuclear Physics: eight units

Status: in progress.

## What was there

Four units with one small lab each, 15 problems and 24 KB of notes, generated in one pass with Modern Physics and
Quantum Mechanics. The labs were single charts with sliders. The notes did not derive anything. The old files are in
`docs/history/nuclear-2027-01/`.

## The units

Ids `u1` to `u4`, the labs `binding`, `decay`, `attenuation` and `counting`, and the 15 problem ids are in saved
progress. They keep their meaning, so new topics come after them or beside them. Nothing is used before it is taught.

| Unit | Labs |
|---|---|
| 1 The nucleus | Measure its size (`probe`), Mass defect (`binding`), Pull one out (`pull`) |
| 2 Radioactive decay | Decay and activity (`decay`), Parent and daughter (`chain`), Through the wall (`alpha`), The missing energy (`beta`) |
| 3 Radiation in matter | Stop a proton (`range`), Bounce a photon (`compton`), Through a wall (`attenuation`) |
| 4 Counting and dose | Signal and background (`counting`), Blind for a moment (`deadtime`), Step back (`dose`) |
| 5 Nuclear models | Build a nucleus (`drop`), Down the valley (`valley`), Fill the shells (`shells`) |
| 6 Reactions and neutrons | Will it go? (`threshold`), Slow a neutron (`moderate`), Cook a target (`activate`) |
| 7 Fission and reactors | Split a nucleus (`split`), Hold it steady (`reactor`), After shutdown (`afterheat`) |
| 8 Fusion and particles | The Gamow peak (`gamow`), Light a plasma (`lawson`), Build a particle (`quarks`) |

## Decisions

- **Real nuclides.** One table of atomic masses feeds the labs, the problems and the notes. The tests check it
  against measured decay energies.
- **One bench for the labs** (`src/labs/make.js`). A lab lists its sliders, menus and scenarios, draws the thing itself
  beside its graph, and names what can be dragged. Every word it paints is recorded, so a script can find two that touch.
- **Flat drawings.** No lab has a third axis that would carry anything.
- **Models last, not second.** The liquid drop and the shells explain facts that the student has met by then:
  the curve of binding energy, magic numbers, the valley, and which way a nucleus decays.
- **Energy, medicine and safety only.** Fission is taught as fuel, heat, control and shutdown. Nothing on weapons.

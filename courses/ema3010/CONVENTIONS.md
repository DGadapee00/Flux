# EMA 3010 conventions

- Answers print three significant figures, four when the leading digit is 1
  (`src/problems/engine.js`).
- Bond energies are in eV, lengths in ångströms, forces in eV/Å, stiffness in eV/Å² and N/m.
- A positive force pushes the two atoms apart.
- A drawn section's areas are the computed shares. Its shapes are chosen, and the page says so.
- Austenite and liquid, which have not changed yet, are red. α and pearlite are blue, β and bainite green,
  martensite grey. The yellow dot is what you drag.
- Problem text carries the unit of each number it prints. `problems-check` looks for it.
- The notes' figures come from `npm run figures`, which draws them from the models. Do not edit the SVG by hand.
- ke² = 14.40 eV·Å.

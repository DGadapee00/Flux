# EMA 3010 conventions

- Answers print three significant figures, four when the leading digit is 1
  (`src/problems/engine.js`).
- Bond energies are in eV, lengths in ångströms, forces in eV/Å, stiffness in eV/Å² and N/m.
- A positive force pushes the two atoms apart.
- Miller indices are written with spaces, (1 1 1), and directions in square brackets, [1 1 0]. In the picture a₁ points
  toward you, a₂ right and a₃ up.
- In a crystal, corner atoms are blue and the atoms between are gold. They are the same element.
- X-ray angles are 2θ, for a wavelength of 0.15406 nm.
- A drawn section's areas are the computed shares. Its shapes are chosen, and the page says so.
- Austenite and liquid, which have not changed yet, are red. α and pearlite are blue, β and bainite green,
  martensite grey. The yellow dot is what you drag.
- Problem text carries the unit of each number it prints. `problems-check` looks for it.
- The notes' figures come from `npm run figures`, which draws them from the models. Do not edit the SVG by hand.
- ke² = 14.40 eV·Å.
- A displayed equation fits a phone 390 px wide. Break a longer one with `gathered` or `aligned`. `layout` checks it.
- With a problem open or "Work it first" on, a lab hides its answers. Mark what the student is told with `given: true`.
- A problem that works backwards opens no lab.
- Unit ids do not follow the order: strength is `u6` and shown as Unit 3. Text uses the number shown.
- An old lab's link opens the lab that took it in: `RETIRED` in `src/engine/router.js`.

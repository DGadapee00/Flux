# MAP 2302 provenance

This course contains original Units 1–4 notes, problem templates and labs, and a four-unit catalog. It was copied from the course-neutral math starter,
not another real course. No source wording, problem statements, figures or PDFs ship.

1. MIT OCW 18.03SC Differential Equations, Fall 2011, CC BY-NC-SA 4.0:
   https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/ . Its session
   sequence determines coverage/order. The ignored reference cache is not shipped.
2. Dalton selected Lebl on 1 Nov 2026 (D38). Notes on Diffy Qs, author's page
   https://www.jirka.org/diffyqs/ offers CC BY-SA 4.0 or CC BY-NC-SA 4.0. Trench,
   Elementary Differential Equations, Trinity https://digitalcommons.trinity.edu/mono/8/ ,
   CC BY-NC-SA 3.0 Unported. Licences checked 1 Nov 2026; metadata/section references only.
   Problems and explanations are written fresh; cited worked cases reproduce printed formulas or answers. Qualitative cases identify properties of those formulas.
3. On 4 Nov 2026 Dalton shared the UNF MAP 2302 course schedule, which follows Nagle, Saff
   and Snider, Fundamentals of Differential Equations, 9th ed. (Pearson, 2018). Only its section
   numbers are recorded, in `src/data/syllabus.js`, with our own short titles. No text,
   problems or figures from the book, and no class dates, are copied.
4. The UNF supplement (Unit 1 §§11–13, Unit 2 §§10–13, Unit 3 §12, and the labs
   exact-substitution, first-order-models, cauchy-euler and higher-order) was written fresh. Its worked examples were derived by hand and each is
   checked by RK4 or quadrature. Its problem cases reproduce those notes examples, not printed
   source answers. The Lebl section numbers it cites (§§1.4, 1.5, 1.8, 2.1, 2.3, 2.5, 6.1)
   have not been opened against the book yet: the session that wrote them had no network
   access to jirka.org. Confirm them before setting a `checked` date.

5. The Unit 2 situations of December 2026 are our own: the washing machine, the door, the pipe wall,
   the rail and the loaded beam. Their masses, stiffnesses, pressures and loads are chosen inputs in
   ordinary engineering ranges, not data from a product or a standard.

6. The Unit 1 situations of December 2026 are our own: the draining tank, the fishery, the steel part,
   the store and the building, the heated plate, the rinse tanks, the boat and the skydiver. Their numbers
   are chosen inputs in ordinary ranges. Three come from pages that were read on 21 Dec 2026, and the
   notes link to them: the 0.65 for a jet (Wikipedia, Torricelli's law), the 5.8 m/s rate of descent
   (T-11 parachute) and the slider that slows an opening (Parachute). Free fall near 200 km/h is from
   Wikipedia, Parachuting. The fishery describes no real stock.

7. The Unit 3 situations of December 2026 are our own: the motor drive and its coil, the machine
   shaken at its third harmonic, the hammer tap, the temperature probe, the heater on a timer and the
   loaded motor. Their voltages, masses, rates and times are chosen inputs in ordinary ranges, not
   data from a product. The 60 kHz carrier is NIST's. The tuner's L, R and signal are chosen. The
   `laplace-rules` lab is archived in `docs/history/map2302-refactor-2026-12/`.

8. The Unit 4 situations of December 2026 are our own: the rinse tanks (from Unit 1), the two-storey
   frame, the balancing robot, the predators and prey, the pendulum in air, the tower clock and the shaken
   pair. Their masses, stiffnesses, rates, drag, friction and pushes are chosen inputs, not data from a
   building, a product or a field study. The clock's 2 s beat and 4.4 m overall length are Parliament's,
   cited since the first version of the unit. That page could not be reopened on 22 Dec 2026, because
   the site refuses automated readers. Wikipedia's Pendulum clock page was read that day. It gives the
   same beat and a length of 4 m. It does not give the 4.4 m. The `limit-cycle` lab is archived in
   `docs/history/map2302-refactor-2026-12/`.

Three labs use published numbers: the Eibach ERS spring rate, NIST's WWVB carrier and Parliament's
clock facts. The first is in `src/data/devices.js` and the last in `src/data/clock.js`. The labs draw
simple shapes of our own. No product image is copied.

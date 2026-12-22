/**
 * The picture beside the course list, one for each subject. Each is a capture of a lab, made by
 * `node site/scripts/plates.mjs`. The caption says what the lab shows, and links to it.
 * `whole` keeps the picture's sides on a tall screen, for one whose axes or labels reach them.
 */
export const PLATES = {
  physics: { src: 'plates/physics.jpg', course: 'phy2049', route: 'e3/potential', caption: 'Electric potential around a charge' },
  math: { src: 'plates/math.jpg', course: 'map2302', route: 'u2/oscillator', caption: 'A mass on a spring, losing energy', whole: true },
  mechanics: { src: 'plates/mechanics.jpg', course: 'statics', route: 'u1/vectors', caption: 'Two forces and their resultant' },
  stats: { src: 'plates/stats.jpg', course: 'sta3032', route: 'final/explore/power', caption: 'Two kinds of wrong decision', whole: true },
  thermal: { src: 'plates/thermal.jpg', course: 'eml3100', route: 'u1/phase', caption: 'Water, from liquid to vapour', whole: true },
  circuits: { src: 'plates/circuits.jpg', course: 'eel3111', route: 'u4/rlc', caption: 'A circuit rings, then settles', whole: true },
  projects: { src: 'plates/projects.jpg', course: 'dome', route: 'u1/lands', caption: 'A tank dome under pressure' },
};

export const plateHref = (plate) => `${plate.course}/#/${plate.course}/${plate.route}`;

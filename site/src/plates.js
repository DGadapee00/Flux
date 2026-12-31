/**
 * The picture beside the course list, one for each subject. Each is a capture of a lab, or of a
 * page's own picture when there is no `route`, made by
 * `node site/scripts/plates.mjs`. The caption says what the lab shows, and links to it.
 * `whole` keeps the picture's sides on a tall screen, for one whose axes or labels reach them.
 */
export const PLATES = {
  physics: { src: 'plates/physics.jpg', course: 'phy2049', route: 'e3/potential', caption: 'Electric potential around a charge' },
  astronomy: { src: 'plates/astronomy.jpg', course: 'ast3204', route: 'u1/color', caption: 'A star’s color and its spectrum', whole: true },
  math: { src: 'plates/math.jpg', course: 'map2302', route: 'u2/oscillator', caption: 'A mass on a spring, losing energy', whole: true },
  mechanics: { src: 'plates/mechanics.jpg', course: 'statics', route: 'u1/vectors', caption: 'Two forces and their resultant' },
  stats: { src: 'plates/stats.jpg', course: 'sta3032', route: 'final/explore/power', caption: 'Two kinds of wrong decision', whole: true },
  thermal: { src: 'plates/thermal.jpg', course: 'eml3100', route: 'u1/phase', caption: 'Water, from liquid to vapour', whole: true },
  circuits: { src: 'plates/circuits.jpg', course: 'eel3111', route: 'u4/rlc', caption: 'A circuit rings, then settles', whole: true },
  projects: { src: 'plates/projects.jpg', course: 'rocket', caption: 'A joint in a rocket’s oxygen line' },
};

export const plateHref = ({ course, route }) => (route ? `${course}/#/${course}/${route}` : `${course}/`);

/**
 * Course map. `labs` are built. `coming` is the rest of that unit, still to be written.
 *
 * Momentum comes before energy, as 8.01SC orders them (D29). The unit ids keep their old names so
 * stored progress and links still work: `u4` (impulse and momentum) is Unit 3, `u3` (work and
 * energy) is Unit 4. Order and the number shown (`n`) follow this array, not the id.
 */

export const EXAMS = [
  {
    id: 'u1',
    n: 1,
    title: 'Particle kinematics',
    chapters: '1, 12',
    date: 'Ch 12',
    labs: ['rectilinear', 'projectile', 'path-nt', 'polar', 'relative'],
    coming: [],
  },
  {
    id: 'u2',
    n: 2,
    title: 'Force and acceleration',
    chapters: '13',
    date: 'Ch 13',
    labs: ['fma', 'pulleys', 'drag', 'curve', 'loop'],
    coming: [],
  },
  {
    id: 'u4',
    n: 3,
    title: 'Impulse and momentum',
    chapters: '15',
    date: 'Ch 15',
    labs: ['impulse', 'impact', 'rocket', 'helmet'],
    coming: [],
  },
  {
    id: 'u3',
    n: 4,
    title: 'Work and energy',
    chapters: '14',
    date: 'Ch 14',
    labs: ['collar', 'paths', 'stopping'],
    coming: [],
  },
  {
    id: 'u5',
    n: 5,
    title: 'Rigid-body kinematics',
    chapters: '16',
    date: 'Ch 16',
    labs: ['ic', 'slider-crank', 'coriolis', 'rolling', 'gearbox', 'bike'],
    coming: [],
  },
  {
    id: 'u6',
    n: 6,
    title: 'Rigid-body kinetics',
    chapters: '17',
    date: 'Ch 17',
    labs: ['inertia', 'pendulum', 'roll-slip', 'hoist'],
    coming: [],
  },
  {
    id: 'u7',
    n: 7,
    title: 'Rigid-body energy',
    chapters: '18',
    date: 'Ch 18',
    labs: ['race', 'linkage', 'tipover', 'wheelchair'],
    coming: [],
  },
  {
    id: 'u8',
    n: 8,
    title: 'Rigid-body impulse and momentum',
    chapters: '19',
    date: 'Ch 19',
    labs: ['spin', 'strike', 'bat'],
    coming: [],
  },
];

export const LAB_META = {
  rectilinear: { id: 'rectilinear', exam: 'u1', title: 'Motion graphs' },
  projectile: { id: 'projectile', exam: 'u1', title: 'Projectile' },
  'path-nt': { id: 'path-nt', exam: 'u1', title: 'Path' },
  polar: { id: 'polar', exam: 'u1', title: 'Polar' },
  relative: { id: 'relative', exam: 'u1', title: 'Relative motion' },
  fma: { id: 'fma', exam: 'u2', title: 'Slope' },
  pulleys: { id: 'pulleys', exam: 'u2', title: 'Pulleys' },
  drag: { id: 'drag', exam: 'u2', title: 'Drag' },
  curve: { id: 'curve', exam: 'u2', title: 'Banked curve' },
  loop: { id: 'loop', exam: 'u2', title: 'Vertical loop' },
  collar: { id: 'collar', exam: 'u3', title: 'Collar' },
  paths: { id: 'paths', exam: 'u3', title: 'Paths' },
  impulse: { id: 'impulse', exam: 'u4', title: 'Impulse' },
  impact: { id: 'impact', exam: 'u4', title: 'Impact' },
  rocket: { id: 'rocket', exam: 'u4', title: 'Rocket' },
  helmet: { id: 'helmet', exam: 'u4', title: 'Helmet', app: true },
  ic: { id: 'ic', exam: 'u5', title: 'Centre' },
  'slider-crank': { id: 'slider-crank', exam: 'u5', title: 'Slider-crank' },
  coriolis: { id: 'coriolis', exam: 'u5', title: 'Coriolis' },
  rolling: { id: 'rolling', exam: 'u5', title: 'Rolling' },
  inertia: { id: 'inertia', exam: 'u6', title: 'Inertia' },
  pendulum: { id: 'pendulum', exam: 'u6', title: 'Pendulum' },
  'roll-slip': { id: 'roll-slip', exam: 'u6', title: 'Roll or slip' },
  race: { id: 'race', exam: 'u7', title: 'Race' },
  linkage: { id: 'linkage', exam: 'u7', title: 'Linkage' },
  stopping: { id: 'stopping', exam: 'u3', title: 'Stopping', app: true },
  gearbox: { id: 'gearbox', exam: 'u5', title: 'Gears' },
  bike: { id: 'bike', exam: 'u5', title: 'Bike', app: true },
  hoist: { id: 'hoist', exam: 'u6', title: 'Elevator', app: true },
  tipover: { id: 'tipover', exam: 'u7', title: 'Tip-over' },
  wheelchair: { id: 'wheelchair', exam: 'u7', title: 'Wheelchair', app: true },
  spin: { id: 'spin', exam: 'u8', title: 'Spin' },
  strike: { id: 'strike', exam: 'u8', title: 'Strike' },
  bat: { id: 'bat', exam: 'u8', title: 'Bat', app: true },
};

/** Labs that were folded into another. An old link opens the lab that took the idea over. */
export const MOVED = { train: 'rectilinear', highway: 'curve' };

export const CHAPTER_TITLES = {
  1: 'Units and significant figures',
  12: 'Kinematics of a particle',
  13: 'Kinetics of a particle: force and acceleration',
  14: 'Kinetics of a particle: work and energy',
  15: 'Kinetics of a particle: impulse and momentum',
  16: 'Planar kinematics of a rigid body',
  17: 'Planar kinetics of a rigid body: force and acceleration',
  18: 'Planar kinetics of a rigid body: work and energy',
  19: 'Planar kinetics of a rigid body: impulse and momentum',
};

export function examById(id) {
  return EXAMS.find((e) => e.id === id) || EXAMS[0];
}

export function examForLab(labId) {
  const meta = LAB_META[labId];
  return meta ? examById(meta.exam) : EXAMS[0];
}

export function examIndex(id) {
  const i = EXAMS.findIndex((e) => e.id === id);
  return i < 0 ? 0 : i;
}

export function examLabel(exam) {
  return exam ? `Unit ${exam.n}` : 'Unit';
}

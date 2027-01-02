/**
 * Course map for EML 3015 Fluids, one entry per unit. `labs` are built; `coming` is the rest of that
 * unit, still to be written. Units follow the map's EML 3015 path (map/paths/eml3015.js).
 */

export const EXAMS = [
  {
    id: 'u1',
    n: 1,
    title: 'Fluid properties, viscosity, and surface tension',
    chapters: '1.1–1.4',
    date: 'Unit 1',
    labs: ['viscosity', 'viscometer', 'capillary'],
    coming: [],
  },
  {
    id: 'u2',
    n: 2,
    title: 'Hydrostatics, gates, and buoyancy',
    chapters: '2.1–2.4',
    date: 'Unit 2',
    labs: ['manometer', 'gate', 'float', 'rigid-tank'],
    coming: [],
  },
  {
    id: 'u3',
    n: 3,
    title: 'Flow kinematics and control volumes',
    chapters: '3.1–3.4',
    date: 'Unit 3',
    labs: ['nozzle', 'continuity', 'transport', 'vane'],
    coming: [],
  },
  {
    id: 'u4',
    n: 4,
    title: 'Bernoulli, energy line, and flow measurement',
    chapters: '4.1–4.3',
    date: 'Unit 4',
    labs: ['bend', 'bernoulli', 'flowmeter'],
    coming: [],
  },
  {
    id: 'u5',
    n: 5,
    title: 'Dimensional analysis and similitude',
    chapters: '5.1–5.2',
    date: 'Unit 5',
    labs: ['pi-groups', 'model'],
    coming: [],
  },
  {
    id: 'u6',
    n: 6,
    title: 'Internal pipe flow and pumps',
    chapters: '6.1–6.4',
    date: 'Unit 6',
    labs: ['pipe', 'headloss', 'network', 'pump'],
    coming: [],
  },
  {
    id: 'u7',
    n: 7,
    title: 'Boundary layers, drag, and lift',
    chapters: '7.1–7.3',
    date: 'Unit 7',
    labs: ['layer', 'drag', 'airfoil'],
    coming: [],
  },
  {
    id: 'u8',
    n: 8,
    title: 'Open-channel and compressible flow',
    chapters: '8.1–8.2',
    date: 'Unit 8',
    labs: ['channel', 'choked'],
    coming: [],
  },
];

export const LAB_META = {
  viscosity: { id: 'viscosity', exam: 'u1', title: 'Viscosity' },
  viscometer: { id: 'viscometer', exam: 'u1', title: 'Viscometer & rheology' },
  manometer: { id: 'manometer', exam: 'u2', title: 'Manometer' },
  gate: { id: 'gate', exam: 'u2', title: 'Gate' },
  'rigid-tank': { id: 'rigid-tank', exam: 'u2', title: 'Accelerating tank' },
  nozzle: { id: 'nozzle', exam: 'u3', title: 'Nozzle' },
  bend: { id: 'bend', exam: 'u4', title: 'Bend' },
  bernoulli: { id: 'bernoulli', exam: 'u4', title: 'Bernoulli & EGL/HGL' },
  flowmeter: { id: 'flowmeter', exam: 'u4', title: 'Flow meters' },
  continuity: { id: 'continuity', exam: 'u3', title: 'Continuity' },
  transport: { id: 'transport', exam: 'u3', title: 'Transport' },
  vane: { id: 'vane', exam: 'u3', title: 'Vane' },
  pipe: { id: 'pipe', exam: 'u6', title: 'Pipe' },
  headloss: { id: 'headloss', exam: 'u6', title: 'Head loss' },
  network: { id: 'network', exam: 'u6', title: 'Network' },
  pump: { id: 'pump', exam: 'u6', title: 'Pump & system' },
  'pi-groups': { id: 'pi-groups', exam: 'u5', title: 'Buckingham Pi' },
  model: { id: 'model', exam: 'u5', title: 'Model' },
  layer: { id: 'layer', exam: 'u7', title: 'Boundary layer' },
  capillary: { id: 'capillary', exam: 'u1', title: 'Capillary' },
  float: { id: 'float', exam: 'u2', title: 'Floating' },
  drag: { id: 'drag', exam: 'u7', title: 'Drag' },
  airfoil: { id: 'airfoil', exam: 'u7', title: 'Airfoil & lift' },
  channel: { id: 'channel', exam: 'u8', title: 'Open channel' },
  choked: { id: 'choked', exam: 'u8', title: 'CD nozzle & shocks' },
};

export const CHAPTER_TITLES = {
  1.1: 'Viscosity and shear stress',
  1.2: 'Momentum diffusion',
  1.3: 'Rotating viscometers and rheology',
  1.4: 'Surface tension and capillarity',
  2.1: 'Hydrostatic pressure and manometers',
  2.2: 'Forces on submerged gates',
  2.3: 'Buoyancy and stability',
  2.4: 'Rigid-body acceleration and spin',
  3.1: 'Acceleration following a particle',
  3.2: 'Mass conservation on a CV',
  3.3: 'Reynolds transport theorem',
  3.4: 'Linear momentum and moving vanes',
  4.1: 'Euler across curved streamlines',
  4.2: 'Bernoulli, EGL/HGL, and cavitation',
  4.3: 'Flow measurement',
  5.1: 'Buckingham Pi and dimensional collapse',
  5.2: 'Dynamic similitude and model scaling',
  6.1: 'Laminar Poiseuille flow',
  6.2: 'Darcy-Weisbach head loss and Colebrook',
  6.3: 'Parallel pipes and networks',
  6.4: 'Pump curves, operating point, and NPSHa',
  7.1: 'Flat-plate boundary layers',
  7.2: 'Bluff-body drag and the drag crisis',
  7.3: 'Airfoil lift, induced drag, and stall',
  8.1: 'Open-channel flow and hydraulic jumps',
  8.2: 'Isentropic flow, choking, and normal shocks',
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

import u1 from './bank/u1.js';
import u2 from './bank/u2.js';
import u3 from './bank/u3.js';
import u4 from './bank/u4.js';
import u5 from './bank/u5.js';
import u6 from './bank/u6.js';
import u7 from './bank/u7.js';
import u8 from './bank/u8.js';
import { foldCoaching } from '@flux/shells/practice/coaching.js';
import { applyPrincipleTags } from '@flux/shells/practice/principles.js';
import coaching from './coaching/index.js';
import { PRINCIPLE_TAGS } from './principles.js';

export const PROBLEMS = foldCoaching(applyPrincipleTags([...u1, ...u2, ...u3, ...u4, ...u5, ...u6, ...u7, ...u8], PRINCIPLE_TAGS), coaching);

const byIdMap = new Map(PROBLEMS.map((p) => [p.id, p]));

export const problemById = (id) => byIdMap.get(id) || null;
export const problemsForExam = (examId) => PROBLEMS.filter((p) => p.exam === examId);
export const problemsForLab = (labId) => PROBLEMS.filter((p) => p.lab === labId);

export const CHAPTER_ORDER = ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3', '3.4', '4.1', '4.2', '4.3', '5.1', '5.2', '6.1', '6.2', '6.3', '6.4', '7.1', '7.2', '7.3', '8.1', '8.2'];

export const CHAPTER_TITLES = {
  '1.1': 'Viscosity and shear stress',
  '1.2': 'Momentum diffusion',
  '1.3': 'Rotating viscometers and rheology',
  '1.4': 'Surface tension and capillarity',
  '2.1': 'Hydrostatic pressure and manometers',
  '2.2': 'Forces on submerged gates',
  '2.3': 'Buoyancy and stability',
  '2.4': 'Rigid-body acceleration and spin',
  '3.1': 'Acceleration following a particle',
  '3.2': 'Mass conservation on a CV',
  '3.3': 'Reynolds transport theorem',
  '3.4': 'Linear momentum and moving vanes',
  '4.1': 'Euler across curved streamlines',
  '4.2': 'Bernoulli, EGL/HGL, and cavitation',
  '4.3': 'Flow measurement',
  '5.1': 'Buckingham Pi and dimensional collapse',
  '5.2': 'Dynamic similitude and model scaling',
  '6.1': 'Laminar Poiseuille flow',
  '6.2': 'Darcy-Weisbach head loss and Colebrook',
  '6.3': 'Parallel pipes and networks',
  '6.4': 'Pump curves, operating point, and NPSHa',
  '7.1': 'Flat-plate boundary layers',
  '7.2': 'Bluff-body drag and the drag crisis',
  '7.3': 'Airfoil lift, induced drag, and stall',
  '8.1': 'Open-channel flow and hydraulic jumps',
  '8.2': 'Isentropic flow, choking, and normal shocks',
};

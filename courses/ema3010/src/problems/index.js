import u1 from './bank/u1.js';
import u2 from './bank/u2.js';
import u3 from './bank/u3.js';
import u4 from './bank/u4.js';
import u5 from './bank/u5.js';
import u6 from './bank/u6.js';
import { foldCoaching } from '@flux/shells/practice/coaching.js';
import { applyPrincipleTags } from '@flux/shells/practice/principles.js';
import coaching from './coaching/index.js';
import { PRINCIPLE_TAGS } from './principles.js';

/*
 * Traps, wrong-option explanations and extra hints live beside the bank (src/problems/coaching/),
 * one file per unit, and are folded in here so the app and the checker see the same thing.
 */
export const PROBLEMS = foldCoaching(applyPrincipleTags([...u1, ...u2, ...u3, ...u4, ...u5, ...u6], PRINCIPLE_TAGS), coaching);

const byIdMap = new Map(PROBLEMS.map((p) => [p.id, p]));

export const problemById = (id) => byIdMap.get(id) || null;
export const problemsForExam = (examId) => PROBLEMS.filter((p) => p.exam === examId);
export const problemsForLab = (labId) => PROBLEMS.filter((p) => p.lab === labId);

export const CHAPTER_ORDER = ['1.1', '1.2', '1.3', '1.4', '1.5', '2.1', '2.2', '2.3', '2.4', '3.1', '3.2', '3.3', '3.4', '3.5', '4.1', '4.2', '4.3', '4.4', '4.5', '5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '6.1', '6.2', '6.3', '6.4', '6.5', '6.6'];

export const CHAPTER_TITLES = {
  '1.1': 'Bond energy',
  '1.2': 'Force and stiffness',
  '1.3': 'Packing atoms',
  '1.4': 'Planes and directions',
  '1.5': 'X-ray diffraction',
  '2.1': 'Empty sites',
  '2.2': 'Flux',
  '2.3': 'Soaking in',
  '2.4': 'Time and temperature',
  '3.1': 'Slip',
  '3.2': 'Dislocations',
  '3.3': 'Cold work',
  '3.4': 'Annealing',
  '3.5': 'Grain size',
  '4.1': 'Two phases and the lever rule',
  '4.2': 'Eutectics',
  '4.3': 'Iron and carbon',
  '4.4': 'Cooling paths',
  '4.5': 'Quenching a part',
  '5.1': 'The energy of a crack',
  '5.2': 'Toughness',
  '5.3': 'Fatigue life',
  '5.4': 'Crack growth and inspection',
  '5.5': 'Creep',
  '5.6': 'Creep life',
  '6.1': 'Chains and their lengths',
  '6.2': 'Softening',
  '6.3': 'Glass',
  '6.4': 'Composites',
  '6.5': 'Corrosion',
  '6.6': 'Choosing a material',
};

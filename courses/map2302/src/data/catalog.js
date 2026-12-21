import { CHAPTER_TITLES, chapterSpan } from '../problems/sequence.js';
// OCW 18.03SC Fall 2011 order; planned ids are not built labs.
export const EXAMS = [
  {
    "id": "u1",
    "n": 1,
    "title": "First-order equations",
    "chapters": chapterSpan(1),
    "date": null,
    "labs": ["slope-field","euler","phase-line","first-order-response","coffee","exact-substitution","first-order-models"],
    "coming": []
  },
  {
    "id": "u2",
    "n": 2,
    "title": "Second-order linear equations",
    "chapters": chapterSpan(2),
    "date": null,
    "labs": ["oscillator","resonance","suspension","rlc","cauchy-euler","higher-order"],
    "coming": []
  },
  {
    "id": "u3",
    "n": 3,
    "title": "Fourier series and Laplace transforms",
    "chapters": chapterSpan(3),
    "date": null,
    "labs": ["fourier","laplace","convolution","radio-tuner","laplace-rules"],
    "coming": []
  },
  {
    "id": "u4",
    "n": 4,
    "title": "First-order systems",
    "chapters": chapterSpan(4),
    "date": null,
    "labs": ["phase-portrait","normal-modes","linearize","limit-cycle","clock-pendulum"],
    "coming": []
  }
];
export const LAB_META = {
  'laplace-rules': { id: 'laplace-rules', exam: 'u3', title: 'Transform rules' },
  'higher-order': { id: 'higher-order', exam: 'u2', title: 'Rail on ballast' },
  'cauchy-euler': { id: 'cauchy-euler', exam: 'u2', title: 'Pipe wall' },
  'first-order-models': { id: 'first-order-models', exam: 'u1', title: 'Tanks, buildings and falls' },
  'exact-substitution': { id: 'exact-substitution', exam: 'u1', title: 'Exact and substitution' },
  'clock-pendulum': { id: 'clock-pendulum', exam: 'u4', title: 'Pendulum clock', app: true },
  'limit-cycle': { id: 'limit-cycle', exam: 'u4', title: 'Attracting cycles' },
  linearize: { id: 'linearize', exam: 'u4', title: 'Linearization limits' },
  'normal-modes': { id: 'normal-modes', exam: 'u4', title: 'Coupled normal modes' },
  'phase-portrait': { id: 'phase-portrait', exam: 'u4', title: 'Linear phase portrait' },
  'radio-tuner': { id: 'radio-tuner', exam: 'u3', title: 'Radio clock tuner', app: true },
  convolution: { id: 'convolution', exam: 'u3', title: 'Convolution memory' },
  laplace: { id: 'laplace', exam: 'u3', title: 'Steps, impulses and poles' },
  fourier: { id: 'fourier', exam: 'u3', title: 'Fourier synthesis' },
  rlc: { id: 'rlc', exam: 'u2', title: 'Series circuit' },
  suspension: { id: 'suspension', exam: 'u2', title: 'Car suspension', app: true },
  resonance: { id: 'resonance', exam: 'u2', title: 'Machine on a mount' },
  oscillator: { id: 'oscillator', exam: 'u2', title: 'Mass on a spring' },
  coffee: { id: 'coffee', exam: 'u1', title: 'Cooling coffee', app: true },
  'first-order-response': { id: 'first-order-response', exam: 'u1', title: 'First-order response' },
  'phase-line': { id: 'phase-line', exam: 'u1', title: 'Phase line' },
  euler: { id: 'euler', exam: 'u1', title: 'Euler steps' },
  'slope-field': { id: 'slope-field', exam: 'u1', title: 'Slope field' },};
/** Labs that were retired, and the lab that took over the topic. Old links still open something. */
export const RETIRED = { variation: 'resonance' };
export { CHAPTER_TITLES };
export function examById(id){return EXAMS.find(e=>e.id===id)||EXAMS[0];}
export function examForLab(){return EXAMS[0];}
export function examIndex(id){return Math.max(0,EXAMS.findIndex(e=>e.id===id));}
export function examLabel(exam){return exam?`Unit ${exam.n}`:'Unit';}

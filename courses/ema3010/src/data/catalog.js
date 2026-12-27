/**
 * Course map for EMA 3010 Materials Science, one entry per unit. `labs` are built; `coming` is the
 * rest of that unit, still to be written. `id` never changes, because saved progress and links use it. `n` is the
 * number shown. Strength came third in the order after the others had their ids, so it is `u6`.
 */

export const EXAMS = [
  {
    id: 'u1',
    n: 1,
    title: 'Bonding and structure',
    chapters: '1.1–1.5',
    date: 'Unit 1',
    labs: ['bond', 'crystal', 'xrd'],
    coming: [],
  },
  {
    id: 'u2',
    n: 2,
    title: 'Defects and diffusion',
    chapters: '2.1–2.4',
    date: 'Unit 2',
    labs: ['vacancy', 'diffusion'],
    coming: [],
  },
  {
    id: 'u6',
    n: 3,
    title: 'Strength',
    chapters: '3.1–3.5',
    date: 'Unit 3',
    labs: ['slip', 'coldwork', 'grain'],
    coming: [],
  },
  {
    id: 'u3',
    n: 4,
    title: 'Phases and heat treatment',
    chapters: '4.1–4.5',
    date: 'Unit 4',
    labs: ['lever', 'eutectic', 'steel', 'jominy'],
    coming: [],
  },
  {
    id: 'u4',
    n: 5,
    title: 'Failure',
    chapters: '5.1–5.6',
    date: 'Unit 5',
    labs: ['griffith', 'paris', 'creep'],
    coming: [],
  },
  {
    id: 'u5',
    n: 6,
    title: 'Polymers, composites and corrosion',
    chapters: '6.1–6.6',
    date: 'Unit 6',
    labs: ['chains', 'composite', 'couple'],
    coming: [],
  },
];

export const LAB_META = {
  bond: { id: 'bond', exam: 'u1', title: 'Bond' },
  crystal: { id: 'crystal', exam: 'u1', title: 'Crystal' },
  vacancy: { id: 'vacancy', exam: 'u2', title: 'Vacancy' },
  diffusion: { id: 'diffusion', exam: 'u2', title: 'Diffusion' },
  slip: { id: 'slip', exam: 'u6', title: 'Slip' },
  coldwork: { id: 'coldwork', exam: 'u6', title: 'Cold work' },
  lever: { id: 'lever', exam: 'u3', title: 'Lever' },
  eutectic: { id: 'eutectic', exam: 'u3', title: 'Eutectic' },
  steel: { id: 'steel', exam: 'u3', title: 'Steel' },
  xrd: { id: 'xrd', exam: 'u1', title: 'X-ray' },
  grain: { id: 'grain', exam: 'u6', title: 'Grain size' },
  jominy: { id: 'jominy', exam: 'u3', title: 'End quench' },
  griffith: { id: 'griffith', exam: 'u4', title: 'Crack' },
  paris: { id: 'paris', exam: 'u4', title: 'Fatigue' },
  creep: { id: 'creep', exam: 'u4', title: 'Creep' },
  chains: { id: 'chains', exam: 'u5', title: 'Chains' },
  composite: { id: 'composite', exam: 'u5', title: 'Composite' },
  couple: { id: 'couple', exam: 'u5', title: 'Galvanic' },
};

export const CHAPTER_TITLES = {
  1: 'Bonding and structure',
  2: 'Defects and diffusion',
  3: 'Strength',
  4: 'Phases and heat treatment',
  5: 'Failure',
  6: 'Polymers, composites and corrosion',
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

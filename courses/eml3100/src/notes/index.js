/**
 * Notes, one file per unit. Flux writes the text; citations come from src/data/textbook.js.
 * Math is \( \) and \[ \]. A dollar sign is not a delimiter in these files.
 */
import { fillTables } from './tables.js';

export const NOTES = {
  intro: {
    exam: 'intro', title: 'Introduction and basic concepts', chapters: '1',
    file: 'intro.html',
    load: () => import('./content/intro.html?raw').then((m) => m.default),
    sections: [
      { id: 's1', n: 1, title: 'Systems and boundaries', lab: null, ch: ['1'], topics: ['systems'], home: true },
      { id: 's2', n: 2, title: 'Properties, states and processes', lab: null, ch: ['1'], topics: ['state'] },
      { id: 's3', n: 3, title: 'Units in two systems', lab: null, ch: ['1'], topics: ['units'] },
      { id: 's4', n: 4, title: 'Temperature and the zeroth law', lab: null, ch: ['1'], topics: ['temperature'] },
      { id: 's5', n: 5, title: 'Pressure, gauge and absolute', lab: null, ch: ['1'], topics: ['pressure'] },
      { id: 's6', n: 6, title: 'Manometers and barometers', lab: 'manometer', ch: ['1'], topics: ['manometer'] },
      { id: 's7', n: 7, title: 'Formula sheet', lab: null, ch: [] },
    ],
  },
  energy: {
    exam: 'energy', title: 'Energy, energy transfer and energy analysis', chapters: '2',
    file: 'energy.html',
    load: () => import('./content/energy.html?raw').then((m) => m.default),
    sections: [
      { id: 's1', n: 1, title: 'Forms of energy', lab: null, ch: ['2'], topics: ['energy-forms'], home: true },
      { id: 's2', n: 2, title: 'Mechanical energy of a fluid', lab: null, ch: ['2'], topics: ['mechanical-energy'] },
      { id: 's3', n: 3, title: 'Heat', lab: null, ch: ['2'], topics: ['heat-modes'] },
      { id: 's4', n: 4, title: 'Work and power', lab: null, ch: ['2'], topics: ['power'] },
      { id: 's5', n: 5, title: 'The first law', lab: 'balance', ch: ['2'], topics: ['first-law'] },
      { id: 's6', n: 6, title: 'Efficiency', lab: null, ch: ['2'], topics: ['device-efficiency'] },
      { id: 's7', n: 7, title: 'Formula sheet', lab: null, ch: [] },
    ],
  },
  u1: {
    exam: 'u1',
    title: 'Pure substances and ideal gases',
    chapters: '3',
    file: 'u1-properties.html',
    load: () => import('./content/u1-properties.html?raw').then((m) => fillTables(m.default)),
    sections: [
      { id: 's1', n: 1, title: 'Pure substances and phases', lab: 'phase', ch: ['3'], topics: ['phase'], home: true },
      { id: 's2', n: 2, title: 'The saturation dome', lab: 'phase', ch: ['3'], topics: ['quality'] },
      { id: 's3', n: 3, title: 'Reading property tables', lab: 'phase', ch: ['3'], topics: ['tables', 'interpolation', 'superheated'] },
      { id: 's4', n: 4, title: 'The ideal-gas law', lab: null, ch: ['3'], topics: ['ideal-gas', 'english'] },
      { id: 's5', n: 5, title: 'When is a gas ideal?', lab: 'real-gas', ch: ['3'], topics: ['compressibility'] },
      { id: 's6', n: 6, title: 'Formula sheet', lab: null, ch: [] },
      { id: 's7', n: 7, title: 'Property tables', lab: null, ch: [] },
    ],
  },
  u2: {
    exam: 'u2',
    title: 'First law for closed systems',
    chapters: '4',
    file: 'u2-first-law.html',
    load: () => import('./content/u2-first-law.html?raw').then((m) => fillTables(m.default)),
    sections: [
      { id: 's1', n: 1, title: 'The balance for a closed system', lab: null, ch: ['4'], topics: ['first-law'] },
      { id: 's2', n: 2, title: 'Boundary work', lab: 'piston', ch: ['4'], topics: ['boundary-work'], home: true },
      { id: 's3', n: 3, title: 'Polytropic processes', lab: 'piston', ch: ['4'], topics: ['polytropic'] },
      { id: 's4', n: 4, title: 'Internal energy and specific heats', lab: 'piston', ch: ['4'], topics: ['specific-heats'] },
      { id: 's7', n: 5, title: 'Solids and liquids', lab: 'quench', ch: ['4'], topics: ['solids-liquids'] },
      { id: 's5', n: 6, title: 'The first law with steam', lab: 'piston', ch: ['4'], topics: ['first-law', 'superheated'] },
      { id: 's6', n: 7, title: 'Formula sheet', lab: null, ch: [] },
      { id: 's8', n: 8, title: 'Gas tables', lab: null, ch: [] },
    ],
  },
  u3: {
    exam: 'u3',
    title: 'Control volumes: mass and energy',
    chapters: '5',
    file: 'u3-control-volumes.html',
    load: () => import('./content/u3-control-volumes.html?raw').then((m) => m.default),
    sections: [
      { id: 's1', n: 1, title: 'Control volumes and the mass balance', lab: 'nozzle', ch: ['5'], topics: ['mass-flow'] },
      { id: 's2', n: 2, title: 'The steady-flow energy equation', lab: 'devices', ch: ['5'], topics: ['control-volume'], home: true },
      { id: 's3', n: 3, title: 'Turbines, compressors and pumps', lab: 'devices', ch: ['5'], topics: ['turbine', 'compressor', 'pump'] },
      { id: 's4', n: 4, title: 'Nozzles and diffusers', lab: 'nozzle', ch: ['5'], topics: ['nozzle', 'diffuser'] },
      { id: 's5', n: 5, title: 'Throttles', lab: 'devices', ch: ['5'], topics: ['throttle'] },
      { id: 's6', n: 6, title: 'Mixing chambers and heat exchangers', lab: 'heater', ch: ['5'], topics: ['mixing', 'heat-exchanger'] },
      { id: 's7', n: 7, title: 'Sizing a tankless water heater', lab: 'heater', ch: ['5'], topics: ['english'] },
      { id: 's9', n: 8, title: 'Filling and emptying tanks', lab: 'fill', ch: ['5'], topics: ['unsteady'] },
      { id: 's8', n: 9, title: 'Formula sheet', lab: null, ch: [] },
    ],
  },
  u4: {
    exam: 'u4',
    title: 'Cycles and the second law',
    chapters: '6',
    file: 'u4-second-law.html',
    load: () => import('./content/u4-second-law.html?raw').then((m) => fillTables(m.default)),
    sections: [
      { id: 's1', n: 1, title: 'Heat engines', lab: 'claims', ch: ['6'], topics: ['heat-engine', 'second-law'], home: true },
      { id: 's2', n: 2, title: 'Refrigerators and heat pumps', lab: 'carnot', ch: ['6'], topics: ['refrigerator'] },
      { id: 's11', n: 3, title: 'What the second law forbids', lab: 'claims', ch: ['6'], topics: ['statements'], problems: ['u4.6.statements'] },
      { id: 's3', n: 4, title: 'The Carnot limit', lab: 'carnot', ch: ['6'], topics: ['carnot', 'english'] },
      { id: 's4', n: 5, title: 'Reversible or impossible', lab: 'claims', ch: ['6'], topics: ['claim', 'second-law'] },
      { id: 's6', n: 6, title: 'Heat pumps through the year', lab: 'ac', ch: ['6'], topics: ['refrigerator'], problems: ['u4.6.heating-bill', 'u4.6.cold-night', 'u4.6.gas-or-pump', 'u4.6.hot-water-tank', 'u4.6.hidden-lift', 'u4.6.window-unit'] },
      { id: 's9', n: 7, title: 'The Stirling engine', lab: 'stirling', ch: ['6'], topics: ['stirling'] },
      { id: 's10', n: 8, title: 'The Stirling project', lab: 'stirling', ch: ['6'], topics: ['bench'], problems: ['u4.6.stirling-test', 'u4.6.stirling-bench'] },
      { id: 's5', n: 9, title: 'The gas turbine', lab: 'brayton', ch: ['6'], topics: ['brayton', 'tables'] },
      { id: 's7', n: 10, title: 'Formula sheet', lab: null, ch: [] },
      { id: 's8', n: 11, title: 'Air table', lab: null, ch: [] },
    ],
  },
  u5: {
    exam: 'u5',
    title: 'Entropy',
    chapters: '7',
    file: 'u5-entropy.html',
    load: () => import('./content/u5-entropy.html?raw').then((m) => m.default),
    sections: [
      { id: 's1', n: 1, title: 'Why things come to rest', lab: 'equilibrium', ch: ['7'], topics: ['entropy-rest', 'entropy-liquid'], home: true },
      { id: 's2', n: 2, title: 'Heat as an area', lab: 'ts', ch: ['7'], topics: ['entropy-steam'] },
      { id: 's3', n: 3, title: 'Entropy of an ideal gas', lab: null, ch: ['7'], topics: ['entropy-gas'] },
      { id: 's4', n: 4, title: 'The ideal machine', lab: null, ch: ['7'], topics: ['isentropic', 'pump'] },
      { id: 's5', n: 5, title: 'Turbines', lab: 'efficiency', ch: ['7'], topics: ['turbine-efficiency'] },
      { id: 's6', n: 6, title: 'Compressors and nozzles', lab: 'efficiency', ch: ['7'], topics: ['compressor-efficiency', 'nozzle-efficiency'] },
      { id: 's10', n: 7, title: 'The entropy balance', lab: null, ch: ['7'], topics: ['entropy-balance'] },
      { id: 's7', n: 8, title: 'Valves, mixers and exchangers', lab: null, ch: ['7'], topics: ['entropy-flow'] },
      { id: 's8', n: 9, title: 'Heat through a wall', lab: 'wall', ch: ['7'], topics: ['lost-work', 'english'] },
      { id: 's9', n: 10, title: 'Formula sheet', lab: null, ch: [] },
    ],
  },
};

export const notesForExam = (examId) => NOTES[examId] || null;

export const allNotes = () => Object.values(NOTES);

/**
 * The section a practice problem draws on. An explicit `problems` list wins. Otherwise the best
 * shared topics in the unit the problem names, so two units can share a textbook chapter.
 */
export function sectionForProblem(tpl) {
  const topics = new Set(tpl.topics || []);
  const sets = allNotes();
  for (const set of sets) {
    const named = set.sections.find((s) => s.problems?.includes(tpl.id));
    if (named) return { set, section: named };
  }
  let best = null;
  let bestScore = -1;
  for (const set of sets) {
    for (const s of set.sections) {
      if (!s.ch.includes(tpl.ch)) continue;
      const score = 100 * (set.exam === tpl.exam ? 1 : 0)
        + 10 * (s.topics || []).filter((t) => topics.has(t)).length
        + (s.lab && s.lab === tpl.lab ? 1 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = { set, section: s };
      }
    }
  }
  return best;
}

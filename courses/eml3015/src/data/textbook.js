/**
 * Every citation the course shows, in one place. Problems and notes name a topic and ask this file
 * for its citation. Nothing is copied from any source: entries are chapter numbers and titles.
 */

export const BOOKS = Object.freeze({
  cleynen: Object.freeze({
    short: 'Cleynen',
    author: 'Olivier Cleynen',
    title: 'Fluid Dynamics for Engineers',
    publisher: 'fluidmech.ninja',
    year: 2021,
    license: 'CC-BY-SA, stated on the book site',
    url: 'https://fluidmech.ninja/',
  }),
  nasaLift: Object.freeze({
    short: 'NASA Glenn',
    author: 'NASA Glenn Research Center',
    title: 'Beginner Guide to Aeronautics: What is Lift?',
    publisher: 'NASA',
    year: 2026,
    license: 'US public domain',
    url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/what-is-lift/',
  }),
  nasaComp: Object.freeze({
    short: 'NASA Glenn',
    author: 'NASA Glenn Research Center',
    title: 'Isentropic Flow & Normal Shocks',
    publisher: 'NASA',
    year: 2026,
    license: 'US public domain',
    url: 'https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html',
  }),
});

/** topic -> where to read about it. */
export const SECTIONS = Object.freeze({
  viscosity: { book: 'cleynen', section: '5', title: 'Effects of shear' },
  diffusion: { book: 'cleynen', section: '5', title: 'Effects of shear' },
  rheology: { book: 'cleynen', section: '5', title: 'Effects of shear' },
  capillarity: { book: 'cleynen', section: '4', title: 'Effects of pressure' },
  manometer: { book: 'cleynen', section: '4', title: 'Effects of pressure' },
  'hydrostatic-force': { book: 'cleynen', section: '4', title: 'Effects of pressure' },
  stability: { book: 'cleynen', section: '4', title: 'Effects of pressure' },
  'rigid-body': { book: 'cleynen', section: '4', title: 'Effects of pressure' },
  'material-derivative': { book: 'cleynen', section: '6', title: 'Prediction of fluid flows' },
  continuity: { book: 'cleynen', section: '6', title: 'Prediction of fluid flows' },
  transport: { book: 'cleynen', section: '6', title: 'Prediction of fluid flows' },
  'momentum-cv': { book: 'cleynen', section: '6', title: 'Prediction of fluid flows' },
  euler: { book: 'cleynen', section: '6', title: 'Prediction of fluid flows' },
  bernoulli: { book: 'cleynen', section: '6', title: 'Prediction of fluid flows' },
  flowmeter: { book: 'cleynen', section: '6', title: 'Prediction of fluid flows' },
  'pi-groups': { book: 'cleynen', section: '6', title: 'Similitude and dimensional analysis' },
  similitude: { book: 'cleynen', section: '6', title: 'Similitude and dimensional analysis' },
  poiseuille: { book: 'cleynen', section: '5', title: 'Internal laminar flow' },
  'head-loss': { book: 'cleynen', section: '5', title: 'Pipe head loss and Moody chart' },
  'pipe-network': { book: 'cleynen', section: '5', title: 'Parallel pipes and networks' },
  pump: { book: 'cleynen', section: '6', title: 'Pumps and system curves' },
  'boundary-layer': { book: 'cleynen', section: '5', title: 'Flat-plate boundary layers' },
  drag: { book: 'cleynen', section: '5', title: 'External bluff-body drag' },
  airfoil: { book: 'nasaLift', section: 'Lift', title: 'Airfoil lift and induced drag' },
  channel: { book: 'cleynen', section: '6', title: 'Open-channel flow and jumps' },
  compressible: { book: 'nasaComp', section: 'Isentropic', title: 'Choked nozzles and normal shocks' },
});

export function citation(topic) {
  const s = SECTIONS[topic];
  if (!s) return null;
  const b = BOOKS[s.book];
  return `${b.short} ch. ${s.section}`;
}

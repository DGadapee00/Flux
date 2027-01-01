import { browserStorage, createStore, importBundle, mountHubBackup } from '@flux/core';
import { courseStore as calc1Store } from '@flux/mac2311/src/storage.js';
import { courseStore as calc2Store } from '@flux/mac2312/src/storage.js';
import { courseStore as macStore } from '@flux/mac2313/src/storage.js';
import { courseStore as phyStore } from '@flux/phy2049/src/storage.js';
import { courseStore as phy1Store } from '@flux/phy2048/src/storage.js';
import { courseStore as staStore } from '@flux/sta3032/src/storage.js';
import { courseStore as dynamicsStore } from '@flux/egn3321/src/storage.js';
import { courseStore as materialsStore } from '@flux/egn3331/src/storage.js';
import { courseStore as thermoStore } from '@flux/eml3100/src/storage.js';
import { courseStore as staticsStore } from '@flux/statics/src/storage.js';
import { courseStore as odeStore } from '@flux/map2302/src/storage.js';
import { courseStore as fluidsStore } from '@flux/eml3015/src/storage.js';
import { courseStore as designStore } from '@flux/design/src/storage.js';
import { courseStore as computationStore } from '@flux/egn3203/src/storage.js';
import { courseStore as matsciStore } from '@flux/ema3010/src/storage.js';
import { courseStore as heatStore } from '@flux/eml4140/src/storage.js';
import { courseStore as circuitsStore } from '@flux/eel3111/src/storage.js';
import { courseStore as satelliteStore } from '@flux/satellite/src/storage.js';
import { courseStore as thermo2Store } from '@flux/eml3101/src/storage.js';

import { courseStore as domeStore } from '@flux/dome/src/storage.js';

import { courseStore as modernStore } from '@flux/modern/src/storage.js';

import { courseStore as quantumStore } from '@flux/quantum/src/storage.js';

import { courseStore as nuclearStore } from '@flux/nuclear/src/storage.js';
import { courseStore as stellarStore } from '@flux/ast3204/src/storage.js';
import { courseStore as galacticStore } from '@flux/ast3303/src/storage.js';
import { courseStore as planetaryStore } from '@flux/ast3113/src/storage.js';
import { courseStore as cosmologyStore } from '@flux/ast3414/src/storage.js';

/**
 * The hub's Build tab once kept satellite records under this key. The tab is gone (archived in
 * docs/history/map-2026-11-10/), but backup files made then carry an `applications` section, and a
 * section the hub does not know fails a restore. So the store stays, and the records ride along.
 */
export function applicationStore(storage = browserStorage()) {
  return createStore({ courseId: 'applications', storage, slots: [
    { name: 'satellite', version: 1, key: 'flux.applications.satellite.v1' },
  ] });
}

/**
 * Electronics on the bench is archived (docs/history/bench-2026-12/). Its progress stays in the
 * browser and in the backup file, so an old file restores and the course can come back.
 */
export function benchStore(storage = browserStorage()) {
  return createStore({ courseId: 'bench', storage, slots: [
    { name: 'problems', version: 1, key: 'flux.bench.problems.v1' },
    { name: 'exam', version: 1, key: 'flux.bench.exam.v1' },
    { name: 'notes.width', version: 1, key: 'flux.bench.notes.width.v1' },
    { name: 'notes.full', version: 1, key: 'flux.bench.notes.full.v1' },
  ] });
}

/** Course stores, in the order a backup file writes them. */
export function backupParts() {
  return [
    { courseId: 'phy2049', store: phyStore() },
    { courseId: 'mac2311', store: calc1Store() },
    { courseId: 'mac2312', store: calc2Store() },
    { courseId: 'mac2313', store: macStore() },
    { courseId: 'statics', store: staticsStore() },
    { courseId: 'sta3032', store: staStore() },
    { courseId: 'egn3321', store: dynamicsStore() },
    { courseId: 'eml3100', store: thermoStore() },
    { courseId: 'egn3331', store: materialsStore() },
    { courseId: 'phy2048', store: phy1Store() },
    { courseId: 'bench', store: benchStore() },
    { courseId: 'map2302', store: odeStore() },
    { courseId: 'eml3015', store: fluidsStore() },
    { courseId: 'design', store: designStore() },
    { courseId: 'egn3203', store: computationStore() },
    { courseId: 'ema3010', store: matsciStore() },
    { courseId: 'eml4140', store: heatStore() },
    { courseId: 'eel3111', store: circuitsStore() },
    { courseId: 'satellite', store: satelliteStore() },
    { courseId: 'dome', store: domeStore() },
    { courseId: 'modern', store: modernStore() },
    { courseId: 'quantum', store: quantumStore() },
    { courseId: 'nuclear', store: nuclearStore() },
    { courseId: 'ast3204', store: stellarStore() },
    { courseId: 'ast3303', store: galacticStore() },
    { courseId: 'ast3113', store: planetaryStore() },
    { courseId: 'ast3414', store: cosmologyStore() },
    { courseId: 'eml3101', store: thermo2Store() },
    { courseId: 'applications', store: applicationStore() },
  ];
}

/**
 * Courses added after a backup was made (EML 3015, 6 November 2026) and the applications section
 * are missing from older files. Keep this browser's current data for those, and restore the rest.
 * A section for a course the hub does not know still fails.
 */
const ADDED_LATER = ['applications', 'eml3015', 'design', 'egn3203', 'ema3010', 'eml4140', 'eel3111', 'satellite', 'eml3101', 'dome', 'modern', 'quantum', 'nuclear', 'ast3204', 'ast3303', 'ast3113', 'ast3414'];
export function restoreHubBackup(blob, parts) {
  const courses = blob?.courses;
  if (blob?.v === 1 && courses && typeof courses === 'object' && !Array.isArray(courses)) {
    const missing = parts.filter((p) => !(p.courseId in courses));
    if (missing.length && missing.every((p) => ADDED_LATER.includes(p.courseId))) {
      blob = { ...blob, courses: { ...courses, ...Object.fromEntries(missing.map((p) => [p.courseId, p.store.exportJSON()])) } };
    }
  }
  // The shared importer still validates every section before writing any record.
  importBundle(blob, parts);
}

export function mountBackup(parent = document.querySelector('#backup')) {
  if (!parent) return null;
  return mountHubBackup(parent, backupParts(), { restore: restoreHubBackup });
}

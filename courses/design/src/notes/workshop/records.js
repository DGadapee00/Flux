import { defaults, tools } from './tools.js';
import { jobs } from './syllabus.js';
import { experiments } from './library.js';

// Hub backups can contain arbitrary slot strings. Validate before rendering an imported project.
export function project(data) {
  if (!data) return {index:0, mode:0, records:{}, values:{...defaults}, history:[], ratings:{}};
  if (!Number.isInteger(data.index) || !jobs[data.index] || ![0,1,2].includes(data.mode) ||
      !data.values || !Array.isArray(data.history) || !data.ratings || !data.records) return null;
  for (const [,fields] of Object.values(tools)) {
    for (const [key,,,min,max] of fields) {
      const n = data.values[key];
      if (!Number.isFinite(n) || n<min || n>max) return null;
    }
  }
  const {experiment=0,raw='',source=''} = data.values;
  if (!Number.isInteger(experiment) || !experiments[experiment] ||
      typeof raw!=='string' || typeof source!=='string') return null;
  for (const [key,r] of Object.entries(data.records)) {
    if (!jobs[Number(key)] || !Array.isArray(r?.fields) || !Array.isArray(r.log) ||
        r.fields.some(f=>f!=null && typeof f!=='string') || typeof (r.review??'')!=='string' ||
        r.log.some(entry=>!entry)) return null;
  }
  return data.history.every(Boolean) ? data : null;
}

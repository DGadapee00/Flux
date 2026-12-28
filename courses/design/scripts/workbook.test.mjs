import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, plate, scad, drawing, inspect, readings } from '../src/notes/workshop/tools.js';
import { phases, jobs } from '../src/notes/workshop/syllabus.js';
import { courseStore, memoryStorage } from '../src/storage.js';
import { LAB_META } from '../src/data/catalog.js';

test('every phase has work and a companion lab', () => {
  phases.forEach((_,p)=>assert.ok(jobs.some(j=>j.phase===p)));
  for (const j of jobs) {
    assert.ok(LAB_META[j.lab] || ['grain','coldwork'].includes(j.lab));
    assert.equal(j.fields.length,4);
  }
});
test('plate fit matches pin and hole edge coordinates', () => {
  for (const base of [38,40,41,46]) {
    const v={...defaults,base};
    const left=(v.p-v.d)/2, right=(v.p+v.d)/2;
    assert.equal(plate(v).clearance,Math.min((base-5)/2-left,right-(base+5)/2));
    assert.match(scad(v),new RegExp('base='+base+';'));
    assert.match(drawing(v,true),/width="120mm"/);
  }
  assert.equal(plate({...defaults,w:45}).valid,false);
});
test('MMC zone and uncertainty on both measured quantities', () => {
  const v={...defaults,x:0.12,y:0.09};
  const result=inspect(v);
  assert.equal(result.pos,0.3);
  assert.equal(result.verdict,'Inconclusive');
  assert.equal(inspect({...v,x:0,y:0}).verdict,'Within limits');
  assert.equal(inspect({...v,size:6.25}).verdict,'Outside limits');
  assert.equal(inspect({...v,x:0.2}).verdict,'Outside limits');
  assert.equal(inspect({...v,u:0.001}).verdict,'Review uncertainty budget');
});
test('bench separates uncertainty from sample spread', () => {
  const r=readings({...defaults,raw:'4, 5\n6'});
  assert.equal(r.mean,5);
  assert.equal(r.spread,1);
  assert.equal(r.verdict,'Within limits');
  assert.equal(readings({...defaults,raw:'5 6'}).verdict,'Inconclusive');
  assert.equal(readings({...defaults,raw:'5 bad'}),null);
  assert.equal(readings({...defaults,raw:'5,,6'}),null);
});
test('workbook survives backup and restore', () => {
  const a=courseStore(memoryStorage()), b=courseStore(memoryStorage());
  a.writeJSON('workbook',{index:3});
  b.importJSON(a.exportJSON());
  assert.deepEqual(b.readJSON('workbook'),{index:3});
});

import { dxf } from '../src/notes/workshop/tools.js';
import { project } from '../src/notes/workshop/records.js';
test('CAD profile includes both hole centers at the commanded pitch', () => {
  const parts = dxf({...defaults,p:46}).split('CIRCLE\n').slice(1);
  const centers = parts.map(part=>Number(part.split('10\n')[1].split('\n')[0]));
  assert.deepEqual(centers,[17,63]);
});
test('restored drafts retain fields and reject nonnumeric geometry', () => {
  const state = project(null);
  state.records[2]={fields:['diagram'],log:[],status:'Draft'};
  const a=courseStore(memoryStorage()), b=courseStore(memoryStorage());
  a.writeJSON('workbook',state);
  b.importJSON(a.exportJSON());
  assert.deepEqual(project(b.readJSON('workbook')),state);
  state.values.w='<invalid>';
  assert.equal(project(state),null);
});

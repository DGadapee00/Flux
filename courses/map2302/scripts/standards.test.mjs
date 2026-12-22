import assert from 'node:assert/strict';import test from 'node:test';
import { EXAMS,LAB_META } from '../src/data/catalog.js';import { PROBLEMS } from '../src/problems/index.js';import { SETUPS } from '../src/notes/setups.js';import { PREDICTIONS } from '../src/labs/predictions.js';
import { instance,render } from '../src/problems/engine.js';import { an } from '../src/problems/kit.js';
test('every built unit preserves the course content floors',()=>{
 for(const unit of EXAMS.filter(u=>u.labs.length)){
  const bank=PROBLEMS.filter(p=>p.exam===unit.id);assert.ok(bank.length);
  assert.ok(bank.filter(p=>p.parts.every(p=>p.kind==='choice')).length/bank.length>=.25);
  assert.ok(Object.values(SETUPS[unit.id]||{}).flat().length>=6);
  assert.ok(unit.labs.some(id=>LAB_META[id].app));
  for(const id of unit.labs)assert.ok(PREDICTIONS[id].length>=2);
  for(const p of bank){assert.ok(p.hints.length>=2,p.id);assert.ok(p.cases.some(c=>c.src?.length),p.id);for(const part of p.parts){if(part.kind==='numeric')assert.ok(part.traps?.length>=2,p.id);if(part.kind==='choice')assert.ok(part.options.every(o=>o.why),p.id);}}
 }
});
test('the solution of a concept question opens with the right option and its reason',()=>{
 for(const p of PROBLEMS.filter(p=>p.kind==='conceptual'&&p.parts.length===1))for(let seed=1;seed<8;seed++){
  const inst=instance(p,seed),{parts:[q],steps}=render(inst,{optionWhy:true});
  const right=q.options.find(o=>o.value===(typeof p.parts[0].correct==='function'?p.parts[0].correct(inst.$):p.parts[0].correct));
  assert.ok(steps[0].startsWith(`The answer: ${right.label}.`),`${p.id}: ${steps[0]}`);
  assert.ok(right.why&&steps[0].endsWith(right.why),`${p.id} gives no reason`);
 }
});
test('a mass takes the right article',()=>{
 assert.deepEqual([8,11,18,60,75,80,110,800,0.8].map(n=>an(n)),['an 8','an 11','an 18','a 60','a 75','an 80','a 110','an 800','a 0.8']);
 assert.equal(an(80,true),'An 80');
});

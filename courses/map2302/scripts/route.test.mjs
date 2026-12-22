import assert from 'node:assert/strict';
import test from 'node:test';
import { COURSE, courseHash, parseHash, parseRoute } from '../src/engine/router.js';
import { EXAMS } from '../src/data/catalog.js';
test('each planned unit has a canonical empty route',()=>{
  assert.equal(COURSE,'map2302');
  for(const unit of EXAMS){const hash=courseHash(unit.id,unit.labs[0]||'');const route=parseRoute(hash);assert.equal(route.examId,unit.id);assert.equal(route.labId||'',unit.labs[0]||'');assert.equal(route.legacy,false);}
});
test('empty URL opens the first built MAP lab',()=>{
  const route=parseRoute('');assert.equal(route.examId,'u1');assert.equal(route.labId,'slope-field');
});
test('a link to a retired lab opens the lab that took over its topic',()=>{
  const route=parseRoute('#/map2302/u2/variation?p=u2.beats&s=3');assert.equal(route.examId,'u2');assert.equal(route.labId,'resonance');assert.equal(route.problemId,'u2.beats');assert.equal(route.seed,3);
  assert.equal(parseRoute('#/map2302/u1/euler').labId,'slope-field');
  assert.equal(parseRoute('#/map2302/u1/coffee').labId,'first-order-response');
});
test('the page itself follows a retired link, and shows the new address',()=>{
  const place={hash:'#/map2302/u2/variation?p=u2.beats&s=3'};
  globalThis.location=place;globalThis.history={replaceState:(_,__,next)=>{place.hash=next;}};
  try{assert.equal(parseHash().labId,'resonance');assert.equal(place.hash,'#/map2302/u2/resonance?p=u2.beats&s=3');}
  finally{delete globalThis.location;delete globalThis.history;}
});

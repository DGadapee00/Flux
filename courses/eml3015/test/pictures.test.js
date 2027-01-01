import assert from 'node:assert/strict';
import test from 'node:test';
import { LAB_META } from '../src/data/catalog.js';
import { loadLab } from '../src/labs/load.js';

/** A canvas that draws nothing and measures text at a little over its true width. */
function paper(w, h) {
  let font = 12;
  const ctx = new Proxy({}, {
    get: (o, k) => {
      if (k === 'measureText') return (s) => ({ width: [...String(s)].length * font * 0.56 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      return k in o ? o[k] : (...args) => { for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(k)}(${args})`); };
    },
    set: (o, k, v) => {
      if (k === 'font') font = Number(/([\d.]+)px/.exec(v)[1]);
      o[k] = v;
      return true;
    },
  });
  return { clientWidth: w, clientHeight: h, width: 0, height: 0, getContext: () => ctx };
}
/** The space the panels leave on a phone, on a desktop, and on a desktop with the practice panel open. */
const SIZES = { phone: [372, 222], desktop: [536, 640], beside: [440, 640] };
const only = process.env.LAB;

const BUILT = ['u1', 'u2'];
for (const id of Object.keys(LAB_META)) {
  if (!BUILT.includes(LAB_META[id].exam)) continue;
  if (only && !only.split(',').includes(id)) continue;
  test(`${id}: every label has room, and every bead moves something`, async () => {
    const lab = await loadLab(id);
    const states = lab.scenarios.map((sc) => {
      const s = lab.defaultState();
      lab.applyScenario(sc.id, s);
      return [sc.id, s];
    });
    for (const p of lab.predictions) {
      const s = lab.defaultState();
      lab.applyScenario(p.scenario, s);
      p.apply(s);
      states.push([p.id, s]);
    }
    let dragged = 0;
    for (const [name, s] of states) {
      for (const [size, [w, h]] of Object.entries(SIZES)) {
        for (const blind of [false, true]) {
          const B = lab.draw(paper(w, h), s, lab.compute(s), { blind, t: 1.3 });
          assert.deepEqual(B.lost, [], `${id}/${name} on a ${size}${blind ? ', blind' : ''}`);
          if (blind) assert.equal(B.beads.length, 0);
        }
        const B = lab.draw(paper(w, h), s, lab.compute(s), { blind: false, t: 0 });
        const beads = B.beads.map((b) => [b.x, b.y]);
        assert.ok(beads.length, `${id}/${name} has nothing to drag`);
        for (const [x, y] of beads) {
          let moved = false;
          for (const [dx, dy] of [[40, 0], [-40, 0], [0, 40], [0, -40], [400, 400], [-400, -400]]) {
            lab.draw(paper(w, h), s, lab.compute(s), { blind: false, t: 0 });
            const now = structuredClone(s);
            assert.ok(lab.hand.near(now, x, y));
            lab.hand.move(now, x + dx, y + dy);
            const c = lab.compute(now);
            assert.ok(c.gap < lab.gapLimit, `${id}/${name} after a drag: ${c.gap}`);
            assert.doesNotMatch(lab.readout(now, c) + lab.liveRows(now, c), /undefined|NaN|Infinity/);
            if (JSON.stringify(now) !== JSON.stringify(s)) moved = true;
            dragged++;
          }
          assert.ok(moved, `${id}/${name}: a bead on a ${size} moves nothing`);
        }
      }
    }
    assert.ok(dragged > 0);
  });
}

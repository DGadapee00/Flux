/**
 * Enthalpy as ground: pressure along X, temperature away from the viewer along Z, and h as the height.
 * Level lines join states of equal enthalpy. Boiling is a cliff, because h jumps by h_fg at one pressure
 * and one temperature. From the front it is the P–h diagram, and from above a map with level lines.
 * Every height comes from the property library.
 */
import { gas } from '@flux/subjects/thermo';
import { R134A, WATER } from '@flux/subjects/thermo/fluids.js';
import { AIR_FLOW } from '@flux/subjects/thermo/open.js';
import { createBox, createSheet } from '@flux/shells/scene/box.js';
import { CSS, M, THREE, fatLine, fatSegments } from '@flux/shells/scene/stage.js';

const lg = Math.log10;
const { min, max } = Math;
const C0 = 273.15;
const AT = { x: [-4.4, 4.4], y: [-2.9, 2.9], z: [3.1, -3.1] };
const AIR = gas('air');
/** Air measured from 0 °C, so that its heights are small round numbers too. */
const AIR0 = AIR.h(C0);
const PICTURE = {
  water: { fl: WATER, p: [3e3, 2e7], T: [C0 + 10, C0 + 600], h: [0, 3800], ticksP: [1e4, 1e5, 1e6, 1e7], ticksT: [100, 200, 300, 400, 500, 600], ticksH: [0, 1000, 2000, 3000], step: 200, zero: 0 },
  r134a: { fl: R134A, p: [5e4, 4e6], T: [C0 - 40, C0 + 100], h: [0, 340], ticksP: [1e5, 1e6], ticksT: [-40, 0, 40, 80], ticksH: [0, 100, 200, 300], step: 20, zero: 0 },
  air: { fl: AIR_FLOW, p: [2e4, 2e6], T: [C0, C0 + 400], h: [0, 420], ticksP: [1e5, 1e6], ticksT: [0, 100, 200, 300, 400], ticksH: [0, 100, 200, 300, 400], step: 25, zero: AIR0 },
};
const named = (p) => (p >= 1e6 ? `${p / 1e6} MPa` : `${p / 1e3} kPa`);
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const BLUE = new THREE.Color(M.blue);
const GOLD = new THREE.Color(M.gold);
const MIX = new THREE.Color(0x8d8f93);

export function createGround(stage, id) {
  const { fl, p: P, T, h: H, zero, ...D } = PICTURE[id];
  const own = stage.group.children.length;
  const tagged = stage.tags.length;
  const X = (p) => AT.x[0] + (lg(p / P[0]) / lg(P[1] / P[0])) * (AT.x[1] - AT.x[0]);
  const Y = (h) => AT.y[0] + (((h - zero) / 1e3 - H[0]) / (H[1] - H[0])) * (AT.y[1] - AT.y[0]);
  const Z = (t) => AT.z[0] + ((t - T[0]) / (T[1] - T[0])) * (AT.z[1] - AT.z[0]);
  const at = (r) => [X(r.p), Y(r.h), Z(r.T)];
  const inside = (r) => r.p >= P[0] * 0.999 && r.p <= P[1] * 1.001 && r.T >= T[0] - 0.5 && r.T <= T[1] + 0.5 && (r.h - zero) / 1e3 <= H[1] * 1.01;
  const ps = steps(0, 1, 72).map((f) => P[0] * (P[1] / P[0]) ** f);
  const state = (t, p, side) => ({ ...fl.tp(t, p, side), T: t, p });
  // Rows run along pressure. Each sheet stops at the boiling line, and the cliff joins them.
  const patches = [];
  if (id === 'air') patches.push([steps(T[0], T[1], 24).map((t) => ps.map((p) => state(t, p))), GOLD]);
  else {
    const top = min(P[1], fl.pc * 0.98);
    const edge = steps(0, 1, 90).map((f) => { const p = P[0] * (top / P[0]) ** f; return { p, T: fl.tsat(p) }; });
    const hot = steps(0, 1, 26);
    const over = ps.filter((p) => p > top * 1.001);
    patches.push([hot.map((f) => edge.map((e) => (f === 0 ? { ...fl.sat(e.T).g, T: e.T, p: e.p } : state(e.T + f ** 1.6 * (T[1] - e.T), e.p, 'g')))), GOLD]);
    patches.push([hot.map((f) => edge.map((e) => (f === 0 ? { ...fl.sat(e.T).f, T: e.T, p: e.p } : state(e.T - f * (e.T - T[0]), e.p, 'f')))), BLUE]);
    patches.push([steps(0, 1, 12).map((x) => edge.map((e) => { const { f, g } = fl.sat(e.T); return { T: e.T, p: e.p, h: f.h + x * (g.h - f.h) }; })), MIX]);
    if (over.length) patches.push([steps(T[0], T[1], 60).map((t) => [top * 1.002, ...over].map((p) => state(t, p))), null, fl]);
  }
  const ink = new THREE.Color();
  const sheets = patches.map(([rows, color]) => createSheet(stage, rows.map((row) => row.map((r) => at({ ...r, h: min(r.h, H[1] * 1e3 + zero) }))), (i, j) => color || ink.copy(BLUE).lerp(GOLD, THREE.MathUtils.smoothstep(lg(rows[i][j].v), lg(fl.vc) - 0.3, lg(fl.vc) + 0.4))));

  // Lines of equal enthalpy: the map's level lines.
  const level = [[], []];
  const cut = (rows, L) => {
    const out = level[L % (5 * D.step) === 0 ? 1 : 0];
    const want = L * 1e3 + zero;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[0].length; j++) {
      const c = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
      const pts = [];
      for (let k = 0; k < 4; k++) {
        const [a, b] = [c[k], c[(k + 1) % 4]];
        if (a.h > want !== b.h > want) { const f = (want - a.h) / (b.h - a.h); pts.push([X(a.p) + f * (X(b.p) - X(a.p)), Y(want), Z(a.T + f * (b.T - a.T))]); }
      }
      for (let k = 0; k + 1 < pts.length; k += 2) out.push(...pts[k], ...pts[k + 1]);
    }
  };
  for (let L = D.step; L < H[1]; L += D.step) for (const [rows] of patches) cut(rows, L);
  const lines = [stage.add(fatSegments(level[0], { color: M.white, width: 1, opacity: 0.22 })), stage.add(fatSegments(level[1], { color: M.white, width: 1.3, opacity: 0.45 }))];

  const dome = [];
  const areas = [];
  if (id !== 'air') {
    const Ts = steps(fl.tsat(P[0]), fl.Tc - 0.02, 120);
    for (const [side, color] of [['f', M.blue], ['g', M.gold]]) dome.push(stage.add(fatLine(Ts.flatMap((t) => { const r = fl.sat(t); return at({ ...r[side], T: t, p: r.p }); }), { color, width: 2.8 })));
    const mark = (text, color, r) => { const q = at(r); areas.push(stage.tag(text, { cls: 'part', color, rank: 3, x: q[0], y: q[1], z: q[2] })); };
    const w = id === 'water';
    mark('liquid', CSS.blue, state(C0 + (w ? 60 : -20), w ? 1.5e6 : 1.6e6, 'f'));
    mark('boiling', 'var(--text)', { p: w ? 6e3 : 6.5e4, T: fl.tsat(w ? 6e3 : 6.5e4), h: w ? 1.1e6 : 110e3 });
    mark('vapour', CSS.gold, state(C0 + (w ? 500 : 85), w ? 1.2e4 : 1e5, 'g'));
  }
  const box = createBox(stage, AT, {
    x: { name: 'P', ticks: D.ticksP.map((p) => [X(p), named(p)]) },
    y: { name: id === 'air' ? 'h' : 'h', unit: 'kJ/kg', ticks: D.ticksH.map((h) => [Y(h * 1e3 + zero), String(h)]) },
    z: { name: 'T', unit: '°C', ticks: D.ticksT.map((c) => [Z(C0 + c), String(c).replace('-', '−')]) },
  });
  const parts = stage.group.children.slice(own).filter((o) => !o.isCSS2DObject);
  const tags = stage.tags.slice(tagged);
  return {
    fl, at, inside, X, Y, Z, box, limit: { p: P, T, h: H.map((h) => h * 1e3 + zero) },
    show(on) {
      for (const o of parts) o.visible = on;
      for (const o of tags) stage.show(o, on);
    },
    face(ctx) {
      const f = box.face(ctx);
      for (const o of sheets) o.material.opacity = f.front ? 0.16 : f.above ? 0.3 : 0.4;
      lines[0].material.opacity = f.above ? 0.4 : f.front ? 0 : 0.22;
      lines[1].material.opacity = f.above ? 0.75 : f.front ? 0 : 0.45;
      if (areas[1]) stage.show(areas[1], !f.above);
      return f;
    },
    inv: (y) => ((y - AT.y[0]) / (AT.y[1] - AT.y[0])) * (H[1] - H[0]) * 1e3 + zero,
    top: max(...AT.y),
  };
}

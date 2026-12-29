/**
 * A fluid's own surface: volume along X and pressure along Y, both on logarithmic scales, and
 * temperature away from the viewer along Z. From the front it is the P–v diagram, from above T–v,
 * and from the vapour end P–T. Every point comes from the property library.
 */
import { isobar, isotherm } from '@flux/subjects/thermo/fluids.js';
import { createBox, createSheet } from '@flux/shells/scene/box.js';
import { CSS, M, THREE, fatLine, fatSegments } from '@flux/shells/scene/stage.js';

const lg = Math.log10;
const C0 = 273.15;
const BLUE = new THREE.Color(M.blue);
const GOLD = new THREE.Color(M.gold);
const MIX = new THREE.Color(0x8d8f93);
const ink = new THREE.Color();
const AT = { x: [-4.6, 4.6], y: [-3, 3], z: [3.4, -3.4] };
const TEN = { 1e3: '1 kPa', 1e4: '10 kPa', 1e5: '100 kPa', 1e6: '1 MPa', 1e7: '10 MPa' };

/** What each picture spans, and which lines are ruled on it. Kelvin, pascals and m³/kg. */
const PICTURE = {
  water: {
    v: [0.001, 400], p: [1e3, 5e7], T: [C0, C0 + 600], ticksV: [0.001, 0.01, 0.1, 1, 10, 100], ticksT: [0, 100, 200, 300, 400, 500, 600],
    minorT: 50, heavyP: [1e4, 1e5, 1e6, 1e7], lightP: [3e3, 3e4, 3e5, 3e6, 3e7],
    areas: [[120, 1.2e7, 'f'], [150, 0.02], [420, 3e4, 'g']],
  },
  r134a: {
    v: [6e-4, 6], p: [1e4, 5e7], T: [C0 - 40, C0 + 160], ticksV: [0.001, 0.01, 0.1, 1], ticksT: [-40, 0, 40, 80, 120, 160],
    minorT: 20, heavyP: [1e5, 1e6, 1e7], lightP: [3e4, 3e5, 3e6, 3e7],
    areas: [[-10, 1.4e7, 'f'], [15, 0.008], [100, 1e5, 'g']],
  },
};

/** Liquid is blue and vapour is gold. Past the critical point one turns into the other with density. */
export function tint(fl, x, v) {
  if (x !== null && x !== undefined) return ink.copy(x >= 1 ? GOLD : MIX);
  return ink.copy(BLUE).lerp(GOLD, THREE.MathUtils.smoothstep(lg(v), lg(fl.vc) - 0.32, lg(fl.vc) + 0.42));
}

const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const logs = (a, b, n) => steps(lg(a), lg(b), n).map((u) => 10 ** u);
/** Pressures from a to b, closest together near `crowd`, where an isotherm bends hardest. */
const bend = (a, b, n, crowd = a) => steps(0, 1, n).map((f) => 10 ** (crowd === a ? lg(a) + (lg(b) - lg(a)) * f ** 2.2 : lg(b) + (lg(a) - lg(b)) * (1 - f) ** 2.2));

export function createSurface(stage, fl) {
  const D = PICTURE[fl.id];
  const { v: V, p: P, T } = D;
  const X = (v) => AT.x[0] + ((lg(v) - lg(V[0])) / (lg(V[1]) - lg(V[0]))) * 9.2;
  const Y = (p) => AT.y[0] + ((lg(p) - lg(P[0])) / (lg(P[1]) - lg(P[0]))) * 6;
  const Z = (t) => AT.z[0] - ((t - T[0]) / (T[1] - T[0])) * 6.8;
  const at = (r) => [X(r.v), Y(r.p), Z(r.T)];
  /** A place in the picture, or null below its lowest pressure. */
  const seen = (r) => (r.p < P[0] * (1 - 1e-9) || r.p > P[1] * 1.02 ? null : at(r));
  const own = stage.group.children.length;
  const tagged = stage.tags.length;

  const { Tc } = fl;
  const low = Math.max(T[0], fl.tsat(P[0]));
  const near = Tc - 0.04 * Tc;
  // Close together near the critical point, where the dome turns over.
  const cool = [...steps(low, near, 40), ...steps(near, Tc - 0.0006 * Tc, 18).slice(1), Tc];
  const hot = [...steps(Tc, Tc * 1.05, 12), ...steps(Tc * 1.05, T[1], 18).slice(1)];
  const cold = [...(T[0] < low ? steps(T[0], low, 3).slice(0, -1) : []), ...cool];
  const above = (t) => [...bend(P[1], fl.pc, 26, fl.pc), ...bend(fl.pc, P[0], 40).slice(1)].map((p) => fl.tp(t, p));
  const hotRows = hot.map(above);
  const sheets = [
    createSheet(stage, cold.map((t) => {
      const end = Math.max(P[0], fl.psat(t));
      return bend(P[1], end, 26, end).map((p, j) => at(j === 26 && fl.psat(t) >= P[0] ? fl.sat(t).f : fl.tp(t, p, 'f')));
    }), () => BLUE),
    createSheet(stage, cool.map((t) => { const { p, f, g } = fl.sat(t); return logs(f.v, g.v, 30).map((v) => at({ T: t, p, v })); }), () => MIX),
    createSheet(stage, cool.map((t) => bend(fl.psat(t), P[0], 40).map((p, j) => at(j ? fl.tp(t, p, 'g') : fl.sat(t).g))), () => GOLD),
    createSheet(stage, hotRows.map((row) => row.map(at)), (i, j) => tint(fl, null, hotRows[i][j].v)),
  ];

  const light = [];
  const heavy = [];
  const rule = (list, out) => { const q = list.map(seen); for (let i = 0; i + 1 < q.length; i++) if (q[i] && q[i + 1]) out.push(...q[i], ...q[i + 1]); };
  for (let t = T[0]; t <= T[1] + 1e-6; t += D.minorT) rule(t >= Tc ? above(t) : isotherm(fl, t, P[1], P[0], 60), Math.round(t - T[0]) % (2 * D.minorT) ? light : heavy);
  for (const p of D.heavyP) rule(isobar(fl, p, T[0], T[1], 60), heavy);
  for (const p of D.lightP) rule(isobar(fl, p, T[0], T[1], 60), light);
  const lines = [
    [stage.add(fatSegments(light, { color: M.white, width: 0.9, opacity: 0.14 })), 0.14],
    [stage.add(fatSegments(heavy, { color: M.white, width: 1.1, opacity: 0.27 })), 0.27],
  ];
  const summit = at({ T: Tc, p: fl.pc, v: fl.vc });
  const domeT = [...steps(low, near, 60), ...steps(near, Tc - 0.0003 * Tc, 40).slice(1)];
  for (const [side, color] of [['f', M.blue], ['g', M.gold]]) stage.add(fatLine([...domeT.flatMap((t) => at(fl.sat(t)[side])), ...summit], { color, width: 3 }));
  stage.bead(0.085, M.white, false).position.set(...summit);
  const crit = stage.tag('critical point', { cls: 'part', rank: 5 });
  crit.position.set(summit[0], summit[1] + 0.38, summit[2]);
  // In the round view the surface rises behind the summit, so the name stands above its top edge.
  const clear = 1.05;
  const areas = [['liquid', CSS.blue], ['liquid + vapour', 'var(--text)'], ['vapour', CSS.gold]].map(([text, color], i) => {
    const [c, w, side] = D.areas[i];
    const q = at(side ? fl.tp(C0 + c, w, side) : { T: C0 + c, p: fl.psat(C0 + c), v: w });
    return stage.tag(text, { cls: 'part', color, rank: 4, x: q[0], y: q[1] + 0.12, z: q[2] });
  });
  const box = createBox(stage, AT, {
    x: { name: 'v', unit: 'm³/kg', ticks: D.ticksV.map((v) => [X(v), String(v)]) },
    y: { name: 'P', ticks: Object.entries(TEN).filter(([p]) => p >= P[0] && p <= P[1]).map(([p, t]) => [Y(p), t]) },
    z: { name: 'T', unit: '°C', ticks: D.ticksT.map((c) => [Z(C0 + c), String(c).replace('-', '−')]) },
  });
  const parts = stage.group.children.slice(own).filter((o) => !o.isCSS2DObject);
  const tags = stage.tags.slice(tagged);

  return {
    fl, at, seen, box, crit, T,
    top: P[1],
    show(on) {
      for (const o of parts) o.visible = on;
      for (const o of tags) stage.show(o, on);
    },
    face(ctx) {
      const f = box.face(ctx);
      for (const [o, base] of lines) o.material.opacity = base * (f.flat ? 1.5 : 1);
      for (const o of sheets) o.material.opacity = f.flat ? 0.2 : 0.42;
      crit.position.y = summit[1] + (f.flat ? 0.38 : clear);
      stage.show(areas[0], !f.front && !f.above);
      stage.show(areas[1], !f.end);
      return f;
    },
  };
}

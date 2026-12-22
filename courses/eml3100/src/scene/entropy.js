/**
 * A fluid's second surface: entropy along X, temperature as the height, and enthalpy away from the viewer
 * along Z. From the front it is the T–s diagram, and from above the h–s diagram. Lines of constant
 * pressure are ruled on it. Along one of them dh = T ds, so on the h–s diagram a line's slope is the
 * temperature. Every point comes from the property library.
 *
 * With `kelvin` the height starts at absolute zero, so that an area under a path is a heat. Air is an
 * ideal gas: its h depends on T alone, and its entropy is counted from 20 °C and 100 kPa.
 */
import { gas } from '@flux/subjects/thermo';
import { WATER, isobar } from '@flux/subjects/thermo/fluids.js';
import { AIR_FLOW } from '@flux/subjects/thermo/open.js';
import { createBox, createSheet } from '@flux/shells/scene/box.js';
import { CSS, M, THREE, fatLine, fatSegments } from '@flux/shells/scene/stage.js';

const { min, max } = Math;
const lg = Math.log10;
const C0 = 273.15;
const AT = { x: [-4.4, 4.4], y: [-2.9, 2.9], z: [3.1, -3.1] };
const AIR = gas('air');
const [H0, S0] = [AIR.h(C0), AIR.s(C0 + 20, 1e5)];
const PICTURE = {
  water: { s: [0, 9.6], h: [0, 3800], p: [6e3, 5e7], T: [C0 + 1, C0 + 600], ticksS: [0, 2, 4, 6, 8], ticksH: [0, 1000, 2000, 3000], heavy: [1e4, 1e5, 1e6, 1e7], light: [3e4, 3e5, 3e6, 3e7], zero: [0, 0] },
  air: { s: [-1, 1.4], h: [-80, 620], p: [2e4, 2e6], T: [C0 - 73, C0 + 600], ticksS: [-1, -0.5, 0, 0.5, 1], ticksH: [0, 200, 400, 600], heavy: [1e5, 1e6], light: [3e4, 3e5], zero: [H0, S0] },
};
const named = (p) => (p >= 1e6 ? `${p / 1e6} MPa` : `${p / 1e3} kPa`);
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const minus = (v) => String(v).replace('-', '−');
const [BLUE, GOLD, MIX] = [new THREE.Color(M.blue), new THREE.Color(M.gold), new THREE.Color(0x8d8f93)];

export function createEntropy(stage, id, { kelvin = false } = {}) {
  const D = PICTURE[id];
  const fl = id === 'water' ? WATER : AIR_FLOW;
  const range = kelvin ? [0, 900] : id === 'water' ? [C0, C0 + 600] : [C0 - 100, C0 + 600];
  const own = stage.group.children.length;
  const tagged = stage.tags.length;
  const put = (k, v, [a, b]) => AT[k][0] + ((v - a) / (b - a)) * (AT[k][1] - AT[k][0]);
  const X = (s) => put('x', (s - D.zero[1]) / 1e3, D.s);
  const Y = (T) => put('y', T, range);
  const Z = (h) => put('z', (h - D.zero[0]) / 1e3, D.h);
  const at = (r) => [X(r.s), Y(r.T), Z(r.h)];
  const inside = (r) => (r.s - D.zero[1]) / 1e3 >= D.s[0] - 1e-6 && (r.s - D.zero[1]) / 1e3 <= D.s[1] && (r.h - D.zero[0]) / 1e3 <= D.h[1] && r.T <= D.T[1] + 1;
  /** One line of constant pressure, over the whole range of temperature. */
  const line = (p, n = 60) => (id === 'air' ? steps(D.T[0], D.T[1], 2 * n).map((T) => fl.tp(T, p)) : isobar(fl, p, D.T[0], D.T[1], n));

  const sheets = [];
  const dome = [];
  if (id === 'air') {
    const rows = steps(lg(D.p[0]), lg(D.p[1]), 30).map((u) => steps(D.T[0], D.T[1], 40).map((T) => fl.tp(T, 10 ** u)));
    sheets.push(createSheet(stage, rows.map((r) => r.map(at)), () => GOLD));
  } else {
    const { Tc, pc } = fl;
    const low = steps(lg(D.p[0]), lg(pc * 0.985), 60).map((u) => { const p = 10 ** u; const T = fl.tsat(p); return { p, T, ...fl.sat(T) }; });
    const hot = steps(0, 1, 26);
    sheets.push(createSheet(stage, hot.map((f) => low.map((e) => at(f ? fl.tp(e.T + f ** 1.5 * (D.T[1] - e.T), e.p, 'g') : { ...e.g, T: e.T }))), () => GOLD));
    sheets.push(createSheet(stage, steps(0, 1, 16).map((x) => low.map((e) => at({ T: e.T, s: e.f.s + x * (e.g.s - e.f.s), h: e.f.h + x * (e.g.h - e.f.h) }))), () => MIX));
    const over = steps(lg(pc * 0.985), lg(D.p[1]), 14).map((u) => steps(D.T[0], D.T[1], 90).map((T) => ({ T, ...fl.tp(T, 10 ** u) })));
    const ink = new THREE.Color();
    sheets.push(createSheet(stage, over.map((r) => r.map(at)), (i, j) => ink.copy(BLUE).lerp(GOLD, THREE.MathUtils.smoothstep(lg(over[i][j].v), lg(fl.vc) - 0.3, lg(fl.vc) + 0.4))));
    const Ts = [...steps(D.T[0], Tc - 25, 90), ...steps(Tc - 25, Tc - 0.02, 50).slice(1)];
    for (const [side, color] of [['f', M.blue], ['g', M.gold]]) dome.push(stage.add(fatLine(Ts.map((T) => ({ ...fl.sat(T)[side], T })).filter(inside).flatMap((r) => at(r)), { color, width: 2.8 })));
  }

  const rule = (list) => {
    const out = [];
    for (const p of list) {
      const q = line(p).map((r) => (inside(r) ? at(r) : null));
      for (let i = 0; i + 1 < q.length; i++) if (q[i] && q[i + 1]) out.push(...q[i], ...q[i + 1]);
    }
    return out;
  };
  const lines = [
    [stage.add(fatSegments(rule(D.light), { color: M.white, width: 1, opacity: 0.16 })), 0.16],
    [stage.add(fatSegments(rule(D.heavy), { color: M.white, width: 1.2, opacity: 0.32 })), 0.32],
  ];
  // Each heavy line is named where it leaves the picture.
  const names = D.heavy.map((p) => {
    const q = at(line(p).filter(inside).at(-1));
    return Object.assign(stage.tag(named(p), { cls: 'tick', rank: 2 }), { q });
  });
  const areas = id === 'water' ? [['liquid + vapour', 'var(--text)', { s: 4100, T: C0 + 150, h: 1.65e6 }], ['vapour', CSS.gold, fl.tp(C0 + 300, 4e4, 'g')]].map(([text, color, r]) => { const q = at(r); return stage.tag(text, { cls: 'part', color, rank: 1, x: q[0], y: q[1], z: q[2] }); }) : [];
  const degrees = kelvin ? [0, 200, 400, 600, 800].map((T) => [Y(T), String(T)]) : (id === 'air' ? [-100, 0, 100, 200, 300, 400, 500, 600] : [0, 100, 200, 300, 400, 500, 600]).map((c) => [Y(C0 + c), minus(c)]);
  const box = createBox(stage, AT, {
    x: { name: 's', unit: 'kJ/kg·K', ticks: D.ticksS.map((v) => [X(v * 1e3 + D.zero[1]), minus(v)]) },
    y: { name: 'T', unit: kelvin ? 'K' : '°C', ticks: degrees },
    z: { name: 'h', unit: 'kJ/kg', ticks: D.ticksH.map((v) => [Z(v * 1e3 + D.zero[0]), String(v)]) },
  });
  const parts = stage.group.children.slice(own).filter((o) => !o.isCSS2DObject);
  const tags = stage.tags.slice(tagged);
  return {
    fl, at, inside, X, Y, Z, line, AT,
    show(on) {
      for (const o of parts) o.visible = on;
      for (const o of tags) stage.show(o, on);
    },
    face(ctx) {
      const f = box.face(ctx);
      for (const o of sheets) o.material.opacity = f.flat ? 0.17 : 0.36;
      for (const [o, base] of lines) o.material.opacity = base * (f.flat ? 1.5 : 1);
      for (const o of names) { o.position.set(o.q[0], o.q[1] + (f.above ? 0 : 0.22), o.q[2] - (f.above ? 0.24 : 0)); stage.show(o, !f.end); }
      for (const o of areas) stage.show(o, !f.end);
      return f;
    },
  };
}

/** A curtain that hangs from a path to the floor. Seen from the front, its area is the area under the path. */
export function createCurtain(stage, n, color = M.red) {
  const g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3);
  g.setAttribute('position', pos);
  g.setIndex(Array.from({ length: n - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]).flat());
  const mesh = stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })), true);
  mesh.frustumCulled = false;
  return {
    mesh,
    /** `point(f)` gives the place a share f of the way along. */
    draw(point) {
      for (let i = 0; i < n; i++) { const [x, y, z] = point(i / (n - 1)); pos.setXYZ(2 * i, x, y, z); pos.setXYZ(2 * i + 1, x, AT.y[0], z); }
      pos.needsUpdate = true;
    },
  };
}

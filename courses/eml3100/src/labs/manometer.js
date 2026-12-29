/**
 * Shows that a manometer reads a vertical height and a density, and nothing else about its tube. The
 * pressure at every depth is drawn beside the glass on the same height scale. Opening the valve makes
 * the column swing and settle, and it can be read only once it is still.
 *
 * At rest: P = Σ ρ g z, with z downward. In motion the column is a damped oscillator. Its length gives
 * the inertia, gravity the stiffness, and Poiseuille's laminar wall friction, 32 μ L/D² per unit area,
 * the damping. A real tube loses a little more where the flow turns or trips.
 *
 * Water's density is IF97 at 20 °C and 101325 Pa. Mercury is Cook's absolute density at 20 °C and 1 atm,
 * 13545.854 kg/m³, as adopted by Holman and ten Seldam, J. Phys. Chem. Ref. Data (1994). The viscosities
 * set only how fast the swing dies. verify() steps the motion by RK4 and adds ρ g dz down the column.
 */
import { G_STANDARD } from '@flux/subjects/convert.js';
import { fromC, waterTP } from '@flux/subjects/thermo';
import { manometerGauge, manometerResidual } from '@flux/subjects/thermo/balances.js';
import { freeOscillator } from '@flux/subjects/math/oscillator.js';
import { integrate } from '@flux/subjects/math/ode.js';
import { Arrow, CSS, M, THREE, createStage, fatLine, fatSegments, grip, updateFatLine } from '@flux/shells/scene/stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { createWindow } from '@flux/shells/scene/window.js';
import { advance, niceStep, rebase } from '@flux/shells/scene/run.js';
import { defineScene, term, total } from '../scene/lab.js';
import { createPipe } from '../scene/pipe.js';
import { num, pressure } from '../scene/units.js';

const { PI, abs, cos, max, min, sin } = Math;
const P_ATM = 101325;
const RHO_HG = 13545.854;
const G = G_STANDARD;
const RHO_W = 1 / waterTP(fromC(20), P_ATM).v;
const MU = { water: 1.0e-3, mercury: 1.55e-3 };
const rad = (deg) => (deg * PI) / 180;

const base = { tilted: false, hCm: 20, diameterMm: 6, lengthCm: 30, angleDeg: 30, hmMm: 40, hwCm: 12, x0: 0, v0: 0, t: 0 };
const scenarios = [
  { id: 'utube', short: 'U-tube', name: 'Water U-tube on a tank', ...base },
  { id: 'filter', short: 'Air filter', name: 'Tilted tube across an air filter', ...base, tilted: true, lengthCm: 12, angleDeg: 10 },
  { id: 'inclined', name: 'Inclined water tube', ...base, tilted: true },
  { id: 'multi', short: 'Two liquids', name: 'Mercury under water', ...base, diameterMm: 2.5 },
];
const kind = (s) => (s.scenarioId === 'multi' ? 'multi' : s.tilted || s.scenarioId === 'inclined' ? 'tilt' : 'utube');

/** Vertical drops, metres, positive downward, walked from the open end to the tank. */
function legsOf(s) {
  if (kind(s) === 'tilt') return [{ rho: RHO_W, drop: (s.lengthCm / 100) * sin(rad(s.angleDeg)), name: 'water' }];
  if (kind(s) === 'multi') return [{ rho: RHO_HG, drop: s.hmMm / 1000, name: 'mercury' }, { rho: RHO_W, drop: -s.hwCm / 100, name: 'water' }];
  return [{ rho: RHO_W, drop: s.hCm / 100, name: 'water' }];
}
/** Where the moving surface comes to rest: metres along its tube from the level start. */
const rest = (s) => (kind(s) === 'tilt' ? s.lengthCm / 100 : kind(s) === 'multi' ? s.hmMm / 2000 : s.hCm / 200);
/** Inertia, friction and stiffness of the liquid, each per unit area of the bore. */
function column(s) {
  const D2 = (s.diameterMm / 1000) ** 2;
  if (kind(s) === 'tilt') { const L = 0.12 + s.lengthCm / 100; return [RHO_W * L, (32 * MU.water * L) / D2, RHO_W * G * sin(rad(s.angleDeg))]; }
  if (kind(s) === 'multi') return [RHO_HG * 0.25 + RHO_W * 0.3, (32 * (MU.mercury * 0.25 + MU.water * 0.3)) / D2, (2 * RHO_HG - RHO_W) * G];
  return [RHO_W, (32 * MU.water) / D2, 2 * RHO_W * G];
}
const model = {
  exact(s, t) {
    const at = rest(s);
    const r = freeOscillator(...column(s), s.x0 - at, s.v0, t);
    return { x: at + r.x, v: r.v };
  },
};
/** When the swing has died away to under a hundredth, or after a minute. */
const quiet = (s) => { const [m, c] = column(s); return min(60, max(2.5, (5 * 2 * m) / c)); };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const settle = (s) => Object.assign(s, { x0: rest(s), v0: 0, t: quiet(s) });

/** The duct with the filter in it, above the tilted tube. */
const DUCT = { x: [-4.75, 0.35], y: 2.3, filter: -2.2, clean: -1.35, dirty: -3.8 };
const WELL = -3.8;
const BLUE = 0x4fb3d4;
const HG = 0xb9bcc4;
const GAS = new THREE.Color(M.gold);

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'gauge pressure', unit: 'kPa', times: 1e-3, n: 4, at: [1.25, 4.6] },
    y: { name: 'height', unit: 'cm', times: 100, n: 5, at: [-2.9, 2.9] },
  });
  const glass = () => new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.13, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false });
  const wet = (color, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: metal ? 0.25 : 0.35, metalness: metal });
  const line = (color, width, answer = false) => stage.add(fatLine([0, 0, 0, 0, 0, 0], { color, width }), answer);
  const tank = stage.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.95, 12, 40).rotateZ(PI / 2), new THREE.MeshStandardMaterial({ color: 0x6d6a6b, roughness: 0.55, metalness: 0.35 })));
  // A pleated filter across a duct, for the tilted tube.
  const pleats = new THREE.Shape([[-0.2, -0.42], ...Array.from({ length: 13 }, (_, i) => [i % 2 ? 0.2 : 0.02, -0.42 + i * 0.07]), ...Array.from({ length: 13 }, (_, i) => [(12 - i) % 2 ? 0.08 : -0.1, 0.42 - i * 0.07])].map((q) => new THREE.Vector2(...q)));
  const mat = stage.add(new THREE.Mesh(new THREE.ExtrudeGeometry(pleats, { depth: 0.1, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xd8cdb4, roughness: 1, side: THREE.DoubleSide })));
  mat.position.set(DUCT.filter, DUCT.y, 0);
  const duct = stage.add(fatSegments([-1, 1].flatMap((k) => [DUCT.x[0], DUCT.y + 0.46 * k, 0, DUCT.x[1], DUCT.y + 0.46 * k, 0]), { color: 0x9a969a, width: 5 }));
  const flow = stage.add(new Arrow(new THREE.Vector3(1, 0, 0), new THREE.Vector3(DUCT.x[0] + 0.05, DUCT.y, 0), 0.9, M.white, undefined, undefined, 0.03));
  const surface = stage.bead(0.11, M.yellow, true);
  const end = stage.bead(0.13, M.white, false);
  return {
    stage, win, tank, duct, mat, flow, surface, end,
    glass: createPipe(stage, glass(), { n: 90, open: true }),
    gas: createPipe(stage, new THREE.MeshStandardMaterial({ color: GAS, transparent: true, opacity: 0.3, roughness: 0.7, depthWrite: false }), { n: 60 }),
    lower: createPipe(stage, wet(BLUE), { n: 90 }),
    upper: createPipe(stage, wet(BLUE), { n: 60 }),
    leads: stage.add(fatSegments(new Array(24).fill(0), { color: 0x9a969a, width: 3 })),
    well: stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 48), wet(BLUE))),
    jar: stage.add(new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 1, 48, 1, true), glass())),
    grips: { surface: grip(surface, 0.5), end: grip(end, 0.5) },
    size: stage.add(fatSegments(new Array(18).fill(0), { color: M.green, width: 1.6, opacity: 0.9 }), true),
    curve: line(M.blue, 3.4, true),
    curveHg: line(HG, 3.4, true),
    held: line(M.gold, 3, true),
    tags: {
      h: stage.tag('', { color: CSS.green, rank: 8, answer: true }),
      hw: stage.tag('', { color: CSS.blue, rank: 7, answer: true }),
      p: stage.tag('', { cls: 'live', color: CSS.gold, rank: 9, answer: true }),
      open: stage.tag('open to the air', { cls: 'part', rank: 5 }),
      liquid: stage.tag('water', { cls: 'part', color: CSS.blue, rank: 4 }),
      dirty: stage.tag('dirty side', { cls: 'part', rank: 4 }),
      other: stage.tag('mercury', { cls: 'part', rank: 4 }),
      hint: stage.tag('Drag the surface', { cls: 'hint', rank: 3 }),
    },
    offered: true,
  };
}

/** The tube's centre line in the scene, by distance along it from the tank's end. */
function shape(s, win, span) {
  const k = win.Y(1) - win.Y(0); // scene units for one metre
  if (kind(s) === 'tilt') {
    const a = rad(s.angleDeg);
    const from = [-3.45, win.Y(0)];
    const long = span * k;
    return { k, long, at: (u) => [from[0] + u * cos(a), from[1] + u * sin(a), 0], from, a };
  }
  const [xl, xr] = [-3.9, -1.75];
  const r = (xr - xl) / 2;
  const foot = -2.9 + r;
  const top = 2.35;
  const left = win.Y(0) - foot;
  return {
    k, xl, xr, top, foot, r,
    /** u is measured along the tube from the level line in the left leg. Down is positive. */
    at(u) {
      if (u < left) return [xl, win.Y(0) - u, 0];
      const b = u - left;
      if (b < PI * r) return [xl + r - r * cos(b / r), foot - r * sin(b / r), 0];
      return [xr, foot + b - PI * r, 0];
    },
    right: 2 * left + PI * r, // where the level line is in the right leg
  };
}

export default defineScene({
  id: 'manometer', exam: 'intro', title: 'Manometer', hint: 'Drag the liquid surface, or the end of the tilted tube.', gapLimit: 1e-6, scenarios,
  scene: {
    views: { flat: { label: 'Tube', flat: true, dir: [0, 0, 1], at: [-0.28, -0.15, 0], w: 5.2, h: 3.75 } },
    hand: {
      parts: (h) => [{ grip: h.grips.surface, axis: 'xy', what: 'surface' }, ...(h.end.visible ? [{ grip: h.grips.end, axis: 'xy', what: 'end' }] : [])],
      down(s, h) {
        h.offered = false;
        settle(s);
        Object.assign(s.run, { playing: false, stopAt: null, touched: true });
      },
      move(s, h, { x, y }, { what }) {
        const { win } = h;
        if (what === 'end') {
          // The same pressure at another slope: the height stays and the length changes.
          const rise = s.lengthCm * sin(rad(s.angleDeg));
          const deg = min(90, max(5, (Math.atan2(y - win.Y(0), x + 3.45) * 180) / PI));
          s.angleDeg = Math.round(deg * 2) / 2;
          s.lengthCm = min(80, rise / sin(rad(s.angleDeg)));
        } else if (kind(s) === 'tilt') {
          const a = rad(s.angleDeg);
          const along = ((x + 3.45) * cos(a) + (y - win.Y(0)) * sin(a)) / (win.Y(1) - win.Y(0));
          s.lengthCm = min(80, max(1, along * 100));
        } else if (kind(s) === 'multi') {
          const hm = min(120, max(4, 2000 * win.inv('y', y)));
          s.hwCm = min(40, max(1, s.hwCm + (hm - s.hmMm) / 20));
          s.hmMm = hm;
        } else s.hCm = min(80, max(1, 200 * win.inv('y', y)));
        settle(s);
      },
    },
  },
  sliders: [
    ['kPa', 'Pressure in the tank (kPa gauge)', [0.1, 7.8, 0.01], CSS.gold],
    ['Pa', 'Pressure across the filter (Pa)', (s) => [10, min(1500, 9.7 * 80 * sin(rad(s.angleDeg)) * 10), 1], CSS.gold],
    ['angleDeg', 'Slope of the tube (degrees)', [5, 90, 0.5]],
    ['hmMm', 'Mercury column (mm)', [5, 120, 1]],
    ['hwCm', 'Water above the mercury (cm)', [2, 40, 0.5], CSS.blue],
    ['diameterMm', 'Bore of the tube (mm)', (s) => (kind(s) === 'multi' ? [2, 6, 0.5] : [3, 12, 0.5])],
  ],
  hidden: (s, key) => !{ utube: ['kPa', 'diameterMm'], tilt: ['Pa', 'angleDeg', 'diameterMm'], multi: ['hmMm', 'hwCm', 'diameterMm'] }[kind(s)].includes(key),
  get: (s, key) => (key === 'kPa' ? Number((manometerGauge(legsOf(s), G) / 1e3).toPrecision(4)) : key === 'Pa' ? Number(manometerGauge(legsOf(s), G).toPrecision(4)) : s[key]),
  set(s, key, value) {
    rebase(s, model);
    if (key === 'kPa') s.hCm = (value * 1e5) / (RHO_W * G);
    else if (key === 'Pa') s.lengthCm = (value * 100) / (RHO_W * G * sin(rad(s.angleDeg)));
    else if (key === 'angleDeg') {
      const rise = s.lengthCm * sin(rad(s.angleDeg));
      s.angleDeg = value;
      s.lengthCm = min(80, rise / sin(rad(value)));
    } else s[key] = value;
    if (calm()) settle(s);
    else Object.assign(s, { t: 0 }).run.playing = true;
  },
  note: 'Drag the surface to change the pressure. Press Play to open the valve again.',
  pace(s) {
    s.run.speed = 1;
    s.t = quiet(s);
  },
  seek(s) { if (calm()) s.t = quiet(s); },
  tick(dt, s) {
    if (!s.run.playing) return false;
    advance(s, dt);
    if (s.t >= quiet(s)) {
      s.t = quiet(s);
      s.run.playing = false;
    }
    return true;
  },
  replay(s) { if (s.t >= quiet(s) * 0.999) Object.assign(s, { x0: 0, v0: 0, t: 0 }); },
  sweep: (s) => (kind(s) === 'tilt' ? { key: 'angleDeg', lo: 5, hi: 90 } : kind(s) === 'multi' ? { key: 'hmMm', lo: 10, hi: 120 } : { key: 'hCm', lo: 5, hi: 80 }),
  compute(s) {
    const legs = legsOf(s);
    const gauge = manometerGauge(legs, G);
    const { x, v } = model.exact(s, s.t || 0);
    const height = legs[0].drop;
    return { rhoW: RHO_W, gauge, pAbs: P_ATM + gauge, height, x, v, now: kind(s) === 'tilt' ? x * sin(rad(s.angleDeg)) : 2 * x, residual: manometerResidual(gauge, legs, G), diameterMm: s.diameterMm };
  },
  verify(s, c) {
    const [m, k, K] = column(s);
    const at = rest(s);
    const T = 1.3;
    const there = model.exact(s, T);
    const [x] = integrate((_, [y, v]) => [v, -(k * v + K * (y - at)) / m], 0, [s.x0, s.v0], T, 6000).end;
    // Down each column in thin slices.
    let sum = 0;
    for (const { rho, drop } of legsOf(s)) for (let i = 0; i < 500; i++) sum += (rho * G * drop) / 500;
    return max(abs(x - there.x) / max(at, 1e-3), abs(sum - c.gauge) / max(1, abs(c.gauge)), abs(c.residual) / max(1, abs(c.gauge)));
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const K = kind(s);
    // Hold the scale still until the column outgrows it.
    const want = K === 'tilt' ? max(0.16, (s.lengthCm / 100) * 1.15) : K === 'multi' ? max(0.1, s.hmMm / 1000, 1.3 * (s.hwCm / 100 - s.hmMm / 2000)) : max(0.2, (s.hCm / 100) * 1.25);
    const step = niceStep(want / 4);
    const span = Math.ceil(want / step - 1e-9) * step;
    const pTop = max(c.gauge, K === 'multi' ? RHO_HG * G * c.height : 0) * 1.3;
    const pStep = niceStep(max(pTop, 1) / 4);
    const reach = [0, Math.ceil(pTop / pStep) * pStep];
    const long = 3.2; // the longest tube the picture has room for
    const metres = K === 'tilt' ? (span * 5.8) / long : K === 'multi' ? 2.3 * span : 1.5 * span;
    const yRange = K === 'tilt' ? [-0.13 * metres, 0.87 * metres] : K === 'multi' ? [-0.62 * metres, 0.38 * metres] : [-0.56 * metres, 0.44 * metres];
    const size = [...reach, ...yRange].join();
    if (size !== h.sizeKey) {
      h.sizeKey = size;
      win.fit({ x: reach, y: yRange });
    }
    win.face(ctx);
    const { X, Y } = win;
    const x = ctx.blind ? 0 : model.exact(s, ctx.t).x;
    const r = 0.075 + 0.011 * s.diameterMm;
    const t = shape(s, win, span);
    const { k } = t;
    const tilt = K === 'tilt';
    const two = K === 'multi';
    h.tank.visible = !tilt;
    h.duct.visible = h.mat.visible = h.flow.visible = h.leads.visible = tilt;
    stage.show(tags.dirty, tilt);
    h.end.visible = tilt;
    h.well.visible = h.jar.visible = tilt;
    h.upper.show(two);
    h.gas.show(!tilt && !two);
    stage.show(tags.other, two);
    stage.show(tags.hw, two);
    h.lower.mesh.material.color.set(two ? HG : BLUE);
    h.lower.mesh.material.metalness = two ? 0.55 : 0;

    let surface;
    let low; // the surface on the tank's side
    if (tilt) {
      const u = x * k;
      h.glass.draw((f) => t.at(0.1 + f * (t.long * 1.12 - 0.1)), r + 0.035);
      h.lower.draw((f) => t.at(0.1 + f * max(0.01, u - 0.1)), r);
      surface = t.at(u);
      low = Y(0);
      h.well.position.set(WELL, low - 0.3, 0);
      h.well.scale.set(0.9, 0.6, 0.9);
      h.jar.position.set(WELL, low - 0.08, 0);
      h.jar.scale.set(0.9, 1.04, 0.9);
      const e = t.at(t.long * 1.12);
      h.end.position.set(...e);
      const wall = DUCT.y - 0.46;
      const bend = min(DUCT.x[1] - 0.1, max(DUCT.clean, e[0]));
      setFatSegments(h.leads, [WELL, low + 0.42, 0, WELL, wall, 0, e[0], e[1], 0, bend, e[1], 0, bend, e[1], 0, bend, wall, 0]);
    } else {
      const u = x * k;
      surface = [t.xr, Y(x), 0];
      low = Y(-x);
      const topL = -(t.top - 0.45 - Y(0));
      h.glass.draw((f) => { const a = topL; const b = t.right + (t.top - Y(0)); return t.at(a + f * (b - a)); }, r + 0.035);
      h.lower.draw((f) => t.at(u + f * (t.right + u - u)), r);
      h.tank.position.set(t.xl - 0.25, t.top, 0);
      const pipeTop = -(t.top - 0.5 - Y(0));
      if (two) h.upper.draw((f) => t.at(pipeTop + f * (u - pipeTop)), r);
      else h.gas.draw((f) => t.at(pipeTop + f * (u - pipeTop)), r);
    }
    h.surface.position.set(surface[0], surface[1], 0.4);

    // The pressure beside each height. From the open surface it grows by ρg for every metre down.
    const rho = two ? RHO_HG : RHO_W;
    const drop = (surface[1] - low) / k;
    const pLow = rho * G * drop;
    const line = two ? h.curveHg : h.curve;
    h.curve.visible = true;
    h.curveHg.visible = two;
    updateFatLine(line, [X(0), surface[1], 0.05, X(pLow), low, 0.05]);
    const A = s.hwCm / 100 - (s.hmMm / 2000); // height of the tank's tap above the level line
    if (two) updateFatLine(h.curve, [X(pLow), low, 0.05, X(pLow - RHO_W * G * (A + x)), Y(A), 0.05]);
    const pTank = ctx.blind ? 0 : c.gauge;
    const [g0, g1] = two ? [Y(A) - 0.25, Y(A) + 0.25] : [low, win.at.y[1]];
    updateFatLine(h.held, [X(pTank), g0, 0.06, X(pTank), g1, 0.06]);

    // The height that matters, between the two surfaces.
    const hx = tilt ? surface[0] + 0.5 : t.xl + 0.72;
    setFatSegments(h.size, [hx, low, 0.1, hx, surface[1], 0.1, ...(tilt ? [t.from[0] + 0.3, low, 0.1, hx + 0.12, low, 0.1, surface[0] + 0.15, surface[1], 0.1, hx + 0.12, surface[1], 0.1] : [t.xl + r + 0.08, low, 0.1, hx + 0.12, low, 0.1, hx - 0.12, surface[1], 0.1, t.xr - r - 0.08, surface[1], 0.1])]);
    const cm = drop * 100;
    stage.say(tags.h, two ? `${num(drop * 1000)} mm` : `${num(cm)} cm`);
    tags.h.position.set(hx + 0.55, (low + surface[1]) / 2, 0.2);
    stage.say(tags.p, `${tilt ? '' : 'tank '}${pressure(c.gauge)}`);
    if (tilt) tags.p.position.set(DUCT.filter, DUCT.y + 0.75, 0.5);
    else tags.p.position.set(t.xl + 0.25, t.top + 0.86, 0.5);
    tags.open.position.set(tilt ? DUCT.clean + 0.45 : t.xr + 0.1, tilt ? DUCT.y : t.top + 0.32, 0.2);
    tags.dirty.position.set(DUCT.dirty + 0.75, DUCT.y + 0.24, 0.2);
    stage.say(tags.open, tilt ? 'clean side' : 'open to the air');
    tags.liquid.position.set(tilt ? WELL : two ? t.xl + 0.62 : t.xl + t.r, tilt ? low - 0.3 : two ? (low + Y(A)) / 2 : t.foot - t.r + 0.42, 0.2);
    if (two) {
      stage.say(tags.hw, `${num((A + x) * 100)} cm`);
      tags.hw.position.set(t.xl - 0.62, (low + Y(A)) / 2, 0.2);
      tags.other.position.set(t.xl + t.r, t.foot - t.r + 0.42, 0.2);
    }
    tags.hint.position.set(surface[0] + (tilt ? 0.2 : 0.75), surface[1] + (tilt ? 0.75 : 0.62), 0.2);
    stage.show(tags.hint, h.offered && !ctx.blind && !s.run.playing);
    return [];
  },
  law: (s) => (kind(s) === 'multi' ? [String.raw`P=\rho_\text{Hg}\,g\,h_1-\rho_\text{w}\,g\,h_2`, String.raw`P_\text{abs}=P_\text{atm}+P`] : kind(s) === 'tilt' ? [String.raw`P=\rho g L\sin\theta`, String.raw`h=L\sin\theta`] : [String.raw`P=\rho g h`, String.raw`P_\text{abs}=P_\text{atm}+P`]),
  liveRows(s, c) {
    const K = kind(s);
    const now = c.now;
    if (K === 'multi') return term('down the mercury', `+${pressure(RHO_HG * G * c.height)}`) + term('up the water', `−${pressure(RHO_W * G * (s.hwCm / 100))}`, CSS.blue) + total('gauge pressure', pressure(c.gauge)) + term('absolute pressure', pressure(c.pAbs));
    return (K === 'tilt' ? term('length along the tube', `${num(c.x * 100)} cm`) : '') + term('height h now', `${num(now * 100)} cm`, CSS.green) + term('ρgh now', pressure(RHO_W * G * now), CSS.blue) + total(K === 'tilt' ? 'across the filter' : 'tank, gauge', pressure(c.gauge)) + (K === 'tilt' ? '' : term('tank, absolute', pressure(c.pAbs)));
  },
  coach: (s) => (kind(s) === 'multi' ? { title: 'Down adds, up takes away', body: 'Start at the open surface, where the gauge pressure is zero. Going down through mercury adds pressure fast. Going up through water takes a little back. The slope of each line on the right is ρg.' }
    : kind(s) === 'tilt' ? { title: 'A tilt spreads out a small height', body: 'The pressure still depends on the height alone. Laid at 10 degrees, the tube spreads each centimetre of height over nearly six centimetres of glass, so a small pressure can be read.' }
      : { title: 'Read it when it is still', body: 'The column swings past its height before it settles. A narrow bore settles sooner, because the wall drags on more of the liquid. The bore never changes where it settles.' }),
});

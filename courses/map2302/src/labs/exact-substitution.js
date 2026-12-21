/** Shows an exact equation as a walk along one level of a landscape F(x, y). Each F has an explicit
 * solution for y; verify() steps y′=−M/N by RK4 and differentiates F numerically against μM and μN. */
import { integrate } from '@flux/subjects/math/ode.js';
import { exactCubic, factorQuadratic } from '@flux/subjects/math/ode-methods.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { defineScene, term, total } from '../scene/lab.js';
import { Arrow, CSS, M, THREE, createStage, fatLine, fatSegments, grip } from '../scene/stage.js';
import { clock, holdStart, runOn } from '../scene/clock.js';
import { createRun, createWindow, roundTicks } from '../scene/window.js';
import { signed } from '../scene/phase.js';
import { niceStep } from '../scene/run.js';

const { abs, hypot, max, min, sqrt } = Math;
/** M dx + N dy = 0, its factor μ, the landscape F with F_x=μM and F_y=μN, and y on the level through the start. */
export const FIELDS = {
  // A temperature that solves Laplace's equation, as a steady temperature in a plate does.
  plate: {
    F: (s, x, y) => s.T0 + s.A * (x * x - y * y) + s.B * x * y + s.D * y,
    M: (s, x, y) => 2 * s.A * x + s.B * y,
    N: (s, x, y) => s.B * x - 2 * s.A * y + s.D,
    solve(s, x) {
      const b = s.B * x + s.D;
      const c = s.A * x * x + s.T0 - this.F(s, s.x0, s.y0);
      const side = Math.sign(this.N(s, s.x0, s.y0)) || 1;
      const d = b * b + 4 * s.A * c;
      return d < 0 ? NaN : (b - side * sqrt(d)) / (2 * s.A);
    },
  },
  cubic: { F: (s, x, y) => exactCubic.F(x, y), M: (s, x, y) => exactCubic.M(x, y), N: (s, x, y) => exactCubic.N(x, y), solve: (s, x) => exactCubic.solve(s.x0, s.y0, x) },
  quadratic: {
    F: (s, x, y) => factorQuadratic.F(x, y), M: (s, x, y) => factorQuadratic.M(x, y), N: (s, x, y) => factorQuadratic.N(x, y), mu: (s, x) => x,
    solve(s, x) { try { return factorQuadratic.solve(s.x0, s.y0, x); } catch { return NaN; } },
  },
  power: {
    F: (s, x, y) => x ** s.p * y + (s.q * x ** (s.p + 1)) / (s.p + 1),
    M: (s, x, y) => s.p * y + s.q * x, N: (s, x) => x, mu: (s, x) => x ** (s.p - 1),
    solve(s, x) { return (this.F(s, s.x0, s.y0) - (s.q * x ** (s.p + 1)) / (s.p + 1)) / x ** s.p; },
  },
};
const mu = (f, s, x) => (f.mu ? f.mu(s, x) : 1);
const scenarios = [
  { id: 'plate', short: 'Heated plate', name: 'One temperature across a heated plate', field: 'plate', T0: 60, A: 5, B: 10, D: 20, x0: 0, y0: 1, t0: 0, t: 2, box: [0, 4, -2, 2] },
  { id: 'exact', short: 'Exact', name: 'Exact: (2xy+1)dx+(x²+3y²)dy=0', field: 'cubic', x0: 0, y0: 1, t0: 0, t: 1.5, box: [-0.5, 2.5, -1.5, 1.5] },
  { id: 'factor', short: 'With a factor', name: 'A factor of x: (3xy+y²)dx+(x²+xy)dy=0', field: 'quadratic', x0: 1, y0: 1, t0: 1, t: 2, box: [0, 3, -1, 2] },
  { id: 'power', name: 'A power of x: (py+qx)dx+x dy=0', field: 'power', p: 2, q: 3, x0: 1, y0: 2, t0: 1, t: 2, box: [0, 4, -2, 2] },
];
const level = (s) => FIELDS[s.field].F(s, s.x0, s.y0);

const memo = { key: '', path: null };
/** The solution y(x) from the start each way, and the whole level curve, which can turn back where y(x) ends. */
function path(s) {
  const f = FIELDS[s.field];
  const key = [s.field, s.x0, s.y0, s.T0, s.A, s.B, s.D, s.p, s.q, ...s.box].join();
  if (key === memo.key) return memo.path;
  const [x0, x1, y0, y1] = s.box;
  const inside = (x, y) => x >= x0 - 1e-9 && x <= x1 + 1e-9 && y >= y0 - 1e-9 && y <= y1 + 1e-9;
  const go = (to) => {
    const out = [[s.x0, s.y0]];
    for (let i = 1; i <= 400; i++) {
      const x = s.x0 + ((to - s.x0) * i) / 400;
      const y = f.solve(s, x);
      if (!Number.isFinite(y) || !inside(x, y) || abs(y - out.at(-1)[1]) > 0.25 * (y1 - y0)) break;
      out.push([x, y]);
    }
    return out;
  };
  // Along the level, at right angles to the gradient, in steps of equal length.
  const walk = (way) => {
    const out = [[s.x0, s.y0]];
    const h = (0.006 * (x1 - x0)) * way;
    const dir = ([x, y]) => { const [m, n] = [f.M(s, x, y), f.N(s, x, y)]; const d = hypot(m, n) || 1; return [n / d, -m / d]; };
    for (let i = 0; i < 500; i++) {
      const [x, y] = out.at(-1);
      const k = dir([x, y]);
      const m = dir([x + (h / 2) * k[0], y + (h / 2) * k[1]]);
      const q = [x + h * m[0], y + h * m[1]];
      if (!inside(...q)) break;
      out.push(q);
    }
    return out;
  };
  memo.key = key;
  memo.path = { ahead: go(x1), back: go(x0), level: [...walk(-1).reverse(), ...walk(1).slice(1)] };
  return memo.path;
}
const time = clock({ end: (s) => max(path(s).ahead.at(-1)[0], s.x0 + 1e-6), watch: 8 });

const G = 34;
/** Contour segments of a G×G grid of heights, by marching along each cell's four edges. */
function contours(v, levels, at) {
  const out = [];
  for (const L of levels) for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    const cut = [];
    for (let k = 0; k < 4; k++) {
      const [a, b] = [c[k], c[(k + 1) % 4]];
      const [p, q] = [v[a[0]][a[1]] - L, v[b[0]][b[1]] - L];
      if (p > 0 !== q > 0) { const f = p / (p - q); cut.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]); }
    }
    for (let k = 0; k + 1 < cut.length; k += 2) out.push(...at(...cut[k], L), ...at(...cut[k + 1], L));
  }
  return out;
}

function build(ctx) {
  const stage = createStage(ctx);
  const win = createWindow(stage, {
    x: { name: 'x', n: 5, at: [-3.6, 3.6] },
    y: { name: 'F', color: CSS.gold, n: 5, at: [-2.4, 2.4] },
    z: { name: 'y', n: 5, at: [3.6, -3.6] },
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((G + 1) ** 2 * 3), 3));
  const index = [];
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const p = i * (G + 1) + j;
    index.push(p, p + 1, p + G + 2, p, p + G + 2, p + G + 1);
  }
  geometry.setIndex(index);
  const start = stage.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshBasicMaterial({ color: M.white })));
  const arrow = stage.add(new Arrow(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, M.red, undefined, undefined, 0.045), true);
  return {
    stage, win, start, arrow,
    run: createRun(stage),
    back: stage.strand(200, () => 0.34, { width: 2.2 }),
    whole: stage.strand(400, () => 0.22, { width: 1.6 }),
    shadow: stage.strand(200, () => 0.4, { width: 2 }),
    skin: stage.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: M.gold, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, roughness: 0.9 })), true),
    lines: stage.add(fatSegments(new Array(6000 * 6).fill(0), { color: M.gold, width: 1.4, opacity: 0.55 }), true),
    drop: stage.add(fatLine([0, 0, 0, 0, 1, 0], { color: M.yellow, width: 1.4, opacity: 0.6 }), true),
    startGrip: grip(start, 0.8),
    tags: {
      now: stage.tag('', { color: CSS.yellow, rank: 8, answer: true }),
      level: stage.tag('', { color: CSS.gold, rank: 7, answer: true }),
      up: stage.tag('steepest', { color: CSS.red, cls: 'part', rank: 6, answer: true }),
      end: stage.tag('y(x) ends', { cls: 'part', rank: 5, answer: true }),
    },
    hint: stage.tag('Drag the start', { cls: 'hint', rank: 9 }),
    offered: true,
    key: '',
  };
}

export default defineScene({
  id: 'exact-substitution', exam: 'u1', title: 'Level curves', hint: 'Drag the start over the landscape.', gapLimit: 1e-6, scenarios,
  scene: {
    views: {
      space: { label: '3D', dir: [0.5, 0.62, 0.86], at: [-0.1, -0.3, 0], w: 5.9, h: 4.6 },
      above: { label: 'From above', flat: true, dir: [0, 1, 0.001], at: [0.2, 0, 0.15], w: 4.8, h: 4.7 },
      side: { label: 'From the side', flat: true, dir: [0, 0, 1], at: [0, -0.2, 0], w: 4.7, h: 3.7 },
    },
    hand: {
      parts: (h) => [{ grip: h.startGrip, axis: 'xz' }],
      down(s, h) {
        h.offered = false;
        holdStart(s);
      },
      move(s, h, p) {
        const [x0, x1, y0, y1] = s.box;
        const pin = (v, lo, hi) => { const u = niceStep((hi - lo) / 100); return Number((Math.round(min(max(v, lo), hi) / u) * u).toPrecision(6)); };
        const least = ['quadratic', 'power'].includes(s.field) ? x0 + 0.12 * (x1 - x0) : x0;
        const f = FIELDS[s.field];
        const next = { x0: pin(h.win.inv('x', p.x), least, x0 + 0.85 * (x1 - x0)), y0: pin(h.win.inv('z', p.z), y0, y1) };
        // Where N is zero the curve is vertical, and y is not a function of x.
        if (abs(f.N(s, next.x0, next.y0)) < 0.02 * (abs(f.M(s, next.x0, next.y0)) + 1e-9)) return;
        Object.assign(s, next, { t0: next.x0, t: next.x0 });
      },
      up: runOn,
    },
  },
  sliders: [
    ['x0', 'Start x₀', (s) => [s.box[0], s.box[1], 0.05]],
    ['y0', 'Start y₀', (s) => [s.box[2], s.box[3], 0.05]],
    ['p', 'Power p', [1, 4, 1]],
    ['q', 'Coefficient q', [-4, 4, 1]],
  ],
  set(s, key, v) {
    s[key] = v;
    if (key === 'x0') { s.t = max(s.t, v); s.t0 = v; }
  },
  hidden: (s, key) => (key === 'p' || key === 'q' ? s.field !== 'power' : false),
  note: 'Height is F(x, y). The path never changes height.',
  ...time,
  compute(s) {
    const f = FIELDS[s.field];
    const last = path(s).ahead.at(-1)[0];
    const x = min(s.t, last);
    const y = f.solve(s, x);
    const m = mu(f, s, x);
    return { t: x, x, y, C: level(s), F: f.F(s, x, y), M: f.M(s, x, y), N: f.N(s, x, y), Fx: m * f.M(s, x, y), Fy: m * f.N(s, x, y), slope: -f.M(s, x, y) / f.N(s, x, y) };
  },
  verify(s, c) {
    const f = FIELDS[s.field];
    const y = integrate((x, v) => -f.M(s, x, v) / f.N(s, x, v), s.x0, s.y0, c.x, 8192).end;
    const e = 1e-5;
    const size = max(1, abs(c.C), abs(c.Fx), abs(c.Fy));
    const fx = (f.F(s, c.x + e, c.y) - f.F(s, c.x - e, c.y)) / (2 * e);
    const fy = (f.F(s, c.x, c.y + e) - f.F(s, c.x, c.y - e)) / (2 * e);
    return max(abs(y - c.y), abs(c.F - c.C) / size, abs(fx - c.Fx) / size, abs(fy - c.Fy) / size);
  },
  init: build,
  syncViews(s, c, ctx) {
    const h = ctx.handle;
    const { stage, win, tags } = h;
    const f = FIELDS[s.field];
    if (s.run.fresh) {
      h.offered = true;
      s.run.fresh = false;
      h.key = '';
      // A problem may ask about a point outside the usual window.
      const [x0, x1, y0, y1] = s.box;
      const far = [s.y0, f.solve(s, s.t)].filter(Number.isFinite);
      const u = niceStep((y1 - y0) / 10);
      s.box = [min(x0, s.x0), max(x1, Math.ceil(1.1 * s.t * 4) / 4), min(y0, Math.floor((min(...far) - u) / u) * u), max(y1, Math.ceil((max(...far) + u) / u) * u)];
      if (min(...far) >= y0) s.box[2] = y0;
      if (max(...far) <= y1) s.box[3] = y1;
      // One scale both ways, or right angles would not look right.
      const more = s.box[1] - s.box[0] - (s.box[3] - s.box[2]);
      if (more > 0) { s.box[2] -= more / 2; s.box[3] += more / 2; } else s.box[1] -= more;
      win.label({ y: { name: s.field === 'plate' ? 'temperature' : 'F', unit: s.field === 'plate' ? '°C' : '' }, x: { unit: s.field === 'plate' ? 'dm' : '' }, z: { unit: s.field === 'plate' ? 'dm' : '' } });
      time.pace(s);
    }
    const [bx0, bx1, by0, by1] = s.box;
    const sheet = [s.field, s.p, s.q, ...s.box].join();
    if (sheet !== h.sheet) {
      h.sheet = sheet;
      h.v = Array.from({ length: G + 1 }, (_, i) => Array.from({ length: G + 1 }, (_, j) => f.F(s, bx0 + (i / G) * (bx1 - bx0), by0 + (j / G) * (by1 - by0))));
      const all = h.v.flat();
      const t = roundTicks(min(...all), max(...all), 10);
      win.fit({ x: [bx0, bx1], z: [by0, by1], y: [t.list[0] - t.step, t.list.at(-1) + t.step] });
      // This F has a double root along x=0, where its zero level is an edge and not a curve.
      h.levels = s.field === 'quadratic' ? t.list.filter((L) => L !== 0) : t.list;
      h.key = '';
    }
    const seen = win.face(ctx);
    const { X, Y, Z } = win;
    if (seen.moved || h.key !== sheet) {
      h.key = sheet;
      const p = h.skin.geometry.attributes.position;
      const gx = (i) => X(bx0 + (i / G) * (bx1 - bx0));
      const gz = (j) => Z(by0 + (j / G) * (by1 - by0));
      h.v.forEach((row, i) => row.forEach((v, j) => p.setXYZ(i * (G + 1) + j, gx(i), Y(v), gz(j))));
      p.needsUpdate = true;
      h.skin.geometry.computeVertexNormals();
      h.skin.geometry.computeBoundingSphere();
      setFatSegments(h.lines, contours(h.v, h.levels, (i, j, L) => [gx(i), Y(L) + 0.01, gz(j)]));
    }
    const { ahead, back, level: all } = path(s);
    const C = level(s);
    const at = ([x, y]) => [X(x), Y(C) + 0.03, Z(y)];
    const on = (x) => at([x, f.solve(s, x)]);
    const last = ahead.at(-1)[0];
    const pick = (list) => (_, k) => at(list[Math.round(k * (list.length - 1))]);
    const now = ahead.length > 1 ? h.run.draw(s.x0, ctx.t, last, (x) => (x >= last ? at(ahead.at(-1)) : on(x))) : s.x0;
    if (ahead.length < 2) h.run.dot.position.set(...at(ahead[0]));
    h.back.draw(pick(back));
    h.whole.draw(pick(all));
    h.shadow.draw((i, k) => { const [x, , z] = pick(all)(i, k); return [x, win.at.y[0], z]; });
    h.start.position.set(...at([s.x0, s.y0]));
    const dot = h.run.dot.position;
    h.shadow.line.visible = !seen.above;
    h.drop.visible = !seen.above;
    if (h.drop.visible) h.drop.geometry.setPositions([dot.x, dot.y, dot.z, dot.x, win.at.y[0], dot.z]);

    // The gradient lies in the x–y plane, and at equal scales it stands square to the path.
    const y = f.solve(s, now);
    const flat = new THREE.Vector3(f.M(s, now, y), 0, -f.N(s, now, y)).multiplyScalar(mu(f, s, now)).normalize();
    h.arrow.visible = !seen.front && Number.isFinite(flat.x) && flat.lengthSq() > 0.5;
    if (h.arrow.visible) {
      h.arrow.position.copy(dot);
      h.arrow.setDirection(flat);
      h.arrow.setLength(1.15);
      tags.up.position.copy(dot).addScaledVector(flat, 1.5);
    }
    stage.show(tags.up, h.arrow.visible);
    const unit = s.field === 'plate' ? ' °C' : '';
    stage.say(tags.now, `y = ${signed(Number(y.toPrecision(3)))}`);
    tags.now.position.copy(dot).addScaledVector(flat, -0.35).add(new THREE.Vector3(0, seen.above ? 0 : 0.42, seen.above ? 0.32 : 0));
    stage.show(tags.now, now > s.x0 + 0.03 * (bx1 - bx0) && !seen.front);
    stage.say(tags.level, `${s.field === 'plate' ? 'T' : 'F'} = ${signed(Number(C.toPrecision(4)))}${unit}`);
    tags.level.position.set(...at([s.x0, s.y0]));
    tags.level.position.x += 0.95;
    tags.level.position.y += seen.above ? 0 : 0.38;
    if (seen.above) tags.level.position.z -= 0.25;
    stage.show(tags.level, true);
    const turns = last < bx1 - 1e-6 && abs(f.N(s, ...ahead.at(-1))) < 0.2 * abs(f.M(s, ...ahead.at(-1)));
    tags.end.position.set(...at(ahead.at(-1)));
    tags.end.position.x += 0.75;
    stage.show(tags.end, turns);
    h.hint.position.copy(h.start.position).add(new THREE.Vector3(1, seen.above ? 0 : 0.95, seen.above ? -0.75 : 0));
    stage.show(h.hint, h.offered && !ctx.blind && !seen.front);
    return [{ object: h.start, r: 0.15 }];
  },
  law: (s) => ({
    plate: [String.raw`T_x\,dx+T_y\,dy=0`, String.raw`T(x,y)=T(x_0,y_0)`],
    cubic: [String.raw`(2xy+1)\,dx+(x^2+3y^2)\,dy=0`, String.raw`F=x^2y+x+y^3=C`],
    quadratic: [String.raw`(3xy+y^2)\,dx+(x^2+xy)\,dy=0`, String.raw`\mu=x,\quad F=x^3y+\tfrac12x^2y^2=C`],
    power: [String.raw`(py+qx)\,dx+x\,dy=0`, String.raw`\mu=x^{p-1},\quad F=x^py+\tfrac{q\,x^{p+1}}{p+1}=C`],
  })[s.field],
  liveRows: (s, c) => term('x', signed(c.x)) + total('y', signed(c.y)) + term(s.field === 'plate' ? 'temperature here' : 'F here', `${signed(c.F)}${s.field === 'plate' ? ' °C' : ''}`, CSS.gold) + term(s.field === 'plate' ? 'Tₓ' : 'Fₓ', signed(c.Fx), CSS.red) + term(s.field === 'plate' ? 'Tᵧ' : 'Fᵧ', signed(c.Fy), CSS.red) + term('slope −Fₓ/Fᵧ', signed(c.slope)),
  coach: (s) => (s.field === 'plate'
    ? { title: 'Stay at one temperature', body: 'Along the path the temperature does not change, so Tₓdx + Tᵧdy = 0. That is an exact equation, and the temperature is its F. Heat flows across the path at a right angle.' }
    : FIELDS[s.field].mu ? { title: 'A factor makes the landscape', body: 'As written, no F has these two parts as its slopes. Multiply by a power of x and one does. The solutions are its levels.' }
      : { title: 'The solution is a level', body: 'M and N are the slopes of one landscape F. Going along the solution, F stays put. From the side, the whole path is one flat line.' }),
});

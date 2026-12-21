/**
 * Time, position and velocity as three axes. Now is always X = 0: the past streams away to the left
 * and the future waits on the right. From the side it is the time graph. Along the time axis it is
 * the phase portrait.
 */
import { CSS, M, fatLine, smooth, updateFatLine, THREE } from './stage.js';
import { at, niceStep } from './run.js';
import { fig } from '../ui/format.js';

const T0 = -9;
const T1 = 6;
export const PHASE_VIEWS = {
  space: { label: '3D', dir: [0.66, 0.4, 0.7], at: [-1.5, 0.9, 0], w: 6.5, h: 5.4 },
  graph: { label: 'Time graph', flat: true, dir: [0, 0, 1], at: [(T0 + T1) / 2, 0.95, 0], w: 8.1, h: 5.4 },
  phase: { label: 'Phase portrait', flat: true, dir: [-1, 0, 0], at: [0, 0.95, 0], w: 4.9, h: 5.4 },
};
/** A signed number for a label, with a true minus sign. */
export const signed = (x) => fig(Math.abs(x) < 1e-12 ? 0 : x).replace('-', '−');

/** A live number with as many decimals as `step` deserves, so it does not jitter as it moves. */
export const steady = (x, step) => {
  const t = x.toFixed(Math.max(0, Math.min(6, 1 - Math.floor(Math.log10(step / 3) + 1e-9))));
  return Number(t) === 0 ? t.replace('-', '') : t.replace('-', '−');
};

/** `axes.x = { name, unit, times }`: `times` turns the SI value into the unit shown. */
export function createPhase(stage, axes) {
  const floor = stage.plane([T0, T1], [-4, 4], (a, b) => [a, 0, b]);
  const wall = stage.plane([T0, T1], [-4, 4], (a, b) => [a, b, 0]);
  const face = stage.plane([-4, 4], [-4, 4], (a, b) => [0, b, a]);
  const lines = [[T0, 0, 0, T1, 0, 0], [0, -4, 0, 0, 4, 0], [0, 0, -4, 0, 0, 4]].map(stage.axis);
  const names = {
    t: stage.tag(axes.t.name, { cls: 'name', rank: 8, x: T1 + 0.45 }),
    x: stage.tag(axes.x.name, { cls: 'name', rank: 8, color: CSS.blue, y: 3.4 }),
    v: stage.tag(axes.v.name, { cls: 'name', rank: 8, color: CSS.green, z: 4.5 }),
  };
  const ticks = { t: [], x: [], v: [] };
  for (const u of [-8, -6, -4, -2, 2, 4]) ticks.t.push(stage.tag('', { cls: 'tick', rank: u % 4 ? 2 : 3, x: u, y: -0.3 }));
  for (const u of [-2, -1, 1, 2]) ticks.x.push(stage.tag('', { cls: 'tick', rank: Math.abs(u) === 2 ? 3 : 2, y: u }));
  for (const u of [-2, 2]) ticks.v.push(stage.tag('', { cls: 'tick', rank: 2, y: -0.3, z: u }));

  const past = stage.strand(520, stage.PAST);
  const future = stage.strand(360, stage.FUTURE, { width: 2.2 });
  const dot = stage.bead();
  const reach = stage.add(fatLine([0, 0, 0, 0, 0, 1], { color: M.green, width: 2 }), true);
  const speed = stage.tag('', { color: CSS.green, rank: 5, answer: true });

  /** Model units per scene unit, eased so that a rescale is a zoom and not a jump. */
  const scale = { t: 0, x: 0, v: 0 };
  const goal = { t: 1, x: 1, v: 1 };
  let shown = '';
  /** Pick round steps so that `size` fills the space and one natural period is about three units. */
  function setScale(size, w0) {
    goal.x = niceStep((size || 1) / 3.2);
    goal.v = goal.x * w0;
    goal.t = niceStep((2 * Math.PI) / w0 / 5);
    if (!scale.t) Object.assign(scale, goal);
  }
  const tick = (o, value, a) => stage.say(o, `${signed(value * (a.times || 1))} ${a.unit}`);
  function ease(dt) {
    const f = Math.min(1, dt * 7);
    for (const k of ['t', 'x', 'v']) {
      scale[k] *= (goal[k] / scale[k]) ** f;
      if (Math.abs(scale[k] / goal[k] - 1) < 1e-3) scale[k] = goal[k];
    }
    const key = `${goal.t}|${goal.x}|${goal.v}`;
    if (key === shown) return;
    shown = key;
    for (const o of ticks.t) tick(o, o.position.x * goal.t, axes.t);
    for (const o of ticks.x) tick(o, o.position.y * goal.x, axes.x);
    for (const o of ticks.v) tick(o, o.position.z * goal.v, axes.v);
  }

  const looking = new THREE.Vector3();
  const right = new THREE.Vector3();
  /** Draw the state at time t with its past and future. Returns what the lab's own parts need. */
  function draw(s, model, { camera, controls, t, dt = 0.016 }) {
    ease(dt);
    const now = at(s, model, t);
    const y = now.x / scale.x;
    const z = now.v / scale.v;
    const place = (r, X) => r && [X, r.x / scale.x, r.v / scale.v];
    past.draw((i, f) => place(at(s, model, t + f * T0 * scale.t), f * T0));
    future.draw((i, f) => place(model.exact(s, t + f * T1 * scale.t), f * T1));
    dot.position.set(0, y, z);
    updateFatLine(reach, [0, y, 0, 0, y, z]);

    // Each ruled plane shows as the view turns to face it.
    looking.copy(camera.position).sub(controls.target).normalize();
    const [fx, fy, fz] = looking.toArray().map(Math.abs);
    floor(smooth(fy, 0.02, 0.2));
    wall(smooth(fz, 0.93, 0.998));
    face(smooth(fx, 0.93, 0.998));
    const alongT = fx > 0.97;
    const alongV = fz > 0.985;
    for (const o of [...ticks.t, names.t]) stage.show(o, !alongT);
    for (const o of [...ticks.v, names.v]) stage.show(o, !alongV);
    lines[0].visible = !alongT;
    lines[2].visible = !alongV;
    right.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
    for (const o of [...ticks.x, names.x]) o.position.set(-right.x * 0.9, o.position.y, -right.z * 0.9);
    stage.say(speed, `${steady(now.v * (axes.v.times || 1), goal.v * (axes.v.times || 1))} ${axes.v.unit}`);
    speed.position.set(0, y + (now.x < 0 ? -0.45 : 0.45), z);
    stage.show(speed, Math.abs(z) > 1.2 && !alongV);
    return { ...now, y, z, right, alongT, alongV };
  }
  return { draw, setScale, scale, goal, T0, T1 };
}

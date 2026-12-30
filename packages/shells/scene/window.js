/**
 * A window that stays still while a dot runs across it: up to three quantities, ruled planes and
 * round ticks. X is time or its stand-in. Seen from the front it is a graph of Y, from above a graph
 * of Z, and from the end one against the other.
 */
import { M, THREE, fatSegments, smooth } from './stage.js';
import { setFatSegments } from '@flux/core/scene3d/manim.js';
import { niceStep } from './run.js';
import { signed } from './number.js';

/** Round values inside [lo, hi], about `n` of them, or every `step` when one is given. */
export function roundTicks(lo, hi, n = 6, step = niceStep((hi - lo) / n)) {
  const list = [];
  for (let i = Math.ceil(lo / step - 1e-6); i * step <= hi + 1e-6 * step; i++) list.push(Number((i * step).toPrecision(9)) + 0);
  return { step, list };
}

const MOST = 9;
const LINES = 160;

/**
 * An axis is { name, color, unit, times, n, at: [a, b] }: `at` is where its two ends sit in the
 * scene, `times` turns the value into the unit shown, `step` fixes the ticks, such as 90 for an angle,
 * `bare` leaves its numbers off, and `secret` leaves them off while a question is open, for a scale that would answer it. Leave `z` out for a flat window.
 */
export function createWindow(stage, axes) {
  const keys = ['x', 'y', 'z'].filter((k) => axes[k]);
  const at = { x: [-6, 6], y: [-3, 3], z: [0, 0], ...Object.fromEntries(keys.filter((k) => axes[k].at).map((k) => [k, axes[k].at])) };
  const range = {};
  const goal = {};
  for (const k of keys) {
    range[k] = [0, 1];
    goal[k] = [0, 1];
  }
  const put = (k, v) => at[k][0] + ((v - range[k][0]) / (range[k][1] - range[k][0])) * (at[k][1] - at[k][0]);
  const X = (v) => put('x', v);
  const Y = (v) => put('y', v);
  const Z = (v) => (axes.z ? put('z', v) : 0);
  const inv = (k, u) => range[k][0] + ((u - at[k][0]) / (at[k][1] - at[k][0])) * (range[k][1] - range[k][0]);

  const blank = () => new Array(LINES * 6).fill(0);
  const sheet = () => [
    [stage.add(fatSegments(blank(), { color: M.blueE, width: 1, opacity: 0.22 })), 0.22],
    [stage.add(fatSegments(blank(), { color: M.blueD, width: 1.3, opacity: 0.36 })), 0.36],
  ];
  const planes = { wall: sheet(), ...(axes.z ? { floor: sheet(), face: sheet() } : {}) };
  const frame = stage.add(fatSegments(blank(), { color: M.white, width: 1.8, opacity: 0.6 }));
  const ticks = Object.fromEntries(keys.map((k) => [k, Array.from({ length: MOST }, () => stage.tag('', { cls: 'tick', rank: 3 }))]));
  const names = Object.fromEntries(keys.map((k) => [k, stage.tag('', { rank: 4 })]));
  const title = (k) => {
    const { name, unit, color } = axes[k];
    const el = names[k].element;
    el.className = `tag ${name.length > 2 ? 'part' : 'name'}`;
    el.style.color = color || '';
    el.textContent = name;
    // The unit stands once, beside the name, so the numbers stay short on a phone.
    if (unit) el.append(Object.assign(document.createElement('span'), { className: 'unit', textContent: ` (${unit})` }));
    names[k].userData.w = 0;
  };
  keys.forEach(title);
  // `at` is read live, so a lab may move the window when its scenario changes, then call `label`.
  // The wall a flat window is drawn on, and the far wall of a deep one.
  let [zNear, zFar] = [Math.max(...at.z), Math.min(...at.z)];
  let drawn = '';
  let stale = false;
  let asked = false;

  function rule() {
    // Round in the unit that is shown, not in the one underneath.
    const times = (k) => axes[k].times || 1;
    const shown = (k) => goal[k].map((v) => v * times(k));
    const r = Object.fromEntries(keys.map((k) => [k, roundTicks(...shown(k), axes[k].n || (k === 'x' ? 6 : 5), axes[k].step)]));
    // Lines at the ticks and half way between them, measured where the window is now.
    const lines = (k) => {
      const { step, list } = r[k];
      const major = list.map((v) => put(k, v / times(k)));
      const minor = roundTicks(...shown(k), (shown(k)[1] - shown(k)[0]) / (step / 2)).list.map((v) => put(k, v / times(k))).filter((u) => !major.some((m) => Math.abs(m - u) < 1e-6));
      const [a, b] = [Math.min(...at[k]) - 1e-6, Math.max(...at[k]) + 1e-6];
      return [minor, major].map((l) => l.filter((u) => u >= a && u <= b));
    };
    const L = Object.fromEntries(keys.map((k) => [k, lines(k)]));
    const fill = (pair, a, b, map) => pair.forEach(([line], i) => setFatSegments(line, [...L[a][i].flatMap((u) => [...map(u, at[b][0]), ...map(u, at[b][1])]), ...L[b][i].flatMap((u) => [...map(at[a][0], u), ...map(at[a][1], u)])]));
    fill(planes.wall, 'x', 'y', (a, b) => [a, b, zFar]);
    if (axes.z) {
      fill(planes.floor, 'x', 'z', (a, b) => [a, at.y[0], b]);
      fill(planes.face, 'z', 'y', (a, b) => [0, b, a]);
    }
    for (const k of keys) {
      ticks[k].forEach((o, i) => {
        const v = r[k].list[i];
        o.userData.live = v !== undefined && !axes[k].bare && !(asked && axes[k].secret);
        o.userData.value = (v ?? 0) / times(k);
        if (v !== undefined) stage.say(o, signed(v));
      });
    }
  }

  /** Ask for new ranges, `{ x: [lo, hi], … }`. The window glides there unless it has not been seen. */
  function fit(next, now = !drawn) {
    for (const k of Object.keys(next)) {
      goal[k] = [...next[k]];
      if (now) range[k] = [...next[k]];
    }
  }
  /** Rename axes for another scenario: `{ y: { name, unit, times, color } }`. */
  function label(next) {
    for (const [k, v] of Object.entries(next)) {
      Object.assign(axes[k], v);
      title(k);
    }
    stale = true;
  }
  /** Bring the ruled wall and the axes to the middle, for a scenario that has no depth. */
  function flat(on) {
    [zNear, zFar] = on ? [0, 0] : [Math.max(...at.z), Math.min(...at.z)];
    stale = true;
  }
  const looking = new THREE.Vector3();
  const right = new THREE.Vector3();
  /** Glide, rule the planes that face the viewer, and put each axis's numbers on its nearest edge. */
  function face({ camera, controls, dt = 0.016, blind = false }) {
    if (blind !== asked) {
      asked = blind;
      stale = true;
    }
    const f = Math.min(1, dt * 7);
    for (const k of keys) for (const i of [0, 1]) {
      range[k][i] += (goal[k][i] - range[k][i]) * f;
      if (Math.abs(range[k][i] - goal[k][i]) < 1e-3 * Math.abs(goal[k][1] - goal[k][0])) range[k][i] = goal[k][i];
    }
    const key = keys.map((k) => range[k].map((v) => v.toPrecision(7))).join();
    const moved = key !== drawn || stale;
    if (moved) {
      drawn = key;
      stale = false;
      rule();
    }
    looking.copy(camera.position).sub(controls.target).normalize();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    const [fx, fy, fz] = looking.toArray().map(Math.abs);
    const front = fz > 0.985;
    const end = fx > 0.97;
    const above = fy > 0.97;
    const turned = above && Math.abs(right.z) > 0.7;
    const shade = (pair, a) => {
      for (const [o, base] of pair) {
        o.material.opacity = base * a;
        o.visible = a > 0.01;
      }
    };
    shade(planes.wall, axes.z ? smooth(fz, 0.93, 0.998) : 1);
    if (axes.z) {
      shade(planes.floor, smooth(fy, 0.02, 0.2));
      shade(planes.face, smooth(fx, 0.93, 0.998));
    }
    // The edges: X along the near side of the floor, Z along the near end, Y on the left of the view.
    const zx = looking.z >= 0 ? zNear : zFar;
    const xz = looking.x >= 0 && !above ? at.x[1] : at.x[0];
    if (axes.z) for (const [o] of planes.face) o.position.x = xz;
    let best = null;
    for (const ex of at.x) for (const ez of axes.z ? [zNear, zFar] : [0]) {
      const d = ex * right.x + ez * right.z;
      if (!best || d < best[2]) best = [ex, ez, d];
    }
    const [yx, yz] = best;
    const out = above ? 0 : 0.32;
    const place = turned ? { x: (u) => [u, at.y[0], at.z[0] - 0.4], y: (u) => [yx, u, yz], z: (u) => [at.x[0] - 0.35, at.y[0], u] } : { x: (u) => [u, at.y[0] - out, zx + (above ? 0.35 : 0)], y: (u) => [yx - right.x * 0.42, u, yz - right.z * 0.42], z: (u) => [xz - (above ? 0.42 : 0), at.y[0] - out, u] };
    const on = { x: !end, y: !above, z: !!axes.z && !front };
    for (const k of keys) {
      for (const o of ticks[k]) {
        const u = put(k, o.userData.value);
        o.position.set(...place[k](u));
        stage.show(o, on[k] && o.userData.live && u >= Math.min(...at[k]) - 1e-3 && u <= Math.max(...at[k]) + 1e-3);
      }
      stage.show(names[k], on[k]);
    }
    const mid = (k) => (at[k][0] + at[k][1]) / 2;
    names.x.position.set(...(turned ? [at.x[1] + 0.4, at.y[0], at.z[0]] : above ? [mid('x'), at.y[0], zx + 0.8] : [mid('x'), at.y[0] - 0.78, zx]));
    names.y.position.set(yx, at.y[1] + 0.42, yz);
    if (names.z) names.z.position.set(...(turned ? [at.x[0] - 0.8, at.y[0], mid('z')] : above ? [xz, at.y[0], zFar - 0.45] : [xz, at.y[0] - 0.78, mid('z')]));
    frame.visible = true;
    setFatSegments(frame, [
      ...(end ? [] : turned ? [at.x[0], at.y[0], at.z[0], at.x[1], at.y[0], at.z[0]] : [at.x[0], at.y[0], zx, at.x[1], at.y[0], zx]),
      ...(above ? [] : [yx, at.y[0], yz, yx, at.y[1], yz]),
      ...(axes.z && !front ? (turned ? [at.x[0], at.y[0], at.z[0], at.x[0], at.y[0], at.z[1]] : [xz, at.y[0], at.z[0], xz, at.y[0], at.z[1]]) : []),
    ]);
    return { front, end, above, turned, right, looking, moved, still: keys.every((k) => range[k][0] === goal[k][0] && range[k][1] === goal[k][1]) };
  }
  /** Put the whole window away, for a scenario that has none. The next `face` brings it back. */
  function hide() {
    for (const [o] of Object.values(planes).flat()) o.visible = false;
    frame.visible = false;
    for (const k of keys) for (const o of [...ticks[k], names[k]]) stage.show(o, false);
  }
  return { fit, label, flat, face, hide, X, Y, Z, inv, at, range, goal, ticks, names };
}

/**
 * One motion across a window: a bright line from the start to now, a faint one to the end, and a dot
 * at now. `point(t)` gives a place in the scene. Extra lines ride along in their own colour.
 */
export function createRun(stage, { n = 320, width = 4.4, extras = [] } = {}) {
  const lines = [{ color: M.yellow, width }, ...extras].map(({ color, width = 2.6 }) => ({
    past: stage.strand(n, () => 1, { width, color }),
    ahead: stage.strand(n, () => 0.34, { width: Math.min(2.2, width), color }),
  }));
  const dot = stage.bead(0.13);
  return {
    dot,
    lines,
    draw(t0, t, t1, ...points) {
      const now = Math.min(Math.max(t, t0), t1);
      points.forEach((point, k) => {
        lines[k].past.draw((_, f) => point(t0 + f * (now - t0)));
        lines[k].ahead.draw((_, f) => point(now + f * (t1 - now)));
      });
      dot.position.set(...points[0](now));
      return now;
    },
  };
}

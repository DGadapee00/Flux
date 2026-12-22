/**
 * What a moving lab remembers. The slice holds the release (`x0`, `v0`), the clock `t` since then,
 * and `run`: whether it is playing, whether a hand holds it, and what happened before the release.
 * The motion after the release is the exact solution, so any time can be asked for directly.
 * `model.exact(s, t)` returns `{ x, v }`. Nothing here draws.
 */

const HISTORY = 700;

/** `speed` is model time per second of watching. `span` is how much of the past is kept. */
export const newRun = (o = {}) => ({ playing: true, rate: 1, speed: 1, span: 10, held: false, target: 0, stopAt: null, before: [], fresh: true, ...o });

const pair = (r) => ({ x: r.x, v: r.v });

/** The state at time t since the release. Before it: what was recorded, or a mass held at rest. */
export function at(s, model, t) {
  if (t >= 0) return pair(model.exact(s, t));
  const log = s.run.before;
  if (!log.length || t < log[0][0]) {
    const first = log[0] || [0, s.x0, s.v0];
    return first[2] === 0 ? { x: first[1], v: 0 } : null;
  }
  let lo = 0;
  let hi = log.length - 1;
  if (t >= log[hi][0]) {
    const [a, x, v] = log[hi];
    const f = a < 0 ? (t - a) / -a : 1;
    return { x: x + f * (s.x0 - x), v: v + f * (s.v0 - v) };
  }
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (log[mid][0] <= t) lo = mid;
    else hi = mid;
  }
  const [a, x, v] = log[lo];
  const [b, X, V] = log[hi];
  const f = b > a ? (t - a) / (b - a) : 0;
  return { x: x + f * (X - x), v: v + f * (V - v) };
}

/** Make now the new release, so that a change of constants carries on from here. */
export function rebase(s, model) {
  if (!(s.t > 0)) return;
  const { span, before } = s.run;
  const from = Math.max(0, s.t - span);
  const n = Math.max(2, Math.ceil((HISTORY * (s.t - from)) / span));
  const log = before.filter(([t]) => t > s.t - span && t < 0).map(([t, x, v]) => [t - s.t, x, v]);
  for (let i = 0; i < n; i++) {
    const t = from + ((s.t - from) * i) / n;
    const r = model.exact(s, t);
    log.push([t - s.t, r.x, r.v]);
  }
  const now = model.exact(s, s.t);
  model.carry?.(s, s.t); // anything else that runs on, such as the phase of a drive
  Object.assign(s, { x0: now.x, v0: now.v, t: 0 });
  s.run.before = log;
}

export function hold(s, model) {
  rebase(s, model);
  Object.assign(s.run, { held: true, playing: true, stopAt: null, target: s.x0 });
}
/** Let go. `limit` is the largest swing the picture has room for, and `w` the natural frequency. */
export function letGo(s, w = 0, limit = Infinity) {
  s.run.held = false;
  const over = w ? Math.hypot(s.x0, s.v0 / w) / limit : 0;
  if (over > 1) Object.assign(s, { x0: s.x0 / over, v0: s.v0 / over });
}

/** Move on by dt seconds of watching. Returns whether anything moved. */
export function advance(s, dt, model) {
  const run = s.run;
  if (run.held) {
    // The hand: a stiff follower, so a throw leaves with the speed the hand had.
    const h = dt / 24;
    const w = 24 / run.speed;
    const step = h * run.speed;
    for (let i = 0; i < 24; i++) {
      s.v0 += (w * w * (run.target - s.x0) - 2 * w * s.v0) * step;
      s.x0 += s.v0 * step;
    }
    const d = dt * run.speed;
    model.carry?.(s, d);
    const log = run.before;
    for (const row of log) row[0] -= d;
    while (log.length && log[0][0] < -run.span) log.shift();
    log.push([-d / 1e3, s.x0, s.v0]);
    return true;
  }
  if (!run.playing) return false;
  s.t += dt * run.rate * run.speed;
  if (run.stopAt != null && s.t >= run.stopAt) {
    s.t = run.stopAt;
    Object.assign(run, { stopAt: null, playing: false });
  }
  return true;
}

/** Run up to the time already in the slice and pause there: how a worked example opens. */
export function openAt(s, { still = false, watch = 3 } = {}) {
  const run = s.run;
  const start = s.t0 || 0;
  if (still || !(s.t > start)) return Object.assign(run, { playing: false, stopAt: null });
  run.stopAt = s.t;
  run.rate = Math.max(1, (s.t - start) / (watch * run.speed));
  run.playing = true;
  s.t = start;
  return run;
}

/** Set the clock for a system of natural frequency w0. `watch` is how long one period takes to watch. */
export function pace(s, w0, watch = null) {
  s.run.span = 30 / w0;
  s.run.speed = watch ? (2 * Math.PI) / w0 / watch : 1;
}

/** The smallest 1, 2 or 5 times a power of ten that is at least x. */
export function niceStep(x) {
  const p = 10 ** Math.floor(Math.log10(x) + 1e-9);
  const f = x / p;
  return p * (f <= 1 + 1e-9 ? 1 : f <= 2 + 1e-9 ? 2 : f <= 5 + 1e-9 ? 5 : 10);
}

/**
 * Time for a motion that starts, settles and ends. It runs from `s.t0` to the end of the window,
 * stops there, and Play starts it again. `watch` is how many seconds one run takes to see.
 */
import { advance } from './run.js';

const start = (s) => s.t0 || 0;

export function clock({ end, watch = 9 }) {
  return {
    end,
    pace(s) {
      s.run.speed = Math.max(1e-9, end(s) - start(s)) / watch;
    },
    tick(dt, s) {
      if (!s.run.playing) return false;
      advance(s, dt);
      const stop = end(s);
      if (s.t >= stop) {
        s.t = stop;
        s.run.playing = false;
      }
      return true;
    },
    replay(s) {
      if (s.t >= end(s) - 1e-9 * Math.abs(end(s))) s.t = start(s);
    },
  };
}

/** A start moved by hand: the clock waits there, and letting go runs it. */
export const holdStart = (s) => {
  s.t = start(s);
  Object.assign(s.run, { playing: false, stopAt: null, touched: true, rate: Math.min(1, s.run.rate) });
};
export const runOn = (s) => {
  s.t = start(s);
  s.run.playing = true;
};

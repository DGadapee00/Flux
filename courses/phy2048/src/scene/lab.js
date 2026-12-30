/**
 * A lab whose picture is the page (`packages/shells/scene/`): a real object that moves beside its graph, with
 * something to drag. It keeps this course's contract, so the notes, the bank and the checks need nothing new:
 *
 *   - `compute(state)` gives the numbers and `second(state)` finds them another way, for labs-check.
 *   - `readoutCells(state, computed)` lists `[label, value, css colour]`. The first two head the panel.
 *   - `predictions` as in every lab.
 */
import { createDefineScene } from '@flux/shells/scene/lab.js';
import { cells, mathText } from '@flux/shells/physics/shared.js';
import { defineLab, fmt } from '../labs/define.js';

const TONE = { ok: 'var(--green)', warn: 'var(--gold)' };
const row = ([k, v, css]) => `<div class="row"><span class="k">${mathText(k)}</span><span class="v"${css ? ` style="color:${TONE[css] || css}"` : ''}>${mathText(v)}</span></div>`;

export const defineScene = createDefineScene((spec) => {
  const { readoutCells, ...rest } = spec;
  return Object.assign(defineLab(rest), {
    readoutCells,
    readout: (s, c) => cells(readoutCells(s, c).slice(0, 2).map(([k, v]) => [k, v])),
    liveRows: (s, c) => readoutCells(s, c).slice(2).map(row).join(''),
  });
});

/**
 * Time for a lab whose state already names the moment of interest, such as `t0` or a fraction of the flight.
 * Opening a setup runs from 0 up to that moment and stops there. Play carries on to the end. With `through` the opening
 * run goes to the end as well, and the moment is only what a reader with motion turned off sees.
 */
export const markClock = ({ key, end, watch = 6, through = false }) => ({
  markKey: key,
  end,
  pace(s) {
    s.run.speed = end(s) / watch;
    Object.assign(s.run, { key, mark: s[key] });
  },
  seek(s) {
    if (s.run.mark != null) s[key] = s.run.mark;
  },
  begin(s) {
    s.run.goal = through ? null : s.run.mark;
    s[key] = 0;
  },
  tick(dt, s) {
    const { run } = s;
    if (!run.playing) return false;
    s[key] += dt * run.rate * run.speed;
    const stop = run.goal ?? end(s);
    if (s[key] >= stop) {
      s[key] = stop;
      Object.assign(run, { playing: false, goal: null });
    }
    return true;
  },
  replay(s) {
    s.run.goal = null;
    if (s[key] >= end(s) - 1e-9 * Math.abs(end(s))) s[key] = 0;
  },
});

/** Seconds of watching for a run of T seconds: real time where it can be, never too quick or too long. */
export const watchSpeed = (T, least = 4, most = 9) => (T > most ? T / most : T < least ? T / least : 1);

/** A length of time in the unit a person would use: seconds up to years. */
export function fmtTime(t) {
  const [size, unit] = [[365 * 86400, 'years'], [86400, 'days'], [3600, 'hours'], [60, 'min']].find(([q]) => t >= 2 * q) || [1, 's'];
  return `${fmt(t / size, 3)} ${unit}`;
}

/** A phone's picture is small: a lab may shorten a name there, or move a line of text out of its way. */
export const onPhone = () => innerWidth <= 720;

/**
 * An axis unit that keeps its numbers short: `{ unit, times }` for values up to `most`, for createWindow. Past the
 * prefixes a reader knows, the unit carries a power of ten: `10²¹ m`.
 */
export function shortUnit(most, unit) {
  const size = Math.abs(most);
  if (size >= 1.5e15 || (size > 0 && size < 1.5e-9)) {
    const e = 3 * Math.floor(Math.log10(size) / 3);
    return { unit: `10${[...String(e)].map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join('')} ${unit}`, times: 10 ** -e };
  }
  const [k, letter] = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']].find(([k]) => size >= 1.5 * k) || [1, ''];
  return { unit: letter + unit, times: 1 / k };
}

/**
 * Time for a motion that repeats. It runs from 0 to `end` and starts again, so `end` holds whole cycles. When the state
 * names a moment, opening a setup runs to it and stops there.
 */
export const loopClock = ({ key, end, watch = 6 }) => ({
  markKey: key,
  end,
  pace(s) {
    s.run.speed = end(s) / (typeof watch === 'function' ? watch(s) : watch);
    Object.assign(s.run, { key, mark: s[key] });
  },
  seek(s) {
    if (s.run.mark != null) s[key] = s.run.mark;
  },
  begin(s) {
    s.run.goal = s.run.mark > 0 ? s.run.mark : null;
    s[key] = 0;
  },
  tick(dt, s) {
    const { run } = s;
    if (!run.playing) return false;
    s[key] += dt * run.rate * run.speed;
    if (run.goal != null && s[key] >= run.goal) {
      s[key] = run.goal;
      Object.assign(run, { playing: false, goal: null });
    } else if (s[key] >= end(s)) s[key] %= end(s);
    return true;
  },
  replay(s) {
    s.run.goal = null;
  },
});

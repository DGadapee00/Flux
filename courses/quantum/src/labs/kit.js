/**
 * What every lab in this course shares: the lab maker, things to grab, words on the picture, and number
 * formats. Colors keep one meaning. Gold is the potential, teal is probability, blue is the wave
 * function, pink is the second of two things, and yellow is what you can grab.
 */
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { C, alpha, say } from './diagram.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

export { C, alpha };
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const raise = (e) => `10${e < 0 ? '⁻' : ''}${[...String(Math.abs(e))].map((d) => UP[d]).join('')}`;
/** Names for the strip under the picture, where a phone has room for about fifteen letters. */
export const SHORT = {
  'Chance, from the area': 'Area',
  'Share of the runs': 'Of the runs',
  'Average position': 'Average x',
  'Wavelength of ψ': 'Wavelength',
  'Step up to the next level': 'Next step up',
  'Reach into the walls 1/κ': 'Reach 1/κ',
  'Found outside the well': 'Outside',
  'Found past the turning points': 'Past the turn',
  'κ times the width': 'κ × width',
  'Past the barrier now': 'Past now',
  'Past it at the end': 'Past at end',
  'Turned back at the end': 'Turned back',
  'Factor for 0.1 nm of height': 'Per 0.1 nm',
  'Height that gives 1 nA here': 'Height, 1 nA',
  'Go up at the last magnet': 'Go up',
  'Lost at the middle one': 'Lost midway',
  'Average spin of those that arrive': 'Average spin',
  'Time for one turn': 'One turn',
  'Gap between the levels': 'Level gap',
  'Chance of + along x now': 'Chance of +x',
  'Found in the upper state': 'In the upper',
  'Highest chance ever': 'Highest',
  'Full flip on resonance takes': 'Full flip',
  'States at this level': 'States here',
  'Above the lowest level': 'Above lowest',
  'Values m can take': 'Values of m',
  'Chance inside the sphere': 'Inside',
  'Average distance': 'Average r',
  'Most likely distance': 'Likeliest r',
  'Chance they are that close': 'That close',
  'Energy of the two': 'Energy',
  'Highest filled level': 'Top level',
  'Step to the next level': 'Next step',
  'Light for that step': 'Its light',
  'Most a plan can reach': 'Plan’s limit',
  'Same result at a and b': 'Same at a, b',
  'Energy of the guess': 'Guess',
  'Pull of the nucleus': 'Pull',
  'Push between them': 'Push',
  'Left over after both': 'Left over',
  'Chance at each try': 'Each try',
  'Tries each second': 'Tries a second',
};
/** Three figures, or a power of ten for the very large and very small. */
export function f3(x) {
  if (!Number.isFinite(x)) return '∞';
  const a = Math.abs(x);
  // Roundoff is not a result. Momenta in SI units sit far below it, near 1e-25.
  if (x === 0 || (a < 1e-12 && a > 1e-19)) return '0';
  const sign = x < 0 ? '−' : '';
  if (a >= 0.01 && a < 1e5) return sign + (a >= 1000 ? Number(a.toPrecision(3)).toLocaleString('en-US') : String(Number(a.toPrecision(3))));
  const e = Math.floor(Math.log10(a) + 1e-12);
  return `${sign}${Number((a / 10 ** e).toPrecision(3))} × ${raise(e)}`;
}
/** A probability as a percentage. */
export const pc = (p) => (p < 1e-4 && p > 1e-14 ? f3(p) : p > 0.9995 && p < 1 - 1e-9 ? (p > 0.9999 ? '> 99.99%' : '> 99.9%') : `${Number((100 * p).toFixed(p < 0.01 ? 2 : 1))}%`);

/** Words at a point in pixels. */
export function words(ctx, text, x, y, { color = C.muted, align = 'center', bold = false, edge = true, size = 12 } = {}) {
  ctx.save();
  ctx.font = `${bold ? '600 ' : ''}${bold ? size + 1 : size}px Inter, system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (edge) {
    ctx.strokeStyle = 'rgba(14, 15, 18, 0.85)';
    ctx.lineWidth = 3;
    const w = ctx.measureText(text).width;
    const at = align === 'right' ? 1 : align === 'center' ? 0.5 : 0;
    const wide = ctx.canvas.clientWidth || 360;
    const left = Math.min(Math.max(x - at * w, 3), Math.max(3, wide - w - 3));
    ctx.strokeText(text, left + at * w, y);
  }
  ctx.fillStyle = color;
  say(ctx, text, x, y);
  ctx.restore();
}

/** Two boxes: one above the other when the space is tall, side by side when it is not. */
export function halves(free, share = 0.5, gap = 0) {
  const [w, h] = [free.x1 - free.x0, free.y1 - free.y0];
  if (h > 400 && h > 0.8 * w) { const y = free.y0 + share * h; return [{ ...free, y1: y - gap / 2 }, { ...free, y0: y + gap / 2 }]; }
  const x = free.x0 + share * w;
  return [{ ...free, x1: x - gap / 2 }, { ...free, x0: x + gap / 2 }];
}
/** True when the picture has a phone's space. */
export const tight = (free) => free.y1 - free.y0 < 400 && free.x1 - free.x0 < 560;
export const cut = (box, l = 0, t = 0, r = 0, b = 0) => ({ x0: box.x0 + l, y0: box.y0 + t, x1: box.x1 - r, y1: box.y1 - b });

/** The yellow bead that says: grab me. */
export function bead(ctx, x, y, r = 7) {
  ctx.save();
  ctx.fillStyle = alpha(C.yellow, 0.22);
  ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = C.yellow;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.restore();
}
/**
 * The things in a picture you can take hold of. `put` is called by each draw with
 * `{ x, y, r, move(s, x, y) }`, or `box` in place of a point for a wide area. The nearest one is taken.
 */
export function grips() {
  let list = [];
  let held = null;
  const far = (g, x, y) => {
    if (g.box) return x > g.box.x0 && x < g.box.x1 && y > g.box.y0 && y < g.box.y1 ? 30 : Infinity;
    const d = Math.hypot(x - g.x, y - g.y);
    return d < (g.r ?? 26) ? d : Infinity;
  };
  return {
    put(...now) { list = now.filter(Boolean); },
    get list() { return list; },
    hand: {
      near(s, x, y) {
        held = null;
        let best = Infinity;
        for (let i = 0; i < list.length; i++) { const d = far(list[i], x, y); if (d < best) { best = d; held = i; } }
        return held !== null;
      },
      move(s, x, y) { list[held]?.move(s, x, y); },
    },
  };
}

/** A straight arrow in pixels. */
export function shaft(ctx, x0, y0, x1, y1, color, width = 2.5) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 3) return;
  const [ux, uy] = [(x1 - x0) / L, (y1 - y0) / L];
  const h = Math.min(10, L * 0.6);
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * h * 0.8, y1 - uy * h * 0.8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5); ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5); ctx.fill();
  ctx.restore();
}
export function stroke(ctx, pts, color, { width = 2, dash = [], close = false, fill = null } = {}) {
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (color) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); }
  ctx.restore();
}
/** A light picture of `f(u, v)` from 0 to 1, with u to the right and v upward, both from 0 to 1. */
export function heat(ctx, box, f, paint, grain = 3) {
  const [w, h] = [box.x1 - box.x0, box.y1 - box.y0];
  const nx = Math.max(8, Math.round(w / grain));
  const ny = Math.max(8, Math.round(h / grain));
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      ctx.fillStyle = paint(f((i + 0.5) / nx, 1 - (j + 0.5) / ny));
      const [x, y] = [Math.round(box.x0 + (i * w) / nx), Math.round(box.y0 + (j * h) / ny)];
      ctx.fillRect(x, y, Math.round(box.x0 + ((i + 1) * w) / nx) - x, Math.round(box.y0 + ((j + 1) * h) / ny) - y);
    }
  }
}
export const samples = (f, a, b, n = 240) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, f(x)]; });

const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Makes a lab. `sliders` and `scenarios` are data: each scenario holds a value for every key. `clock`
 * gives a lab that moves its time key, end and rate. `live` and `read` return [name, value] rows.
 * `verify(state)` is the second method: the largest relative gap it finds. The tests run it.
 */
export function makeLab({ sliders: list, scenarios, extra = {}, note = '', live, read, clock = null, tidy = null, grip = null, ...spec }) {
  const start = ({ id, name, ...v }) => structuredClone({ ...extra, ...v });
  const lab = defineLab({
    app: false,
    gapLimit: 1e-4,
    sliders: list,
    defaultState: () => ({ ...start(scenarios[0]), scenarioId: scenarios[0].id, ...(clock ? { anim: { playing: false }, show: { play: !still() } } : {}) }),
    scenarios: scenarios.map(({ id, name }) => ({ id, name })),
    applyScenario(id, s) { Object.assign(s, start(scenarios.find((x) => x.id === id) || scenarios[0]), { scenarioId: id }); },
    controls: () => `${sliders(list, scenarios[0])}${note ? `<p class="tiny">${note}</p>` : ''}`,
    bind: (api) => bindSliders(list, api, tidy),
    syncControls: (s) => syncSliders(list, s),
    hand: grip?.hand,
    /** What can be grabbed right now, for the browser check. */
    handles: () => grip?.list || [],
    liveRows: (s, c) => live(s, c).map(([k, v]) => kv(k, v)).join(''),
    readout: (s, c) => cells((read || live)(s, c).slice(0, 4).map(([k, ...v]) => [SHORT[k] || k, ...v])),
    ...(clock ? {
      toggles: [{ key: 'play', label: 'Play' }],
      tick(dt, s, c) {
        if (!s.show?.play) return false;
        const end = typeof clock.end === 'function' ? clock.end(s, c) : clock.end;
        const rate = typeof clock.rate === 'function' ? clock.rate(s, c) : clock.rate;
        s.t = s.t + dt * rate > end ? 0 : s.t + dt * rate;
        return true;
      },
    } : {}),
    ...spec,
  });
  return lab;
}
/** Stop the motion. Problems and worked examples open at one moment. */
export const freeze = (s) => { if (s.show) s.show.play = false; };

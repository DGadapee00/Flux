/**
 * One way to write a lab. The spec gives the sliders, the scenarios, `compute`, `draw` and the words. Drawing registers
 * what can be held: `hold(name, x, y, move)` in pixels. The pointer takes the nearest one within reach of a finger.
 */
import { advance } from '@flux/shells/engineering/motion.js';
import { cells, kv } from '../ui/shared.js';
import { defineLab } from './define2d.js';
import { begin } from './diagram.js';
import { bindSliders, sliders, syncSliders } from './widgets.js';

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const REACH = 30;

export function lab({ id, exam, title, hint, note = '', controls: list, scenarios, start = {}, motion = null, compute, draw, rows, cells: bar, gap = 1e-3, ...rest }) {
  let grips = [];
  let held = null;
  let last = null;
  let memo = ['', null];
  const at = (sc) => ({ ...start, ...sc.v });
  const keys = Object.keys(at(scenarios[0]));
  const find = (sid) => scenarios.find((x) => x.id === sid) || scenarios[0];
  const clock = () => (motion ? { t: 0, anim: { playing: false }, show: { play: !calm(), slow: false } } : {});
  return defineLab({
    id,
    exam,
    title,
    app: false,
    hint,
    gapLimit: gap,
    sliderList: list,
    defaultState: () => ({ ...at(scenarios[0]), scenarioId: scenarios[0].id, ...clock() }),
    scenarios: scenarios.map(({ id: sid, name }) => ({ id: sid, name })),
    applyScenario(sid, s) { Object.assign(s, at(find(sid)), { scenarioId: find(sid).id }); if (motion) s.t = 0; },
    controls: () => `${sliders(list, at(scenarios[0]))}${note ? `<p class="tiny">${note}</p>` : ''}`,
    bind: (api) => bindSliders(list, api),
    syncControls: (s) => syncSliders(list, s),
    toggles: motion ? [{ key: 'play', label: 'Play' }, { key: 'slow', label: 'Slow' }] : [],
    ...(motion ? { tick: (dt, s) => advance(s, dt, { lo: 0, hi: motion, rate: s.show?.slow ? 0.25 : 1 }) } : {}),
    compute(s) {
      const key = JSON.stringify(keys.map((k) => s[k]));
      if (memo[0] !== key) memo = [key, compute(s)];
      return memo[1];
    },
    draw(canvas, s, c, { blind = false } = {}) {
      const B = begin(canvas);
      grips = [];
      const hold = (name, x, y, move, reach = REACH) => grips.push({ name, x, y, move, reach });
      draw({ B, ctx: B.ctx, free: B.free, s, c, blind, hold, t: blind ? 0 : s.t || 0 });
    },
    hand: {
      near(s, x, y) {
        const best = grips.map((g) => [Math.hypot(x - g.x, y - g.y) / g.reach, g]).sort((a, b) => a[0] - b[0])[0];
        held = best && best[0] <= 1 ? best[1].name : null;
        last = held ? { x, y, raw: null } : null;
        return !!held;
      },
      /** `drag` has the step since the last move, and `raw`, where a grip keeps its own unrounded value. */
      move(s, x, y) {
        const drag = { dx: x - last.x, dy: y - last.y, last };
        grips.find((g) => g.name === held)?.move(s, x, y, drag);
        Object.assign(last, { x, y });
      },
      /** For the tests and the mouse script: what can be held now, and where. */
      grips: () => grips.map(({ name, x, y }) => ({ name, x, y })),
    },
    liveRows: (s, c) => rows(s, c).map(([k, v]) => kv(k, v)).join(''),
    readout: (s, c) => cells(bar(s, c)),
    ...rest,
  });
}

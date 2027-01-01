/** A canvas that only remembers: the words and where they stand, and how many marks were made. */
export function recorder(w, h) {
  const texts = [];
  let marks = 0;
  const state = { font: '12px', textAlign: 'left' };
  const stack = [];
  const size = (font) => Number(/(\d+(?:\.\d+)?)px/.exec(font)[1]);
  const width = (t) => [...t].length * size(state.font) * (/600/.test(state.font) ? 0.56 : 0.52);
  const own = {
    save: () => stack.push({ ...state }),
    restore: () => Object.assign(state, stack.pop()),
    measureText: (t) => ({ width: width(t) }),
    fillText(t, x, y) {
      const W = width(t);
      const x0 = state.textAlign === 'center' ? x - W / 2 : state.textAlign === 'right' ? x - W : x;
      texts.push({ t, x0, x1: x0 + W, y0: y - size(state.font) * 0.42, y1: y + size(state.font) * 0.42 });
      marks++;
    },
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
  const ctx = new Proxy(own, {
    get: (o, k) => (k in o ? o[k] : k in state ? state[k] : ['fill', 'stroke', 'fillRect'].includes(k) ? () => { marks++; } : () => {}),
    set: (o, k, v) => { state[k] = v; return true; },
  });
  return { canvas: { clientWidth: w, clientHeight: h, width: 0, height: 0, dataset: {}, getContext: () => ctx }, texts, marks: () => marks };
}
/** Pairs of words that touch, and words past the edge. */
export function clashes({ texts }, w, h) {
  const out = [];
  texts.forEach((a, i) => {
    if (a.x0 < 0 || a.x1 > w || a.y0 < 0 || a.y1 > h) out.push(`"${a.t}" leaves the picture`);
    for (const b of texts.slice(0, i)) if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) out.push(`"${a.t}" on "${b.t}"`);
  });
  return out;
}

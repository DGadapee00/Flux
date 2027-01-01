/** Paints a lab on a canvas that only takes notes, so a test can read the words and where they land. */
export const SIZES = { phone: [372, 242], desk: [540, 700] };

export function paint(lab, s, { size = 'desk', blind = false } = {}) {
  const [w, h] = SIZES[size];
  const said = [];
  let [font, align, base] = ['12px', 'left', 'alphabetic'];
  let [dx, dy] = [0, 0];
  let turned = false;
  const stack = [];
  const wide = (t) => [...String(t)].length * (parseInt(font.replace(/^\D*(600|italic)?\s*/, ''), 10) || 12) * 0.54;
  const noop = () => {};
  const ctx = new Proxy({
    measureText: (t) => ({ width: wide(t) }),
    save: () => stack.push([dx, dy, turned, font, align, base]),
    restore: () => { if (stack.length) [dx, dy, turned, font, align, base] = stack.pop(); },
    translate: (x, y) => { dx += x; dy += y; },
    rotate: () => { turned = true; },
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    fillText(t, x, y) {
      if (!String(t).trim()) return;
      const W = wide(t);
      const H = 11;
      const left = x + dx - (align === 'center' ? W / 2 : align === 'right' ? W : 0);
      const top = y + dy - (base === 'middle' ? H / 2 : base === 'top' ? 0 : H);
      if (!turned) said.push({ text: String(t), x0: left, x1: left + W, y0: top, y1: top + H });
    },
  }, {
    get: (o, k) => (k in o ? o[k] : noop),
    set(o, k, v) { if (k === 'font') font = v; if (k === 'textAlign') align = v; if (k === 'textBaseline') base = v; return true; },
  });
  const canvas = { clientWidth: w, clientHeight: h, width: 0, height: 0, dataset: {}, getContext: () => ctx };
  lab.draw(canvas, s, lab.compute(s), { blind });
  return { said, w, h };
}

/** Pairs of words that land on each other, and words that leave the canvas. */
export function clashes({ said, w, h }) {
  const out = [];
  said.forEach((a, i) => {
    if (a.x0 < -2 || a.x1 > w + 2 || a.y0 < -2 || a.y1 > h + 2) out.push(`off the edge: ${a.text}`);
    for (const b of said.slice(i + 1)) if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) out.push(`${a.text} / ${b.text}`);
  });
  return out;
}

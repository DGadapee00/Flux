import { SHAPES, gaussian } from '@flux/subjects/physics/qm-wave.js';
import { INK, area, curve, path, svg, text } from './svg.mjs';

const S = SHAPES.two;
export default {
  window: () => svg(360, 222, 'A wave with one hump up and one down, and below it its square with two humps. A strip of the square is shaded.',
    path([[20, 60], [340, 60]], INK.muted, { width: 1 }), path(curve(S.psi, 0, 1, 20, 340, 60, 30), INK.wave, { width: 2.4 }), text('ψ', 24, 24, INK.wave, 'start'),
    path([[20, 185], [340, 185]], INK.muted, { width: 1 }), area(curve((x) => S.psi(x) ** 2, 0.15, 0.35, 68, 132, 185, 36, 40), 185, INK.chance, 0.45), path(curve((x) => S.psi(x) ** 2, 0, 1, 20, 340, 185, 36), INK.chance, { width: 2.4 }),
    text('|ψ|²', 24, 112, INK.chance, 'start'), text('this area is a chance', 100, 214, INK.text), path([[100, 200], [100, 176]], INK.text, { width: 1 })),
  phase: () => { const one = (k, x0, x1, name) => { const g = gaussian({ sigma: 0.6, k }); const f = (i) => (x) => i(x); return [path([[x0, 75], [x1, 75]], INK.muted, { width: 1 }), area(curve(g.density, -2.4, 2.4, x0, x1, 75, 62), 75, INK.chance, 0.3), path(curve(f((x) => g.wave(x)[0]), -2.4, 2.4, x0, x1, 75, 62, 240), INK.wave, { width: 1.8 }), text(name, (x0 + x1) / 2, 152, INK.text)]; };
    return svg(360, 162, 'Two packets with the same density. Left: slow ripples. Right: fast ripples.', one(4, 10, 172, 'small momentum'), one(14, 188, 350, 'large momentum')); },
  trade: () => svg(360, 236, 'Three packets on the left from narrow to wide, and their wave numbers on the right from wide to narrow.',
    text('position', 90, 16), text('wave number', 270, 16),
    [0.18, 0.4, 0.9].map((sigma, i) => { const y = 84 + 68 * i; const g = gaussian({ sigma, k: 0 }); const q = sigma < 0.3 ? 20 : sigma < 0.6 ? 34 : 46; return [path([[10, y], [170, y]], INK.muted, { width: 1 }), path([[190, y], [350, y]], INK.muted, { width: 1 }), area(curve((x) => g.density(x) / g.density(0), -2.5, 2.5, 10, 170, y, 22 + 30 * (1 - i / 2)), y, INK.chance, 0.45), area(curve((k) => g.weight(k) / g.weight(0), -8, 8, 190, 350, y, q), y, INK.two, 0.45)]; })),
};
